"""The two theatre cameras, analysed with OpenCV. Served on 127.0.0.1:

Camera 1, surgical field: reads a video file in a loop (a stand-in for a live camera over the table).
  GET /stream       MJPEG with OpenCV overlays (motion regions, activity level, activity history)
  GET /stats        JSON: activity %, number of moving regions, frame position, history
Camera 2, instrument tray: finds every instrument by the ArUco marker on it (a stand-in for the 2D code laser-etched
on real instruments). Each marker number is the instrument's unique ID. For the prototype the tray is rendered by
tray_scene.py: gloved hands pick instruments up and put them back on a 2-minute script; detection runs on those
frames exactly as it would on a camera. TRAY_SOURCE=0 reads a real webcam instead (print DICT_4X4_50 markers 1 to 8 and stick them on tools).
  GET /tray/stream  MJPEG with a box and ID on each instrument found
  GET /tray/stats   JSON: {"visible": [1, 2, ...], "layout": {"1": [x, y], ...}, "frame": n, "source": "scene" | "0"}
  GET /health

What it does: background subtraction (MOG2) finds what is moving in the field, contours give the regions,
and the share of moving pixels is the "activity" level. It does NOT recognise instruments or procedure steps.
A live camera would replace cv2.VideoCapture(path) with cv2.VideoCapture(0) or an RTSP url.
"""
import json
import os
import sys
import threading
import time
from collections import deque
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import cv2
import numpy as np

VIDEO = sys.argv[1] if len(sys.argv) > 1 else "data/camera/demo.ogv"
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8765
ACCENT = (255, 132, 10)  # BGR of the app's blue (#0a84ff)

cond = threading.Condition()
latest = {"jpeg": None, "seq": 0}
tray = {"jpeg": None, "seq": 0}
tray_stats = {"visible": [], "frame": 0, "source": "scene"}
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
        cv2.putText(view, f"CAM 1  SURGICAL FIELD  |  activity {activity:4.1f}%  |  {len(boxes)} moving regions", (10, 23), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (245, 245, 247), 1, cv2.LINE_AA)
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


# ---------- camera 2: instrument tray ----------
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tray_scene  # noqa: E402
# the standard set-up: each instrument's tag centre in its own slot, left to right in order of use (scene only)
SLOTS = {i: [tray_scene.COL_X[i - 1], tray_scene.TOP_Y + tray_scene.TAG_Y] for i in range(1, 9)}

DETECTOR = cv2.aruco.ArucoDetector(tray_scene.ARUCO, cv2.aruco.DetectorParameters())
TRAY_SOURCE = os.environ.get("TRAY_SOURCE", "scene")
GREEN = (89, 209, 48)
FPS = 20  # smooth enough for dragging by hand, light enough for a laptop


class Tracker:
    """Smooths each instrument's box between frames and keeps a short trail while it moves, so the overlay glides."""

    def __init__(self):
        self.boxes, self.trails, self.seen = {}, {}, {}

    def update(self, found, n):
        for i, (x, y, w, h) in found.items():
            if i in self.boxes and self.seen.get(i, -9) >= n - 3:
                px, py, pw, ph = self.boxes[i]
                k = 0.9 if abs(x - px) + abs(y - py) > 6 else 0.5  # follow fast moves closely, steady small jitter
                x, y, w, h = px + (x - px) * k, py + (y - py) * k, pw + (w - pw) * k, ph + (h - ph) * k
            self.boxes[i], self.seen[i] = (x, y, w, h), n
            trail = self.trails.setdefault(i, deque(maxlen=14))
            trail.append((int(x + w / 2), int(y + h / 2)))
        for i in [i for i, at in self.seen.items() if at < n - 3]:  # gone for a few frames: drop it
            self.boxes.pop(i, None), self.trails.pop(i, None), self.seen.pop(i, None)

    def draw(self, view):
        """A box round each whole instrument (from its tag and its known size), its trail while it moves,
        and a label under it with its ID and name."""
        for i, (x, y, w, h) in self.boxes.items():
            pts = list(self.trails.get(i, []))
            moving = len(pts) > 2 and abs(pts[-1][1] - pts[0][1]) + abs(pts[-1][0] - pts[0][0]) > 6
            col = (0, 200, 255) if moving else GREEN  # amber while it is being carried
            cxm, cym, k = x + w / 2, y + h / 2, w / 34.0  # tag centre, and scale (the detector finds the 34 px black square)
            hw, up, down = tray_scene.EXTENT.get(i, (w, h, h)) if TRAY_SOURCE == "scene" else (w, h, h)
            x0, y0, x1, y1 = int(cxm - (hw + 8) * k), int(cym - (up + 8) * k), int(cxm + (hw + 8) * k), int(cym + (down + 8) * k)
            if moving:
                for a, b in zip(pts, pts[1:]):
                    cv2.line(view, a, b, col, 2, cv2.LINE_AA)
            overlay = view.copy()
            cv2.rectangle(overlay, (x0, y0), (x1, y1), col, -1)
            cv2.addWeighted(overlay, 0.10, view, 0.90, 0, view)  # faint fill so the whole instrument reads as detected
            cv2.rectangle(view, (x0, y0), (x1, y1), col, 1, cv2.LINE_AA)
            for (ax, ay), (dx, dy) in (((x0, y0), (1, 1)), ((x1, y0), (-1, 1)), ((x0, y1), (1, -1)), ((x1, y1), (-1, -1))):
                cv2.line(view, (ax, ay), (ax + dx * 14, ay), col, 3, cv2.LINE_AA)  # corner brackets
                cv2.line(view, (ax, ay), (ax, ay + dy * 14), col, 3, cv2.LINE_AA)
            cv2.rectangle(view, (int(x - 3), int(y - 3)), (int(x + w + 3), int(y + h + 3)), col, 1, cv2.LINE_AA)  # the tag it read
            self.label(view, i, int(cxm), y1 + 6, col)

    @staticmethod
    def label(view, i, cx, top, col):
        """ID on the first line, the name word-wrapped under it, in a dark chip centred under the instrument."""
        font, lines, cur = cv2.FONT_HERSHEY_SIMPLEX, [], ""
        for word in tray_scene.NAMES.get(i, "").split():
            trial = f"{cur} {word}".strip()
            if cur and cv2.getTextSize(trial, font, 0.45, 1)[0][0] > 82:
                lines.append(cur)
                cur = word
            else:
                cur = trial
        lines = [f"I-{i:02d}"] + lines + ([cur] if cur else [])
        width = max(cv2.getTextSize(t, font, 0.5 if k == 0 else 0.45, 1)[0][0] for k, t in enumerate(lines)) + 12
        height = 8 + 17 * len(lines)
        x0 = min(max(cx - width // 2, 2), view.shape[1] - width - 2)
        cv2.rectangle(view, (x0, top), (x0 + width, top + height), (18, 18, 18), -1)
        cv2.rectangle(view, (x0, top), (x0 + width, top + height), col, 1, cv2.LINE_AA)
        for k, t in enumerate(lines):
            size = 0.5 if k == 0 else 0.45
            tw = cv2.getTextSize(t, font, size, 1)[0][0]
            cv2.putText(view, t, (x0 + (width - tw) // 2, top + 17 + 17 * k), font, size, col if k == 0 else (240, 240, 242), 1 if k else 2, cv2.LINE_AA)


def tray_producer():
    cap = None if TRAY_SOURCE == "scene" else cv2.VideoCapture(int(TRAY_SOURCE) if TRAY_SOURCE.isdigit() else TRAY_SOURCE)
    t0, n, track = time.time(), 0, Tracker()
    while True:
        start = time.time()
        try:
            n = tray_frame(cap, t0, n, track)
        except Exception as e:  # one bad frame must not stop the camera
            print(f"tray frame error: {e}", file=sys.stderr, flush=True)
        time.sleep(max(0.0, 1.0 / FPS - (time.time() - start)))


def tray_frame(cap, t0, n, track):
    if cap is None:
        frame = tray_scene.render(tray_scene.CONTROL.now(), n)
    else:
        ok, frame = cap.read()
        if not ok:
            time.sleep(0.2)
            return n
    corners, ids, _ = DETECTOR.detectMarkers(cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY))
    found = {}
    if ids is not None:
        for c, i in zip(corners, ids.flatten()):
            found[int(i)] = cv2.boundingRect(c.astype(np.int32))
    n += 1
    track.update(found, n)
    view = frame.copy()
    track.draw(view)
    w = view.shape[1]
    cv2.rectangle(view, (0, 0), (w, 30), (0, 0, 0), -1)
    cv2.putText(view, f"CAM 2  INSTRUMENT TRAY  |  {len(found)} on tray", (10, 21), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (245, 245, 247), 1, cv2.LINE_AA)
    if n // (FPS // 2) % 2:  # blinking record light
        cv2.circle(view, (w - 92, 15), 6, (48, 59, 255), -1, cv2.LINE_AA)
    cv2.putText(view, time.strftime("%H:%M:%S"), (w - 80, 21), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (245, 245, 247), 1, cv2.LINE_AA)
    ok, buf = cv2.imencode(".jpg", view, [cv2.IMWRITE_JPEG_QUALITY, 82])
    with cond:
        tray["jpeg"] = buf.tobytes()
        tray["seq"] += 1
        paused, pos = tray_scene.CONTROL.snapshot()
        layout = {i: [int(x + w / 2), int(y + h / 2)] for i, (x, y, w, h) in found.items()}  # where each tag is (picture pixels)
        tray_stats.update(visible=sorted(found), layout=layout, frame=n, source=TRAY_SOURCE, paused=paused, positions=pos if paused else {},
                          size=[tray_scene.W, tray_scene.H], sprite=[tray_scene.SPR_W, tray_scene.SPR_H], names=tray_scene.NAMES,
                          slots=SLOTS if TRAY_SOURCE == "scene" else {})
        cond.notify_all()
    return n


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):  # quiet
        pass

    def do_GET(self):
        if self.path.startswith("/health"):
            return self._json({"ok": True, "ready": latest["jpeg"] is not None and tray["jpeg"] is not None})
        if self.path.startswith("/tray/stats"):
            with cond:
                return self._json(dict(tray_stats))
        if self.path.startswith("/stats"):
            with cond:
                return self._json(dict(stats))
        if self.path.startswith("/stream") or self.path.startswith("/tray/stream"):
            src = tray if self.path.startswith("/tray") else latest
            self.send_response(200)
            self.send_header("Content-Type", "multipart/x-mixed-replace; boundary=frame")
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            seen = 0
            try:
                while True:
                    with cond:
                        cond.wait_for(lambda: src["seq"] != seen, timeout=5)
                        seen, jpeg = src["seq"], src["jpeg"]
                    if jpeg is None:
                        continue
                    self.wfile.write(b"--frame\r\nContent-Type: image/jpeg\r\nContent-Length: " + str(len(jpeg)).encode() + b"\r\n\r\n" + jpeg + b"\r\n")
            except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
                return
        self.send_error(404)

    def do_POST(self):
        """POST /tray/control {"action": "pause" | "resume" | "reset" | "hold" | "place" | "away" | "back", "id": 3, "x": 100, "y": 70}"""
        if not self.path.startswith("/tray/control"):
            return self.send_error(404)
        try:
            body = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))) or b"{}")
            action = body.get("action")
            if action == "pause":
                tray_scene.CONTROL.pause()
            elif action == "resume":
                tray_scene.CONTROL.resume()
            elif action == "reset":
                tray_scene.CONTROL.reset()
            else:
                tray_scene.CONTROL.act(action, int(body.get("id", 0)), float(body.get("x", 0)), float(body.get("y", 0)))
            paused, pos = tray_scene.CONTROL.snapshot()
            return self._json({"ok": True, "paused": paused, "positions": pos})
        except (ValueError, TypeError) as e:
            body = json.dumps({"error": str(e)}).encode()
            self.send_response(400)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

    def _json(self, obj):
        body = json.dumps(obj).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    threading.Thread(target=producer, daemon=True).start()
    threading.Thread(target=tray_producer, daemon=True).start()
    print(f"camera server on 127.0.0.1:{PORT} reading {VIDEO}", flush=True)
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
