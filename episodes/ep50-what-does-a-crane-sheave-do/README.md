# What is that small wheel doing? (crane sheave) 🏗️
1080x1920, 60 fps, 72 s. Version 3: calculations as engineering overlays (client's rules: thin leaders, dimensions, force vectors to scale, formula then values then result, live graph, one calculation at a time, no tags, ticks or crosses). Look of ep41 (white world, realistic yellow crane, white tags, navy and red lettering), indoors: a pale hall of plain white columns, machines and goods. Crane parts from ep27-build-a-5-tonne-crane-rebuild, hook block, rope, sheaves and hoist are new. Loop: the crane is lifting at the same height and speed at the end as at the start. Voiceover, script and animation steps supplied by the client (audio/recorded.wav, not in the repository). The chime is 4 dB lower than in ep41, as the client asked.

    python tools/retime.py
    cd tools && npm install && cd ..
    node tools/render.mjs . events
    node tools/render.mjs . video --fps 60 --workers 1 --q ssaa=1.5 --out out/video.mp4
    python mix.py

Then join as in ../../build.py, with the sound raised by `volume` to -14 LUFS plus `alimiter=limit=0.8:attack=3:release=60:level=false`. Loop check: stills 0 and 72 must be identical.
