# Build an EOT crane for 5 tonnes (folder ep28)

**Check before publishing:** the brief titles this "How Can a Thin Rope Lift 8 Tonnes? 🏗️ | Rope Falls Explained | Episode 25",
but the voiceover in `audio/` is the 5 t EOT crane build. Either:
- publish it under a title matching the film, e.g. "How Do You Build a Crane That Lifts 5 Tonnes? 🏗️", or
- supply the rope-falls script and voiceover, and a new film is made for that title.

The on-screen headline is `HEADLINE` in `src/main.js`. No episode number is shown (build-it-up format).

1080x1920, 60 fps, 46.48 s.

    cd tools && npm install && cd ..
    node tools/render.mjs . events
    node tools/render.mjs . video --fps 60 --workers 4 --out out/video.mp4
    python mix.py
    ffmpeg -i out/video.mp4 -i out/mix.wav -af loudnorm=I=-14:TP=-1.5 -ar 48000 -c:v libx264 -crf 19 -preset slow -c:a aac -b:a 256k -shortest -movflags +faststart out/final.mp4

Stills to check (s): 0.3, 6.5, 8.74, 13.6, 18.6, 27.5, 31.0, 32.2, 34.2, 36.2, 39, 41.3, 43.5.
