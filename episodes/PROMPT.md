You are building a new Newton Crane Industries animated Short ({which}), unattended. No one can answer questions: decide, build, check, finish.

Working folder: this folder ({folder}), a copy of {base}, the film whose look the client approved. Every new Short must look like it came from the same series. Read this folder's src/main.js, src/timeline.js, FACTS.md and README.md first: the scene is one short file, a pure function of t. ../ep26-why-dont-steel-wheels-slip-on-steel-rails/src/main.js is a second approved film in the same look (a mechanism close-up: wheel, motor, gearbox); read it when the topic is a part or a principle rather than a whole crane, and borrow from it. In ../HANDOVER.md only sections 6, 7 and 9 (structure, audio sync, motion) still apply; its colours, logo, cards and layout belong to older films.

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
- Dark graphite background and dark factory, light on the crane, so all focus goes to the crane and its parts. The scene fills the whole frame: no white or coloured panels at top or bottom.
- Crane in Newton yellow (#e0a51c), realistic: box girders with flanges and stiffeners, trolley, hoist with motor, gearbox and grooved drum, hook block, double-flanged wheels, rails. Reuse the parts, materials, lights, renderer and post chain already in main.js unchanged. Build new parts to the same standard (rounded edges, bolts, steel and paint materials); never plain boxes or flat 2D diagrams.
- Top left "Newton Crane Industries / HOW MACHINES WORK"; top right the transparent logo at 50% opacity, no card behind it. No website address. Leave that part of frame() as it is.
- The title question, as a two-colour headline, shows only during the opening line and is gone when phrase 1 starts. Nothing may stay on screen for the whole film except the brand name, the logo and the subtitles: no permanent title, checklist, counter or panel.
- Episode headline: {card}.
- Short text only when it helps: a small card per phrase that fades after about 2 s (red cross = problem, green tick = solution, only for problem/solution scripts), leader labels on the parts as they are named, dark plates with the orange underline.
- Word-by-word subtitles with the orange box on the spoken word: keep subs() as it is.
- Show what the line says, where it happens. If a line is about a direction, a reach or a limit, draw arrows for it (what it can do, and in red with a cross what it cannot). If a line puts a part somewhere, go close, mark the spot first ("Wheels go here"), then bring the part in with an arrow.
- A person, if shown, is worker() from main.js.
- Last phrase(s) "Newton Crane Industries / Engineering the Movement": the brand lines in frame() over the finished crane at work, subtitles off.

For "build it up" scripts (problem, then the part that solves it) follow this folder's film closely: each part appears only after its problem has been shown, and stays, so the crane grows. Use the crane type and the parts of THIS script.

## What to change
1. src/timeline.js first, because it is still cut for the copied film's script and may throw until you fix it: BRAND = just before the first brand phrase, the number of phrases that get subtitles (all before the brand phrases), and BREAK = the words that start a new subtitle group (at most 6 words on screen at a time).
2. src/main.js: the title in frame(), CARD, the times block (T(phrase, word) / Tw(phrase, 'word') from words of THIS script), CAMS, the loads and parts this topic needs, motion, labels and arrows, and window.EV. Remove what belongs only to the copied film (its crates, cards, notes, cuts). Keep Math.random seeded, keep window.DUR, window.render, window.EV and window.READY, and keep one {{ type: 'music', t: 0, a, b, end: BRAND }} event with 0 < a < b < end. Use only the sound event types that mix.py handles.
3. FACTS.md (every on-screen claim and its basis; anything not in the script is left out or marked Illustrative) and README.md (title, length, stills times): rewrite them for this Short.

Rules: technically accurate, never invent specs or numbers, label illustrative examples. Text stays between y 230 and y 1450, clear of the brand name, logo and subtitles, and inside the frame at both sides. Motion is physical: wheels turn by distance / radius, ropes follow the hook.

## Check before you finish
Frames take several seconds each here (no graphics card), so give long commands a long timeout, split them, and run at most two at once.
- Render stills at the start of every phrase and at key moments: `node tools/render.mjs . stills <t1> <t2> ... --out stills` (times in seconds; phrase start times are in src/words.js). Open each JPG with the Read tool and look: is the subject framed and visible, is text readable and not overlapping other text, subtitles or the logo, does the picture match what is being said, has the title gone after the opening line, are the arrows on the thing they describe? Fix and re-check until every still is right.
- Then check the whole film for script errors: render a still every 0.5 s from 0 to the end (DUR in src/words.js), e.g. `node tools/render.mjs . stills 0 0.5 1 1.5 ... --out stills/all`. The command stops with "PAGE ERROR" at the first time that throws; fix it and run again until every time renders. A single error anywhere ruins the whole video.
- Finally run `node tools/render.mjs . events`; it must succeed (it writes events.json).
Then stop. Reply with one line per phrase saying what is on screen.
