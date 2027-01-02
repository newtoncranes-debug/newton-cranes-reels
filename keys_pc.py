"""The three keys the office PC needs to make reels by itself. They are typed in by the owner in a window, encrypted by
Windows for this Windows account only (DPAPI), and kept outside the repository: %USERPROFILE%\\.newton-reels\\keys.dat.
Run again to replace them: python keys_pc.py
"""
import ctypes
import getpass
import json
import os
import subprocess

HOME = os.path.join(os.path.expanduser("~"), ".newton-reels")
FILE = os.path.join(HOME, "keys.dat")
CLAUDE_HOME = os.path.join(HOME, "claude")  # its own settings: the owner's plugins and notes must not change the reels
NAMES = ("REELS_TOKEN", "GEMINI_API_KEY", "CLAUDE_CODE_OAUTH_TOKEN")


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


def load():
    """The keys as environment variables, {} when they are not set up (or belong to another Windows account)."""
    try:
        with open(FILE, "rb") as f:
            keys = json.loads(crypt("CryptUnprotectData", f.read()))
    except (OSError, ValueError):
        return {}
    return keys if all(keys.get(n) for n in NAMES) else {}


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
    """The set-up window. True when all three keys work."""
    os.makedirs(CLAUDE_HOME, exist_ok=True)
    print("""
  NEWTON REELS: SET-UP (once)

  Three keys are needed. Copy each one, paste it here (Ctrl+V or right click) and press Enter.
  Nothing is shown while you paste. The keys are encrypted and stay on this PC.
""")
    how = {
        "REELS_TOKEN": "  1 of 3  Website key\n          Open vishalviswan.pro/newton-reels, go to the bottom, press \"Show GitHub key\", then Copy.",
        "GEMINI_API_KEY": "  2 of 3  Voice key (Google Gemini)\n          Open aistudio.google.com/apikey and copy the key you use for the reels, or create one.",
        "CLAUDE_CODE_OAUTH_TOKEN": "  3 of 3  Claude key\n          Press Enter here to open Claude's page in your browser, and approve it. A long key then appears in this window: copy it.",
    }
    keys = {}
    for name in NAMES:
        print("\n" + how[name])
        if name == "CLAUDE_CODE_OAUTH_TOKEN":
            input("          ")
            subprocess.run(["claude", "setup-token"])
        while True:
            key = "".join(getpass.getpass("          Paste the key and press Enter (empty: stop): ").split())
            if not key:
                print("\n  Stopped. Nothing was saved. Click the icon again when you have the keys.")
                return False
            print("          Checking ...")
            why = works(name, key)
            if not why:
                print("          OK")
                keys[name] = key
                break
            print("          That did not work:", why)
    save(keys)
    print("\n  All three keys work and are saved.\n")
    return True


if __name__ == "__main__":
    ask()
    os.system("pause")
