"""Generate a four-second synthetic audio fixture, no external recordings."""
from pathlib import Path
import subprocess

import imageio_ffmpeg
import numpy as np
import soundfile as sf


def main():
    folder = Path(__file__).resolve().parent / "inputs"
    folder.mkdir(exist_ok=True)
    wav = folder / "synthetic.wav"
    mp3 = wav.with_suffix(".mp3")
    if wav.exists() or mp3.exists():
        raise SystemExit("Sample already exists. Existing files preserved.")
    rate = 48000
    t = np.arange(4 * rate) / rate
    beat = t % 0.5
    phase = 2 * np.pi * beat
    lead = np.sin(phase * np.array([440, 523, 659, 587, 440, 392, 330, 440])[(t*2).astype(int)])
    bass = np.sin(phase * 110)
    kick = np.sin(phase * 60) * np.exp(-beat * 18)
    noise = np.random.default_rng(42).normal(size=len(t)) * np.exp(-(t % 0.25) * 90)
    mix = 0.22 * bass + 0.3 * kick + 0.08 * noise
    sf.write(wav, np.column_stack([mix + 0.2 * lead, mix + 0.1 * lead]), rate)
    subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-v", "error", "-n",
                    "-i", str(wav), "-b:a", "192k", str(mp3)], check=True)


if __name__ == "__main__":
    main()
