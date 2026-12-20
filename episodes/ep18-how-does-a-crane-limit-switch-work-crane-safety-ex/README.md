# Episode 17 — How Does a Crane Limit Switch Work? 🏗️ | Crane Safety Explained | Episode 17

Final film: eot-crane-limit-switch.mp4 (1080x1920, 60 fps, 47.4 s).

## Rebuild (Git Bash, from this folder)
    cd tools && npm install && cd ..
    CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe" node tools/render.mjs . events
    CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe" node tools/render.mjs . video --fps 60 --workers 2 --out out/video.mp4
    python mix.py
    ffmpeg -i out/video.mp4 -i out/mix.wav -af loudnorm=I=-14:TP=-1.5 -ar 48000 -c:v libx264 -crf 19 -preset slow -c:a aac -b:a 256k -shortest -movflags +faststart eot-crane-limit-switch.mp4

Stills for checking: node tools/render.mjs . stills 1 3.8 6 12.5 14.8 17.8 19.8 22 25 26.6 27.6 29.8 31.5 33.5 34.8 36 37.5 40 41.5 45 --out stills
Camera test: add --q "ssaa=1&cam=px,py,pz,tx,ty,tz,follow,fov" to stills.
Text is in src/timeline.js (subtitles, cards, safety-check panel) and the tags in src/main.js. Facts behind every on-screen claim: FACTS.md.

Scene: the crane only. A plunger-type upper limit switch hangs under the trolley frame with a striker bar on the hook block (phrases 2-4); a travel limit switch on the trolley meets a striker block on the girder, and a signal line runs to a control cabinet (phrases 5-6); whole crane + safety-check panel + engineering note (phrase 7). The near girder's side plates fade out in the hoist close-up (NEARWEB in main.js). Motion: HY (hook), TX (trolley) in main.js; the hook and trolley decelerate to a stop after the switch plunger is pressed. Code from earlier episodes sits in block comments / never-called OLD_* functions.

The title card says EPISODE 17 to match the voiceover ("Welcome to Episode 17"). Word timing is in src/words.js (voiceover already aligned, 9 phrases, 47.4 s); not regenerated. The earlier failed build (mix.py KeyError 't1') came from a sound event without t1; every motor event now carries t1.
