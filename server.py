"""Small, dependency-free server for the Telegram Spaces prototype."""
from __future__ import annotations

import hashlib
import gzip
import hmac
import json
import os
import secrets
import sqlite3
import threading
import time
import urllib.parse
from functools import lru_cache
from contextlib import contextmanager
from copy import deepcopy
from collections.abc import Iterator
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from static_files import accepts_gzip, matches_etag, read_asset

ROOT = Path(__file__).resolve().parent
WEB = ROOT / "web"
DATA = Path(os.environ.get("DATA_DIR", str(ROOT / "data")))
APP_URL = os.environ.get("APP_URL", "http://127.0.0.1:3020").rstrip("/")
SECURE_COOKIE = os.environ.get("COOKIE_SECURE", "0") == "1"
MAX_BODY = 7 * 1024 * 1024


def bot_token() -> str:
    path = Path(os.environ.get("BOT_TOKEN_FILE", str(ROOT / "secrets/telegram.env")))
    if not path.exists():
        return ""
    for line in path.read_text().splitlines():
        if line.startswith("TELEGRAM_BOT_TOKEN="):
            return line.split("=", 1)[1].strip()
    return ""


def validate_telegram(init_data: str, token: str, now: int | None = None) -> dict:
    """Validate Telegram's signed initData; never use initDataUnsafe for identity."""
    if not isinstance(init_data, str) or len(init_data) > 16384:
        raise ValueError("Invalid Telegram data")
    pairs = urllib.parse.parse_qsl(init_data, keep_blank_values=True)
    fields = dict(pairs)
    if len(fields) != len(pairs) or not token:
        raise ValueError("Invalid Telegram data")
    supplied_hash = fields.pop("hash", "")
    check = "\n".join(f"{key}={fields[key]}" for key in sorted(fields))
    secret = hmac.digest(b"WebAppData", token.encode(), "sha256")
    expected = hmac.new(secret, check.encode(), hashlib.sha256).hexdigest()
    if not supplied_hash or not hmac.compare_digest(supplied_hash, expected):
        raise ValueError("Invalid Telegram signature")
    now = int(time.time()) if now is None else now
    auth_date = int(fields.get("auth_date", "0"))
    if now - auth_date > 86400 or auth_date > now + 60:
        raise ValueError("Expired Telegram data")
    user = json.loads(fields.get("user", "{}"))
    if not isinstance(user.get("id"), int) or user["id"] <= 0:
        raise ValueError("Missing Telegram user")
    return user


@contextmanager
def connect() -> Iterator[sqlite3.Connection]:
    """Commit/rollback the transaction and always release the connection."""
    db = sqlite3.connect(DATA / "prototype.sqlite", timeout=15)
    db.row_factory = sqlite3.Row
    try:
        with db:
            yield db
    finally:
        db.close()


def init_db() -> None:
    DATA.mkdir(parents=True, exist_ok=True)
    (DATA / "uploads").mkdir(exist_ok=True)
    with connect() as db:
        db.executescript("""
        PRAGMA journal_mode=WAL;
        CREATE TABLE IF NOT EXISTS users (
            user_key TEXT PRIMARY KEY, state TEXT NOT NULL,
            version INTEGER NOT NULL DEFAULT 1, updated_at INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS sessions (
            token_hash TEXT PRIMARY KEY, user_key TEXT NOT NULL,
            expires_at INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS uploads (
            id TEXT PRIMARY KEY, user_key TEXT NOT NULL, mime TEXT NOT NULL,
            original_name TEXT NOT NULL
        );
        """)


@lru_cache(maxsize=8)
def read_document(path: Path, modified: int) -> dict:
    """Cache immutable fixtures, never mutable session state."""
    return json.loads(path.read_text())


def document(name: str) -> dict:
    path = WEB / name
    return deepcopy(read_document(path, path.stat().st_mtime_ns))


def initial_state() -> dict:
    state = document("seed.json")
    for space in state["spaces"]:
        if "hub" not in space:
            space["hub"] = hub_for(space)
    dashboard_defaults(state)
    return state


def dashboard_defaults(state: dict) -> None:
    state["settings"].setdefault("dashboard", {"pinnedApps":["notes", "wallet", "bots", "store"]})
    state["settings"].setdefault("organizer", {"checklists":[{"id":"first-list", "title":"Подготовка к поездке", "items":[{"text":"Выбрать маршрут", "done":True}, {"text":"Проверить снаряжение", "done":False}, {"text":"Забронировать жильё", "done":False}]}]})
    for contact in state["contacts"]:
        contact.setdefault("tags", ["Коллеги" if contact.get("roleId") in ("astra", "north") else "Творчество" if contact.get("roleId") == "creator" else "Личные"])
        contact.setdefault("memberships", [{"spaceId":sid, "role":contact.get("occupation", "Участник")} for sid in contact.get("spaceIds", [])])
    state["settings"]["schemaVersion"] = 5


def hub_for(space: dict) -> dict:
    path = WEB / "hubs.json"
    templates = read_document(path, path.stat().st_mtime_ns)
    hub = deepcopy(templates.get(space["id"], templates["_default"]))
    if not hub["folders"]:
        hub["folders"] = [{"id":"general", "name":"Общие", "parentId":"", "chatIds":[c["id"] for c in space["chats"]]}]
    for post in hub["posts"]:
        post["roleId"] = space.get("roleId", "personal")
    return hub


def valid_space_role_changes(previous: list, incoming: list) -> bool:
    old_spaces = {s['id']: s for s in previous}
    for space in incoming:
        old = old_spaces.get(space['id'])
        if not old or old.get('membership') == 'owner':
            continue
        member = old.get('membership') in ('owner', 'admin', 'member')
        if not member and old.get('visibility') != space.get('visibility'):
            return False
        if space.get('membership') == old.get('membership') and space.get('role') == old.get('role'):
            continue
        # A non-owner may leave their space, never grant themselves new rights.
        if member and space.get('membership') == 'none' and space.get('role') == '' and space.get('visibility') == old.get('visibility') and space.get('roleId') == old.get('roleId'):
            continue
        # Joining an already open space grants ordinary membership only.
        if not member and old.get('visibility') == 'public' and space.get('visibility') == 'public' and space.get('membership') == 'member' and space.get('role') == 'Участник' and space.get('roleId') == old.get('roleId'):
            continue
        return False
    return True


def valid_state(state: object) -> bool:
    if not isinstance(state, dict):
        return False
    expected = {"profile", "posts", "notes", "spaces", "messages", "settings", "following", "bookmarks", "collections", "roles", "contacts", "chats", "stories"}
    if set(state) != expected:
        return False
    if not all(isinstance(state[key], list) for key in ("posts", "notes", "spaces", "following", "bookmarks", "collections", "roles", "contacts", "chats", "stories")):
        return False
    if not all(isinstance(state[key], dict) for key in ("profile", "messages", "settings")):
        return False
    if not all(isinstance(state["profile"].get(k), str) for k in ("name", "username", "bio", "city", "occupation")):
        return False
    if not all(isinstance(r, dict) and isinstance(r.get("profile"), dict) and r["profile"].get("id") == state["profile"].get("id") and r["profile"].get("username") == state["profile"]["username"] for r in state["roles"]):
        return False
    return len(json.dumps(state, ensure_ascii=False)) < 500_000


class Handler(BaseHTTPRequestHandler):
    server_version = "TelegramSpaces"

    def log_message(self, fmt: str, *args: object) -> None:
        # Avoid logging query strings, headers, Telegram data and request bodies.
        print(f"http {self.command} {urllib.parse.urlsplit(self.path).path} {str(args[1]) if len(args) > 1 else ''}", flush=True)

    def reply(self, code: int, data: object, cookie: str | None = None) -> None:
        raw = json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode()
        compressed = len(raw) > 1024 and accepts_gzip(self.headers.get("Accept-Encoding", ""))
        if compressed:
            raw = gzip.compress(raw, compresslevel=5, mtime=0)
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Vary", "Accept-Encoding")
        if compressed:
            self.send_header("Content-Encoding", "gzip")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        if cookie:
            self.send_header("Set-Cookie", cookie)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(raw)

    def body(self) -> dict:
        size = int(self.headers.get("Content-Length", "0"))
        if size <= 0 or size > MAX_BODY:
            raise ValueError("Слишком большой запрос")
        content = json.loads(self.rfile.read(size))
        if not isinstance(content, dict):
            raise ValueError("Ожидается JSON-объект")
        return content

    def same_origin(self) -> bool:
        origin = self.headers.get("Origin")
        if not origin:
            return self.headers.get("Sec-Fetch-Site") != "cross-site"
        return urllib.parse.urlsplit(origin).netloc == self.headers.get("Host")

    def session_user(self) -> str | None:
        cookies = SimpleCookie()
        try:
            cookies.load(self.headers.get("Cookie", ""))
            session = cookies.get("spaces_session")
        except Exception:
            return None
        if not session:
            return None
        digest = hashlib.sha256(session.value.encode()).hexdigest()
        with connect() as db:
            row = db.execute("SELECT user_key FROM sessions WHERE token_hash=? AND expires_at>?", (digest, int(time.time()))).fetchone()
        return row["user_key"] if row else None

    def do_HEAD(self) -> None:
        self.do_GET()

    def do_GET(self) -> None:
        path = urllib.parse.unquote(urllib.parse.urlsplit(self.path).path)
        if path == "/healthz":
            self.reply(200, {"ok": True, "app": "telegram-spaces"})
            return
        if path == "/api/state":
            user = self.session_user()
            if not user:
                self.reply(401, {"error": "Откройте приложение заново"})
                return
            self.reply(200, {"state": initial_state(), "version": 0, "ephemeral": True})
            return
        if path.startswith("/api/"):
            self.reply(404, {"error": "Не найдено"})
            return
        if path.startswith("/uploads/"):
            user = self.session_user()
            name = path.removeprefix("/uploads/")
            if not user:
                self.reply(401, {"error": "Нужна сессия"})
                return
            with connect() as db:
                item = db.execute("SELECT mime FROM uploads WHERE id=? AND user_key=?", (name, user)).fetchone()
            if not item:
                self.reply(404, {"error": "Не найдено"})
                return
            self.file(DATA / "uploads" / name, item["mime"], private=True)
            return
        target = (WEB / (path.lstrip("/") or "index.html")).resolve()
        if not target.is_relative_to(WEB.resolve()) or not target.is_file() or target.name.startswith("."):
            self.reply(404, {"error": "Не найдено"})
            return
        self.file(target)

    def file(self, path: Path, mime: str | None = None, private: bool = False) -> None:
        if private:
            raw = path.read_bytes()
            unchanged = False
            compressed = False
        else:
            asset = read_asset(path)
            mime = mime or asset.mime
            compressed = asset.compressed is not None and accepts_gzip(self.headers.get("Accept-Encoding", ""))
            raw = asset.compressed if compressed else asset.raw
            unchanged = matches_etag(self.headers.get("If-None-Match", ""), asset.etag)
        mime = mime or "application/octet-stream"
        self.send_response(304 if unchanged else 200)
        if not private:
            self.send_header("ETag", asset.etag)
            self.send_header("Vary", "Accept-Encoding")
        if compressed:
            self.send_header("Content-Encoding", "gzip")
        self.send_header("Content-Type", mime + ("; charset=utf-8" if mime.startswith("text/") or mime in ("application/javascript", "application/json") else ""))
        if not unchanged:
            self.send_header("Content-Length", str(len(raw)))
        versioned = path.suffix in (".js", ".css", ".json") and bool(urllib.parse.parse_qs(urllib.parse.urlsplit(self.path).query).get("v"))
        if private:
            cache = "private, no-store"
        elif versioned:
            cache = "public, max-age=31536000, immutable"
        elif path.suffix in (".html", ".js", ".css", ".json"):
            cache = "no-cache"
        else:
            cache = "public, max-age=86400"
        self.send_header("Cache-Control", cache)
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "same-origin")
        self.send_header("Content-Security-Policy", "default-src 'self'; script-src 'self' https://telegram.org; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; font-src 'self'; base-uri 'self'; object-src 'none'; form-action 'self'")
        self.end_headers()
        if not unchanged and self.command != "HEAD":
            self.wfile.write(raw)

    def do_POST(self) -> None:
        self.mutate()

    def do_PUT(self) -> None:
        self.mutate()

    def mutate(self) -> None:
        if not self.same_origin():
            self.reply(403, {"error": "Недопустимый источник запроса"})
            return
        path = urllib.parse.urlsplit(self.path).path
        try:
            if self.command == "POST" and path == "/api/session":
                payload = self.body()
                init_data = payload.get("initData", "")
                if init_data:
                    try:
                        tg_user = validate_telegram(init_data, bot_token())
                    except (ValueError, TypeError, json.JSONDecodeError):
                        self.reply(401, {"error": "Не удалось подтвердить вход Telegram. Откройте мини-апп заново."})
                        return
                    user_key = "tg:" + str(tg_user["id"])
                else:
                    user_key = self.session_user() or "demo:" + secrets.token_hex(16)
                now = int(time.time())
                new_session = secrets.token_urlsafe(32)
                with connect() as db:
                    db.execute("BEGIN IMMEDIATE")
                    db.execute("DELETE FROM sessions WHERE expires_at<?", (now,))
                    db.execute("INSERT INTO sessions VALUES(?,?,?)", (hashlib.sha256(new_session.encode()).hexdigest(), user_key, now + 30 * 86400))
                cookie = f"spaces_session={new_session}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000" + ("; Secure" if SECURE_COOKIE else "")
                self.reply(200, {"state": initial_state(), "version": 0, "ephemeral": True, "mode": "telegram" if user_key.startswith("tg:") else "demo"}, cookie)
                return
            user = self.session_user()
            if not user:
                self.reply(401, {"error": "Нужна сессия"})
                return
            if self.command == "PUT" and path == "/api/state":
                payload = self.body()
                state = payload.get("state")
                if not valid_state(state):
                    self.reply(400, {"error": "Некорректное состояние"})
                    return
                version = payload.get("version")
                if type(version) is not int or version < 0:
                    self.reply(400, {"error": "Некорректная версия"})
                    return
                if not valid_space_role_changes(initial_state()["spaces"], state["spaces"]):
                    self.reply(403, {"error": "Роль назначается администрацией пространства"})
                    return
                # Older open clients may still PUT; demo actions are never retained.
                self.reply(200, {"ok": True, "version": version + 1, "ephemeral": True})
                return
            if self.command == "POST" and path == "/api/upload":
                import base64
                payload = self.body()
                raw = base64.b64decode(payload.get("data", ""), validate=True)
                kind = "image/png" if raw.startswith(b"\x89PNG\r\n\x1a\n") else "image/jpeg" if raw.startswith(b"\xff\xd8\xff") else "image/webp" if raw.startswith(b"RIFF") and raw[8:12] == b"WEBP" else None
                if not kind or len(raw) > 5 * 1024 * 1024:
                    self.reply(400, {"error": "Выберите JPG, PNG или WebP до 5 МБ"})
                    return
                with connect() as db:
                    count = db.execute("SELECT COUNT(*) FROM uploads WHERE user_key=?", (user,)).fetchone()[0]
                    if count >= 40:
                        self.reply(400, {"error": "Достигнут лимит фотографий прототипа"})
                        return
                    name = secrets.token_hex(18)
                    (DATA / "uploads" / name).write_bytes(raw)
                    db.execute("INSERT INTO uploads VALUES(?,?,?,?)", (name, user, kind, str(payload.get("name", "Фото"))[:180]))
                self.reply(201, {"url": "/uploads/" + name})
                return
            self.reply(404, {"error": "Не найдено"})
        except (ValueError, TypeError, KeyError, OverflowError):
            self.reply(400, {"error": "Некорректный запрос"})
        except (sqlite3.Error, OSError):
            self.reply(503, {"error": "Не удалось сохранить данные. Повторите действие."})


def main() -> None:
    init_db()
    if os.environ.get("BOT_POLLING") == "1" and bot_token():
        from bot import polling
        threading.Thread(target=polling, args=(bot_token(), APP_URL, DATA), daemon=True).start()
    server = ThreadingHTTPServer(("0.0.0.0", int(os.environ.get("PORT", "8080"))), Handler)
    print("Telegram Spaces listening on port " + str(server.server_port), flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()
