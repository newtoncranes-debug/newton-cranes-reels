# How Does a Tower Crane Grow With the Building? With the calculations 🏗️
1080x1920, 60 fps, 56 s (version 2: faster, no long pauses). Scene of ep41 (white town, yellow tower crane) with the engineering overlays of ep50. New here: client's own values, two rams with two strokes of 1.5 m, a 2 t balance section, a zoom into the front ram of the climbing frame, which opens in place and shows its real piston during the first stroke, ten sections in the time-lapse, wall ties. Loop: the camera goes down to a framed picture on the floor, which is the first picture. Voiceover, script and animation steps supplied by the client (audio/recorded.wav, not in the repository); tools/retime.py adds pauses, also before "step by step", so the rams push while the words are said.

    python tools/retime.py
    cd tools && npm install && cd ..
    node tools/render.mjs . events
    node tools/render.mjs . video --fps 60 --workers 1 --q ssaa=1.5 --out out/video.mp4
    python mix.py

Then join as in ../../build.py, with the sound raised by `volume=5.3dB` plus `alimiter=limit=0.8:attack=3:release=60:level=false`. Loop check: stills 0 and 56 must be identical.
