You are building a new Newton Crane Industries animated Short ({which}), unattended. No one can answer questions: decide, build, check, finish.

{start} Every new Short must look like it came from the same series. Read this folder's src/main.js, src/timeline.js, FACTS.md and README.md first: the scene is one short file, a pure function of t. ../ep26-why-dont-steel-wheels-slip-on-steel-rails/src/main.js is a second approved film in the same look (a mechanism close-up: wheel, motor, gearbox); read it when the topic is a part or a principle rather than a whole crane, and borrow from it. ../ep32-how-are-metro-bridge-sections-placed/src/main.js is the newest approved film and sets the standard for realism, sound and looping: read its helpers before you build the scene (see "Environment", "Sound" and "Loop" below). In ../HANDOVER.md only sections 6, 7 and 9 (structure, audio sync, motion) still apply; its colours, logo, cards and layout belong to older films.

## This Short
Title (YouTube): {topic}

Description: {description}

Script, one phrase per line (index: text). The voiceover is already recorded and src/words.js already holds every word's time; never edit words.js, audio/, tools/, mix.py, sfx_local.py, index.html or src/lib.js.
{lines}

Animation steps from the client (they override your own design; empty means design it yourself):
{steps}

Feedback on the last version of this Short, which was rejected (fix this first; empty means none):
{note}

## The approved look (keep all of it)
- Dark surroundings, light on the crane, so all focus goes to the crane and its parts: a dark factory for indoor topics, a city or site at night for outdoor ones. The scene fills the whole frame: no white or coloured panels at top or bottom.
- Crane in Newton yellow (#e0a51c), realistic: box girders with flanges and stiffeners, trolley, hoist with motor, gearbox and grooved drum, hook block, double-flanged wheels, rails. Reuse the parts, materials, lights, renderer and post chain already in main.js unchanged. Build new parts to the same standard (rounded edges, bolts, steel and paint materials); never plain boxes or flat 2D diagrams.
- Top left the transparent logo, small, at 70% opacity, no card behind it. No company name or "HOW MACHINES WORK" header next to it, nothing top right, no website address. Leave that part of frame() as it is.
- The title question, as a two-colour headline, shows only during the opening line and is gone when phrase 1 starts (it comes back only in the last half second, for the loop). Nothing may stay on screen for the whole film except the logo and the subtitles: no permanent title, checklist, counter or panel.
- Episode headline: {card}.
- Short text only when it helps: a small card per phrase that fades after about 2 s (red cross = problem, green tick = solution, only for problem/solution scripts), leader labels on the parts as they are named, dark plates with the orange underline.
- Word-by-word subtitles with a box in the logo's red (CAP) and white text on the spoken word: keep subs() as it is.
- Show what the line says, where it happens. If a line is about a direction, a reach or a limit, draw arrows for it (what it can do, and in red with a cross what it cannot). If a line puts a part somewhere, go close, mark the spot first ("Wheels go here"), then bring the part in with an arrow.
- A person, if shown, is worker() from main.js.
- Last phrase(s) "Newton Crane Industries / Engineering the Movement": the brand lines in frame() over the finished crane at work, subtitles off.

## Environment (approved 31 Dec 2026: realistic, not a plain model)
Borrow these from ep32's src/main.js, copy only what this topic needs, and keep its order of includes and passes:
- weather(material, ...) for worn steel, paint and concrete (dirt, streaks, a little rust); bake(group) merges static detail into one mesh per material, so detail stays cheap. Bake everything that does not move.
- Cranes from real sections: hbeam() members, gusset() plates, bolts(), walkways with handrails, ladders, hydraulics, hoses, a winch with rope on a grooved drum, floodlights and a beacon.
- Outdoors: facade() buildings with lit windows, shops with generic names (never real businesses), hazy far skyline and night sky, trees, street lamps that light the road, worn asphalt, kerbs, vehicle() traffic with lights. Indoors: the same care for walls, windows, floor, lamps and stored goods; no city.
- Glows, light pools and sky go into noAO, or their squares show in the shading pass. Keep highlights below burnt-out white.
- Loads never hang over people or moving traffic: show closed lanes, barriers or a clear floor.
- Rendering has no graphics card and a time limit. ep32's full city takes about 1.6 times as long per frame as this folder's film; do not go beyond that.

## Sound (approved 31 Dec 2026: the machine makes the rhythm)
- The score runs at 120 beats per minute: a beat every 0.5 s, counted from 0. Put every visible impact (a part locking in, a load landing, a bolt, a stop) on that grid, at the grid time nearest to the word it belongs to, and give it a sound event at the same time (land, clank, or both).
- When several like parts go in, let the hits come faster: 1 s apart, then 0.5 s, then 0.25 s, with a small counter that disappears afterwards.
- Every hit is seen as well as heard: a short camera shake and a ring of sparks (hit and burst() in ep32). Use pauses in the voice for the strongest hits. The words stay on the voiceover's own times.

## Loop (approved 31 Dec 2026: the last frame runs into the first)
- render(DUR) must give the same picture as render(0): camera, crane, load, background, lights, traffic and text. Easiest: bring everything back to its place at 0. If the camera ends somewhere else, everything frame 0 sees must be repeated there, as ep32 does with LOOP.
- Repeating motion (sway, beacon, traffic) completes whole cycles in DUR. No bright glint or flash at the join.
- Brand lines fade out about 1 s before DUR, the title is fully back 0.15 s before DUR, and the first caption is not yet visible at 0.

For "build it up" scripts (problem, then the part that solves it) follow this folder's film closely: each part appears only after its problem has been shown, and stays, so the crane grows. Use the crane type and the parts of THIS script.

## What to change
1. src/timeline.js first, because it is still cut for the copied film's script and may throw until you fix it: BRAND = just before the first brand phrase, the number of phrases that get subtitles (all before the brand phrases), and BREAK = the words that start a new subtitle group (at most 6 words on screen at a time).
2. src/main.js: the title in frame(), CARD, the times block (T(phrase, word) / Tw(phrase, 'word') from words of THIS script), CAMS, the loads and parts this topic needs, motion, labels and arrows, and window.EV. Remove what belongs only to the copied film (its crates, cards, notes, cuts). Keep Math.random seeded, keep window.DUR, window.render, window.EV and window.READY, and keep one {{ type: 'music', t: 0, a, b, end: BRAND }} event with 0 < a < b < end. Use only the sound event types that mix.py handles.
3. FACTS.md (every on-screen claim and its basis; anything not in the script is left out or marked Illustrative) and README.md (title, length, stills times): rewrite them for this Short.

Rules: technically accurate, never invent specs or numbers, label illustrative examples. Text stays between y 230 and y 1450, clear of the logo and subtitles, and inside the frame at both sides. Motion is physical: wheels turn by distance / radius, ropes follow the hook.

## Check before you finish
Frames take several seconds each here (no graphics card), so give long commands a long timeout, split them, and run at most two at once.
- Render stills at the start of every phrase and at key moments: `node tools/render.mjs . stills <t1> <t2> ... --out stills` (times in seconds; phrase start times are in src/words.js). Open each JPG with the Read tool and look: is the subject framed and visible, is text readable and not overlapping other text, subtitles or the logo, does the picture match what is being said, has the title gone after the opening line, are the arrows on the thing they describe? Fix and re-check until every still is right.
- Then check the whole film for script errors: render a still every 0.5 s from 0 to the end (DUR in src/words.js), e.g. `node tools/render.mjs . stills 0 0.5 1 1.5 ... --out stills/all`. The command stops with "PAGE ERROR" at the first time that throws; fix it and run again until every time renders. A single error anywhere ruins the whole video.
- Check the loop: `node tools/render.mjs . stills 0 <DUR> --out stills/loop`, open both and compare them closely. Any difference in background, vehicles, text or light is a glitch: fix it.
- Finally run `node tools/render.mjs . events`; it must succeed (it writes events.json).
Then stop. Reply with one line per phrase saying what is on screen.
