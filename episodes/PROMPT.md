You are building Episode {episode} of the Newton Crane Industries animated Shorts, unattended. No one can answer questions: decide, build, check, finish.

Working folder: this folder ({folder}), a copy of the previous episode ({base}). Read ../HANDOVER.md first: it describes how these films are made (style, colours, layout, structure, timing, known pitfalls). Then read this folder's src/main.js, src/timeline.js, FACTS.md and README.md.

## This episode
Title (episode card and YouTube): {topic}

Description: {description}

Script, one phrase per line (index: text). The voiceover is already recorded and src/words.js already holds every word's time; never edit words.js, audio/, tools/, mix.py, sfx_local.py, index.html, src/lib.js or src/post.js.
{lines}

Animation steps from the client (they override your own design; empty means design it yourself):
{steps}

Feedback on the last version of this episode, which was rejected (fix this first; empty means none):
{note}

## What to change
1. src/timeline.js: scene times S{{}} from words of THIS script (T(phrase, word) / Tw(phrase, 'word')), the episode card (title 'EPISODE {episode}', sub = the title, split over two lines if long), NOBURN = the indices of the brand phrases (Newton Crane Industries / Engineering the Movement), and any PARTS/LISTS/CARDS.
2. src/main.js: the topic-specific scene, motion, camera keys, highlights, tags and the window.EV sound events, following the skeleton: hook, episode card, one visual idea per phrase, payoff, brand end card. Reuse the crane and helpers already in the file; add new parts only where the topic needs them.
3. FACTS.md (every on-screen claim and its basis; anything not in the script is left out or marked Illustrative) and README.md (title, stills times).

Rules: technically accurate, never invent specs or numbers, label illustrative examples. Labels above y 1450 and clear of the logo; whole-crane shots fov >= 50; keep crane cameras inside the bay (x about 3); hide hero objects outside their shots.

## Check before you finish
- Render stills at the start of every phrase and at key moments: `node tools/render.mjs . stills <t1> <t2> ... --out stills` (times in seconds; phrase start times are in src/words.js). Open each JPG with the Read tool and look: is the subject framed and visible, is text readable and not overlapping subtitles or the logo, does the picture match what is being said? Fix and re-check until every still is right.
- Finally run `node tools/render.mjs . events`; it must succeed (it writes events.json).
Then stop. Reply with one line per phrase saying what is on screen.
