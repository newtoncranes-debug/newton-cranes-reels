"""The three keys the office PC needs to make reels by itself. The owner copies each one and presses Enter in a window; they are encrypted by
Windows for this Windows account only (DPAPI), and kept outside the repository: %USERPROFILE%\\.newton-reels\\keys.dat.
Run again to replace them: python keys_pc.py
"""
import ctypes
import json
import os
import re
import subprocess

HOME = os.path.join(os.path.expanduser("~"), ".newton-reels")
FILE = os.path.join(HOME, "keys.dat")
CLAUDE_HOME = os.path.join(HOME, "claude")  # its own settings: the owner's plugins and notes must not change the reels
NAMES = ("REELS_TOKEN", "GEMINI_API_KEY", "CLAUDE_CODE_OAUTH_TOKEN")
LOOK = {"REELS_TOKEN": r"[0-9a-f]{64}", "GEMINI_API_KEY": r"[\w.-]{30,}", "CLAUDE_CODE_OAUTH_TOKEN": r"sk-ant-[\w-]{40,}"}  # what each key looks like


class Blob(ctypes.Structure):
    _fields_ = [("size", ctypes.c_uint), ("data", ctypes.POINTER(ctypes.c_char))]


def crypt(name, raw):
    """name: CryptProtectData or CryptUnprotectData."""
    src, out = Blob(len(raw), ctypes.cast(ctypes.create_string_buffer(raw, len(raw)), ctypes.POINTER(ctypes.c_char))), Blob()
    if not getattr(ctypes.windll.crypt32, name)(ctypes.byref(src), None, None, None, None, 0, ctypes.byref(out)):
        raise OSError("Windows could not open the keys")
    try:
        return ctypes.string_at(out.data, out.size)
    finally:
        ctypes.windll.kernel32.LocalFree(ctypes.cast(out.data, ctypes.c_void_p))


def saved():
    """What is stored so far, {} when nothing is (or it belongs to another Windows account)."""
    try:
        with open(FILE, "rb") as f:
            return json.loads(crypt("CryptUnprotectData", f.read()))
    except (OSError, ValueError):
        return {}


def load():
    """The keys as environment variables, {} until all three are there."""
    keys = saved()
    return keys if all(keys.get(n) for n in NAMES) else {}


def clipboard():
    """The text the owner copied last. (Ctrl+V does not work in every console window, so nothing has to be pasted.)"""
    return subprocess.run(["powershell", "-NoProfile", "-Command", "Get-Clipboard -Raw"], capture_output=True, encoding="utf-8", errors="replace").stdout


def forget():
    subprocess.run(["powershell", "-NoProfile", "-Command", "Set-Clipboard -Value ' '"], capture_output=True)


def save(keys):
    os.makedirs(CLAUDE_HOME, exist_ok=True)
    with open(FILE, "wb") as f:
        f.write(crypt("CryptProtectData", json.dumps(keys).encode()))


def works(name, key):
    """None when the service accepts the key, else the reason."""
    import requests
    try:
        if name == "REELS_TOKEN":
            r = requests.get("https://vishalviswan.pro/newton-reels/api.php?a=bot_list", headers={"X-Reels-Token": key}, timeout=30)
            return None if r.ok else "the Newton Reels page does not know this key"
        if name == "GEMINI_API_KEY":
            r = requests.get("https://generativelanguage.googleapis.com/v1beta/models", headers={"x-goog-api-key": key}, timeout=30)
            return None if r.ok else "Google does not accept this key"
        r = subprocess.run(["claude", "-p", "--max-turns", "1"], input="Reply with OK.", capture_output=True, encoding="utf-8", errors="replace", timeout=120,
                           env={**os.environ, name: key, "CLAUDE_CONFIG_DIR": CLAUDE_HOME})
        return None if r.returncode == 0 else "Claude does not accept this key: " + (r.stdout or r.stderr).strip()[-150:]
    except (requests.RequestException, subprocess.TimeoutExpired):
        return "no answer, please check the internet connection"


def ask():
    """The set-up window. True when all three keys work. Keys that worked are kept, so it can be stopped and continued."""
    os.makedirs(CLAUDE_HOME, exist_ok=True)
    keys = {} if load() else saved()  # all three there: the owner wants to replace them
    print("""
  NEWTON REELS: SET-UP (once)

  Three keys are needed. You do not have to paste anything:
  COPY the key, click on this window, press ENTER. It reads the copied key by itself.
  The keys are encrypted and stay on this PC.
""")
    how = {
        "REELS_TOKEN": "  1 of 3  Website key\n          Open vishalviswan.pro/newton-reels, go to the bottom, press \"Show GitHub key\", then \"Copy\".",
        "GEMINI_API_KEY": "  2 of 3  Voice key (Google Gemini)\n          Open aistudio.google.com/apikey and copy the key you use for the reels, or create one.",
        "CLAUDE_CODE_OAUTH_TOKEN": "  3 of 3  Claude key\n          Press Enter: Claude's page opens in your browser. Approve it.\n          A long key that starts with sk-ant- then appears in this window. Select it with the mouse and press Ctrl+C.",
    }
    for name in NAMES:
        print("\n" + how[name])
        if keys.get(name):
            print("          Already done.")
            continue
        if name == "CLAUDE_CODE_OAUTH_TOKEN":
            input("          ")
            subprocess.run(["claude", "setup-token"])
        while True:
            if input("          Copied? Press Enter.  (Type x and Enter to stop.) ").strip().lower() == "x":
                print("\n  Stopped. Keys that worked are kept. Click the icon again to go on.")
                return False
            found = re.search(LOOK[name], "".join(clipboard().split()))  # a long key may have been copied over two lines
            if not found:
                print("          What you copied is not this key. Please copy the key again.")
                continue
            print(f"          Key found ({len(found[0])} characters). Checking ...")
            why = works(name, found[0])
            if not why:
                keys[name] = found[0]
                save(keys)
                forget()
                print("          OK, it works and is saved.")
                break
            print("          That did not work:", why)
    print("\n  All three keys work. The first reel starts now.\n")
    return True


if __name__ == "__main__":
    ask()
    os.system("pause")
