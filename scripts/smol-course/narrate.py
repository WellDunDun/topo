# /// script
# requires-python = ">=3.12,<3.13"
# dependencies = [
#   "kokoro==0.9.4",
#   "soundfile==0.13.1",
#   "en-core-web-sm @ https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/en_core_web_sm-3.8.0-py3-none-any.whl",
# ]
# ///

"""Render narration and capture Kokoro's word timestamps."""

import json
import os
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
import soundfile as sf
import torch
from kokoro import KPipeline

SAMPLE_RATE = 24000
PAUSE = np.zeros(int(SAMPLE_RATE * 0.12), dtype=np.float32)


def initialize():
    global pipeline
    torch.set_num_threads(2)
    pipeline = KPipeline(lang_code="a", repo_id="hexgrad/Kokoro-82M")
    pipeline.load_voice("af_heart")


def render(job):
    audio_path = Path(job["audioPath"])
    alignment_path = Path(job["alignmentPath"])
    if audio_path.is_file() and alignment_path.is_file():
        return False

    samples = []
    position = 0
    spans = []
    for phrase in job["phrases"]:
        words = []
        start = position / SAMPLE_RATE
        if not phrase:
            spans.append({"start": start, "end": start, "words": words})
            continue
        for result in pipeline(phrase, voice="af_heart"):
            if result.audio is None:
                continue
            offset = position / SAMPLE_RATE
            text_parts = []
            word_start = None
            word_end = None
            for token in result.tokens or []:
                text_parts.append(token.text)
                if token.start_ts is not None and word_start is None:
                    word_start = token.start_ts
                if token.end_ts is not None:
                    word_end = token.end_ts
                if token.whitespace:
                    if word_start is not None and word_end is not None:
                        words.append({"word": "".join(text_parts), "start": offset + word_start, "end": offset + word_end})
                    text_parts, word_start, word_end = [], None, None
            if text_parts and word_start is not None and word_end is not None:
                words.append({"word": "".join(text_parts), "start": offset + word_start, "end": offset + word_end})
            waveform = result.audio.numpy()
            samples.append(waveform)
            position += len(waveform)
        spans.append({"start": start, "end": position / SAMPLE_RATE, "words": words})
        samples.append(PAUSE)
        position += len(PAUSE)

    if not any(span["end"] > span["start"] for span in spans):
        raise RuntimeError(f"No spoken audio for {job['id']}")

    audio_path.parent.mkdir(parents=True, exist_ok=True)
    wav = audio_path.with_suffix(".wav")
    partial = audio_path.with_suffix(".partial.webm")
    sf.write(wav, np.concatenate(samples), SAMPLE_RATE)
    subprocess.run([
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(wav), "-map_metadata", "-1",
        "-ac", "1", "-ar", "48000", "-c:a", "libopus", "-b:a", "40k", "-cues_to_front", "1", str(partial),
    ], check=True)
    wav.unlink()
    partial.replace(audio_path)
    alignment_path.write_text(json.dumps(spans))
    return True


def main():
    jobs = json.loads(Path(sys.argv[1]).read_text())
    workers = min(4, os.cpu_count() or 1)
    with ProcessPoolExecutor(max_workers=workers, initializer=initialize) as pool:
        for index, _ in enumerate(pool.map(render, jobs), 1):
            if index % 10 == 0 or index == len(jobs):
                print(f"Narration ready for {index}/{len(jobs)} sections", flush=True)


if __name__ == "__main__":
    main()
