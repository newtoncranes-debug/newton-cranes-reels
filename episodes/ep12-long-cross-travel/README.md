# Episode 12 — What Is the Difference Between Long Travel and Cross Travel?

Final film: eot-long-cross-travel.mp4 (1080x1920, 60 fps, 39.5 s).

## Rebuild (Git Bash, from this folder)
    cd tools && npm install && cd ..
    CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe" node tools/render.mjs . events
    CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe" node tools/render.mjs . video --fps 60 --workers 2 --out out/video.mp4
    python mix.py
    ffmpeg -i out/video.mp4 -i out/mix.wav -af loudnorm=I=-14:TP=-1.5 -c:v libx264 -crf 19 -preset slow -c:a aac -b:a 256k -shortest -movflags +faststart eot-long-cross-travel.mp4

Stills for checking: node tools/render.mjs . stills 2.6 12 16.6 18.2 23 24.8 27.5 30.4 34.2 38.8 --out stills
Camera test: add --q "ssaa=1&cam=px,py,pz,tx,ty,tz,follow,fov" to stills.
Text is in src/timeline.js (subtitles, cards) and the tags in src/main.js. Facts behind every on-screen claim: FACTS.md.

Word timing: the script is split at the recording's 12 pauses (tools/chunks_fine.json, merged back to 11 phrases by tools/fine2phrase.json):
python tools/align.py audio/voiceover.wav tools/chunks_fine.json /tmp/fine.json, then merge into tools/words.json and
python tools/words2js.py tools/words.json src/words.js 39.5 "tools/align.py".
