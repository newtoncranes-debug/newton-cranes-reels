# Why Don't Steel Crane Wheels Just Slip? 🏗️ | Wheel Grip Explained | Episode 26
1080x1920, 60 fps, 51.5 s. Dark style and crane of the approved films; the single-wheel close-ups follow ep26 (steel wheels on steel rails). Voiceover and script supplied by the client.

    cd tools && npm install && cd ..
    node tools/render.mjs . events
    node tools/render.mjs . video --fps 60 --workers 1 --q ssaa=1.5 --out out/video.mp4
    python mix.py
    ffmpeg -i out/video.mp4 -i out/mix.wav -af loudnorm=I=-14:TP=-1.5 -ar 48000 -c:v libx264 -crf 17 -preset medium -c:a aac -b:a 256k -shortest -movflags +faststart out/final.mp4

Check frames (one time per phrase and key moments):

    node tools/render.mjs . stills 0.3 4.2 5.3 12.5 14.1 16.9 20.3 23.8 29.2 32.6 36.2 39.3 40.6 41.3 43 46 50 --out stills

Change (2026-12-29): re-recorded voiceover (51.5 s); scene times follow the new word times automatically, so only the length and stills times here were updated.
