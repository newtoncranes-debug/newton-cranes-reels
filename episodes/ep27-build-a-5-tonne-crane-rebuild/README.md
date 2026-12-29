# How Do You Build a Crane That Lifts 5 Tonnes? 🏗️ (Reel 25, rebuilt)
1080x1920, 60 fps, 43.6 s. Replaces ep27-how-do-you-build-a-crane-that-lifts-5-tonnes. Dark style and crane from Episode 26 (steel wheels); voiceover, script and animation steps supplied by the client.
Client fixes: title leaves after the opening line (no permanent checklist either); floor arrows for "one beam only covers one line"; close-up of where the wheels go under both ends.

    cd tools && npm install && cd ..
    node tools/render.mjs . events
    node tools/render.mjs . video --fps 60 --workers 1 --q ssaa=1.5 --out out/video.mp4
    python mix.py
    ffmpeg -i out/video.mp4 -i out/mix.wav -af loudnorm=I=-14:TP=-1.5 -ar 48000 -c:v libx264 -crf 17 -preset medium -c:a aac -b:a 256k -shortest -movflags +faststart out/final.mp4

One worker only: more stall the graphics card. Check frames: `node tools/render.mjs . stills 15.2 16.6 --out stills/a`, then `python tools/sheet.py stills/a`.
