# /// script
# requires-python = ">=3.12,<3.13"
# dependencies = [
#   "torch==2.15.0", "torchvision==0.29.2", "transformers==5.24.1",
#   "trl==1.19.0", "peft==0.22.0", "datasets==5.2.0", "pillow==12.1.1",
#   "num2words==0.5.14",
# ]
# ///

"""Train, save, reload, and evaluate a small adapter using current TRL."""

import argparse
import gc
import json
import platform
import time
from pathlib import Path

import torch
from datasets import Dataset
from peft import LoraConfig, PeftModel, TaskType
from transformers import AutoModelForCausalLM, AutoModelForImageTextToText, AutoProcessor, AutoTokenizer, GenerationConfig, set_seed
from trl import DPOConfig, DPOTrainer, SFTConfig, SFTTrainer

HERE = Path(__file__).parent
TEXT_MODEL = "Qwen/Qwen2.5-0.5B-Instruct"
TEXT_REVISION = "7ae557604adf67be50417f59c2c2f167def9a775"
VISION_MODEL = "HuggingFaceTB/SmolVLM2-256M-Video-Instruct"
VISION_REVISION = "9cda5c165b28c68a52e9bb542d2b89f0f6963709"


def messages(instruction, task):
    return [{"role": "system", "content": instruction}, {"role": "user", "content": task}]


def answer(content):
    return [{"role": "assistant", "content": content}]


def ticket_data(preferences):
    source = json.loads((HERE.parent / "evaluation" / "data.json").read_text())
    instruction = source["instruction"]
    labels = ["billing", "access", "delivery", "needs_review"]

    def record(ticket, label):
        prompt = messages(instruction, ticket)
        target = answer(json.dumps({"route": label}))
        if preferences:
            alternatives = [other for other in labels if other != label]
            rejected = answer(json.dumps({"route": alternatives[len(ticket) % len(alternatives)]}))
            return {"prompt": prompt, "chosen": target, "rejected": rejected}
        return {"prompt": prompt, "completion": target}

    train = [record(pattern.format(ticket=ticket), label)
             for ticket, label in source["train"] for pattern in source["trainingPatterns"]]
    test = [dict(id=row["id"], prompt=messages(instruction, row["ticket"]), expected=row["expected"]) for row in source["test"]]
    return train, test


def tool_data():
    source = json.loads((HERE / "tools.json").read_text())
    train = []
    for tool, argument, prefix, templates in source["train"]:
        for index, template in enumerate(templates):
            for offset in range(4):
                value = f"{prefix}-{1100 + 4 * index + offset}"
                call = {"tool": tool, "arguments": {argument: value} if argument else {}}
                train.append({"prompt": messages(source["instruction"], template.format(id=value)),
                              "completion": answer(json.dumps(call))})
    test = [dict(id=row["id"], prompt=messages(source["instruction"], row["prompt"]), expected=row["expected"])
            for row in source["test"]]
    return train, test


def vision_data(chart_dir):
    from PIL import Image, ImageDraw

    def chart(left, right, held_out=False):
        image = Image.new("RGB", (256, 220), "#f8f5ec" if held_out else "white")
        draw = ImageDraw.Draw(image)
        draw.line((30, 188, 226, 188), fill="black", width=2)
        offset = 6 if held_out else 0
        draw.rectangle((48 + offset, 187 - left, 100 + offset, 187), fill="#345bb9")
        draw.rectangle((146 - offset, 187 - right, 198 - offset, 187), fill="#d47526")
        prompt = [{"role": "user", "content": [
            {"type": "image"}, {"type": "text", "text": "Which bar is taller? Answer blue or orange only."},
        ]}]
        expected = "blue" if left > right else "orange"
        return image, prompt, expected

    train = []
    for left in range(40, 153, 28):
        for right in range(51, 170, 29):
            image, prompt, label = chart(left, right)
            train.append({"image": image, "prompt": prompt, "completion": answer(label)})
    test = []
    chart_dir.mkdir()
    for index, (left, right) in enumerate([(67, 106), (137, 72), (85, 141), (169, 148), (117, 91), (61, 80), (106, 107), (138, 137)], 1):
        image, prompt, label = chart(left, right, held_out=True)
        prompt[0]["content"][0]["image"] = image
        chart_id = f"chart-{index:02d}"
        image.save(chart_dir / f"{chart_id}.png")
        test.append(dict(id=chart_id, prompt=prompt, expected=label))
    return train, test


@torch.inference_mode()
def generate(model, processor, cases, device, vision):
    model.eval()
    tokenizer = processor.tokenizer if vision else processor
    config = GenerationConfig(do_sample=False, max_new_tokens=12 if vision else 48,
                              pad_token_id=tokenizer.pad_token_id, eos_token_id=model.generation_config.eos_token_id)
    results = []
    batch_size = 1 if vision else 4
    padding = {} if vision else {"padding": True}
    for offset in range(0, len(cases), batch_size):
        prompts = [case["prompt"] for case in cases[offset:offset + batch_size]]
        batch = processor.apply_chat_template(prompts, tokenize=True, add_generation_prompt=True,
                                              return_dict=True, return_tensors="pt", **padding).to(device)
        tokens = model.generate(**batch, generation_config=config)
        results.extend(tokenizer.batch_decode(tokens[:, batch.input_ids.shape[1]:], skip_special_tokens=True))
    return results


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("track", choices=["sft", "dpo", "vision", "tools"])
    parser.add_argument("--output", type=Path, required=True, help="New output directory")
    parser.add_argument("--sft-adapter", type=Path, help="Directory named adapter from the SFT run, required for DPO")
    parser.add_argument("--steps", type=int, help="Override the training step count for a smoke test")
    parser.add_argument("--cpu", action="store_true")
    args = parser.parse_args()
    dpo = args.track == "dpo"
    vision = args.track == "vision"
    if dpo != bool(args.sft_adapter):
        parser.error("--sft-adapter is required for DPO only")
    steps = args.steps if args.steps is not None else {"sft": 48, "dpo": 24, "vision": 24, "tools": 56}[args.track]
    if steps < 1:
        parser.error("--steps must be positive")
    args.output.mkdir(parents=True)
    set_seed(42)
    torch.set_num_threads(4)
    name, revision = (VISION_MODEL, VISION_REVISION) if vision else (TEXT_MODEL, TEXT_REVISION)
    model_class = AutoModelForImageTextToText if vision else AutoModelForCausalLM
    if vision:
        rows, cases = vision_data(args.output / "charts")
        processor = AutoProcessor.from_pretrained(name, revision=revision)
        # Each small chart fits in one 512 px tile. Use the same preprocessing for training and scoring.
        processor.image_processor.do_image_splitting = False
        processor.image_processor.do_resize = False
    else:
        rows, cases = tool_data() if args.track == "tools" else ticket_data(dpo)
        processor = AutoTokenizer.from_pretrained(name, revision=revision, padding_side="left")
    common = dict(output_dir=str(args.output / "trainer"), use_cpu=args.cpu, bf16=False, fp16=False,
                  report_to="none", max_steps=steps, per_device_train_batch_size=1 if vision else 4,
                  logging_steps=8, save_strategy="no", optim="adamw_torch", activation_checkpointing=False)
    if dpo:
        config = DPOConfig(**common, max_length=384, beta=0.1, learning_rate=5e-5)
    else:
        config = SFTConfig(**common, max_length=None if vision else 384, completion_only_loss=True, learning_rate=3e-4)
    device = config.device
    model = model_class.from_pretrained(name, revision=revision, dtype=torch.float32).to(device)
    if dpo:
        model = PeftModel.from_pretrained(model, args.sft_adapter, is_trainable=True)
    print(f"{args.track}: {len(rows)} training examples, {len(cases)} held-out, {device}", flush=True)
    baseline = generate(model, processor, cases, device, vision)
    dataset = Dataset.from_list(rows)
    if dpo:
        # TRL copies the supplied SFT adapter to a frozen reference adapter.
        trainer = DPOTrainer(model=model, args=config, train_dataset=dataset, processing_class=processor)
    else:
        lora = LoraConfig(task_type=TaskType.CAUSAL_LM, r=8, lora_alpha=16, target_modules=["q_proj", "v_proj"])
        trainer = SFTTrainer(model=model, args=config, train_dataset=dataset, processing_class=processor, peft_config=lora)
    start = time.perf_counter()
    train = trainer.train()
    seconds = round(time.perf_counter() - start, 1)
    assert train.global_step == steps
    adapter = args.output / "adapter"
    trainer.model.save_pretrained(adapter, selected_adapters=["default"])
    dataloader_loss = train.training_loss
    del trainer, model
    gc.collect()
    if device.type == "mps":
        torch.mps.empty_cache()
    reloaded = PeftModel.from_pretrained(model_class.from_pretrained(name, revision=revision, dtype=torch.float32), adapter).to(device)
    tuned = generate(reloaded, processor, cases, device, vision)
    result = dict(track=args.track, model=name, revision=revision, seed=42, steps=steps,
                  backend=device.type, python=platform.python_version(), seconds=seconds, trainingLoss=dataloader_loss,
                  predictions=[dict(id=case["id"], expected=case["expected"], baseline=before, tuned=after)
                               for case, before, after in zip(cases, baseline, tuned, strict=True)])
    (args.output / "results.json").write_text(json.dumps(result, indent=2) + "\n")
    print(f"Saved adapter, reloaded it, and wrote {len(cases)} paired outputs to {args.output / 'results.json'}", flush=True)


if __name__ == "__main__":
    main()
