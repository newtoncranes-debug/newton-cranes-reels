# Why Don't Steel Wheels Slip on Steel Rails? | Episode 26
1080x1920, 60 fps, 52 s. Dark full-frame style: yellow crane in a dark factory, two-tone headline, leader labels, word-by-word subtitles as in the earlier episodes; scene in src/main.js; voiceover, script and animation steps supplied by the client.

    cd tools && npm install && cd ..
    node tools/render.mjs . events
    node tools/render.mjs . video --fps 60 --workers 1 --q ssaa=1.5 --out out/video.mp4
    python mix.py
    ffmpeg -i out/video.mp4 -i out/mix.wav -af loudnorm=I=-14:TP=-1.5 -ar 48000 -c:v libx264 -crf 17 -preset medium -c:a aac -b:a 256k -shortest -movflags +faststart out/final.mp4

Check frames: `node tools/render.mjs . stills 4 14.4 17.2 24 32.3 40 --out stills/a`, then `python tools/sheet.py stills/a`.
Use one worker: more stall the graphics card (screenshot timeout). About 7 minutes.
