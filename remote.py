"""Start an email-restricted Cloudflare Quick Tunnel for this machine."""
import re
import subprocess
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
CACHE = ROOT / ".cache"
HOST = CACHE / "remote-host.txt"
URL = "http://127.0.0.1:7860"


def main():
    CACHE.mkdir(exist_ok=True)
    config = CACHE / "owner-email.txt"
    email = config.read_text(encoding="utf-8-sig").strip() if config.exists() else input("Owner email: ").strip()
    if not re.fullmatch(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-zA-Z]{2,}", email):
        raise SystemExit("Enter one email address.")
    try:
        with urllib.request.urlopen(URL + "/library", timeout=5) as response:
            if response.headers.get_content_type() != "application/json":
                raise SystemExit("Check the LayerTune server.")
    except OSError:
        raise SystemExit("Start studio.cmd first.")
    exe = ROOT / ".tools" / "cloudflared.exe"
    command = [str(exe), "tunnel", "--url", URL, "--allowed-mail", email]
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
                    print(line.replace(email, "[owner]"), flush=True)
        finally:
            process.terminate()
            if host and HOST.exists() and HOST.read_text().strip() == host:
                HOST.unlink()
    if not host:
        raise SystemExit("Tunnel failed. Check cloudflared and network access.")


if __name__ == "__main__":
    main()
