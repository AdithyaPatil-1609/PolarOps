"""StarUML-style state, use case, sequence and activity diagrams for PolarOps."""
import math
from uml import SVG, tw

# ====================================================================== helpers
class Box:
    def __init__(self, cx, cy, w, h):
        self.cx, self.cy, self.w, self.h = cx, cy, w, h
    @property
    def l(self): return self.cx - self.w / 2
    @property
    def r(self): return self.cx + self.w / 2
    @property
    def t(self): return self.cy - self.h / 2
    @property
    def b(self): return self.cy + self.h / 2

def state(s, name, cx, cy, minw=0):
    w = max(minw, tw(name) + 36); h = 40
    s.rect(cx - w / 2, cy - h / 2, w, h, rx=12)
    s.text(cx, cy + 5, name)
    return Box(cx, cy, w, h)

def action(s, lines, cx, cy, w=200):
    if isinstance(lines, str): lines = [lines]
    h = 18 + 16 * len(lines)
    s.rect(cx - w / 2, cy - h / 2, w, h, rx=12)
    s.lines_text(cx, cy - (len(lines) - 1) * 8 + 5, lines)
    return Box(cx, cy, w, h)

def decision(s, cx, cy):
    s.poly([(cx, cy - 16), (cx + 22, cy), (cx, cy + 16), (cx - 22, cy)])
    return Box(cx, cy, 44, 32)

def initial(s, cx, cy):
    s.circle(cx, cy, 10, fill="#000")
    return Box(cx, cy, 20, 20)

def final(s, cx, cy):
    s.circle(cx, cy, 12)
    s.circle(cx, cy, 7, fill="#000")
    return Box(cx, cy, 24, 24)

def label(s, x, y, txt, anchor="middle"):
    for i, line in enumerate(txt.split("\n")):
        s.text(x, y + i * 15, line, anchor=anchor, bg=True)

# ====================================================================== STATE: cargo
def state_cargo():
    s = SVG(1500, 470)
    y = 200
    i0 = initial(s, 40, y)
    draft = state(s, "Draft", 140, y, 100)
    packed = state(s, "Packed", 410, y, 100)
    disp = state(s, "Dispatched", 650, y, 120)
    trans = state(s, "In Transit", 890, y, 120)
    arr = state(s, "Arrived at Destination", 1140, y)
    rec = state(s, "Received", 1400, y, 110)
    hub = state(s, "At Transit Hub", 890, 70, 140)
    canc = state(s, "Cancelled", 140, 360, 110)
    dly = state(s, "Delayed", 770, 360, 110)
    dmg = state(s, "Damaged", 1140, 360, 110)
    f1 = final(s, 1400, 360)
    f2 = final(s, 320, 360)
    s.path([(i0.r, y), (draft.l, y)])
    s.path([(draft.r, y), (packed.l, y)]); label(s, (draft.r + packed.l) / 2, y - 26, "addPackages() /\ngenerateManifest()")
    s.path([(packed.r, y), (disp.l, y)]); label(s, (packed.r + disp.l) / 2, y - 26, "dispatch()\n[manifest generated]")
    s.path([(disp.r, y), (trans.l, y)]); label(s, (disp.r + trans.l) / 2, y - 10, "departPort()")
    s.path([(trans.cx - 30, trans.t), (trans.cx - 30, hub.b)]); label(s, trans.cx - 36, (trans.t + hub.b) / 2 + 5, "reachHub()", "end")
    s.path([(trans.cx + 30, hub.b), (trans.cx + 30, trans.t)]); label(s, trans.cx + 36, (trans.t + hub.b) / 2 + 5, "onwardTransfer()", "start")
    s.path([(trans.r, y), (arr.l, y)]); label(s, (trans.r + arr.l) / 2, y - 10, "arrive()")
    s.path([(arr.r, y), (rec.l, y)]); label(s, (arr.r + rec.l) / 2, y - 26, "verifyPackages() /\nupdateInventory()")
    s.path([(rec.cx, rec.b), (rec.cx, f1.t)])
    s.path([(draft.cx, draft.b), (draft.cx, canc.t)]); label(s, draft.cx + 8, (draft.b + canc.t) / 2 + 5, "cancel()", "start")
    s.path([(canc.r, canc.cy), (f2.l, canc.cy)])
    # delays
    s.path([(disp.cx, disp.b), (disp.cx, dly.cy), (dly.l, dly.cy)]); label(s, disp.cx - 8, (disp.b + dly.cy) / 2 + 5, "markDelayed()", "end")
    s.path([(trans.cx - 30, trans.b), (trans.cx - 30, dly.cy - 8), (dly.r, dly.cy - 8)]); label(s, trans.cx - 38, trans.b + 50, "markDelayed()", "end")
    s.path([(dly.r, dly.cy + 10), (trans.cx + 30, dly.cy + 10), (trans.cx + 30, trans.b)]); label(s, trans.cx + 38, dly.cy + 30, "resume()", "start")
    s.path([(arr.cx, arr.b), (arr.cx, dmg.t)]); label(s, arr.cx + 8, (arr.b + dmg.t) / 2 + 5, "reportDamage()", "start")
    s.path([(dmg.r, dmg.cy), (rec.cx - 30, dmg.cy), (rec.cx - 30, rec.b)]); label(s, (dmg.r + rec.cx - 30) / 2, dmg.cy - 8, "partialReceipt()")
    s.save("state_cargo")

# ====================================================================== STATE: incident
def state_incident():
    s = SVG(1180, 330)
    y1, y2 = 80, 250
    i0 = initial(s, 40, y1)
    rep = state(s, "Reported", 250, y1, 130)
    ack = state(s, "Acknowledged", 560, y1, 150)
    asg = state(s, "Assigned", 900, y1, 130)
    rip = state(s, "Response in Progress", 900, y2)
    res = state(s, "Resolved", 560, y2, 130)
    clo = state(s, "Closed", 250, y2, 130)
    f = final(s, 70, y2)
    s.path([(i0.r, y1), (rep.l, y1)]); label(s, (i0.r + rep.l) / 2, y1 - 26, "submitReport() /\nnotifyCoordinator()")
    s.path([(rep.r, y1), (ack.l, y1)]); label(s, (rep.r + ack.l) / 2, y1 - 10, "acknowledge()")
    s.path([(ack.r, y1), (asg.l, y1)]); label(s, (ack.r + asg.l) / 2, y1 - 26, "assignResponder()\n[responder available]")
    s.path([(asg.cx - 30, asg.b), (asg.cx - 30, rip.t)]); label(s, asg.cx - 38, (asg.b + rip.t) / 2 + 5, "startResponse()", "end")
    s.path([(asg.cx + 30, rip.t), (asg.cx + 30, asg.b)]); label(s, asg.cx + 38, (asg.b + rip.t) / 2 + 5, "reassign()", "start")
    # self transition addUpdate()
    s.path([(rip.r - 30, rip.b), (rip.r - 30, rip.b + 30), (rip.r + 30, rip.b + 30), (rip.r + 30, rip.cy), (rip.r, rip.cy)])
    label(s, rip.r + 36, rip.b + 22, "addUpdate()", "start")
    s.path([(rip.l, y2), (res.r, y2)]); label(s, (rip.l + res.r) / 2, y2 - 10, "resolve()")
    s.path([(res.l, y2), (clo.r, y2)]); label(s, (res.l + clo.r) / 2, y2 - 26, "close() /\nreleaseAssets()")
    s.path([(clo.l, y2), (f.r, y2)])
    s.save("state_incident")

# ====================================================================== USE CASE
def edge_point(cx, cy, rx, ry, tx, ty):
    dx, dy = tx - cx, ty - cy
    k = 1 / math.sqrt((dx / rx) ** 2 + (dy / ry) ** 2)
    return cx + dx * k, cy + dy * k

def usecase():
    s = SVG(1360, 1010)
    s.rect(230, 30, 900, 960)
    s.text(680, 56, "PolarOps System", bold=True, size=14)
    U = {}
    def uc(key, name, cx, cy):
        rx = tw(name) / 2 + 26; ry = 26
        s.ellipse(cx, cy, rx, ry)
        s.text(cx, cy + 5, name)
        U[key] = (cx, cy, rx, ry)
    c1, c2, c3 = 420, 680, 940
    uc("users", "Manage Users & Roles", c1, 120)
    uc("reports", "View Reports", c1, 240)
    uc("exp", "Create / Manage Expedition", c1, 370)
    uc("move", "Register Movement", c1, 480)
    uc("ship", "Register Shipment", c1, 660)
    uc("track", "Update Cargo Status", c1, 780)
    uc("login", "Login", c2, 120)
    uc("inv", "Update Inventory", c2, 240)
    uc("team", "Assign Personnel", c2, 370)
    uc("manifest", "Generate Manifest", c2, 660)
    uc("resp", "Assign Responder & Asset", c2, 920)
    uc("assets", "Manage Assets", c3, 120)
    uc("receive", "Verify & Receive Cargo", c3, 240)
    uc("low", "Generate Low-Stock Alert", c3, 360)
    uc("checkin", "Submit Check-in", c3, 520)
    uc("report", "Report Emergency", c3, 620)
    uc("notif", "Receive Notifications", c3, 740)
    uc("coord", "Coordinate Incident", c3, 920)
    A = {"admin": (110, 180, ["System", "Administrator"]), "ec": (110, 430, ["Expedition", "Coordinator"]),
         "lo": (110, 725, ["Logistics", "Officer"]), "sm": (1250, 185, ["Station", "Manager"]),
         "res": (1250, 575, ["Researcher /", "Field Member"]), "em": (1250, 860, ["Emergency", "Coordinator"])}
    for k, (x, y, names) in A.items():
        s.actor(x, y - 40, "", names)
    def assoc(a, u):
        ax, ay, _ = A[a]
        cx, cy, rx, ry = U[u]
        sx = ax + (22 if ax < cx else -22)
        sy = ay - 5
        ex, ey = edge_point(cx, cy, rx, ry, sx, sy)
        s.path([(sx, sy), (ex, ey)], head=None)
    for a, u in [("admin", "users"), ("admin", "reports"), ("ec", "reports"), ("ec", "exp"), ("ec", "move"),
                 ("lo", "ship"), ("lo", "track"), ("sm", "assets"), ("sm", "receive"),
                 ("res", "checkin"), ("res", "report"), ("res", "notif"), ("em", "notif"), ("em", "coord")]:
        assoc(a, u)
    def dep(a, b, txt):
        ax, ay, arx, ary = U[a]; bx, by, brx, bry = U[b]
        p1 = edge_point(ax, ay, arx, ary, bx, by); p2 = edge_point(bx, by, brx, bry, ax, ay)
        s.path([p1, p2], dash=True)
        label(s, (p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2 - 6, txt)
    dep("users", "login", "«include»")
    dep("exp", "team", "«include»")
    dep("ship", "manifest", "«include»")
    dep("receive", "inv", "«include»")
    dep("low", "inv", "«extend»")
    dep("coord", "resp", "«include»")
    s.save("usecase")

# ====================================================================== ACTIVITY helpers
def lanes(s, names, x0, width, top, height):
    for i, n in enumerate(names):
        x = x0 + i * width
        s.rect(x, top, width, height)
        s.rect(x, top, width, 34)
        s.text(x + width / 2, top + 22, n, bold=True)

def act_cargo():
    W = 320; X0 = 20; top = 20
    s = SVG(X0 * 2 + 3 * W, 1240)
    lanes(s, ["Logistics Officer", "Station Manager", "PolarOps System"], X0, W, top, 1200)
    a, b, c = X0 + W / 2, X0 + W * 1.5, X0 + W * 2.5
    i0 = initial(s, a, 80)
    reg = action(s, "Register shipment (Draft)", a, 140)
    pkg = action(s, ["Add packages and link", "to inventory items"], a, 215)
    man = action(s, "Generate cargo manifest", a, 295)
    d1 = decision(s, a, 365)
    dis = action(s, "Dispatch shipment", a, 435)
    stg = action(s, ["Record transit stage", "(port, hub, vessel)"], a, 510)
    d2 = decision(s, a, 585)
    dly = action(s, ["Mark Delayed and", "notify station"], a, 665)
    arv = action(s, "Shipment arrives at station", b, 585)
    ver = action(s, ["Verify packages", "against manifest"], b, 660)
    d3 = decision(s, b, 735)
    dsc = action(s, ["Record damaged /", "missing packages"], b, 810)
    con = action(s, "Confirm receipt", b, 890)
    add = action(s, ["Add quantities to inventory", "and log stock transactions"], c, 890, 230)
    d4 = decision(s, c, 965)
    low = action(s, "Generate low-stock alert", c, 1035)
    mrk = action(s, ["Mark shipment Received", "and write audit log"], c, 1105, 220)
    f = final(s, c, 1175)
    P = s.path
    P([(a, i0.b), (a, reg.t)]); P([(a, reg.b), (a, pkg.t)]); P([(a, pkg.b), (a, man.t)]); P([(a, man.b), (a, d1.t)])
    P([(a, d1.b), (a, dis.t)]); label(s, a + 8, d1.b + 18, "[manifest generated]", "start")
    P([(d1.l, d1.cy), (X0 + 18, d1.cy), (X0 + 18, pkg.cy), (pkg.l, pkg.cy)]); label(s, d1.l - 6, d1.cy - 6, "[no manifest]", "end")
    P([(a, dis.b), (a, stg.t)]); P([(a, stg.b), (a, d2.t)])
    P([(a, d2.b), (a, dly.t)]); label(s, a + 8, d2.b + 18, "[delayed]", "start")
    P([(dly.l, dly.cy), (X0 + 18, dly.cy), (X0 + 18, stg.cy), (stg.l, stg.cy)])
    P([(d2.r, d2.cy), (arv.l, d2.cy)]); label(s, d2.r + 40, d2.cy - 8, "[arrived]")
    P([(b, arv.b), (b, ver.t)]); P([(b, ver.b), (b, d3.t)])
    P([(b, d3.b), (b, dsc.t)]); label(s, b + 8, d3.b + 18, "[damaged / missing]", "start")
    P([(d3.r, d3.cy), (b + 135, d3.cy), (b + 135, con.cy - 8), (con.r, con.cy - 8)]); label(s, d3.r + 6, d3.cy - 8, "[all OK]", "start")
    P([(b, dsc.b), (b, con.t)])
    P([(con.r, con.cy), (add.l, con.cy)])
    P([(c, add.b), (c, d4.t)])
    P([(c, d4.b), (c, low.t)]); label(s, c + 8, d4.b + 18, "[quantity <= minimum]", "start")
    P([(d4.l, d4.cy), (c - 135, d4.cy), (c - 135, mrk.cy), (mrk.l, mrk.cy)]); label(s, d4.l - 6, d4.cy - 8, "[else]", "end")
    P([(c, low.b), (c, mrk.t)])
    P([(c, mrk.b), (c, f.t)])
    s.save("act_cargo")

def act_expedition_final():
    # Redraw cleanly with the completion step included
    W = 320; X0 = 20; top = 20
    s = SVG(X0 * 2 + 3 * W, 1260)
    lanes(s, ["Expedition Coordinator", "PolarOps System", "System Administrator"], X0, W, top, 1220)
    a, b, c = X0 + W / 2, X0 + W * 1.5, X0 + W * 2.5
    i0 = initial(s, a, 80)
    log = action(s, ["Log in and open", "Expeditions"], a, 145)
    ent = action(s, ["Enter name, destination,", "dates and objectives"], a, 225)
    d1 = decision(s, a, 300)
    tea = action(s, ["Select leader and", "team members"], a, 375)
    car = action(s, ["Record required", "cargo and equipment"], a, 455)
    sub = action(s, "Submit expedition", a, 530)
    gid = action(s, ["Generate unique", "Expedition ID"], b, 530)
    sav = action(s, ["Save as Planned and", "write audit log"], b, 610)
    ntf = action(s, "Notify administrator", b, 685)
    rev = action(s, "Review expedition plan", c, 685)
    d2 = decision(s, c, 755)
    apr = action(s, "Mark Approved", c, 830, 170)
    cnl = action(s, "Mark Cancelled", c, 990, 170)
    f2 = final(s, c, 1060)
    chk = action(s, "Check asset availability", b, 830)
    d3 = decision(s, b, 900)
    asg = action(s, ["Assign assets and", "link shipments"], b, 970)
    act = action(s, ["Set Active on start date;", "monitor operations"], b, 1050)
    cmpl = action(s, ["Set Completed and", "generate report"], b, 1130)
    f1 = final(s, b, 1200)
    P = s.path
    P([(a, i0.b), (a, log.t)]); P([(a, log.b), (a, ent.t)]); P([(a, ent.b), (a, d1.t)])
    P([(a, d1.b), (a, tea.t)]); label(s, a + 8, d1.b + 18, "[dates valid]", "start")
    P([(d1.l, d1.cy), (X0 + 18, d1.cy), (X0 + 18, ent.cy), (ent.l, ent.cy)]); label(s, d1.l - 6, d1.cy - 8, "[invalid]", "end")
    P([(a, tea.b), (a, car.t)]); P([(a, car.b), (a, sub.t)])
    P([(sub.r, sub.cy), (gid.l, sub.cy)])
    P([(b, gid.b), (b, sav.t)]); P([(b, sav.b), (b, ntf.t)])
    P([(ntf.r, ntf.cy), (rev.l, ntf.cy)])
    P([(c, rev.b), (c, d2.t)])
    P([(c, d2.b), (c, apr.t)]); label(s, c + 8, d2.b + 18, "[approved]", "start")
    P([(d2.r, d2.cy), (c + 135, d2.cy), (c + 135, cnl.cy), (cnl.r, cnl.cy)]); label(s, d2.r + 6, d2.cy - 8, "[rejected]", "start")
    P([(c, cnl.b), (c, f2.t)])
    P([(apr.l, apr.cy), (chk.r, apr.cy)])
    P([(b, chk.b), (b, d3.t)])
    P([(b, d3.b), (b, asg.t)]); label(s, b + 8, d3.b + 18, "[assets available]", "start")
    P([(d3.l, d3.cy), (b - 135, d3.cy), (b - 135, chk.cy), (chk.l, chk.cy)])
    label(s, d3.l - 6, d3.cy - 8, "[unavailable]", "end")
    P([(b, asg.b), (b, act.t)]); P([(b, act.b), (b, cmpl.t)])
    P([(b, cmpl.b), (b, f1.t)])
    s.save("act_expedition")

# ====================================================================== SEQUENCE
def sequence(name, parts, msgs, acts, frags, gap=38):
    """parts: [(key, label, is_actor)], msgs: [(from, to, text, kind)] kind in sync/reply/self
    acts: [(key, first, last)] 1-based; frags: [(kind, guard, first, last, keyL, keyR, level)] level 0 = outer"""
    idx = {k: i for i, (k, _, _) in enumerate(parts)}
    hw = [max(110, tw(lab) + 30) for _, lab, _ in parts]
    need = [0] * len(parts)          # required gap between part i-1 and i
    for i in range(1, len(parts)):
        need[i] = max(150, (hw[i - 1] + hw[i]) / 2 + 30)
    for n, (a, b, txt, kind) in enumerate(msgs, 1):
        w = tw(f"{n} : {txt}") + 40
        if kind == "self":
            j = idx[a] + 1
            if j < len(parts): need[j] = max(need[j], w + 60)
        elif abs(idx[a] - idx[b]) == 1:
            j = max(idx[a], idx[b]); need[j] = max(need[j], w)
    X = {}; x = 90
    for i, (k, _, _) in enumerate(parts):
        if i: x += need[i]
        X[k] = x
    width = x + 160
    top = 30; head_h = 40
    # vertical positions with extra room where fragments start
    starts = {}
    ends = {}
    for fr in frags:
        starts[fr[2]] = starts.get(fr[2], 0) + 1
        ends[fr[3]] = ends.get(fr[3], 0) + 1
    Ys = []; y = top + 120
    for i in range(1, len(msgs) + 1):
        y += 30 * starts.get(i, 0)
        Ys.append(y); y += gap + 14 * ends.get(i, 0)
    Y = lambda i: Ys[i - 1]
    height = Ys[-1] + 80
    s = SVG(width, height)
    for kind, guard, f, l, kl, kr, lvl in frags:
        later = sum(1 for fr in frags if fr[2] == f and fr[6] > lvl)
        x1, x2 = X[kl] - 70 + lvl * 12, X[kr] + 80 - lvl * 12
        y1 = Y(f) - 28 - 30 * later
        y2 = Y(l) + 20 + 10 * (max(fr[6] for fr in frags) - lvl)
        s.rect(x1, y1, x2 - x1, y2 - y1)
        pw = tw(kind, 12, True) + 18
        s.poly([(x1, y1), (x1 + pw, y1), (x1 + pw, y1 + 12), (x1 + pw - 8, y1 + 20), (x1, y1 + 20)])
        s.text(x1 + 6, y1 + 15, kind, anchor="start", bold=True, size=12)
        s.text(x1 + pw + 8, y1 + 15, guard, anchor="start", size=12)
    for k, lab, actor in parts:
        cx = X[k]
        if actor:
            s.actor(cx, top - 4, "", [lab]); ly = top + 92
        else:
            w = max(110, tw(lab) + 30)
            s.rect(cx - w / 2, top + 30, w, head_h)
            s.text(cx, top + 55, lab); ly = top + 30 + head_h
        s.e.append(f'<line x1="{cx}" y1="{ly}" x2="{cx}" y2="{height-20}" stroke="#000" stroke-dasharray="6,4"/>')
    def active(k, i):
        return any(a == k and f <= i <= l for a, f, l in acts)
    for k, f, l in acts:
        y1 = Y(f) - 6; y2 = Y(l) + 10
        s.rect(X[k] - 6, y1, 12, y2 - y1)
    for i, (a, b, txt, kind) in enumerate(msgs, 1):
        y = Y(i); lab = f"{i} : {txt}"
        if kind == "self":
            x = X[a] + (6 if active(a, i) else 0)
            s.path([(x, y - 6), (x + 36, y - 6), (x + 36, y + 10), (x + 6, y + 10)], head="filled")
            s.text(x + 42, y + 2, lab, anchor="start")
            continue
        xa, xb = X[a], X[b]
        dirn = 1 if xb > xa else -1
        sx = xa + dirn * (6 if active(a, i) else 0)
        ex = xb - dirn * (6 if active(b, i) else 0)
        s.path([(sx, y), (ex, y)], dash=(kind == "reply"), head="vee" if kind == "reply" else "filled")
        if abs(idx[a] - idx[b]) == 1:
            s.text((sx + ex) / 2, y - 6, lab)
        else:   # long message: keep label inside the first gap, clear of other lifelines
            s.text(sx + dirn * 14, y - 6, lab, anchor="start" if dirn > 0 else "end")
    s.save(name)

def seq_cargo():
    parts = [("SM", "Station Manager", True), ("UI", ":PolarOpsUI", False), ("CS", ":CargoService", False),
             ("SH", ":CargoShipment", False), ("INV", ":InventoryItem", False), ("NS", ":NotificationService", False), ("AL", ":AuditLog", False)]
    msgs = [("SM", "UI", "openShipment(shipmentId)", "sync"),
            ("UI", "CS", "getShipment(id)", "sync"),
            ("CS", "UI", "shipment, packages", "reply"),
            ("SM", "UI", "confirmReceipt(verifiedPackages)", "sync"),
            ("UI", "CS", "confirmReceipt(id, packages)", "sync"),
            ("CS", "SH", "validateStatus()", "sync"),
            ("SH", "CS", "Arrived at Destination", "reply"),
            ("CS", "INV", "receive(quantity)", "sync"),
            ("INV", "INV", "createStockTransaction()", "self"),
            ("INV", "NS", "checkLowStock(item)", "sync"),
            ("NS", "SM", "lowStockAlert(item)", "sync"),
            ("CS", "SH", "updateStatus(Received, station)", "sync"),
            ("SH", "SH", "addTrackingEvent()", "self"),
            ("CS", "AL", "record(user, action)", "sync"),
            ("CS", "UI", "receiptSummary", "reply"),
            ("UI", "SM", "showMessage(\"Inventory updated\")", "reply")]
    acts = [("UI", 1, 16), ("CS", 2, 3), ("CS", 5, 15), ("SH", 6, 7), ("SH", 12, 13), ("INV", 8, 10), ("NS", 10, 11), ("AL", 14, 14)]
    frags = [("loop", "[for each package linked to an inventory item]", 8, 11, "SM", "NS", 0),
             ("alt", "[quantity <= minimumLevel]", 11, 11, "SM", "NS", 1)]
    sequence("seq_cargo", parts, msgs, acts, frags, gap=40)

def seq_emergency():
    parts = [("R", "Researcher", True), ("EC", "Emergency Coordinator", True), ("UI", ":PolarOpsUI", False),
             ("ES", ":EmergencyService", False), ("IN", ":Incident", False), ("AS", ":AssetService", False), ("NS", ":NotificationService", False)]
    msgs = [("R", "UI", "reportEmergency(category, severity, location)", "sync"),
            ("UI", "ES", "createIncident(details)", "sync"),
            ("ES", "IN", "create(status = Reported)", "sync"),
            ("ES", "NS", "notify(EMERGENCY_COORDINATOR, incident)", "sync"),
            ("NS", "EC", "emergencyAlert(incident)", "sync"),
            ("ES", "UI", "incidentId", "reply"),
            ("UI", "R", "reportSubmitted(incidentId)", "reply"),
            ("EC", "UI", "acknowledge(incidentId)", "sync"),
            ("UI", "ES", "acknowledge(incidentId)", "sync"),
            ("ES", "IN", "setStatus(Acknowledged)", "sync"),
            ("EC", "UI", "requestAvailableResources()", "sync"),
            ("UI", "AS", "findAvailableAssets(station)", "sync"),
            ("AS", "UI", "availableAssets", "reply"),
            ("EC", "UI", "assignResponder(person, asset)", "sync"),
            ("UI", "ES", "assignResponder(id, person, asset)", "sync"),
            ("ES", "AS", "assign(asset, incidentId)", "sync"),
            ("ES", "IN", "setStatus(Assigned); addAction()", "sync"),
            ("EC", "UI", "updateStatus(Resolved)", "sync"),
            ("UI", "ES", "updateStatus(id, Resolved)", "sync"),
            ("ES", "IN", "setStatus(Resolved)", "sync"),
            ("EC", "UI", "closeIncident(id)", "sync"),
            ("UI", "ES", "close(id)", "sync"),
            ("ES", "AS", "releaseAssets(incidentId)", "sync"),
            ("ES", "IN", "setStatus(Closed)", "sync")]
    acts = [("UI", 1, 7), ("ES", 2, 6), ("IN", 3, 3), ("NS", 4, 5),
            ("UI", 8, 9), ("ES", 9, 10), ("IN", 10, 10),
            ("UI", 11, 13), ("AS", 12, 13),
            ("UI", 14, 15), ("ES", 15, 17), ("AS", 16, 16), ("IN", 17, 17),
            ("UI", 18, 19), ("ES", 19, 20), ("IN", 20, 20),
            ("UI", 21, 22), ("ES", 22, 24), ("AS", 23, 23), ("IN", 24, 24)]
    sequence("seq_emergency", parts, msgs, acts, [], gap=36)

if __name__ == "__main__":
    state_cargo(); state_incident(); usecase(); act_cargo(); act_expedition_final(); seq_cargo(); seq_emergency()
    print("done")
