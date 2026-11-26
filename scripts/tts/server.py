"""Human-like text to speech for the assistant (Microsoft neural voices through the edge-tts package).

  POST /speak   {"text": "...", "voice": "en-IN-NeerjaNeural"}  ->  audio/mpeg
  GET  /health

Needs internet. When it is not reachable the app falls back to the browser's own voice.
Run by the app on first use; or by hand: python scripts/tts/server.py [port]
"""
import asyncio
import json
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import edge_tts

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8766
DEFAULT_VOICE = "en-IN-NeerjaNeural"


async def synth(text: str, voice: str) -> bytes:
    out = bytearray()
    async for chunk in edge_tts.Communicate(text, voice, rate="+0%").stream():
        if chunk["type"] == "audio":
            out += chunk["data"]
    return bytes(out)


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def _send(self, code, body, ctype):
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path.startswith("/health"):
            return self._send(200, json.dumps({"ok": True}).encode(), "application/json")
        self.send_error(404)

    def do_POST(self):
        if not self.path.startswith("/speak"):
            return self.send_error(404)
        try:
            data = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))) or b"{}")
            text = str(data.get("text", "")).strip()[:700]
            if not text:
                return self._send(400, b'{"error":"no text"}', "application/json")
            audio = asyncio.run(synth(text, str(data.get("voice") or DEFAULT_VOICE)))
            if not audio:
                return self._send(502, b'{"error":"no audio"}', "application/json")
            self._send(200, audio, "audio/mpeg")
        except Exception as e:  # network down, bad voice name, ...
            self._send(502, json.dumps({"error": str(e)[:200]}).encode(), "application/json")


if __name__ == "__main__":
    print(f"tts server on 127.0.0.1:{PORT}", flush=True)
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
