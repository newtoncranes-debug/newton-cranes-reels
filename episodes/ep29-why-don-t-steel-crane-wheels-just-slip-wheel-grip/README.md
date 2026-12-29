# Why Don't Steel Crane Wheels Just Slip? 🏗️ | Wheel Grip Explained | Episode 26
1080x1920, 60 fps, 48.0 s. Dark style and crane of the approved films; the single-wheel close-ups follow ep26 (steel wheels on steel rails). Voiceover and script supplied by the client.

    cd tools && npm install && cd ..
    node tools/render.mjs . events
    node tools/render.mjs . video --fps 60 --workers 1 --q ssaa=1.5 --out out/video.mp4
    python mix.py
    ffmpeg -i out/video.mp4 -i out/mix.wav -af loudnorm=I=-14:TP=-1.5 -ar 48000 -c:v libx264 -crf 17 -preset medium -c:a aac -b:a 256k -shortest -movflags +faststart out/final.mp4

Check frames (one time per phrase and key moments):

    node tools/render.mjs . stills 0.3 3.9 5.5 12.3 13.8 15.6 18.8 22.2 25.9 29.0 31.0 34.3 37.0 37.8 39.2 41.2 44.6 --out stills
