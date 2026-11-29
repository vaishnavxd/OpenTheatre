"""Speech to text for the assistant, on this laptop (faster-whisper, offline once the model is downloaded).

  POST /transcribe   body: 16 kHz mono 16-bit PCM  ->  {"text": "...", "ms": 812}
  GET  /health       200 once the model is loaded

Run by the app on first use; or by hand: python scripts/stt/server.py [port]
"""
import json
import os
import re
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

sys.modules.setdefault("torch", None)  # not needed to run Whisper; a broken torch install would crash the import
# NVIDIA GPU: pip's nvidia-cublas-cu12 / nvidia-cudnn-cu12 put their DLLs here; Windows must be told where.
for sub in ("cublas", "cudnn"):
    for base in sys.path:
        d = os.path.join(base, "nvidia", sub, "bin")
        if os.path.isdir(d):
            os.add_dll_directory(d)
            os.environ["PATH"] = d + os.pathsep + os.environ["PATH"]
import numpy as np  # noqa: E402
from faster_whisper import WhisperModel  # noqa: E402

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8767
MODEL = os.environ.get("STT_MODEL", "base.en")
# Words Whisper should expect: the assistant's name and theatre vocabulary.
PROMPT = "Tara, tourniquet, tranexamic acid, TXA, vancomycin, clindamycin, cefazolin, fentanyl, bupivacaine, femoral, tibial, patella, insert, implant, incision, allergy, time out, sign out."

def load():
    """The GPU when it works (about 5x faster), the CPU otherwise. STT_DEVICE=cpu forces the CPU."""
    if os.environ.get("STT_DEVICE", "auto") != "cpu":
        try:
            m = WhisperModel(MODEL, device="cuda", compute_type="float16")
            list(m.transcribe(np.zeros(16000, dtype=np.float32), language="en", vad_filter=True, initial_prompt=PROMPT)[0])  # runs it once: fails here if a GPU library is missing, and the first real sentence is not slow
            return m, "cuda"
        except Exception as e:
            print(f"GPU not used ({str(e)[:120]}), using the CPU", flush=True)
    return WhisperModel(MODEL, device="cpu", compute_type="int8"), "cpu"


model, DEVICE = load()
lock = threading.Lock()


def transcribe(pcm: bytes) -> str:
    audio = np.frombuffer(pcm, dtype=np.int16).astype(np.float32) / 32768.0
    with lock:
        segs, _ = model.transcribe(audio, language="en", beam_size=1, vad_filter=True, initial_prompt=PROMPT,
                                   condition_on_previous_text=False)
        text = " ".join(s.text.strip() for s in segs if s.no_speech_prob < 0.6).strip()
    # what Whisper tends to "hear" in noise
    return "" if re.fullmatch(r"(?i)\W*(thank you|thanks for watching|you|bye|okay)?\W*", text) else text


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def _send(self, code, obj):
        body = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path.startswith("/health"):
            return self._send(200, {"ok": True, "model": MODEL, "device": DEVICE})
        self.send_error(404)

    def do_POST(self):
        if not self.path.startswith("/transcribe"):
            return self.send_error(404)
        try:
            n = int(self.headers.get("Content-Length", 0))
            if n < 3200 or n > 16000 * 2 * 30:  # 0.1 s to 30 s of audio
                return self._send(400, {"error": "audio must be 0.1 to 30 seconds"})
            t = time.time()
            text = transcribe(self.rfile.read(n))
            self._send(200, {"text": text, "ms": int((time.time() - t) * 1000)})
        except Exception as e:
            self._send(500, {"error": str(e)[:200]})


if __name__ == "__main__":
    print(f"stt server ({MODEL}, {DEVICE}) on 127.0.0.1:{PORT}", flush=True)
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
