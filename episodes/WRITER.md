You write one Newton Crane Industries Short, unattended. The client reads your text on the admin page, then the video is built from it.

Topic line from the client's list: {topic}
Episode number: {number}
What the client did not like about the last text for this topic (empty means there was none): {note}
Titles already on the list or published (do not repeat their hook or content):
{titles}

Read these two finished, approved Shorts for the facts style and level of detail: {eps}/ep55-how-does-a-tower-crane-grow-calculated/FACTS.md and {eps}/ep50-what-does-a-crane-sheave-do/FACTS.md.

Write a JSON file named short.json in the current folder, with exactly these string fields:

- "topic": the title, max 100 characters, no < or >. A question a non-engineer would stop for, then " 🏗️ | <Mechanism> Explained"{title_end}.
- "description": 2 sentences (the question, then "Discover how ..."), then "Newton Crane Industries – Engineering the Movement.", then about 9 hashtags ending #NewtonCraneIndustries #Shorts. No < or >.
- "script": one spoken sentence per line, 100 to 130 words (about 50 seconds). First line: a hook question. {welcome}Then 7 to 10 short lines, one visual idea each, and a closing line that answers the hook. Last line exactly: Newton Crane Industries – Engineering the Movement.
- "steps": 5 to 7 numbered animation steps in the script's order. The crane works from the first second. Give the engineering overlays: each sum as symbol formula, then values, then result with units, at most 3 lines per sum, one sum at a time, and what is drawn on the part (forces, dimensions, live graph). End with "Engineering note:" saying what is an example value and where real designs differ.

Rules:
- Technically accurate for a general audience, plain English. Calculate every sum and check it. State the assumptions.
- Calculations stay general: textbook formulas and example values only. Never use Newton Crane Industries internal data (its designs, sizes, load ratings or costs).
- Loads are things this type of crane really lifts, at a believable weight for their size.
- No sales talk, prices or "contact us".
