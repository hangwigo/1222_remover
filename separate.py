"""Local HTDemucs 6s smoke test. Run with --help for options."""
import argparse
from datetime import datetime
import json
from pathlib import Path
import subprocess
import time

from demucs.apply import apply_model
from demucs.pretrained import get_model
import imageio_ffmpeg
import numpy as np
import soundfile as sf
import torch

ROOT = Path(__file__).resolve().parent
STEMS = {"vocals", "drums", "bass", "guitar", "piano", "other"}


def decode(path, rate, web_upload=False):
    options = ["-protocol_whitelist", "file", "-f", path.suffix[1:].lower()] if web_upload else []
    raw = subprocess.check_output([
        imageio_ffmpeg.get_ffmpeg_exe(), "-v", "error", "-nostdin",
        *options, "-i", str(path.resolve()), "-vn", "-ac", "2", "-ar", str(rate),
        *(["-t", "601"] if web_upload else []),
        "-f", "f32le", "pipe:1",
    ])
    return torch.from_numpy(np.frombuffer(raw, "<f4").reshape(-1, 2).T.copy())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("--upload-output", type=Path, help=argparse.SUPPRESS)
    parser.add_argument("--device", choices=["auto", "cpu", "cuda"], default="auto")
    parser.add_argument("--segment", type=float, default=5, help="chunk size in seconds")
    args = parser.parse_args()
    if not args.input.is_file() or args.input.suffix.lower() not in {".mp3", ".wav"}:
        parser.error("Provide a WAV or MP3 file")
    start = time.perf_counter()
    device = args.device
    if device == "auto":
        device = "cuda" if torch.cuda.is_available() else "cpu"
    if device == "cuda":
        if not torch.cuda.is_available():
            parser.error("CUDA unavailable")
        torch.cuda.reset_peak_memory_stats()

    torch.hub.set_dir(str(ROOT / ".cache/torch/hub"))
    model = get_model("htdemucs_6s").eval()
    if len(model.sources) != 6 or set(model.sources) != STEMS:
        raise RuntimeError(f"Unexpected stems: {model.sources}")
    if not 1 <= args.segment <= model.max_allowed_segment:
        parser.error(f"Expected segment between 1 and {model.max_allowed_segment} seconds")
    rate = model.samplerate
    mix = decode(args.input, rate, args.upload_output is not None)
    if args.upload_output and mix.shape[1] > 600 * rate:
        parser.error("Upload exceeds ten minutes")
    if mix.shape[1] < 2 or not torch.isfinite(mix).all():
        parser.error("Empty or invalid audio")
    ref = mix.mean(0)
    mean, std = ref.mean(), ref.std()
    if std < 1e-8:
        parser.error("Silent or constant mono reference")
    print(args.input.name, device, rate, mix.shape[1] / rate, "s")
    with torch.inference_mode():
        tracks = apply_model(model, ((mix - mean) / std)[None], device=device,
                             segment=args.segment, shifts=0, split=True)[0] * std + mean
    peak = None
    if device == "cuda":
        torch.cuda.synchronize()
        peak = round(torch.cuda.max_memory_allocated() / 2**20, 2)

    out = args.upload_output or ROOT / "outputs" / args.input.name / datetime.now().strftime("%Y%m%d-%H%M%S-%f")
    out.mkdir(parents=True)
    details = {}
    for name, track in zip(model.sources, tracks, strict=True):
        path = out / f"{name}.wav"
        sf.write(path, track.cpu().numpy().T, rate, subtype="FLOAT")
        audio, hz = sf.read(path, dtype="float32", always_2d=True)
        if hz != rate or audio.shape != (mix.shape[1], 2) or not np.isfinite(audio).all():
            raise RuntimeError(f"Invalid output: {path}")
        details[name] = dict(seconds=len(audio) / hz, hz=hz, channels=2,
                             peak=float(np.abs(audio).max()))
        print(name, details[name])
    report = dict(model="htdemucs_6s", device=device, segment=args.segment,
                  seconds=round(time.perf_counter() - start, 3), peak_mib=peak)
    print(report, out)
    (out / "report.json").write_text(json.dumps(dict(report, tracks=details), indent=2),
                                     encoding="utf-8")


if __name__ == "__main__":
    try:
        main()
    except torch.cuda.OutOfMemoryError:
        raise SystemExit("CUDA out of memory. Try --segment 2 or --device cpu.")
