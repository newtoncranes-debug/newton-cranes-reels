# Gantry Crane or EOT Crane: Which One Do You Need? 🏗️ (Episode 30)
1080x1920, 60 fps, 45.06 s. A 20 m gantry crane in a white steel yard and a smaller EOT crane in a white bay work from the first second, both lifting a 10 t steel coil. The film shows where each crane carries its load (legs on ground rails, or runway beams on the building's columns), the sum W = m g, and the leg reactions R_B = W x / L with a live bar graph. Calculations are engineering overlays (leaders, dimensions, force vectors to one scale with a scale bar, live graph). Look of ep50/ep55: pale world of plain white models, realistic yellow crane. Loop: camera, cranes, load and text at the end equal those at 0. Voiceover, script and animation steps supplied by the client (audio/recorded.wav, not in the repository).

Stills to check: 0, 5, 13, 16.5, 19.5, 23.6, 29.8, 33, 36.5, 39.5, 42, 45.06.

    cd tools && npm install && cd ..
    node tools/render.mjs . events
    node tools/render.mjs . video --fps 60 --workers 1 --q ssaa=1.5 --out out/video.mp4
    python mix.py

Then join as in ../../build.py, with the sound raised by `volume` to -14 LUFS plus `alimiter=limit=0.8:attack=3:release=60:level=false`. Loop check: stills 0 and 45.06 must be identical.

Version 2 (layout corrected by hand, 2 Jan 2027; scene, sums and voice unchanged): no text runs over the crane, the coils, the building's edges or another text (`node tools/render.mjs . layout` says ok); leg loads stand under the bars of the graph; the crossed-out roof became the words "no building needed"; the closing lines stand together in the sky.
