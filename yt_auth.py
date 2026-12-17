"""One-time YouTube sign-in for the publisher. Run on your PC:  python yt_auth.py

It asks for the OAuth client ID and secret (Google Cloud > APIs & Services > Credentials, type "Desktop app"),
opens Google's sign-in page, and prints the refresh token to store as the GitHub secret YT_REFRESH_TOKEN.
Only permission requested: upload videos to the channel you pick.
"""
import http.server
import secrets
import sys
import urllib.parse
import webbrowser

import requests

SCOPE = "https://www.googleapis.com/auth/youtube.upload"


def main():
    client_id = input("OAuth client ID: ").strip()
    client_secret = input("OAuth client secret: ").strip()
    state = secrets.token_urlsafe(16)
    got = {}

    class Handler(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            if q.get("state", [""])[0] == state:
                got.update({k: v[0] for k, v in q.items()})
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.end_headers()
            self.wfile.write("<h2>Done. You can close this tab and go back to the terminal.</h2>".encode())

        def log_message(self, *a):
            pass

    srv = http.server.HTTPServer(("127.0.0.1", 0), Handler)
    redirect = f"http://127.0.0.1:{srv.server_port}"
    url = "https://accounts.google.com/o/oauth2/v2/auth?" + urllib.parse.urlencode({
        "client_id": client_id, "redirect_uri": redirect, "response_type": "code", "scope": SCOPE,
        "access_type": "offline", "prompt": "consent", "state": state})
    print("\nOpening Google sign-in. Pick the Newton Cranes YouTube channel.\nIf no browser opens, paste this link:\n" + url)
    webbrowser.open(url)
    while "code" not in got and "error" not in got:
        srv.handle_request()
    if "error" in got:
        sys.exit("Sign-in was cancelled: " + got["error"])

    r = requests.post("https://oauth2.googleapis.com/token", timeout=60, data={
        "code": got["code"], "client_id": client_id, "client_secret": client_secret,
        "redirect_uri": redirect, "grant_type": "authorization_code"})
    if not r.ok or "refresh_token" not in r.json():
        sys.exit(f"Google refused: {r.status_code} {r.text[:300]}")
    print("\nAdd these three GitHub secrets (newton-cranes-reels > Settings > Secrets and variables > Actions):")
    print("  YT_CLIENT_ID      =", client_id)
    print("  YT_CLIENT_SECRET  = (the secret you just pasted)")
    print("  YT_REFRESH_TOKEN  =", r.json()["refresh_token"])


if __name__ == "__main__":
    main()
