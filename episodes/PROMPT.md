You are building a new Newton Crane Industries animated Short ({which}), unattended. No one can answer questions: decide, build, check, finish.

{start} Every new Short must look like it came from the same series. Read this folder's src/main.js, src/timeline.js, FACTS.md and README.md first: the scene is one short file, a pure function of t. It sets the look, the accuracy and the realism of every new Short. It is an overhead crane in a pale hall, with a hoist, a rope that runs truly through its wheels, a hook block and close-ups. Borrow parts from the other approved films when the topic needs them, and put them into this folder's look: ../ep55-how-does-a-tower-crane-grow-calculated/src/main.js (outdoors: a tower crane, a building and a town of plain white models), ../ep27-build-a-5-tonne-crane-rebuild/src/main.js (overhead crane: box girders, trolley, hoist with motor, gearbox and grooved drum, rails), ../ep26-why-dont-steel-wheels-slip-on-steel-rails/src/main.js (close-up of a mechanism: wheel, motor, gearbox), ../ep32-how-are-metro-bridge-sections-placed/src/main.js (launching girder, winch, hydraulics). Take the machines from them, not their dark surroundings. In ../HANDOVER.md only sections 6, 7 and 9 (structure, audio sync, motion) still apply; its colours, logo, cards and layout belong to older films. Ignore tools/retime.py and tools/words_recorded.json.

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
- Names and calculations are engineering overlays, as in a technical drawing. No tags, rounded boxes, ticks, crosses, thick arrows or big result plates. See "Engineering overlays".
- Word-by-word subtitles with a box in the logo's red (CAP) and white text on the spoken word: keep subs() as it is (navy words on a soft white band).
- Show what the line says, where it happens. If a line is about a direction, a reach or a limit, draw arrows for it (what it can do, and in red with a cross what it cannot). If a line puts a part somewhere, go close, mark the spot first ("Wheels go here"), then bring the part in with an arrow.
- A person, if shown, is worker() from main.js.
- Last phrase(s) "Newton Crane Industries / Engineering the Movement": the brand lines in window.render over the finished crane at work, subtitles off.

## Surroundings (approved 2 Jan 2027: a full world of plain white models)
- Indoors: the pale hall of this folder, with plain white columns, machines and stored goods. Outdoors: the white town of ../ep55-how-does-a-tower-crane-grow-calculated.
- Fill the world, but with nothing that asks for attention: simple white masses (clay, clay2) on raised blocks, trees as white balls, no windows, no signs, no people, no lights, no colour. Lower near the crane, higher further away, fading into the haze. house(), tree() and the town loop in ep55's main.js do this.
- The only realistic things are the crane, its load, the work it does (for example the building it builds) and worker() figures on the site.
- No empty foreground: put low white models there, clear of the crane, its load and the camera's path.
- Keep enough shade in the whites (floor darker than the models, soft shadows) for shapes to read; nothing burnt out.
- weather(material, ...) for worn steel, paint and concrete on the crane; bake(group) merges static detail into one mesh per material. Bake everything that does not move.
- Glows and sky go into noAO, or their squares show in the shading pass.
- Every rule here holds in full, whatever it costs in time (client, 2 Jan 2027): never leave out a step, a check, realism or detail to be quicker. The film itself is rendered on a PC with a graphics card; only your check stills here are slow. This folder's film shows the level of detail wanted. Remove its hook block close-ups, display stand and load when the topic does not use them.

## Engineering overlays (approved 2 Jan 2027: "this is the quality we are moving forward with")
Use the helpers in main.js: leader() for part names, dim() for dimensions with extension lines and arrowheads, vec() for forces, centre() for centre lines, arcLine() for angles, calc() for a sum, graph() for a live graph, scaleBar() and assume().
- Draw on the 3D part itself. Force vectors are to one scale within a view, with a scale bar.
- A sum builds line by line: the formula in symbols, then the values, then the result with its unit (kN, mm, m/s), tonnes in brackets for viewers. At most 3 lines, one sum at a time, its lines about 0.25 s apart, the result held a little over 1 s.
- Pace (approved 2 Jan 2027; a slower version "felt empty, like waiting for something"): sums build while the voice is speaking, never after it has gone quiet. No stretch without voice over about 4 s, and something always moves or builds in it. Show only as many sums as fit that pace.
- Inside views happen on the crane: fly the camera into the real part, let its front fade away in place, show it working, fly back out (closeUp(), the ram and the fog lines in ../ep55-how-does-a-tower-crane-grow-calculated/src/main.js). No separate drawing, no stand, no cut.
- The crane stands still or moves slowly while a sum builds. A value that changes goes on a small live graph with labelled axes that follows the mechanism.
- Assumptions in small text under the picture (ideal, no friction, what is ignored).
- Font JetBrains Mono, about 36 px for sums, never under 25 px. Text stays clear of ropes, steelwork, captions and the edges: move the picture aside with the last number of a camera key instead of writing over the crane.
- Every number comes from the script, from the client's steps, or from a sum shown on screen. Check each sum by calculating it, with the same rounding in every line. Never show a standard value without a source.
- Calculations stay general: textbook formulas and example values only. Never put Newton Crane Industries internal data (its designs, sizes, load ratings or costs) on screen, in FACTS.md or in README.md: the repository is public.

## Accuracy and realism (approved 2 Jan 2027; the client rejects films that get this wrong)
- Loads are things this type of crane really lifts, at true size. Before modelling one, work out its weight from its size (concrete 2.4 t per cubic metre, steel 7.85) and ask whether this crane would lift it at that reach. A 7 m concrete floor piece of about 40 t was rejected; two floor planks (5 t), a bundle of 5.6 m bars (2 t) and a pack of formwork boards (1 t) were approved. Write sizes and weights in FACTS.md, never on screen unless the script gives them.
- Fix one scale for the whole scene (here 1 unit = 1 m; in ep55 1 unit = 2 m) and check loads, parts and workers against it.
- Slinging is correct: sling legs from one hook to real lifting points, tight, even angles, the hook straight above the middle of the load. Ropes always run from the trolley to the hook.
- The path is physical: lift until clear of every obstacle, then travel or swing, then lower gently into a free spot. The empty hook rises before it moves away. Nothing passes through the building, the crane or another load.
- Nobody stands or walks under a load or in its path.
- Nothing pops in or out of sight: loads come from a visible stack that gets smaller, and stay where they were put down.
- Movement may be faster than in reality to follow the voice; say so in FACTS.md as time-lapse.

## Sound (approved 31 Dec 2026: the machine makes the rhythm)
- The score runs at 120 beats per minute: a beat every 0.5 s, counted from 0. Put every visible impact (a part locking in, a load landing, a bolt, a stop) on that grid, at the grid time nearest to the word it belongs to, and give it a sound event at the same time (land, clank, or both).
- When several like parts go in, let the hits come faster: 1 s apart, then 0.5 s, then 0.25 s, with a small counter that disappears afterwards.
- Every hit is seen as well as heard: a short camera shake (HITS in main.js), no sparks. Use pauses in the voice for the strongest hits. The words stay on the voiceover's own times.

## Loop (approved 31 Dec 2026: the last frame runs into the first)
- render(DUR) must give the same picture as render(0): camera, crane, load, background, lights, traffic and text. Easiest: bring everything back to its place at 0. If the camera ends somewhere else, everything frame 0 sees must be repeated there: this folder's film ends with the crane lifting at the same height and speed as at the start; ep55 goes down to a framed picture on the floor that shows the first frame; ep32 repeats its world with LOOP.
- Repeating motion (sway, beacon, traffic) completes whole cycles in DUR. No bright glint or flash at the join.
- Brand lines fade out about 1 s before DUR, the title is fully back 0.15 s before DUR, and the first caption is not yet visible at 0.

For "build it up" scripts (problem, then the part that solves it) follow ../ep27-build-a-5-tonne-crane-rebuild closely: each part appears only after its problem has been shown, and stays, so the crane grows. Use the crane type and the parts of THIS script.

## What to change
1. src/timeline.js first, because it is still cut for the copied film's script and may throw until you fix it: BRAND = just before the first brand phrase, the number of phrases that get subtitles (all before the brand phrases), and BREAK = the words that start a new subtitle group (at most 6 words on screen at a time).
2. src/main.js: the title and overlays in window.render, the times block (T(phrase, word) / Tw(phrase, 'word') from words of THIS script; its fixed seconds belong to the copied film), CAM, the loads and parts this topic needs, motion, labels and arrows, and window.EV. Remove what belongs only to the copied film (its own sums, loads, display stand, notes). Keep Math.random seeded, keep window.DUR, window.render, window.EV and window.READY, and keep one {{ type: 'music', t: 0, a, b, end: BRAND }} event with 0 < a < b < end. Use only the sound event types that mix.py handles.
3. FACTS.md (every on-screen claim and its basis; anything not in the script is left out or marked Illustrative) and README.md (title, length, stills times): rewrite them for this Short.

Rules: technically accurate, never invent specs or numbers, label illustrative examples. Text stays between y 230 and y 1450, clear of the logo and subtitles, and inside the frame at both sides. Motion is physical: wheels turn by distance / radius, ropes follow the hook.

## Check before you finish
Frames take several seconds each here (no graphics card), so give long commands a long timeout, split them, and run at most two at once.
- Render stills at the start of every phrase and at key moments: `node tools/render.mjs . stills <t1> <t2> ... --out stills` (times in seconds; phrase start times are in src/words.js). Open each JPG with the Read tool and look: is the subject framed and visible, is text readable and not overlapping other text, subtitles or the logo, does the picture match what is being said, has the title gone after the opening line, is the load believable and properly slung, does anything pass through something else, are the arrows on the thing they describe? Fix and re-check until every still is right.
- Then check the whole film for script errors: render a still every 0.5 s from 0 to the end (DUR in src/words.js), e.g. `node tools/render.mjs . stills 0 0.5 1 1.5 ... --out stills/all`. The command stops with "PAGE ERROR" at the first time that throws; fix it and run again until every time renders. A single error anywhere ruins the whole video.
- Then the layout, which the first reel made this way got wrong. Render a still in the middle of every title, label, dimension, sum and graph, open each one at full size, and answer these for each. One "no" means: move the camera, the picture (last number of a camera key) or the text, and look again.
  1. Is the headline over plain sky, with no crane, rope or building behind a single letter? The opening and the last shot must leave y 230 to 470 empty: put the camera lower, further away or aimed higher, so that the whole crane stands below it. The same for the brand lines.
  2. Is every letter of every label and sum over plain background: not over steel, the load, a rope, concrete, the captions or another text?
  3. Is every text complete, at least 40 px from the left and right edge?
  4. Is the part that the line is about fully in view, with nothing standing in front of it? Move or hide other parts that block it.
  5. Does the graph leave the moving part free that it describes?
  6. Is a sum readable for at least 1 s after its result, and is the picture not mid-fade or mid-cut at that moment?
- Run `node tools/render.mjs . layout`: it looks at every text of the whole film and lists, with seconds, each one that runs into another text, stands on the crane, steel, a rope, a line or concrete, or is cut off. Fix them and run it again until it says `layout ok`. It cannot see whether a label points at the part it names, so check that yourself in the stills.
- Check the loop: `node tools/render.mjs . stills 0 <DUR> --out stills/loop`, open both and compare them closely. Any difference in background, vehicles, text or light is a glitch: fix it.
- Finally run `node tools/render.mjs . events`; it must succeed (it writes events.json).
Then stop. Reply with one line per phrase saying what is on screen.
