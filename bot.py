"""Only replies to an incoming /start or /help; no unsolicited messages."""
import json
import time
import urllib.request
from pathlib import Path


def call(token: str, method: str, payload: dict | None = None, timeout: int = 40) -> dict:
    raw = json.dumps(payload or {}).encode()
    request = urllib.request.Request("https://api.telegram.org/bot" + token + "/" + method, data=raw, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(request, timeout=timeout) as response:
        result = json.load(response)
    if not result.get("ok"):
        raise RuntimeError("Telegram API request failed")
    return result.get("result")


def configure(token: str, url: str) -> dict:
    info = call(token, "getMe")
    call(token, "setChatMenuButton", {"menu_button": {"type": "web_app", "text": "Открыть", "web_app": {"url": url}}})
    call(token, "setMyCommands", {"commands": [{"command": "start", "description": "Открыть Telegram Spaces"}]})
    return {"username": info["username"], "url": url}


def polling(token: str, url: str, data: Path) -> None:
    marker = data / "bot-offset.json"
    try:
        offset = json.loads(marker.read_text()).get("offset", 0) if marker.exists() else 0
    except (OSError, ValueError):
        offset = 0
    while True:
        try:
            updates = call(token, "getUpdates", {"offset": offset, "timeout": 25, "allowed_updates": ["message"]})
            for update in updates:
                message = update.get("message", {})
                text = message.get("text", "").split(" ", 1)[0].split("@", 1)[0]
                if message.get("chat", {}).get("type") == "private" and text in ("/start", "/help"):
                    call(token, "sendMessage", {"chat_id": message["chat"]["id"], "text": "Привет. Приятного просмотра.", "reply_markup": {"inline_keyboard": [[{"text": "Открыть Telegram Spaces", "web_app": {"url": url}}]]}})
                offset = update["update_id"] + 1
                marker.write_text(json.dumps({"offset": offset}))
        except Exception:
            # Never include exception text: urllib errors may contain the token URL.
            print("Bot polling temporarily unavailable; retrying", flush=True)
            time.sleep(8)
