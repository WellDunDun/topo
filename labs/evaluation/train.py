# /// script
# requires-python = ">=3.12,<3.13"
# dependencies = ["torch==2.15.0", "transformers==5.24.1", "peft==0.22.0"]
# ///

"""Reproduce the ticket-router experiment and save raw outputs and a LoRA adapter."""

import argparse
import json
import platform
import random
import time
from pathlib import Path

import peft
import torch
import transformers
from peft import LoraConfig, TaskType, get_peft_model
from transformers import AutoModelForCausalLM, AutoTokenizer, GenerationConfig

MODEL = "Qwen/Qwen2.5-0.5B-Instruct"
REVISION = "7ae557604adf67be50417f59c2c2f167def9a775"
SEED = 42
BATCH = 4
EPOCHS = 2
LEARNING_RATE = 3e-4
MAX_NEW_TOKENS = 24
DATA = Path(__file__).with_name("data.json")


def conversation(instruction, ticket):
    return [{"role": "system", "content": instruction}, {"role": "user", "content": ticket}]


def training_row(tokenizer, instruction, ticket, label):
    messages = conversation(instruction, ticket)
    prompt = tokenizer.apply_chat_template(messages, tokenize=True, return_dict=False, add_generation_prompt=True)
    reply = {"role": "assistant", "content": json.dumps({"route": label})}
    tokens = tokenizer.apply_chat_template(messages + [reply], tokenize=True, return_dict=False)
    if tokens[:len(prompt)] != prompt or len(tokens) <= len(prompt):
        raise ValueError("The assistant reply does not follow the exact generation prompt")
    return tokens, [-100] * len(prompt) + tokens[len(prompt):]


def batch_inputs(rows, pad_id, device):
    width = max(len(tokens) for tokens, _ in rows)
    inputs, labels, masks = [], [], []
    for tokens, targets in rows:
        padding = width - len(tokens)
        inputs.append(tokens + [pad_id] * padding)
        labels.append(targets + [-100] * padding)
        masks.append([1] * len(tokens) + [0] * padding)
    return {name: torch.tensor(value, device=device) for name, value in (
        ("input_ids", inputs), ("attention_mask", masks), ("labels", labels),
    )}


@torch.inference_mode()
def predict(model, tokenizer, messages, device):
    model.eval()
    config = GenerationConfig(
        do_sample=False,
        max_new_tokens=MAX_NEW_TOKENS,
        pad_token_id=tokenizer.pad_token_id,
        eos_token_id=model.generation_config.eos_token_id,
    )
    outputs = []
    for start in range(0, len(messages), BATCH):
        batch = tokenizer.apply_chat_template(messages[start:start + BATCH], tokenize=True, add_generation_prompt=True,
                                             padding=True, return_dict=True, return_tensors="pt").to(device)
        generated = model.generate(**batch, generation_config=config)
        outputs.extend(tokenizer.batch_decode(generated[:, batch.input_ids.shape[1]:], skip_special_tokens=True))
    return outputs


@torch.no_grad()
def development_loss(model, tokenizer, development, device):
    model.eval()
    return model(**batch_inputs(development, tokenizer.pad_token_id, device), use_cache=False).loss.item()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    default_device = "cuda" if torch.cuda.is_available() else "mps" if torch.backends.mps.is_available() else "cpu"
    parser.add_argument("--device", choices=["cpu", "cuda", "mps"], default=default_device)
    parser.add_argument("--output", type=Path, required=True, help="New directory for results.json and adapter")
    args = parser.parse_args()
    args.output.mkdir(parents=True)

    torch.manual_seed(SEED)
    rng = random.Random(SEED)
    device = torch.device(args.device)
    if device.type == "cpu":
        torch.set_num_threads(4)
    if device.type == "cuda":
        torch.cuda.reset_peak_memory_stats(device)

    data = json.loads(DATA.read_text())
    instruction = data["instruction"]
    tokenizer = AutoTokenizer.from_pretrained(MODEL, revision=REVISION, padding_side="left")
    model = AutoModelForCausalLM.from_pretrained(MODEL, revision=REVISION, dtype=torch.float32).to(device)
    train = [training_row(tokenizer, instruction, pattern.format(ticket=ticket), label)
             for ticket, label in data["train"] for pattern in data["trainingPatterns"]]
    development = [training_row(tokenizer, instruction, ticket, label) for ticket, label in data["development"]]
    messages = [conversation(instruction, case["ticket"]) for case in data["test"]]
    baseline = predict(model, tokenizer, messages, device)
    print(f"Saved {len(baseline)} prompted baseline outputs in memory", flush=True)

    lora = LoraConfig(task_type=TaskType.CAUSAL_LM, r=8, lora_alpha=16, target_modules=["q_proj", "v_proj"])
    model = get_peft_model(model, lora, revision=REVISION)
    dev_before = development_loss(model, tokenizer, development, device)
    optimizer = torch.optim.AdamW([p for p in model.parameters() if p.requires_grad], lr=LEARNING_RATE)
    started = time.perf_counter()
    model.train()
    for epoch in range(EPOCHS):
        rng.shuffle(train)
        losses = []
        for start in range(0, len(train), BATCH):
            batch = batch_inputs(train[start:start + BATCH], tokenizer.pad_token_id, device)
            optimizer.zero_grad(set_to_none=True)
            loss = model(**batch, use_cache=False).loss
            loss.backward()
            optimizer.step()
            losses.append(loss.item())
        print(f"Epoch {epoch + 1}/{EPOCHS}, mean training loss {sum(losses) / len(losses):.4f}", flush=True)
    training_seconds = round(time.perf_counter() - started, 1)
    dev_after = development_loss(model, tokenizer, development, device)
    model.save_pretrained(args.output / "adapter")
    tuned = predict(model, tokenizer, messages, device)

    run = {
        "model": MODEL, "revision": REVISION, "seed": SEED, "device": args.device,
        "python": platform.python_version(), "torch": torch.__version__,
        "transformers": transformers.__version__, "peft": peft.__version__,
        "trainingExamples": len(train), "developmentExamples": len(development),
        "epochs": EPOCHS, "batchSize": BATCH, "learningRate": LEARNING_RATE,
        "maxNewTokens": MAX_NEW_TOKENS, "trainingSeconds": training_seconds,
        "developmentLoss": [round(dev_before, 4), round(dev_after, 4)],
        "predictions": [dict(id=case["id"], baseline=before, tuned=after)
                        for case, before, after in zip(data["test"], baseline, tuned, strict=True)],
    }
    if device.type == "cuda":
        run["peakCudaBytes"] = torch.cuda.max_memory_allocated(device)
    (args.output / "results.json").write_text(json.dumps(run, ensure_ascii=False, indent=2) + "\n")
    print(f"Wrote {args.output / 'results.json'} and LoRA adapter", flush=True)


if __name__ == "__main__":
    main()
