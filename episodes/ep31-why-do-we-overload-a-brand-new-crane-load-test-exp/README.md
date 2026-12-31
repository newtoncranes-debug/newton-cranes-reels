# Why Do We Overload a Brand New Crane? 🏗️ | Load Test Explained | Episode 28
1080x1920, 60 fps, 39.3 s. Dark style and crane from Episode 26 and the rebuilt "5 tonne crane" Short; voiceover, script and animation steps supplied by the client. The script has no welcome line, so the "Episode 28: Crane Load Test" headline runs over "It's called a load test".

    cd tools && npm install && cd ..
    node tools/render.mjs . events
    node tools/render.mjs . video --fps 60 --workers 1 --q ssaa=1.5 --out out/video.mp4
    python mix.py
    ffmpeg -i out/video.mp4 -i out/mix.wav -af loudnorm=I=-14:TP=-1.5 -ar 48000 -c:v libx264 -crf 17 -preset medium -c:a aac -b:a 256k -shortest -movflags +faststart out/final.mp4

Check frames: `node tools/render.mjs . stills 2.8 6 7.6 11 14 17.4 18.5 20.2 23.5 26 28.9 31.9 34.2 37 --out stills`.
