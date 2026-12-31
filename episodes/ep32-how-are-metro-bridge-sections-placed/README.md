# How Are Huge Metro Bridge Sections Placed Above a Busy Road? 🏗️ | Launching Girder Explained
1080x1920, 60 fps, 58 s. Test reel: curiosity question, no Welcome line, pieces lock in on a 120 beats per minute grid (see ../RHYTHM-REELS.md). Voiceover supplied by the client (audio/recorded.wav); tools/retime.py adds pauses between phrases and writes audio/voiceover.wav and src/words.js.

    python tools/retime.py
    cd tools && npm install && cd ..
    node tools/render.mjs . events
    node tools/render.mjs . video --fps 60 --workers 1 --q ssaa=1.5 --out out/video.mp4
    python mix.py

Then join as in ../../build.py. One worker only: more stall the graphics card.

Sound level: single-pass loudnorm leaves this mix at -16 LUFS because of the hits, so the audio was joined with `volume` to -14 LUFS plus `alimiter=limit=0.8:attack=3:release=60:level=false`.

Version 2 (client: more realistic background and crane): src/main.js has a drawn-window city, trees, street lights, vehicles, weathered steel and concrete, and a launching girder built from H sections with gussets, bolts, walkways and hydraulics. Static parts are merged with bake(). Story, timing, camera and sound are those of version 1 (out/final-v1.mp4).

Version 3 (client: perfect loop): the camera ends LOOP = 60 units (five spans) further on, so everything frame 0 sees is repeated there (buildings, trees, lamps, waiting pieces, texture steps that divide 60), traffic moves exactly 60 per film, and the title returns before the last frame. Check after any change: `node tools/render.mjs . stills 0 58` must give the same picture.

Approved by the client on 31 Dec 2026 (version 3). The voice recordings and the finished video are not in the repository (audio/ and out/ are ignored); keep a copy of audio/recorded.wav to rebuild it.
