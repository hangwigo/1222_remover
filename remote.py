"""Expose only the key-protected LayerTune listener."""
import re
import subprocess
import urllib.request
import urllib.error
from pathlib import Path

ROOT = Path(__file__).resolve().parent
CACHE = ROOT / ".cache"
HOST = CACHE / "remote-host.txt"
URL = "http://127.0.0.1:7861"


def main():
    CACHE.mkdir(exist_ok=True)
    if not (ROOT / "secrets" / "layertune-key.txt").is_file():
        raise SystemExit("Start studio.cmd first.")
    try:
        with urllib.request.urlopen(URL + "/library", timeout=5):
            raise SystemExit("Remote listener is not protected.")
    except urllib.error.HTTPError as error:
        if error.code != 403:
            raise SystemExit("Check the LayerTune remote listener.")
    except OSError:
        raise SystemExit("Start studio.cmd first.")
    exe = ROOT / ".tools" / "cloudflared.exe"
    command = [str(exe), "tunnel", "--url", URL]
    host = None
    with subprocess.Popen(command, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                          text=True, encoding="utf-8", errors="replace") as process:
        try:
            for line in process.stdout:
                match = re.search(r"https://([a-z0-9-]+\.trycloudflare\.com)\b", line)
                if match and not host:
                    host = match[1]
                    HOST.write_text(host, encoding="ascii")
                    print("https://" + host, flush=True)
                if " ERR " in line:
                    print(line, flush=True)
        finally:
            process.terminate()
            if host and HOST.exists() and HOST.read_text().strip() == host:
                HOST.unlink()
    if not host:
        raise SystemExit("Tunnel failed. Check cloudflared and network access.")


if __name__ == "__main__":
    main()
