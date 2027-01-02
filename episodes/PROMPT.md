You are building a new Newton Crane Industries animated Short ({which}), unattended. No one can answer questions: decide, build, check, finish.

{start} Every new Short must look like it came from the same series. Read this folder's src/main.js, src/timeline.js, FACTS.md and README.md first: the scene is one short file, a pure function of t. It sets the look, the accuracy and the realism of every new Short. Borrow parts from the other approved films when the topic needs them, and put them into this folder's look: ../ep27-build-a-5-tonne-crane-rebuild/src/main.js (overhead crane: box girders, trolley, hoist with motor, gearbox and grooved drum, rails), ../ep26-why-dont-steel-wheels-slip-on-steel-rails/src/main.js (close-up of a mechanism: wheel, motor, gearbox), ../ep32-how-are-metro-bridge-sections-placed/src/main.js (launching girder, winch, hydraulics). Take the machines from them, not their dark surroundings. In ../HANDOVER.md only sections 6, 7 and 9 (structure, audio sync, motion) still apply; its colours, logo, cards and layout belong to older films. Ignore tools/retime.py and tools/words_recorded.json.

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
- A bright, pale studio: the crane is the hero, and everything around it is a plain white model. The sky goes from white to pale blue-grey, the floor is pale, and the far distance fades into the same haze (HAZE and scene.fog). The scene fills the whole frame: no panels at top or bottom.
- Strong colour belongs to the crane and its parts only: Newton yellow (#e0a51c, unchanged), red for a special part such as the climbing frame, and real material colours for the load.
- The crane is realistic: real steel sections, flanges, stiffeners, bolts, walkways, ropes, rounded edges, worn paint. Reuse the parts, materials, lights, renderer and post chain already in main.js unchanged. Build new parts to the same standard; never plain boxes or flat 2D diagrams for the crane.
- The crane works from the first second: lifting, swinging, travelling. It never just stands there.
- Top left the transparent logo, small, at 70% opacity, no card behind it. No company name or "HOW MACHINES WORK" header next to it, nothing top right, no website address. Leave that part of window.render as it is.
- The title question, as a two-colour headline (navy, second line red: rich()), shows only during the opening line and is gone when phrase 1 starts (it comes back only in the last half second, for the loop). Nothing may stay on screen for the whole film except the logo and the subtitles: no permanent title, checklist, counter or panel.
- Episode headline: {card}.
- Short text only when it helps, one tag at a time, gone after about 2 s: head() for the step (red = problem, green = solved), label() with a red pointer line for a part as it is named, its dot exactly on that part. Tags are white with navy letters and a coloured line; nothing is written directly over the crane without one.
- Word-by-word subtitles with a box in the logo's red (CAP) and white text on the spoken word: keep subs() as it is (navy words on a soft white band).
- Show what the line says, where it happens. If a line is about a direction, a reach or a limit, draw arrows for it (what it can do, and in red with a cross what it cannot). If a line puts a part somewhere, go close, mark the spot first ("Wheels go here"), then bring the part in with an arrow.
- A person, if shown, is worker() from main.js.
- Last phrase(s) "Newton Crane Industries / Engineering the Movement": the brand lines in window.render over the finished crane at work, subtitles off.

## Surroundings (approved 2 Jan 2027: a full world of plain white models)
- Fill the world, but with nothing that asks for attention: simple white masses (clay, clay2) on raised blocks, trees as white balls, no windows, no signs, no people, no lights, no colour. Lower near the crane, higher further away, fading into the haze. house(), tree() and the town loop in main.js do this.
- Indoor topics get the same treatment: a pale hall with plain white columns, walls, machines and stored goods, instead of a town.
- The only realistic things are the crane, its load, the work it does (for example the building it builds) and worker() figures on the site.
- No empty foreground: put low white models there, clear of the crane, its load and the camera's path.
- Keep enough shade in the whites (floor darker than the models, soft shadows) for shapes to read; nothing burnt out.
- weather(material, ...) for worn steel, paint and concrete on the crane; bake(group) merges static detail into one mesh per material. Bake everything that does not move.
- Glows and sky go into noAO, or their squares show in the shading pass.
- Rendering has no graphics card and a time limit. This folder's film is the upper limit for detail: do not add more models than it has, and remove its tower crane, building and loads when the topic does not use them.

## Accuracy and realism (approved 2 Jan 2027; the client rejects films that get this wrong)
- Loads are things this type of crane really lifts, at true size. Before modelling one, work out its weight from its size (concrete 2.4 t per cubic metre, steel 7.85) and ask whether this crane would lift it at that reach. A 7 m concrete floor piece of about 40 t was rejected; two floor planks (5 t), a bundle of 5.6 m bars (2 t) and a pack of formwork boards (1 t) were approved. Write sizes and weights in FACTS.md, never on screen unless the script gives them.
- Fix one scale for the whole scene (here 1 unit = 2 m) and check loads, parts and workers against it.
- Slinging is correct: sling legs from one hook to real lifting points, tight, even angles, the hook straight above the middle of the load. Ropes always run from the trolley to the hook.
- The path is physical: lift until clear of every obstacle, then travel or swing, then lower gently into a free spot. The empty hook rises before it moves away. Nothing passes through the building, the crane or another load.
- Nobody stands or walks under a load or in its path.
- Nothing pops in or out of sight: loads come from a visible stack that gets smaller, and stay where they were put down.
- Movement may be faster than in reality to follow the voice; say so in FACTS.md as time-lapse.

## Sound (approved 31 Dec 2026: the machine makes the rhythm)
- The score runs at 120 beats per minute: a beat every 0.5 s, counted from 0. Put every visible impact (a part locking in, a load landing, a bolt, a stop) on that grid, at the grid time nearest to the word it belongs to, and give it a sound event at the same time (land, clank, or both).
- When several like parts go in, let the hits come faster: 1 s apart, then 0.5 s, then 0.25 s, with a small counter that disappears afterwards.
- Every hit is seen as well as heard: a short camera shake and a ring of sparks (hit and burst() in main.js). Use pauses in the voice for the strongest hits. The words stay on the voiceover's own times.

## Loop (approved 31 Dec 2026: the last frame runs into the first)
- render(DUR) must give the same picture as render(0): camera, crane, load, background, lights, traffic and text. Easiest: bring everything back to its place at 0. If the camera ends somewhere else, everything frame 0 sees must be repeated there: this folder's film goes down to a framed picture on the floor that shows the first frame, ep32 repeats its world with LOOP.
- Repeating motion (sway, beacon, traffic) completes whole cycles in DUR. No bright glint or flash at the join.
- Brand lines fade out about 1 s before DUR, the title is fully back 0.15 s before DUR, and the first caption is not yet visible at 0.

For "build it up" scripts (problem, then the part that solves it) follow ../ep27-build-a-5-tonne-crane-rebuild closely: each part appears only after its problem has been shown, and stays, so the crane grows. Use the crane type and the parts of THIS script.

## What to change
1. src/timeline.js first, because it is still cut for the copied film's script and may throw until you fix it: BRAND = just before the first brand phrase, the number of phrases that get subtitles (all before the brand phrases), and BREAK = the words that start a new subtitle group (at most 6 words on screen at a time).
2. src/main.js: the title and tags in window.render, the times block (T(phrase, word) / Tw(phrase, 'word') from words of THIS script; its fixed seconds belong to the copied film), CAM, the loads and parts this topic needs, motion, labels and arrows, and window.EV. Remove what belongs only to the copied film (its climbing steps, loads, tags, notes). Keep Math.random seeded, keep window.DUR, window.render, window.EV and window.READY, and keep one {{ type: 'music', t: 0, a, b, end: BRAND }} event with 0 < a < b < end. Use only the sound event types that mix.py handles.
3. FACTS.md (every on-screen claim and its basis; anything not in the script is left out or marked Illustrative) and README.md (title, length, stills times): rewrite them for this Short.

Rules: technically accurate, never invent specs or numbers, label illustrative examples. Text stays between y 230 and y 1450, clear of the logo and subtitles, and inside the frame at both sides. Motion is physical: wheels turn by distance / radius, ropes follow the hook.

## Check before you finish
Frames take several seconds each here (no graphics card), so give long commands a long timeout, split them, and run at most two at once.
- Render stills at the start of every phrase and at key moments: `node tools/render.mjs . stills <t1> <t2> ... --out stills` (times in seconds; phrase start times are in src/words.js). Open each JPG with the Read tool and look: is the subject framed and visible, is text readable and not overlapping other text, subtitles or the logo, does the picture match what is being said, has the title gone after the opening line, is the load believable and properly slung, does anything pass through something else, are the arrows on the thing they describe? Fix and re-check until every still is right.
- Then check the whole film for script errors: render a still every 0.5 s from 0 to the end (DUR in src/words.js), e.g. `node tools/render.mjs . stills 0 0.5 1 1.5 ... --out stills/all`. The command stops with "PAGE ERROR" at the first time that throws; fix it and run again until every time renders. A single error anywhere ruins the whole video.
- Check the loop: `node tools/render.mjs . stills 0 <DUR> --out stills/loop`, open both and compare them closely. Any difference in background, vehicles, text or light is a glitch: fix it.
- Finally run `node tools/render.mjs . events`; it must succeed (it writes events.json).
Then stop. Reply with one line per phrase saying what is on screen.
