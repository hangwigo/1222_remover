"""Loopback-only player for completed separation runs."""
import json
import shutil
import webbrowser
from contextlib import ExitStack
from tempfile import TemporaryFile
from urllib.parse import parse_qs
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parent
STEMS = ("vocals", "drums", "bass", "guitar", "piano", "other")
PORT = 7860
PAGES_ORIGIN = "https://hangwigo.github.io"
LOCAL_HOSTS = (f"localhost:{PORT}", f"127.0.0.1:{PORT}")


def waveform(path):
    with sf.SoundFile(path) as source:
        width = max(1, source.frames // 2400)
        peaks = []
        for block in source.blocks(blocksize=width * 100, dtype="float32", always_2d=True):
            samples = np.abs(block).max(axis=1)
            peaks.extend(np.maximum.reduceat(samples, np.arange(0, len(samples), width)))
        return np.round(peaks, 5).tolist()


def library():
    runs = []
    for report in sorted((ROOT / "outputs").glob("*/*/report.json"),
                         key=lambda path: path.stat().st_mtime, reverse=True):
        folder = report.parent
        if not all((folder / (stem + ".wav")).is_file() for stem in STEMS):
            continue
        info = sf.info(folder / "vocals.wav")
        name = folder.parent.stem.removesuffix(" (Official Visualiser)")
        artist, _, title = name.rpartition(" - ")
        runs.append((folder, dict(title=title, artist=artist, run=folder.name,
                                  duration=info.duration, rate=info.samplerate)))
    return runs


EQ_BANDS = (32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000)


def equalizer_sections(gains, rate):
    # Web Audio peaking biquads, in SciPy second-order section order.
    sections = []
    for frequency, gain in zip(EQ_BANDS, gains, strict=True):
        if gain == 0:
            continue
        omega = 2 * np.pi * frequency / rate
        amplitude = 10 ** (gain / 40)
        alpha = np.sin(omega) / (2 * 1.4)
        middle = -2 * np.cos(omega)
        section = [1 + alpha * amplitude, middle, 1 - alpha * amplitude,
                   1 + alpha / amplitude, middle, 1 - alpha / amplitude]
        sections.append(np.array(section) / section[3])
    return np.array(sections)


def write_mix(folder, levels, output, eq=None):
    with ExitStack() as stack:
        sources = []
        for stem, level in zip(STEMS, levels, strict=True):
            if level:
                source = stack.enter_context(sf.SoundFile(folder / f"{stem}.wav"))
                sources.append((source, level / 10000))
        first = sources[0][0]
        if eq and any(eq):
            from scipy.signal import sosfilt
            sections = equalizer_sections(eq, first.samplerate)
            state = np.zeros((len(sections), 2, first.channels))
        if any((s.frames, s.channels, s.samplerate) !=
               (first.frames, first.channels, first.samplerate) for s, _ in sources):
            raise ValueError("Mismatched track formats")
        with sf.SoundFile(output, "w", first.samplerate, first.channels,
                          format="WAV", subtype="FLOAT") as destination:
            for start in range(0, first.frames, 65536):
                count = min(65536, first.frames - start)
                mix = np.zeros((count, first.channels), dtype=np.float64)
                for source, gain in sources:
                    mix += source.read(count, always_2d=True) * gain
                if eq and any(eq):
                    mix, state = sosfilt(sections, mix, axis=0, zi=state)
                destination.write(mix.astype("float32"))


class Handler(BaseHTTPRequestHandler):
    def allowed(self):
        host = self.headers.get("Host")
        origin = self.headers.get("Origin")
        return host in LOCAL_HOSTS and origin in (None, f"http://{host}", PAGES_ORIGIN)

    def end_headers(self):
        if self.allowed() and self.headers.get("Origin") == PAGES_ORIGIN:
            self.send_header("Access-Control-Allow-Origin", PAGES_ORIGIN)
            self.send_header("Vary", "Origin")
            if self.command == "OPTIONS":
                self.send_header("Access-Control-Allow-Methods", "GET")
                self.send_header("Access-Control-Allow-Private-Network", "true")
        super().end_headers()

    def do_OPTIONS(self):
        if not self.allowed() or self.headers.get("Access-Control-Request-Method") != "GET":
            return self.send_error(403)
        self.send_response(204)
        self.end_headers()

    def do_GET(self):
        if not self.allowed():
            return self.send_error(403)
        self.send_file_or_data()

    def send_file_or_data(self):
        route, _, query = self.path.partition("?")
        if route in mixes:
            try:
                params = parse_qs(query, max_num_fields=2, keep_blank_values=True)
                values = params["levels"][0].split(",")
                eq = None
                if "eq" in params:
                    eq = [int(value) for value in params["eq"][0].split(",")]
                    if len(eq) != len(EQ_BANDS) or any(abs(v) > 12 for v in eq):
                        raise ValueError
                levels = [int(v) for v in values]
                if (len(levels) != len(STEMS) or not any(levels)
                        or any(v < 0 or v > 10000 for v in levels)):
                    raise ValueError
            except (KeyError, ValueError):
                return self.send_error(400, "Invalid mix levels")
            with TemporaryFile(dir=ROOT / "outputs") as output:
                write_mix(mixes[route], levels, output, eq)
                size = output.seek(0, 2)
                output.seek(0)
                self.headers_for("audio/wav", size)
                shutil.copyfileobj(output, self.wfile)
            return
        if self.path == "/library":
            return self.data([meta for _, meta in runs])
        if route in ("/", "/style.css", "/player.js", "/equalizer.js"):
            name = "index.html" if route == "/" else route[1:]
            mime = {"html": "text/html", "css": "text/css", "js": "text/javascript"}
            return self.data((ROOT / "web" / name).read_bytes(), mime[name.split(".")[-1]])
        if self.path in audio:
            path = audio[self.path]
            self.headers_for("audio/wav", path.stat().st_size)
            with path.open("rb") as source:
                shutil.copyfileobj(source, self.wfile)
            return
        if self.path in waves:
            index = waves[self.path]
            folder = runs[index][0]
            return self.data([waveform(folder / (stem + ".wav")) for stem in STEMS])
        self.send_error(404)

    def headers_for(self, mime, size):
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(size))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.end_headers()

    def data(self, body, mime="application/json"):
        if not isinstance(body, bytes):
            body = json.dumps(body).encode()
        self.headers_for(mime, len(body))
        self.wfile.write(body)


if __name__ == "__main__":
    runs = library()
    audio = {f"/{i}/{stem}.wav": folder / (stem + ".wav")
             for i, (folder, _) in enumerate(runs) for stem in STEMS}
    waves = {f"/{i}/waves": i for i in range(len(runs))}
    mixes = {f"/{i}/mix.wav": folder for i, (folder, _) in enumerate(runs)}
    with ThreadingHTTPServer(("127.0.0.1", PORT), Handler) as server:
        url = f"http://127.0.0.1:{PORT}/"
        print(url, flush=True)
        import sys
        if "--no-browser" not in sys.argv:
            webbrowser.open(url)
        server.serve_forever()
