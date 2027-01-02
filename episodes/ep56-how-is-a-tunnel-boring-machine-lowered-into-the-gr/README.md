# How Is a Tunnel Boring Machine Lowered Into the Ground? 🏗️ | Heavy Lift Explained
1080x1920, 60 fps, 44.76 s, no episode number. A yellow gantry crane lowers the cutter head and two shields of a tunnel boring machine into a cut-open launch shaft; the pieces are bolted together. Overlays: W = m g, sling force T = W / (4 sin 60°), live depth graph. Look of ep50 (pale world of plain white models, realistic yellow crane); town of white models from ep55. Loop: the last frame is the first frame (the teaser state in `stateAt()`). Voiceover and script supplied by the client (audio/recorded.wav, not in the repository). Every on-screen claim is listed in FACTS.md.

    cd tools && npm install && cd ..
    node tools/render.mjs . events
    node tools/render.mjs . video --fps 60 --workers 1 --q ssaa=1.5 --out out/video.mp4
    python mix.py

Then join as in ../../build.py, with the sound raised by `volume` to -14 LUFS plus `alimiter=limit=0.8:attack=3:release=60:level=false`.

Check stills (seconds): 0, 4.2, 8.1, 10.8, 14, 16.2, 19.6, 21.8, 25.8, 29.5, 33.1, 35.9, 40.6, 44.76. Loop check: stills 0 and 44.76 must be identical.

Version 2 (layout corrected by hand, 2 Jan 2027; scene, sums and voice unchanged): headline and brand lines over plain sky with the whole crane below them; the shields wait further away so the cutter head is fully in view; labels, sums, counters and the graph stand on sky, ground or soil; workers stand outside the rails.
