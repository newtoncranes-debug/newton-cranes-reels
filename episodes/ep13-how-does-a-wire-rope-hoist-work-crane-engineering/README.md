# Episode 13 — How Does a Wire Rope Hoist Work? | Crane Engineering Explained

Final film: eot-wire-rope-hoist.mp4 (1080x1920, 60 fps, 50.3 s).

## Rebuild (Git Bash, from this folder)
    cd tools && npm install && cd ..
    CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe" node tools/render.mjs . events
    CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe" node tools/render.mjs . video --fps 60 --workers 2 --out out/video.mp4
    python mix.py
    ffmpeg -i out/video.mp4 -i out/mix.wav -af loudnorm=I=-14:TP=-1.5 -ar 48000 -c:v libx264 -crf 19 -preset slow -c:a aac -b:a 256k -shortest -movflags +faststart eot-wire-rope-hoist.mp4

Stills for checking: node tools/render.mjs . stills 2 5 9 14.9 16.6 19.5 22.5 25 28.2 30.4 32.5 33.9 35.8 37.5 39 42 47 --out stills
Camera test: add --q "ssaa=1&cam=px,py,pz,tx,ty,tz,follow,fov" to stills.
Text is in src/timeline.js (subtitles, cards) and the tags in src/main.js. Facts behind every on-screen claim: FACTS.md.
src/main.js still holds the Episode 12 motion and render code inside block comments (reference only).

Word timing is in src/words.js (voiceover already aligned, 10 phrases, 50.31 s); not regenerated.
