"""The instrument tray scene for camera 2: a top view of a sterile instrument tray during a knee replacement.

Everything is drawn with OpenCV and numpy: shaded stainless instruments on a blue sterile towel, a kidney dish and
gauze swabs beside the tray, and gloved hands in gown sleeves that reach in, pick instruments up and put them back.
Each instrument carries an ID tag (an ArUco marker, standing in for the 2D code etched on real instruments).
render(t) returns the frame at time t (seconds); the detector in server.py only ever sees these pixels.
"""
import threading
import time

import cv2
import numpy as np

W, H = 960, 540
S = 2                       # drawn at 2x and scaled down, for smooth edges
ARUCO = cv2.aruco.getPredefinedDictionary(cv2.aruco.DICT_4X4_50)
NAMES = {1: "Scalpel", 2: "Toothed forceps", 3: "Retractor", 4: "Oscillating saw",  # same IDs as src/server/rules/instruments.ts
         5: "Femoral guide", 6: "Tibial guide", 7: "Cement gun", 8: "Needle holder"}

# When each instrument is taken (leaves the picture) and put back, in seconds of a 120 s loop.
# 6 (tibial guide) is used before 5 (femoral guide) on purpose: the app flags it as out of the planned order.
SCRIPT = {1: (5, 20), 2: (9, 30), 3: (13, 70), 4: (26, 45), 6: (49, 60), 5: (63, 76), 7: (80, 93), 8: (97, 112)}
PERIOD = 120
REACH, CARRY = 0.9, 1.1     # seconds for a hand to reach an instrument, and to carry it out of the picture

SPR_W, SPR_H = 84, 340      # instrument sprite size (1x)
TAG_Y = 150                 # where the ID tag sits on every instrument (sprite y)
GRIP_Y = 270                # where the hand holds it
COL_X = [92 + k * 92 for k in range(8)]
TOP_Y = 70                  # sprite top on the tray

STEEL, DARK_STEEL = (196, 196, 200), (140, 142, 148)
PLASTIC = (88, 78, 70)
GLOVE, GOWN = (176, 204, 226), (150, 112, 62)
rng = np.random.default_rng(7)


# ---------- shading helpers ----------
def shade(mask, color, gloss=0.55, brushed=True):
    """Gives a flat shape a rounded, metallic look: lighter along each part's middle, darker at its edges,
    with a bright highlight ridge and fine brushed streaks along its length."""
    dist = cv2.distanceTransform(mask, cv2.DIST_L2, 5)
    local = cv2.dilate(dist, np.ones((31, 31), np.uint8)) + 1e-3
    d = np.clip(dist / local, 0, 1)
    light = 0.42 + 0.7 * np.sqrt(d)
    hl = np.exp(-((d - 0.72) ** 2) / 0.012) * gloss
    img = np.empty(mask.shape + (3,), np.float32)
    for c in range(3):
        img[..., c] = color[c] * light + 255 * hl
    if brushed:
        streak = cv2.blur(rng.normal(0, 1, mask.shape).astype(np.float32), (1, 41)) * 40
        img += streak[..., None]
    return np.clip(img, 0, 255)


def put(canvas, alpha, part, mask):
    """Paints a shaded part onto an RGBA float canvas, over what is already there."""
    a = (mask.astype(np.float32) / 255.0)[..., None]
    canvas[:] = canvas * (1 - a) + part * a
    alpha[:] = np.maximum(alpha, mask)


def sprite(draw_parts, w=SPR_W, h=SPR_H):
    """draw_parts(add) calls add(mask_fn, color, gloss, brushed) for each part, back to front. Returns (bgr, alpha) at 1x."""
    canvas = np.zeros((h * S, w * S, 3), np.float32)
    alpha = np.zeros((h * S, w * S), np.uint8)

    def add(fn, color, gloss=0.55, brushed=True):
        m = np.zeros((h * S, w * S), np.uint8)
        fn(m)
        put(canvas, alpha, shade(m, color, gloss, brushed), m)

    draw_parts(add)
    bgr = cv2.resize(canvas, (w, h), interpolation=cv2.INTER_AREA).astype(np.uint8)
    a = cv2.resize(alpha, (w, h), interpolation=cv2.INTER_AREA)
    return bgr, a


P = lambda pts: (np.array(pts, np.float32) * S).astype(np.int32)  # 1x points to 2x
cx = SPR_W // 2


def poly(pts):
    return lambda m: cv2.fillPoly(m, [P(pts)], 255, cv2.LINE_AA)


def rect(x0, y0, x1, y1, r=3):
    def f(m):
        cv2.rectangle(m, (int((x0 + r) * S), int(y0 * S)), (int((x1 - r) * S), int(y1 * S)), 255, -1)
        cv2.rectangle(m, (int(x0 * S), int((y0 + r) * S)), (int(x1 * S), int((y1 - r) * S)), 255, -1)
        for x, y in ((x0 + r, y0 + r), (x1 - r, y0 + r), (x0 + r, y1 - r), (x1 - r, y1 - r)):
            cv2.circle(m, (int(x * S), int(y * S)), int(r * S), 255, -1, cv2.LINE_AA)
    return f


def ring(x, y, r, t):
    return lambda m: cv2.circle(m, (x * S, y * S), r * S, 255, t * S, cv2.LINE_AA)


def ellipse(x, y, ax, ay, ang=0):
    return lambda m: cv2.ellipse(m, (int(x * S), int(y * S)), (int(ax * S), int(ay * S)), ang, 0, 360, 255, -1, cv2.LINE_AA)


def grooves(x0, x1, ys, color=(70, 70, 74)):
    """Dark grip lines across a handle."""
    def f(m):
        for y in ys:
            cv2.line(m, (x0 * S, y * S), (x1 * S, y * S), 255, S, cv2.LINE_AA)
    return f, color


# ---------- the instruments (pointing up, handle down) ----------
def scalpel(add):
    add(rect(cx - 8, 95, cx + 8, 320, 4), STEEL)
    f, c = grooves(cx - 6, cx + 6, range(235, 312, 7)); add(f, c, 0.1, False)
    add(poly([(cx - 5, 96), (cx + 5, 96), (cx + 7, 64), (cx + 2, 22), (cx - 6, 52)]), (220, 222, 226), 0.9)


def forceps(add):
    add(poly([(cx - 9, 318), (cx - 3, 318), (cx - 1, 30), (cx - 3, 30)]), STEEL)
    add(poly([(cx + 3, 318), (cx + 9, 318), (cx + 3, 30), (cx + 1, 30)]), STEEL)
    add(rect(cx - 10, 290, cx + 10, 326, 6), STEEL)
    f, c = grooves(cx - 8, cx + 8, range(200, 250, 5)); add(f, c, 0.1, False)


def retractor(add):
    for s in (-1, 1):
        add(ring(cx + s * 16, 302, 12, 5), STEEL)
        add(poly([(cx + s * 16 - 3, 290), (cx + s * 16 + 3, 290), (cx - s * 2 + 3, 200), (cx - s * 2 - 3, 200)]), STEEL)
        add(poly([(cx + s * 2 - 3, 200), (cx + s * 2 + 3, 200), (cx + s * 22 + 3, 60), (cx + s * 22 - 3, 60)]), STEEL)
        add(poly([(cx + s * 22 - 6, 64), (cx + s * 22 + 6, 64), (cx + s * 22 + 5, 40), (cx + s * 22 - 5, 40)]), DARK_STEEL, 0.4)
    add(rect(cx - 18, 236, cx + 18, 244, 3), DARK_STEEL)
    add(rect(cx - 7, 192, cx + 7, 212, 4), STEEL)


def saw(add):
    add(rect(cx - 3, 22, cx + 3, 100, 1), (215, 215, 220), 0.9)
    add(poly([(cx - 9, 22), (cx + 9, 22), (cx + 8, 30), (cx - 8, 30)]), DARK_STEEL, 0.5)
    add(rect(cx - 12, 96, cx + 12, 130, 6), DARK_STEEL)
    add(rect(cx - 20, 126, cx + 20, 300, 14), PLASTIC, 0.35, False)
    add(rect(cx - 13, 290, cx + 13, 330, 8), (60, 55, 50), 0.25, False)
    add(rect(cx - 6, 230, cx + 6, 262, 4), (40, 150, 230), 0.3, False)  # trigger


def femoral_guide(add):
    add(rect(cx - 3, 30, cx + 3, 116, 2), STEEL)
    add(rect(cx - 34, 110, cx + 34, 248, 6), STEEL, 0.5)
    for y in (132, 168, 204):
        add(rect(cx - 28, y, cx + 28, y + 5, 1), (60, 60, 64), 0.1, False)
    for x in (-20, 20):
        add(ring(cx + x, 232, 5, 2), (60, 60, 64), 0.1)


def tibial_guide(add):
    add(rect(cx - 3, 26, cx + 3, 236, 2), STEEL)
    add(rect(cx - 36, 228, cx + 36, 292, 6), STEEL, 0.5)
    add(rect(cx - 30, 254, cx + 30, 260, 1), (60, 60, 64), 0.1, False)
    add(rect(cx - 9, 300, cx + 9, 330, 4), DARK_STEEL)


def cement_gun(add):
    add(rect(cx - 13, 30, cx + 13, 230, 10), (236, 236, 232), 0.6, False)   # cartridge
    add(rect(cx - 4, 12, cx + 4, 36, 3), (236, 236, 232), 0.6, False)       # nozzle
    add(rect(cx - 16, 222, cx + 16, 250, 5), DARK_STEEL)
    add(poly([(cx - 10, 248), (cx + 10, 248), (cx + 18, 326), (cx - 2, 326)]), PLASTIC, 0.3, False)
    add(rect(cx - 2, 300, cx + 2, 336, 2), STEEL)                            # plunger rod


def needle_holder(add):
    for s in (-1, 1):
        add(ring(cx + s * 14, 304, 11, 5), (60, 165, 215), 0.6)             # gold rings: tungsten-carbide jaws
        add(poly([(cx + s * 14 - 3, 292), (cx + s * 14 + 3, 292), (cx + s * 1 + 3, 120), (cx + s * 1 - 3, 120)]), STEEL)
    add(rect(cx - 6, 112, cx + 6, 128, 4), STEEL)
    add(poly([(cx - 5, 114), (cx + 5, 114), (cx + 3, 40), (cx - 3, 40)]), DARK_STEEL, 0.6)


DRAW = {1: scalpel, 2: forceps, 3: retractor, 4: saw, 5: femoral_guide, 6: tibial_guide, 7: cement_gun, 8: needle_holder}


def make_tagged(ident):
    bgr, a = sprite(DRAW[ident])
    marker = cv2.aruco.generateImageMarker(ARUCO, ident, 34)
    tag = cv2.copyMakeBorder(marker, 5, 5, 5, 5, cv2.BORDER_CONSTANT, value=250)
    th, tw = tag.shape
    x0, y0 = cx - tw // 2, TAG_Y - th // 2
    bgr[y0:y0 + th, x0:x0 + tw] = cv2.cvtColor(tag, cv2.COLOR_GRAY2BGR)
    a[y0:y0 + th, x0:x0 + tw] = 255
    return bgr, a


def make_hand():
    """A gloved hand in a gown sleeve, from below, fingers wrapped round a handle at (100, 40).
    The glove is one shape shaded once (matte latex), with creases between the fingers."""
    w, h = 200, 620
    fingers = [((70, 18 + k * 21), (138 - k * 4, 12 + k * 21)) for k in range(4)]

    def glove(m):
        cv2.ellipse(m, (106 * S, 128 * S), (50 * S, 66 * S), 0, 0, 360, 255, -1, cv2.LINE_AA)       # palm
        cv2.line(m, (72 * S, 128 * S), (48 * S, 66 * S), 255, 24 * S, cv2.LINE_AA)                 # thumb
        for a, b in fingers:
            cv2.line(m, (a[0] * S, a[1] * S), (b[0] * S, b[1] * S), 255, 21 * S, cv2.LINE_AA)       # fingers
        cv2.rectangle(m, (70 * S, 40 * S), (140 * S, 150 * S), 255, -1)

    def creases(m):
        for (a, b) in fingers[1:]:
            cv2.line(m, ((a[0] + 4) * S, (a[1] - 10) * S), ((b[0] - 6) * S, (b[1] - 10) * S), 255, S, cv2.LINE_AA)
        cv2.ellipse(m, (82 * S, 112 * S), (18 * S, 34 * S), -20, 200, 330, 255, S, cv2.LINE_AA)    # thumb crease

    def parts(add):
        add(poly([(64, 196), (136, 196), (158, 620), (42, 620)]), GOWN, 0.12, False)
        add(rect(60, 178, 142, 216, 10), (128, 94, 52), 0.1, False)            # knitted cuff
        add(glove, GLOVE, 0.12, False)
        add(creases, (150, 176, 200), 0.0, False)
    bgr, a = sprite(parts, w, h)
    return bgr, a, (100, 40)


# ---------- the still background ----------
def make_background():
    img = np.zeros((H, W, 3), np.float32)
    weave = cv2.blur(rng.normal(0, 1, (H, W)).astype(np.float32), (3, 3)) * 10
    img[:] = (118, 132, 62)                                                  # green-blue sterile drape
    img += weave[..., None]
    # stainless tray: rim and a blue towel inside it
    cv2.rectangle(img, (14, 14), (806, 526), (168, 170, 174), -1)
    brushed = cv2.blur(rng.normal(0, 1, (H, W)).astype(np.float32), (61, 1)) * 30
    img[14:526, 14:806] += brushed[14:526, 14:806, None]
    cv2.rectangle(img, (14, 14), (806, 526), (120, 122, 126), 2)
    towel = np.zeros((H, W, 3), np.float32)
    towel[:] = (160, 112, 52)
    towel += (cv2.blur(rng.normal(0, 1, (H, W)).astype(np.float32), (2, 2)) * 14)[..., None]
    folds = (np.sin(np.linspace(0, 9, W))[None, :] * 7 + np.sin(np.linspace(0, 5, H))[:, None] * 5)
    towel += folds[..., None]
    img[34:506, 34:786] = towel[34:506, 34:786]
    # kidney dish
    dish = np.zeros((H, W), np.uint8)
    cv2.ellipse(dish, (880, 150), (50, 112), 0, 0, 360, 255, -1, cv2.LINE_AA)
    cv2.ellipse(dish, (952, 150), (30, 44), 0, 0, 360, 0, -1, cv2.LINE_AA)  # the bean's dent
    bowl = cv2.erode(dish, np.ones((15, 15), np.uint8))
    for m, col, gl in ((dish, STEEL, 0.6), (bowl, (176, 178, 182), 0.3)):
        sh = shade(m, col, gl)
        a = (m / 255.0)[..., None]
        img = img * (1 - a) + sh * a
    # gauze swabs, each with its blue x-ray thread
    for k, (x, y) in enumerate([(846, 340), (856, 352), (866, 364)]):
        g = np.zeros((H, W), np.uint8)
        cv2.rectangle(g, (x, y), (x + 84, y + 84), 255, -1)
        gz = np.full((H, W, 3), 236, np.float32) + (cv2.blur(rng.normal(0, 1, (H, W)).astype(np.float32), (1, 1)) * 10)[..., None]
        a = (g / 255.0)[..., None]
        img = img * (1 - a) + gz * a
        cv2.line(img, (x + 10, y + 70 - k), (x + 74, y + 70 - k), (200, 120, 40), 2, cv2.LINE_AA)
    return np.clip(img, 0, 255).astype(np.uint8)


def soft(a, blur, strength):
    """A sprite's shadow: its outline, blurred and faded (computed once, not every frame)."""
    pad = blur * 3
    big = cv2.copyMakeBorder(a, pad, pad, pad, pad, cv2.BORDER_CONSTANT, value=0)
    return cv2.GaussianBlur(big, (0, 0), blur).astype(np.float32) / 255.0 * strength, pad


def blit(frame, bgr, af, x, y, shade_=None, off=(6, 8)):
    """Draws a sprite with its top-left at (x, y), clipped to the frame, with its soft shadow under it."""
    if shade_ is not None:
        sa, pad = shade_
        _blend(frame, None, sa, x + off[0] - pad, y + off[1] - pad)
    _blend(frame, bgr, af, x, y)


def _blend(frame, bgr, af, x, y):
    h, w = af.shape
    x0, y0, x1, y1 = max(x, 0), max(y, 0), min(x + w, W), min(y + h, H)
    if x0 >= x1 or y0 >= y1:
        return
    sx, sy = x0 - x, y0 - y
    a = af[sy:sy + y1 - y0, sx:sx + x1 - x0, None]
    roi = frame[y0:y1, x0:x1].astype(np.float32)
    top = 0 if bgr is None else bgr[sy:sy + y1 - y0, sx:sx + x1 - x0]
    frame[y0:y1, x0:x1] = (roi * (1 - a) + top * a).astype(np.uint8)


BG = make_background()
SPRITES = {}
for _i in DRAW:
    _b, _a = make_tagged(_i)
    SPRITES[_i] = (_b, _a.astype(np.float32) / 255.0, soft(_a, 4, 0.55), soft(_a, 10, 0.45))  # resting / lifted shadow
# Each instrument's size around its tag, measured from its drawing: half width, and how far it reaches above
# and below the tag centre. The detection box is drawn from the tag the camera reads plus this.
EXTENT = {}
for _i, (_b, _a, *_) in SPRITES.items():
    _ys, _xs = np.nonzero(_a > 0.1)
    EXTENT[_i] = (int(np.abs(_xs - SPR_W // 2).max()), int(TAG_Y - _ys.min()), int(_ys.max() - TAG_Y))
HAND, _ha, HAND_GRIP = make_hand()
HAND_A, HAND_SHADOW = _ha.astype(np.float32) / 255.0, soft(_ha, 14, 0.4)
NOISE = [rng.normal(0, 3, (H, W, 3)).astype(np.int16) for _ in range(6)]
smooth = lambda f: f * f * (3 - 2 * f)
OFF = H - TOP_Y + 40        # how far down an instrument travels to leave the picture


def pose(ident, t):
    """Where instrument `ident` is at time t: (instrument dy, hand offset dy or None). dy moves it down, out of the picture."""
    out, back = SCRIPT[ident]
    tt = t % PERIOD
    gone = OFF + GRIP_Y
    if out - CARRY - REACH <= tt < out - CARRY:            # hand reaches in from below
        return 0, gone * (1 - smooth((tt - out + CARRY + REACH) / REACH))
    if out - CARRY <= tt < out:                           # carried away
        d = OFF * smooth((tt - out + CARRY) / CARRY)
        return d, 0
    if out <= tt < back - CARRY - REACH:                  # in use at the table
        return None, None
    if back - CARRY - REACH <= tt < back - REACH:          # brought back
        return OFF * (1 - smooth((tt - back + CARRY + REACH) / CARRY)), 0
    if back - REACH <= tt < back:                         # hand lets go and leaves
        return 0, gone * smooth((tt - back + REACH) / REACH)
    return 0, None


class Control:
    """Pause the scripted animation and move instruments by hand (from the app, with the mouse).
    While paused each instrument is on the tray at (x, y), held by a hand at (x, y), or away (in use, out of the picture)."""

    def __init__(self):
        self.lock = threading.Lock()
        self.paused, self.t0, self.pause_at, self.pos, self.z = False, time.time(), 0.0, {}, 0

    def now(self):
        with self.lock:
            return (self.pause_at if self.paused else time.time()) - self.t0

    def slot(self, i):
        return COL_X[i - 1] - SPR_W // 2, TOP_Y

    def pause(self):
        with self.lock:
            if self.paused:
                return
            self.pause_at, self.paused = time.time(), True
            t = self.pause_at - self.t0
            for i in SPRITES:  # what the script shows right now becomes the starting point
                dy, _ = pose(i, t)
                x, y = self.slot(i)
                self.pos[i] = {"state": "away", "x": x, "y": y} if dy is None or dy > 0 else {"state": "tray", "x": x, "y": y}

    def resume(self):
        with self.lock:
            if self.paused:
                self.t0 += time.time() - self.pause_at  # carry on from where it stopped
                self.paused = False

    def reset(self):
        """Every instrument back in its slot. Paused: they stay put for hand moves. Running: the loop starts again."""
        with self.lock:
            if self.paused:
                for i in SPRITES:
                    x, y = self.slot(i)
                    self.pos[i] = {"state": "tray", "x": x, "y": y}
            else:
                self.t0 = time.time()  # the loop starts with everything on the tray

    def free_spot(self, i, x, y, gap=58, edge=44):
        """Nearest place to (x, y) where instrument i's tag is inside the picture and clear of every other tag on the tray."""
        cx = lambda px: px + SPR_W // 2
        others = [(cx(o["x"]), o["y"] + TAG_Y) for j, o in self.pos.items() if j != i and o["state"] != "away"]
        clamp_x = lambda px: int(min(max(px, edge - SPR_W // 2), W - SPR_W // 2 - edge))
        y = int(min(max(y, edge - TAG_Y), H - TAG_Y - edge))
        for step in range(0, 20):
            for sx in ((0,) if step == 0 else (step * 14, -step * 14)):
                px = clamp_x(x + sx)
                if all(abs(cx(px) - ox) >= gap or abs(y + TAG_Y - oy) >= gap for ox, oy in others):
                    return px, y
        return clamp_x(x), y

    def act(self, action, i, x=None, y=None):
        """hold: lift it and move it to (x, y). place: put it down at (x, y). away: take it out of the picture. back: return it to its slot."""
        if i not in SPRITES:
            raise ValueError("unknown instrument")
        with self.lock:
            if not self.paused:
                raise ValueError("pause the tray first")
            p = self.pos[i]
            if action in ("hold", "place"):
                if action == "hold":  # in the hand it can go anywhere, even off the picture
                    p["x"], p["y"] = int(min(max(x, -SPR_W), W)), int(min(max(y, -SPR_H), H))
                else:  # put down where its ID tag stays readable: inside the picture, and not on top of another tag
                    p["x"], p["y"] = self.free_spot(i, x, y)
                p["state"] = "held" if action == "hold" else "tray"
                p["held_at"] = time.time()
                self.z += 1
                p["z"] = self.z  # the one moved last lies on top
            elif action == "away":
                p["state"] = "away"
            elif action == "back":
                (p["x"], p["y"]), p["state"] = self.slot(i), "tray"
            else:
                raise ValueError("unknown action")

    HOLD_TIMEOUT = 2.0  # a hold with no update for this long was a lost mouse release: put the instrument down

    def snapshot(self):
        with self.lock:
            now = time.time()
            for i, p in self.pos.items():
                if p["state"] == "held" and now - p.get("held_at", now) > self.HOLD_TIMEOUT:
                    inside = -SPR_W // 2 < p["x"] < W - SPR_W // 2 and -TAG_Y < p["y"] < H - TAG_Y
                    if inside:
                        p["x"], p["y"] = self.free_spot(i, p["x"], p["y"])
                    p["state"] = "tray" if inside else "away"
            return self.paused, {i: dict(p) for i, p in self.pos.items()}


CONTROL = Control()


def render_manual(frame, pos):
    # what is in a hand is drawn on top, then the one put down most recently
    order = sorted(SPRITES, key=lambda i: (pos.get(i, {}).get("state") == "held", pos.get(i, {}).get("z", 0)))
    for ident in order:
        bgr, a, rest, lifted = SPRITES[ident]
        p = pos.get(ident)
        if not p or p["state"] == "away":
            continue
        held = p["state"] == "held"
        blit(frame, bgr, a, p["x"], p["y"], lifted if held else rest, (14, 20) if held else (4, 6))
        if held:
            hx, hy = p["x"] + SPR_W // 2, p["y"] + GRIP_Y
            blit(frame, HAND, HAND_A, hx - HAND_GRIP[0], hy - HAND_GRIP[1], HAND_SHADOW, (22, 26))


def render(t, frame_no=0):
    frame = BG.copy()
    paused, pos = CONTROL.snapshot()
    if paused:
        render_manual(frame, pos)
        return np.clip(frame.astype(np.int16) + NOISE[frame_no % len(NOISE)], 0, 255).astype(np.uint8)
    hands = []
    for ident, (bgr, a, rest, lifted) in SPRITES.items():
        dy, hand = pose(ident, t)
        if dy is None:
            continue
        x, y = COL_X[ident - 1] - SPR_W // 2, TOP_Y + int(dy)
        lift = 1 if hand == 0 and dy > 0 else 0
        blit(frame, bgr, a, x, y, lifted if lift else rest, (14, 20) if lift else (4, 6))
        if hand is not None:
            hands.append((COL_X[ident - 1], y + GRIP_Y + int(hand)))
    for hx, hy in hands:
        blit(frame, HAND, HAND_A, hx - HAND_GRIP[0], hy - HAND_GRIP[1], HAND_SHADOW, (22, 26))
    return np.clip(frame.astype(np.int16) + NOISE[frame_no % len(NOISE)], 0, 255).astype(np.uint8)


if __name__ == "__main__":  # quick look: python scripts/camera/tray_scene.py out.png 15
    import sys
    cv2.imwrite(sys.argv[1], render(float(sys.argv[2]) if len(sys.argv) > 2 else 0))
