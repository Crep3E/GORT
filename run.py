import json
import os
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

os.chdir("GORT") # Change working directory to actually be able to load stuff

AUDIO_DIR = Path("assets/audio")
PRESETS_DIR = Path("assets/presets")
AUDIO_EXTS = {".mp3", ".wav", ".ogg", ".m4a"}



port = 8000 # If things arent running properly change this




class Handler(SimpleHTTPRequestHandler): #handles saving and loading
    def do_GET(self):
        path = urlparse(self.path).path

        if path == "/audio-list":
            files = sorted(
                f.name for f in AUDIO_DIR.iterdir()
                if f.is_file() and f.suffix.lower() in AUDIO_EXTS
            ) if AUDIO_DIR.exists() else []
            self._json(200, files)
            return

        if path == "/presets-list":
            presets = []
            if PRESETS_DIR.exists():
                for f in sorted(PRESETS_DIR.glob("*.json")):
                    presets.append({"file": f.name, "data": json.loads(f.read_text(encoding="utf-8"))})
            self._json(200, presets)
            return

        super().do_GET()

    def do_POST(self):
        if urlparse(self.path).path != "/save":
            self.send_error(404)
            return

        raw = self.rfile.read(int(self.headers.get("Content-Length", 0)))
        payload = json.loads(raw.decode("utf-8"))
        data = payload["data"]
        name = payload["name"]

        PRESETS_DIR.mkdir(parents=True, exist_ok=True)
        out = PRESETS_DIR / f"{name}.json"
        out.write_text(json.dumps(data, indent=2), encoding="utf-8")
        self._json(200, {"saved": out.name})

    def _json(self, code, obj):
        body = json.dumps(obj).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


def main(): #starts server and auto opens web browser
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    webbrowser.open(f"http://127.0.0.1:{port}}")
    server.serve_forever()


if __name__ == "__main__":
    main()