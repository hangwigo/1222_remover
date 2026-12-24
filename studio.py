"""Loopback-only player for completed separation runs."""
import json
import re
import secrets
import subprocess
import sys
import threading
import time
from http.cookies import SimpleCookie
from datetime import datetime
import shutil
import webbrowser
from contextlib import ExitStack
from tempfile import TemporaryFile, TemporaryDirectory
from urllib.parse import parse_qs, unquote
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parent
STEMS = ("vocals", "drums", "bass", "guitar", "piano", "other")
PORT = 7860
PAGES_ORIGIN = "https://hangwigo.github.io"
LOCAL_HOSTS = (f"localhost:{PORT}", f"127.0.0.1:{PORT}")
REMOTE_HOST = ROOT / ".cache" / "remote-host.txt"
REMOTE_PORT = 7861
KEY_FILE = ROOT / "secrets" / "layertune-key.txt"
SESSION_COOKIE = "__Host-layertune"
SESSION_SECONDS = 12 * 3600
sessions = {}
session_lock = threading.Lock()
login_failures = []
LOGIN_WINDOW = 300
KEY_FORMAT = re.compile(rb"(?:[0-9]{8}|[A-Za-z0-9_-]{43})")
upload_lock = threading.Lock()
jobs = {}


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
        runs.append((folder, metadata(folder)))
    return runs


def metadata(folder):
    info = sf.info(folder / "vocals.wav")
    name = folder.parent.stem.removesuffix(" (Official Visualiser)")
    artist, _, title = name.rpartition(" - ")
    return dict(title=title, artist=artist, run=folder.name,
                duration=info.duration, rate=info.samplerate)


def register(folder, meta):
    index = len(runs)
    for stem in STEMS:
        audio[f"/{index}/{stem}.wav"] = folder / (stem + ".wav")
    waves[f"/{index}/waves"] = index
    mixes[f"/{index}/mix.wav"] = folder
    runs.append((folder, meta))
    return index


def separate_upload(job, temp, source, name):
    try:
        with temp:
            staged = source.parent / "result"
            subprocess.run([sys.executable, "-I", "-X", "utf8", str(ROOT / "separate.py"),
                            str(source), "--upload-output", str(staged)],
                           check=True, timeout=3600, stdout=subprocess.DEVNULL)
            folder = ROOT / "outputs" / name / datetime.now().strftime("%Y%m%d-%H%M%S-%f")
            folder.parent.mkdir(parents=True, exist_ok=True)
            staged.rename(folder)
            index = register(folder, metadata(folder))
        jobs[job] = dict(state="done", index=index)
    except Exception:
        jobs[job] = dict(state="failed")
    finally:
        upload_lock.release()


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
    @property
    def remote(self):
        return self.server.server_port == REMOTE_PORT

    def allowed(self):
        host = self.headers.get("Host")
        origin = self.headers.get("Origin")
        if not self.remote:
            return host in LOCAL_HOSTS and origin in (None, f"http://{host}", PAGES_ORIGIN)
        return (bool(re.fullmatch(r"[a-z0-9-]+\.trycloudflare\.com", host or ""))
                and REMOTE_HOST.is_file() and host == REMOTE_HOST.read_text().strip()
                and origin in (None, f"https://{host}"))

    def session_id(self):
        cookies = SimpleCookie()
        cookies.load(self.headers.get("Cookie", ""))
        item = cookies.get(SESSION_COOKIE)
        return item.value if item else ""

    def authenticated(self):
        if not self.remote:
            return True
        with session_lock:
            expiry, host = sessions.get(self.session_id(), (0, None))
            return expiry > time.monotonic() and host == self.headers.get("Host")

    def login(self):
        length = self.headers.get("Content-Length")
        if length not in ("8", "43"):
            return self.send_error(401)
        self.connection.settimeout(10)
        supplied = self.rfile.read(int(length))
        expected = KEY_FILE.read_bytes().strip()
        if not KEY_FORMAT.fullmatch(expected):
            return self.send_error(503)
        # One owner, so enforce the limit across all remote addresses.
        with session_lock:
            now = time.monotonic()
            login_failures[:] = [t for t in login_failures if now - t < LOGIN_WINDOW]
            if len(login_failures) >= 5:
                error = 429
            elif not secrets.compare_digest(supplied, expected):
                login_failures.append(now)
                error = 401
            else:
                error = None
                login_failures.clear()
                token = secrets.token_urlsafe(32)
                for sid in [sid for sid, (expiry, _) in sessions.items() if expiry <= now]:
                    del sessions[sid]
                sessions.pop(self.session_id(), None)
                sessions[token] = (now + SESSION_SECONDS, self.headers["Host"])
        if error:
            return self.send_error(error)
        self.set_session(token, SESSION_SECONDS)

    def set_session(self, token, age):
        self.send_response(204)
        self.send_header("Set-Cookie", f"{SESSION_COOKIE}={token}; Path=/; Max-Age={age}; "
                         "Secure; HttpOnly; SameSite=Strict")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()

    def end_headers(self):
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "no-referrer")
        if self.remote:
            self.send_header("Cache-Control", "private, no-store")
        if self.allowed() and self.headers.get("Origin") == PAGES_ORIGIN:
            self.send_header("Access-Control-Allow-Origin", PAGES_ORIGIN)
            self.send_header("Vary", "Origin")
            if self.command == "OPTIONS":
                self.send_header("Access-Control-Allow-Methods", "GET, POST")
                self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Filename")
                self.send_header("Access-Control-Allow-Private-Network", "true")
        super().end_headers()

    def do_OPTIONS(self):
        if not self.allowed() or self.headers.get("Access-Control-Request-Method") not in ("GET", "POST"):
            return self.send_error(403)
        self.send_response(204)
        self.end_headers()

    def do_POST(self):
        if not self.allowed() or not self.headers.get("Origin"):
            return self.send_error(403)
        if self.remote and self.path == "/login":
            return self.login()
        if self.remote and self.path == "/logout":
            with session_lock:
                sessions.pop(self.session_id(), None)
            return self.set_session("", 0)
        if not self.authenticated():
            return self.send_error(401)
        if self.path != "/upload":
            return self.send_error(404)
        name = unquote(self.headers.get("X-Filename", ""))
        ext = Path(name).suffix.lower()
        if (ext not in (".wav", ".mp3") or not re.fullmatch(r'[^<>:"/\\|?*\x00-\x1f]{1,100}', name)
                or Path(name).is_reserved()):
            return self.send_error(400)
        length = self.headers.get("Content-Length", "")
        if not re.fullmatch("[0-9]{1,9}", length) or not 0 < int(length) <= 90000000:
            return self.send_error(413)
        if not upload_lock.acquire(blocking=False):
            return self.send_error(409)
        temp = None
        started = False
        try:
            cache = ROOT / ".cache"
            cache.mkdir(exist_ok=True)
            temp = TemporaryDirectory(dir=cache)
            source = Path(temp.name) / ("source" + ext)
            self.connection.settimeout(90)
            remaining = int(length)
            with source.open("wb") as out:
                while remaining:
                    block = self.rfile.read(min(remaining, 1024 * 1024))
                    if not block:
                        return self.send_error(400)
                    out.write(block)
                    remaining -= len(block)
            try:
                info = sf.info(source)
            except sf.LibsndfileError:
                return self.send_error(422)
            if (info.format not in {".mp3": ("MP3",), ".wav": ("WAV","WAVEX")}[ext]
                    or not 0 < info.duration <= 600):
                return self.send_error(422)
            job = secrets.token_hex(16)
            if len(jobs) >= 50:
                jobs.pop(next(iter(jobs)))
            jobs[job] = dict(state="running")
            threading.Thread(target=separate_upload, args=(job,temp,source,name), daemon=True).start()
            started = True
            self.data(dict(job=job))
        finally:
            if not started:
                upload_lock.release()
                if temp:
                    temp.cleanup()

    def do_GET(self):
        if not self.allowed():
            return self.send_error(403)
        route = self.path.partition("?")[0]
        if route not in ("/", "/style.css", "/player.js", "/equalizer.js") and not self.authenticated():
            return self.send_error(401)
        self.send_file_or_data()

    def send_file_or_data(self):
        route, _, query = self.path.partition("?")
        if route.startswith("/jobs/"):
            return self.data(jobs.get(route[6:], dict(state="failed")))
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
    runs, audio, waves, mixes = [], {}, {}, {}
    for folder, meta in library():
        register(folder, meta)
    KEY_FILE.parent.mkdir(exist_ok=True)
    if not KEY_FILE.exists():
        with KEY_FILE.open("x", encoding="ascii") as key:
            key.write(secrets.token_urlsafe(32))
    if not KEY_FORMAT.fullmatch(KEY_FILE.read_bytes().strip()):
        raise SystemExit("Invalid LayerTune key file")
    with ThreadingHTTPServer(("127.0.0.1", PORT), Handler) as server, \
            ThreadingHTTPServer(("127.0.0.1", REMOTE_PORT), Handler) as remote_server:
        threading.Thread(target=remote_server.serve_forever, daemon=True).start()
        url = f"http://127.0.0.1:{PORT}/"
        print(url, flush=True)
        if "--no-browser" not in sys.argv:
            webbrowser.open(url)
        server.serve_forever()
