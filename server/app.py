#!/usr/bin/env python3
"""cyq 个人网站共享记录后端：访客 / 小花 / 访客便签。

零第三方依赖，仅用 Python 标准库；SQLite + 本地图片目录持久化。
监听 127.0.0.1:8791，由 nginx 反代 /api/ 与 /uploads/。
"""
import base64
import http.cookies
import json
import os
import re
import sqlite3
import threading
import time
import uuid
from contextlib import contextmanager
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

BASE = os.environ.get("CYQ_DATA_DIR", "/var/www/cyq-data")
UPLOAD_DIR = os.path.join(BASE, "uploads")
DB_PATH = os.path.join(BASE, "site.db")
PORT = int(os.environ.get("CYQ_PORT", "8791"))
MAX_IMAGE = 2 * 1024 * 1024
MAX_NOTES = 500
MAX_BODY = 240
MAX_TITLE = 40
FILE_RE = re.compile(r"^[0-9a-f]{32}\.(jpg|png|gif)$")
RATE = {}
RATE_LOCK = threading.Lock()

os.makedirs(UPLOAD_DIR, exist_ok=True)
@contextmanager
def db_conn():
    c = sqlite3.connect(DB_PATH, timeout=10)
    try:
        yield c
        c.commit()
    finally:
        c.close()


with db_conn() as c:
    c.execute("PRAGMA journal_mode=WAL")
    c.execute("CREATE TABLE IF NOT EXISTS visits (vid TEXT PRIMARY KEY, ts INTEGER)")
    c.execute("CREATE TABLE IF NOT EXISTS flowers (vid TEXT PRIMARY KEY, ts INTEGER)")
    c.execute(
        "CREATE TABLE IF NOT EXISTS notes "
        "(id TEXT PRIMARY KEY, title TEXT, body TEXT, image TEXT, portrait INTEGER, ts INTEGER)"
    )


def now():
    return int(time.time())


def state_for(vid):
    with db_conn() as db:
        visitors = db.execute("SELECT COUNT(*) FROM visits").fetchone()[0]
        flowers = db.execute("SELECT COUNT(*) FROM flowers").fetchone()[0]
        liked = bool(vid) and db.execute("SELECT 1 FROM flowers WHERE vid=?", (vid,)).fetchone() is not None
        rows = db.execute(
            "SELECT id, title, body, image, portrait, ts FROM notes ORDER BY ts DESC LIMIT 200"
        ).fetchall()
    notes = [
        {
            "id": r[0],
            "title": r[1],
            "body": r[2],
            "date": time.strftime("%Y.%m.%d", time.localtime(r[5])),
            "image": ("/uploads/" + r[3]) if r[3] else "",
            "portrait": bool(r[4]),
            "tag": "访客",
            "uploaded": True,
        }
        for r in rows
    ]
    return {"visitors": visitors, "flowers": flowers, "liked": liked, "guestNotes": notes}


def allowed_rate(ip):
    with RATE_LOCK:
        t = time.time()
        hits = [x for x in RATE.get(ip, []) if t - x < 60]
        if len(hits) >= 12:
            return False
        hits.append(t)
        RATE[ip] = hits
        return True


def save_image(data_url):
    if not data_url:
        return "", False
    m = re.match(r"^data:image/(jpeg|png|gif);base64,([A-Za-z0-9+/=]+)$", data_url)
    if not m:
        raise ValueError("仅支持 JPG/PNG/GIF 图片")
    kind, raw_b64 = m.group(1), m.group(2)
    try:
        raw = base64.b64decode(raw_b64, validate=True)
    except Exception:
        raise ValueError("图片损坏")
    if not raw or len(raw) > MAX_IMAGE:
        raise ValueError("图片过大")
    if kind == "jpeg" and raw[:3] != b"\xff\xd8\xff":
        raise ValueError("JPEG 内容无效")
    if kind == "png" and raw[:8] != b"\x89PNG\r\n\x1a\n":
        raise ValueError("PNG 内容无效")
    if kind == "gif" and raw[:6] not in (b"GIF87a", b"GIF89a"):
        raise ValueError("GIF 内容无效")
    ext = "jpg" if kind == "jpeg" else kind
    name = uuid.uuid4().hex + "." + ext
    with open(os.path.join(UPLOAD_DIR, name), "wb") as f:
        f.write(raw)
    return name, True


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt, *args):
        pass

    def send_json(self, obj, status=200, cookie=None):
        data = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", self.headers.get("Origin", "*"))
        if cookie:
            self.send_header("Set-Cookie", cookie)
        self.end_headers()
        self.wfile.write(data)

    def vid(self):
        c = http.cookies.SimpleCookie()
        try:
            c.load(self.headers.get("Cookie", ""))
        except Exception:
            return ""
        if "cyq_vid" in c and re.match(r"^[0-9a-f]{32}$", c["cyq_vid"].value):
            return c["cyq_vid"].value
        return ""

    def cookie_for(self, vid):
        return "cyq_vid=%s; Path=/; Max-Age=31536000; SameSite=Lax" % vid

    def read_json(self):
        try:
            n = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            raise ValueError("Content-Length 无效")
        if n < 0 or n > 3 * 1024 * 1024:
            raise ValueError("请求过大")
        raw = self.rfile.read(n) if n else b"{}"
        obj = json.loads(raw.decode("utf-8"))
        if not isinstance(obj, dict):
            raise ValueError("请求体格式错误")
        return obj

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", self.headers.get("Origin", "*"))
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self):
        path = self.path.split("?", 1)[0]
        if path == "/api/state":
            self.send_json(state_for(self.vid()))
            return
        if path.startswith("/uploads/"):
            name = path[len("/uploads/"):]
            if not FILE_RE.match(name):
                self.send_json({"error": "not found"}, 404)
                return
            fp = os.path.join(UPLOAD_DIR, name)
            if not os.path.isfile(fp):
                self.send_json({"error": "not found"}, 404)
                return
            with open(fp, "rb") as f:
                data = f.read()
            ct = {"jpg": "image/jpeg", "png": "image/png", "gif": "image/gif"}[name.rsplit(".", 1)[1]]
            self.send_response(200)
            self.send_header("Content-Type", ct)
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "public, max-age=2592000")
            self.end_headers()
            self.wfile.write(data)
            return
        self.send_json({"error": "not found"}, 404)

    def do_POST(self):
        path = self.path.split("?", 1)[0]
        ip = self.headers.get("X-Real-IP") or self.client_address[0]
        if path not in ("/api/visit", "/api/flower", "/api/notes"):
            self.send_json({"error": "not found"}, 404)
            return
        if not allowed_rate(ip):
            self.send_json({"error": "操作太频繁，稍后再来"}, 429)
            return
        try:
            body = self.read_json()
            vid = self.vid()
            set_cookie = None
            if path == "/api/visit":
                if not vid:
                    vid = uuid.uuid4().hex
                    set_cookie = self.cookie_for(vid)
                    with db_conn() as db:
                        db.execute("INSERT OR IGNORE INTO visits (vid, ts) VALUES (?, ?)", (vid, now()))
                        db.commit()
                st = state_for(vid)
                st["newVisitor"] = bool(set_cookie)
                self.send_json(st, 200, set_cookie)
                return
            if not vid:
                self.send_json({"error": "缺少访客标识"}, 400)
                return
            if path == "/api/flower":
                with db_conn() as db:
                    row = db.execute("SELECT 1 FROM flowers WHERE vid=?", (vid,)).fetchone()
                    if row is None:
                        db.execute("INSERT INTO flowers (vid, ts) VALUES (?, ?)", (vid, now()))
                        db.commit()
                st = state_for(vid)
                self.send_json({"flowers": st["flowers"], "liked": True})
                return
            if path == "/api/notes":
                text = str(body.get("body") or "").strip()
                title = str(body.get("title") or "").strip() or "无题便签"
                image = body.get("image") or ""
                portrait = bool(body.get("portrait"))
                if not text:
                    self.send_json({"error": "写一句话再夹进纸叠吧"}, 400)
                    return
                if len(text) > MAX_BODY:
                    text = text[:MAX_BODY]
                if len(title) > MAX_TITLE:
                    title = title[:MAX_TITLE]
                if not isinstance(image, str):
                    self.send_json({"error": "图片格式错误"}, 400)
                    return
                with db_conn() as db:
                    cnt = db.execute("SELECT COUNT(*) FROM notes").fetchone()[0]
                if cnt >= MAX_NOTES:
                    self.send_json({"error": "纸叠已满"}, 400)
                    return
                img_name = ""
                try:
                    img_name, _ = save_image(image)
                except ValueError as e:
                    self.send_json({"error": str(e)}, 400)
                    return
                nid = "srv-" + uuid.uuid4().hex[:16]
                ts = now()
                with db_conn() as db:
                    db.execute(
                        "INSERT INTO notes (id, title, body, image, portrait, ts) VALUES (?, ?, ?, ?, ?, ?)",
                        (nid, title, text, img_name, 1 if portrait else 0, ts),
                    )
                    db.commit()
                note = {
                    "id": nid, "title": title, "body": text,
                    "date": time.strftime("%Y.%m.%d", time.localtime(ts)),
                    "image": ("/uploads/" + img_name) if img_name else "",
                    "portrait": portrait, "tag": "访客", "uploaded": True,
                }
                st = state_for(vid)
                self.send_json({"note": note, "guestNotes": st["guestNotes"],
                                "visitors": st["visitors"], "flowers": st["flowers"]})
                return
        except (ValueError, KeyError, json.JSONDecodeError) as e:
            self.send_json({"error": str(e) or "请求格式错误"}, 400)
            return
        except Exception as e:
            self.send_json({"error": "服务暂时不可用"}, 500)
            return


if __name__ == "__main__":
    srv = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        srv.server_close()
