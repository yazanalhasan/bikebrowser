#!/usr/bin/env python
"""Card #402: synthesise the draft clips in a local-name plan with MMS-TTS.

Spec: docs/audio/local-name-audio.md. Drafts are for native-speaker review only
(nativeCheck stays 'pending'); the models are CC-BY-NC 4.0 and nothing made here
may be committed or shipped.

    python scripts/audio/local_name_tts.py --plan plan.json --out <folder outside the repo>
"""
import argparse
import json
import subprocess
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--plan", required=True, type=Path)
    ap.add_argument("--out", required=True, type=Path)
    ap.add_argument("--allow-download", action="store_true", help="fetch models not yet cached")
    args = ap.parse_args()

    out = args.out.resolve()
    if out == REPO or REPO in out.parents:
        sys.exit("draft voice audio must not be written inside the repository")
    out.mkdir(parents=True, exist_ok=True)

    import numpy as np
    import torch
    from transformers import AutoTokenizer, VitsModel

    clips = json.loads(args.plan.read_text(encoding="utf-8"))["clips"]
    loaded = {}
    for clip in clips:
        if clip["status"] != "ready":
            continue
        name = clip["model"]
        if name not in loaded:
            kw = {"local_files_only": not args.allow_download}
            loaded[name] = (AutoTokenizer.from_pretrained(name, **kw),
                            VitsModel.from_pretrained(name, **kw).eval())
        tok, model = loaded[name]
        if getattr(tok, "is_uroman", False):
            clip.update(status="blocked", reason="model needs uroman romanisation, not wired yet")
            continue
        # The tokenizer drops characters it does not know without saying so.
        # Record them: a dropped apostrophe is a lost glottalised consonant.
        vocab = set(tok.get_vocab())
        clip["droppedCharacters"] = sorted({
            c for c in clip["text"] if c not in vocab and c.lower() not in vocab})
        torch.manual_seed(402)
        model.speaking_rate = clip["rate"]
        with torch.no_grad():
            wave = model(**tok(clip["text"], return_tensors="pt")).waveform[0]
        pcm = np.asarray(wave.numpy(), dtype=np.float32)
        target = out / clip["file"]
        rate = str(model.config.sampling_rate)
        subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", rate, "-ac", "1", "-i", "-",
             "-af", "loudnorm=I=-16:TP=-1", "-ar", "44100", "-c:a", "libvorbis", str(target)],
            input=pcm.tobytes(), check=True)
        clip.update(status="made", seconds=round(len(pcm) / int(rate), 2))
        print(f"{clip['file']}: {clip['seconds']}s, dropped {clip['droppedCharacters']}")

    (out / "manifest.json").write_text(
        json.dumps({"clips": clips}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
