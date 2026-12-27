# How Do You Build a Crane That Lifts 5 Tonnes? 🏗️
1080x1920, 60 fps, 46.28 s. "Build it up" test format on the 3D crane, built by hand; voiceover supplied by the client. No episode number.

    cd tools && npm install && cd ..
    node tools/render.mjs . events
    node tools/render.mjs . video --fps 60 --workers 4 --out out/video.mp4
    python mix.py
    ffmpeg -i out/video.mp4 -i out/mix.wav -af loudnorm=I=-14:TP=-1.5 -ar 48000 -c:v libx264 -crf 19 -preset slow -c:a aac -b:a 256k -shortest -movflags +faststart out/final.mp4
