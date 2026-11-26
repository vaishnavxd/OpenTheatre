"""OT camera analysis demo with OpenCV.

Reads a video file in a loop (a stand-in for a live theatre camera) and serves it on 127.0.0.1 as:
  GET /stream  MJPEG with OpenCV overlays (motion regions, activity level, activity history)
  GET /stats   JSON: activity %, number of moving regions, frame position, history
  GET /health

What it does: background subtraction (MOG2) finds what is moving in the field, contours give the regions,
and the share of moving pixels is the "activity" level. It does NOT recognise instruments or procedure steps.
A live camera would replace cv2.VideoCapture(path) with cv2.VideoCapture(0) or an RTSP url.
"""
import json
import sys
import threading
import time
from collections import deque
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import cv2

VIDEO = sys.argv[1] if len(sys.argv) > 1 else "data/camera/demo.ogv"
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8765
ACCENT = (255, 132, 10)  # BGR of the app's blue (#0a84ff)

cond = threading.Condition()
latest = {"jpeg": None, "seq": 0}
stats = {"activity": 0.0, "regions": 0, "frame": 0, "frames": 0, "fps": 0.0, "width": 0, "height": 0, "history": [], "source": VIDEO}


def producer():
    cap = cv2.VideoCapture(VIDEO)
    if not cap.isOpened():
        print(f"cannot open {VIDEO}", file=sys.stderr, flush=True)
        sys.exit(2)
    fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    new_bg = lambda: cv2.createBackgroundSubtractorMOG2(history=150, varThreshold=40, detectShadows=False)
    bg = new_bg()
    history = deque(maxlen=90)
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    n = 0
    while True:
        t0 = time.time()
        ok, frame = cap.read()
        if not ok:  # loop the clip
            cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
            bg = new_bg()
            n = 0
            continue
        h, w = frame.shape[:2]
        blur = cv2.GaussianBlur(frame, (7, 7), 0)
        mask = bg.apply(blur)
        mask = cv2.threshold(mask, 200, 255, cv2.THRESH_BINARY)[1]
        mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, kernel)
        mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, kernel, iterations=2)
        contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        boxes = [cv2.boundingRect(c) for c in contours if cv2.contourArea(c) > 0.004 * w * h]
        activity = round(100.0 * cv2.countNonZero(mask) / mask.size, 1)
        history.append(activity)

        view = frame.copy()
        for x, y, bw, bh in boxes:
            cv2.rectangle(view, (x, y), (x + bw, y + bh), ACCENT, 2)
        cv2.rectangle(view, (0, 0), (w, 34), (0, 0, 0), -1)
        cv2.putText(view, f"DEMO VIDEO  |  OpenCV motion analysis  |  activity {activity:4.1f}%  |  {len(boxes)} regions", (10, 23), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (245, 245, 247), 1, cv2.LINE_AA)
        # activity history strip along the bottom
        base, top = h - 8, h - 70
        cv2.rectangle(view, (0, top - 8), (w, h), (0, 0, 0), -1)
        pts = [(int(i * (w - 20) / max(history.maxlen - 1, 1)) + 10, int(base - min(v, 40) / 40 * (base - top))) for i, v in enumerate(history)]
        if len(pts) > 1:
            cv2.polylines(view, [__import__("numpy").array(pts, dtype="int32")], False, ACCENT, 2, cv2.LINE_AA)
        cv2.putText(view, "activity (last 3 s)", (10, top - 14 + 2), cv2.FONT_HERSHEY_SIMPLEX, 0.4, (160, 160, 166), 1, cv2.LINE_AA)

        ok, buf = cv2.imencode(".jpg", view, [cv2.IMWRITE_JPEG_QUALITY, 82])
        n += 1
        with cond:
            latest["jpeg"] = buf.tobytes()
            latest["seq"] += 1
            stats.update(activity=activity, regions=len(boxes), frame=n, frames=total, fps=round(fps, 1), width=w, height=h, history=list(history))
            cond.notify_all()
        time.sleep(max(0.0, 1.0 / fps - (time.time() - t0)))


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):  # quiet
        pass

    def do_GET(self):
        if self.path.startswith("/health"):
            return self._json({"ok": True, "ready": latest["jpeg"] is not None})
        if self.path.startswith("/stats"):
            with cond:
                return self._json(dict(stats))
        if self.path.startswith("/stream"):
            self.send_response(200)
            self.send_header("Content-Type", "multipart/x-mixed-replace; boundary=frame")
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            seen = 0
            try:
                while True:
                    with cond:
                        cond.wait_for(lambda: latest["seq"] != seen, timeout=5)
                        seen, jpeg = latest["seq"], latest["jpeg"]
                    if jpeg is None:
                        continue
                    self.wfile.write(b"--frame\r\nContent-Type: image/jpeg\r\nContent-Length: " + str(len(jpeg)).encode() + b"\r\n\r\n" + jpeg + b"\r\n")
            except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
                return
        self.send_error(404)

    def _json(self, obj):
        body = json.dumps(obj).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    threading.Thread(target=producer, daemon=True).start()
    print(f"camera server on 127.0.0.1:{PORT} reading {VIDEO}", flush=True)
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
