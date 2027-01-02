# How Does a Tower Crane Grow With the Building? 🏗️
1080x1920, 60 fps, 62 s. Version 3, approved 2 Jan 2027 as the look for new Shorts, after the client's reference reel: bright pale studio, a town of plain white models that fades into the distance, realistic yellow crane, white name tags with red pointer lines, navy and red lettering. Crane, timing and sound are those of version 2; the loads are new (floor planks, bar bundles, formwork packs, see FACTS.md). Loop: the camera goes down to a framed picture on the floor, which is the first picture. Versions 1 (night city) and 2 (blueprint desk) were replaced.

    python tools/retime.py
    cd tools && npm install && cd ..
    node tools/render.mjs . events
    node tools/render.mjs . video --fps 60 --workers 1 --q ssaa=1.5 --out out/video.mp4
    python mix.py

Then join as in ../../build.py, with the sound raised by `volume` to -14 LUFS plus `alimiter=limit=0.8:attack=3:release=60:level=false`. Loop check: stills 0 and 62 must be identical. Voiceover, script and animation steps supplied by the client (audio/recorded.wav, not in the repository).
