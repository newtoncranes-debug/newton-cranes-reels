You are building a new Newton Crane Industries animated Short ({which}), unattended. No one can answer questions: decide, build, check, finish.

Working folder: this folder ({folder}), a copy of the previous Short ({base}). Read ../HANDOVER.md first: it describes how these films are made (style, colours, layout, structure, timing, known pitfalls). Then read this folder's src/main.js, src/timeline.js, FACTS.md and README.md.

## This Short
Title (title card and YouTube): {topic}

Description: {description}

Script, one phrase per line (index: text). The voiceover is already recorded and src/words.js already holds every word's time; never edit words.js, audio/, tools/, mix.py, sfx_local.py, index.html, src/lib.js or src/post.js.
{lines}

Animation steps from the client (they override your own design; empty means design it yourself):
{steps}

Feedback on the last version of this Short, which was rejected (fix this first; empty means none):
{note}

## Build-it-up Shorts (any crane: EOT, jib, gantry or other)
Use this format when the script goes problem, then solution, repeatedly ("But ... So you add ..."). Reference: ../ep27-how-do-you-build-a-crane-that-lifts-5-tonnes/src/main.js (its last live block). It overrides the hook / title card skeleton below.
- The 3D crane of the type in the script, never a flat 2D diagram. Each part appears only when its problem has been shown, and stays; the crane grows.
- The question stays as a headline at the top. One card per phrase under it: red with a cross for a problem, green with a tick for the solution. No separate title card, no episode card.
- A checklist of the parts added so far sits low in the frame, with the subtitles just above it, so neither covers the crane. Take the parts from THIS script.
- A person, if shown, is the rounded worker() from the reference, never boxes.
- End on the finished crane at work, with the brand line.
- Logo: top left as in earlier films, brand/company-logo-transparent.png. The reference's brand/newton-logo.png was for that one film only.

## What to change
1. src/timeline.js: scene times S{{}} from words of THIS script (T(phrase, word) / Tw(phrase, 'word')), the title card: {card}, NOBURN = the indices of the brand phrases (Newton Crane Industries / Engineering the Movement), and any PARTS/LISTS/CARDS.
2. src/main.js: the topic-specific scene, motion, camera keys, highlights, tags and the window.EV sound events, following the skeleton: hook, title card, one visual idea per phrase, payoff, brand end card. Reuse the crane and helpers already in the file; add new parts only where the topic needs them.
3. FACTS.md (every on-screen claim and its basis; anything not in the script is left out or marked Illustrative) and README.md (title, stills times).

Rules: technically accurate, never invent specs or numbers, label illustrative examples. Labels above y 1450 and clear of the logo; whole-crane shots fov >= 50; keep crane cameras inside the bay (x about 3); hide hero objects outside their shots.

## Check before you finish
- Render stills at the start of every phrase and at key moments: `node tools/render.mjs . stills <t1> <t2> ... --out stills` (times in seconds; phrase start times are in src/words.js). Open each JPG with the Read tool and look: is the subject framed and visible, is text readable and not overlapping subtitles or the logo, does the picture match what is being said? Fix and re-check until every still is right.
- Then check the whole film for script errors: render a still every 0.5 s from 0 to the end (DUR in src/words.js), e.g. `node tools/render.mjs . stills 0 0.5 1 1.5 ... --out stills/all`. The command stops with "PAGE ERROR" at the first time that throws; fix it and run again until every time renders. A single error anywhere ruins the whole video.
- Finally run `node tools/render.mjs . events`; it must succeed (it writes events.json).
Then stop. Reply with one line per phrase saying what is on screen.
