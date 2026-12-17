# Episode 13 — How Does a Wire Rope Hoist Work? 🏗️ | Crane Engineering Explained

Final film: eot-wire-rope-hoist.mp4 (1080x1920, 60 fps, 58.1 s).

## Rebuild (Git Bash, from this folder)
    cd tools && npm install && cd ..
    CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe" node tools/render.mjs . events
    CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe" node tools/render.mjs . video --fps 60 --workers 2 --out out/video.mp4
    python mix.py
    ffmpeg -i out/video.mp4 -i out/mix.wav -af loudnorm=I=-14:TP=-1.5 -ar 48000 -c:v libx264 -crf 19 -preset slow -c:a aac -b:a 256k -shortest -movflags +faststart eot-wire-rope-hoist.mp4

Stills for checking: node tools/render.mjs . stills 0.5 13.5 16.4 20 26.2 28.8 32.8 37 41.6 45.2 47 48.2 51 56 --out stills
Camera test: add --q "ssaa=1&cam=px,py,pz,tx,ty,tz,follow,fov" to stills.
Text is in src/timeline.js (subtitles, cards) and the tags in src/main.js. Facts behind every on-screen claim: FACTS.md.

Timing: the voiceover starts at 12.3 s (words in src/words.js, DUR 58.06 s); the first 12 s show the whole crane with the steel load on the floor.
Phrases: 0 hook, 1 title card, 2 meet the hoist, 3 motor, 4 gearbox, 5 drum + rope, 6 pulleys + hook block, 7 lift/lower, 8 payoff, 9 brand end card.
