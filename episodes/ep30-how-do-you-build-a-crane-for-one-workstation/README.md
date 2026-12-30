# How Do You Build a Crane for One Workstation? 🏗️
Short (no episode number). 1080x1920, 60 fps, 44.7 s. Look, lights and text style from the approved Episode 27 rebuild; voiceover, script and animation steps supplied by the client.

    cd tools && npm install && cd ..
    node tools/render.mjs . events
    node tools/render.mjs . video --fps 60 --workers 1 --q ssaa=1.5 --out out/video.mp4
    python mix.py
    ffmpeg -i out/video.mp4 -i out/mix.wav -af loudnorm=I=-14:TP=-1.5 -ar 48000 -c:v libx264 -crf 17 -preset medium -c:a aac -b:a 256k -shortest -movflags +faststart out/final.mp4

One worker only: more stall the graphics card.

Check frames (one per phrase and key moments):

    node tools/render.mjs . stills 1 4.6 8.3 10.2 13.1 14.6 16.2 18.8 21.9 24.3 27.8 30.6 32.9 34.3 35.45 37.8 40 44.7 --out stills
