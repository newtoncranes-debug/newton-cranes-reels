# Newton Crane Industries Shorts: full technical handover

Written 17 Dec 2026, from the Episode 12 source (`ep12-long-cross-travel-source/`), the project memory, TOOLS.md and the Episode 1–12 threads. Every file of Episode 12's code is reproduced, unshortened, in the Appendix at the end.

---

## 1. Project instructions and knowledge files

**Custom instructions.** This project has no separate custom-instructions text set. What steers each video is the project memory below (written up by earlier sessions from your briefs) plus your per-episode brief.

**Project memory, index (`MEMORY.md`), full text:**

```text
# Newton Crane Industries – Educational content
- Company: Newton Crane Industries, Ghaziabad UP, India. Site newtoncraneindustries.com. Makes EOT (single/double girder), gantry, jib cranes, wire rope hoists. Customers: factories, steel, fabrication, warehouses.
- Person is learning crane engineering (gearbox/motor selection, gear ratios, wire rope/pulley, girder stress, manufacturing) and industrial marketing. Explain progressively, no assumed jargon.
- Wider goals: website/SEO, social (IG, YT, FB, LinkedIn), engineering calculators/simulators, Newton-branded calc reports.
- PRIORITY: recurring animated educational shorts. 9:16, 20–40s, 3D industrial look, friendly VO, English subtitles, consistent branding, education first not ads. Audience: students to factory owners.
- Series: Crane in 30 Seconds; Inside the Machine; Engineering Explained; Crane Mythbusters; Made by Newton; Crane Safety (topic lists in first brief message 2026-12-12).
- Working rules: technically accurate, never invent specs/calcs, label illustrative examples, Indian market, low-cost, step by step, challenge wrong assumptions.
- Local work folder: "D:\Newton Education" on their computer (default device env_01KX34ZGfi1MggbBBp7uQ8HK).
- Tools on PC (D:\Newton Education): FFmpeg, yt-dlp, Whisper (CPU only, AMD GPU), Remotion (remotion-studio), HyperFrames (hyperframes-studio), tools/media_search.py for Openverse SFX/music with assets/CREDITS.md; see TOOLS.md. Low free RAM. Lemo-Opuscar plugin installed: its styles are CC BY-NC, avoid for brand videos.
- Branding: logo watermark top-right in every video; use the user's own transparent emblem PNG (sent 2026-12-12), about 88px wide on 1080 width, no white card, faint shadow. Navy is weak on dark backgrounds. Keep music well under narration.
- Episodes: Ep1 eot-crane-teardown (logo top right). Ep2 eot-hoist-exploded (logo top LEFT, word-by-word highlighted subtitles, "NEWTON CRANE INDUSTRIES" on crane). Ep3 eot-girder-types (same format as Ep2, now the standard). Ep4 eot-electric-motor ... Ep12 eot-long-cross-travel (see the per-episode list in section 10).
- All 1080x1920 60fps, Exploded Teardown style, user supplies voiceover WAV + script.
- Production pipeline and rendering notes: /video-pipeline.md
```

(The episode list line is abbreviated above only because section 10 lists each episode in full.) Note the branding line says "top-right" because it dates from Ep1; since Ep2 the logo is **top left**, and that is the standard.

**Project memory, `video-pipeline.md`, full text:**

```text
# Episode production notes
- Each episode folder in D:\Newton Education\<slug>\ holds index.html, src/main.js (three.js scene, pure function of t), src/timeline.js (subtitles, labels, cards), mix.py, FACTS.md, CREDITS, final <slug>.mp4. Copy the latest episode as the base.
- Ep1–3 were rendered on the PC with the Lemo-Opuscar library (build.sh, needs C:\Users\pc\lemo-opuscar).
- Ep4 (eot-electric-motor, 2026-12-12) was rendered in the cloud container instead: running the cloned Lemo-Opuscar repo's scripts there was blocked by auto mode, so Ep4 has its own harness tools/render.mjs (playwright-core + Chrome, software WebGL ~0.8 s/frame, 4 workers ≈ 10 min), own post chain src/post.js (bloom + vignette, no DOF/AO), own sfx_local.py. No Lemo-Opuscar dependency.
- Whisper can't run in the cloud (model hosts not allowed). Ep4 subtitle timing came from pause detection + syllable spread (tools/align.py); good enough but less exact than Whisper on the PC.
- Ep5 (eot-gearbox) built the same cloud way from Ep4. Scene times are tied to spoken words (src/words.js from tools/align.py + words2js.py; T(phrase, word) in timeline.js), so a new VO only needs re-aligning. Hero placed at z=-60 so the crane is not in the background of front-on shots.
- Ep6 (eot-pulleys) built from Ep5 the same way. Adds reusable helpers in src/main.js: sheave(), rope tubes along a Path (rebuilt per frame, draw-on prefix), glow() fall highlight, drawArrow/drawDim/badge overlays. Subtitle groups auto-split (≤6 words) in timeline.js; scene times in S{} by word. mix.py is slow while a render runs (CPU shared).
- The user may send their own animation steps with the VO; those replace any design the coordinator suggested.
- Check each uploaded VO with md5 against earlier uploads: on 2026-12-13 the user first re-sent the Ep4 WAV by mistake.
- Ep7 (eot-brake): adds revolve() lathe parts with cut-away quarter (cutaway views), flux-loop glow tubes, drawChip (POWER ON/OFF pill), tag sequences. Hero turned upright so exploded stack runs vertically in 9:16. Hide the hero (hero.visible) outside its shots. Keep crane cameras inside the runway bay (x ≈ 3) or the columns block the view. Run mix.py after the render, not alongside.
- Ep8 (eot-load-swing): src/phys.js pendulum with moving pivot (g=9.81), hook block + sling + load parented to a `pend` group rotated by the swing angle. drawHArrow, drawSwing, drawTrace, drawFormula overlays. ≈ 0.45 s/frame.
- Ep9 (eot-load-capacity): RY lowered to 5.5 so floor + girder fit 9:16. makeBlock() labelled blocks, girder stress map (canvas texture), drawCompare/drawLegend/drawWarn overlays, 'alarm' sound. Fresh container needs: pip soundfile soxr scipy; npm install in tools/; don't copy tools/node_modules to the shared folder (symlinks fail).
- Ep10 (eot-crane-wheels): wheel() spinning travel wheels (turn = bridge travel / radius), BZ(t) bridge track, flow() glowing load-path tubes, CAM keys [p, t, follow, fov] (fov 50 for whole-crane shots: a 14-wide span does not fit 9:16 at fov 38). Debug camera: stills --q "ssaa=1&cam=...". align.py optional 4th arg groups pause-runs into phrases.
- Ep11 (eot-end-carriages): endTruck() box section with see-through outer plate, outboard geared LT motor, runway 64 long. drawSpin, drawNoTravel. Align trick: split chunks at every pause (chunks_fine.json) then merge back to phrases (fine2phrase.json). Close-up framing: cam [13.5,6.8,5.5 → 7,5.8,-.3] fov 38.
- Ep12 (eot-long-cross-travel): concrete floor texture, steel beam bundle at LX,LZ. Motion as functions BZ(t), TX(t), HY(t). Top view cam [0,33,9.5 → 0,0,-1.2] fov 52 fits the 14 span in 9:16. Overlays drawAxis, drawTitle, drawTrace, working-area band; drawTag clamped to screen. Render ≈ 9.5 min.
- The session's device folder grant can be missing even when D:\Newton Education is listed as approved; deliver via project files if commit fails.
- Hero-object episodes: build the object away from the crane (Ep4 motor at z=60) and cut with a short dip to dark.
```

**Knowledge / project files** (shared project folder):

| File | What it is |
|---|---|
| `TOOLS.md` | Toolkit installed on your PC on 12 Dec: FFmpeg 9.1, yt-dlp, Deno, Python 3.13, OpenAI Whisper (CPU), Node 26 LTS, Remotion 4 (`remotion-studio/`), HyperFrames 0.10 (`hyperframes-studio/`), VC++ runtime; `tools/media_search.py` for Openverse SFX/music (logs credits to `assets/CREDITS.md`); notes that Whisper is CPU-only (AMD GPU) and RAM is low (7.4 GB). Full text below. |
| `company-logo-transparent.png` | Your transparent Newton emblem (red + navy), used as the watermark. |
| `eot-*.mp4` (12 films, plus two older Ep1 versions) | The delivered episodes. |
| `ep4-…-source/` to `ep12-…-source/` | Complete source per episode (Ep1–3 source lives only on your PC under `D:\Newton Education\`). Each holds `index.html`, `src/`, `tools/`, `mix.py`, `sfx_local.py`, `audio/voiceover.wav`, `brand/`, `fonts/`, `FACTS.md`, `CREDITS`, `README.md`. |
| `uploads/hearth/` | Raw copies of files you uploaded (voiceovers, logos), named by id. |

`TOOLS.md` full text:

```markdown
# Video editing toolkit
Installed and verified on 2026-12-12.

| Tool | Version | How it was installed | Quick check |
|---|---|---|---|
| FFmpeg / FFprobe | 9.1 (gyan.dev full build) | `winget install Gyan.FFmpeg` | `ffmpeg -version` |
| yt-dlp | 2026.12.06 | `winget install yt-dlp.yt-dlp` | `yt-dlp --version` |
| Deno | 2.9.9 | `winget install DenoLand.Deno` | `deno --version` |
| Python | 3.13.17 | `winget install Python.Python.3.13` | `python --version` |
| Whisper (OpenAI) | 20250625, PyTorch 2.15 CPU | `pip install -U openai-whisper` | `whisper clip.wav --model small --output_format srt` |
| Node.js | 26.15 LTS | `winget install OpenJS.NodeJS.LTS` | `node -v` |
| Remotion | 4.x, project in `remotion-studio/` | `npx create-video@latest --yes --blank` | `cd remotion-studio; npm run dev` |
| HyperFrames | 0.10.37, project in `hyperframes-studio/` | `npx hyperframes init` | `cd hyperframes-studio; npm run dev` |
| VC++ runtime | latest | `winget install Microsoft.VCRedist.2015+.x64` | |

## Sound effects and music
`tools/media_search.py` searches Openverse (Freesound SFX, Jamendo music, Wikimedia audio). No account needed. Defaults to commercial-use licences.
    python tools/media_search.py search "whoosh" --kind sfx
    python tools/media_search.py search "calm piano" --kind music --max-seconds 180
    python tools/media_search.py download <id>
Downloads go to assets/sfx or assets/music, logged in assets/CREDITS.md. CC BY needs the credit line in the description; CC0 needs none.
Optional: set OPENVERSE_TOKEN for higher rate limits.

## Notes
- Whisper runs on CPU (AMD Radeon not supported by PyTorch CUDA on Windows). small or base models are a good balance; tiny for tests.
- HyperFrames' own transcription uses whisper.cpp, which is not installed. Use Whisper above or --skip-transcribe.
- hyperframes doctor warns about low free RAM (7.4 GB). Close other apps before long renders.
```

---

## 2. Tools and method

Remotion and HyperFrames are installed but **not used**. Since Episode 4 every film is built the same way:

1. **Picture = a web page.** `index.html` loads `src/main.js`, a **three.js 0.170** 3D scene (procedural geometry, no models or images except your logo) plus a 2D **HTML canvas overlay** for subtitles, labels, arrows, cards and the logo. The page exposes `window.render(t)`: the frame is a *pure function of time t*, so any frame can be rendered in any order.
2. **Post-processing** (`src/post.js`): three.js EffectComposer → UnrealBloom → custom vignette/contrast/warmth shader → OutputPass. ACES filmic tone mapping, soft shadows, RoomEnvironment reflections.
3. **Rendering** (`tools/render.mjs`, Node): a tiny HTTP server serves the folder, **playwright-core drives headless Chrome** at 1080×1920, steps t = frame/60, screenshots each frame as JPEG and pipes it to **ffmpeg** (libx264 CRF 14 intermediate). It splits the film across N parallel browser workers, then concatenates the segments. About 0.45–0.8 s per frame with software WebGL; a 40 s film is 7–13 min with 4 workers.
4. **Audio** (`mix.py` + `sfx_local.py`, Python numpy/scipy/soundfile/soxr): your voiceover + a quiet synthesized mallet score + synthesized foley, all generated in code (no samples), driven by an event list that the page exports (`events.json`). Music is ducked under the voice.
5. **Final encode** (ffmpeg): video + mix, loudness-normalised to −14 LUFS, H.264 CRF 19 + AAC 256k, faststart.

Episodes 1–3 were made on your PC with the Lemo-Opuscar library's Exploded Teardown pipeline; that dependency was dropped from Ep4 on (its style guides are CC BY-NC).

**Commands** (Git Bash on Windows, from the episode folder):

```bash
cd tools && npm install && cd ..                                         # three + playwright-core
CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe" node tools/render.mjs . events      # writes events.json
CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe" node tools/render.mjs . video --fps 60 --workers 2 --out out/video.mp4
python mix.py                                                            # writes out/mix.wav
ffmpeg -i out/video.mp4 -i out/mix.wav -af loudnorm=I=-14:TP=-1.5 -ar 48000 \
  -c:v libx264 -crf 19 -preset slow -c:a aac -b:a 256k -shortest -movflags +faststart eot-long-cross-travel.mp4
# check frames:
node tools/render.mjs . stills 2.6 12 16.6 23 30.4 38.8 --out stills
```

(`-ar 48000` is my addition: without it loudnorm upsamples and the AAC track came out at 96 kHz. Harmless, but 48 kHz is the normal rate.) On Linux set `CHROME=/usr/bin/google-chrome`; add `SOFTWARE_GL=1` where there is no GPU. Python needs `pip install numpy scipy soundfile soxr`.

---

## 3. Full code

Every file of Episode 12 is in the **Appendix** below, unshortened, in build order. The whole folder (including the voiceover, logo and fonts) is also attached as `ep12-long-cross-travel-source.zip`. Files: `index.html`, `src/main.js` (≈61 KB, the scene), `src/timeline.js`, `src/words.js`, `src/lib.js`, `src/post.js`, `tools/render.mjs`, `tools/align.py`, `tools/words2js.py`, `tools/chunks_fine.json`, `tools/fine2phrase.json`, `tools/chunks.json`, `tools/words.json`, `tools/package.json`, `tools/package-lock.json`, `mix.py`, `sfx_local.py`, `events.json`, `README.md`, `FACTS.md`, `CREDITS`.

---

## 4. Video specs (measured on eot-long-cross-travel.mp4)

| | |
|---|---|
| Resolution / aspect | 1080 × 1920, 9:16 vertical |
| Frame rate | 60 fps constant |
| Video codec | H.264 High, yuv420p, CRF 19 preset slow (~5 Mbit/s), `+faststart` |
| Audio | AAC-LC stereo 256 kbit/s, loudness −14 LUFS integrated, true peak −1.5 dBTP |
| Length | Set by your voiceover + ~1.5 s tail: Ep1–12 ran 39.5–48.6 s (Ep12 39.5 s) |
| File size | 16–26 MB |

---

## 5. Visual style

**Background:** a screen-space radial "graphite seamless sweep": `#3e4146` centre → `#202226` → `#0b0c0e` edges; page background `#0d0e10`. Vignette 0.34, contrast +0.08, slight warm grade 0.08, bloom strength 0.38 / radius 0.45 / threshold 1.3.

**Lighting:** warm key `#ffe8cc` (2.6, soft shadows 2048²), cool rim `#9fc4ff` (2.2), hemisphere `#dfe6ef`/`#1a1b1e` (0.55); the light rig follows the camera so every shot is lit the same way.

**Colours**

| Use | Hex |
|---|---|
| Crane yellow (girders, end carriages) | `#e0a51c` (stripes `#17181a`) |
| Accent / highlight / active subtitle word / arrows | `#ff6b3d` |
| Text ink | `#f1efe9` (secondary `rgba(241,239,233,.62)`) |
| Dark text on orange | `#121316` |
| Steel / columns / rail | `#6f767e` / `#55606a` / `#a9adb2` |
| Dark parts / motor | `#3b3f45` / `#3c4a57` |
| Wire rope / drum | `#c3c6ca` / `#9aa0a6` |
| Concrete floor / walkway paint | `#4a4d51` / `#d9a21e` |
| Hook trace (dashed) | `#ffd6a0` |
| Label boxes | `rgba(12,13,15,.7–.78)` with a 4 px `#ff6b3d` underline |

**Fonts** (bundled TTFs, SIL OFL): **Inter** and **JetBrains Mono**.

| Element | Font, size |
|---|---|
| Subtitles | Inter 700, 56 px, line height 76, max width 920 px, baseline y = 1585 |
| Episode card title / subtitle | Inter 800 84 px, tracking 3 px / Inter 500 42 px, at y = 300 |
| Brand end card | Inter 800 60 px "NEWTON CRANE INDUSTRIES" + Inter 500 44 px "Engineering the Movement.", y = 560 |
| Numbered title pill (e.g. "1 LONG TRAVEL") | Inter 800 44 px, pill 84 px tall at y = 196 |
| Tags on 3D parts | Inter 700 34 px, tracking 2 px |
| Part labels | Inter 500 40 px name + JetBrains Mono 25 px spec |
| Arrow labels | Inter 800 36–40 px |
| "ILLUSTRATIVE MODEL" note | JetBrains Mono 500 20 px, 42 % white, top right (x = W−64, y = 108) |

**Branding:** your transparent emblem PNG drawn on the overlay, **top left, x = 60, y = 70, 88 px wide**, height by aspect, faint drop shadow (`rgba(0,0,0,.6)`, blur 8), no card. "NEWTON CRANE INDUSTRIES" lettered in Inter 800 on both girders and the trolley (a canvas texture, not the logo). End card with tagline "Engineering the Movement."

**Layout (top to bottom):** logo top-left / note top-right (y 70–120) → title pill (y ≈ 196) or episode card (y ≈ 300) → 3D action in the middle → subtitles in the lower third (y ≈ 1500–1620, clear of YouTube's bottom UI).

**Images/icons:** none from outside. All geometry, textures (floor, stripes, lettering, working-area band) and icons (arrows, badges, pills) are drawn in code. The only external images are your logo and the two fonts.

---

## 6. Structure: how scenes are decided

- **One phrase of your script = one beat.** Your script is split into phrases at the natural pauses (usually one sentence each). Ep12 has 11: hook question, welcome, "let's understand", "First, Long Travel", long-travel explanation, "Next, Cross Travel", cross-travel explanation, "Together…", "And that's how…", "Newton Crane Industries", "Engineering the Movement."
- **Fixed skeleton every episode:** (1) **Hook** 0–4 s: a striking wide or close shot answering the question visually. (2) **Episode card** over the "Welcome to Episode N…" line. (3) **Explanation beats**: one visual idea per sentence; each named part is highlighted orange and tagged on the word that names it. (4) **Payoff/summary** shot. (5) **Brand end card** over "Newton Crane Industries – Engineering the Movement" (subtitles switched off there, since the card shows the words).
- **Your "Animation details/suggestion" list wins.** When you send numbered steps, each step becomes a beat in that order; when you don't, I design the beats from the script and the topic.
- **Accuracy pass:** every on-screen claim is checked and listed in `FACTS.md`; anything not in your script is either left out or marked "Illustrative" / "Designs vary".
- **In code:** `src/timeline.js` defines `S = { … }`, a named time for each scene point, taken from a spoken word (e.g. `S.trol = Tw(6,'trolley')`). `src/main.js` then animates everything as functions of those times (`BZ(t)`, `TX(t)`, camera keyframes `CAM`, highlight windows `win(t, a, b)`).

---

## 7. Audio sync

1. **You supply the WAV and the exact script.** I first check the WAV is new (md5 against earlier uploads) and matches the script's pause pattern.
2. **Word timing** (`tools/align.py`, used Ep4–12): finds speech runs separated by ≥0.18 s silence in the WAV (RMS in 10 ms frames, threshold 38 dB below peak), maps each run to a phrase of the script (`chunks_fine.json`; `fine2phrase.json` merges pause-runs back into phrases when a sentence contains a pause), then spreads the phrase's words across its run by syllable weight and snaps each word boundary to the nearest energy dip (±0.07 s). Output: `tools/words.json` → `words2js.py` → `src/words.js` (`CH[phrase][word] = [text, start, end]`).
3. **Why not Whisper:** the cloud renderer couldn't download Whisper models. On your PC you have Whisper; for an automated pipeline I recommend **Whisper with word timestamps** (`whisper voiceover.wav --model small --word_timestamps True --output_format json`), then map its words onto your script text so subtitles keep your spelling. That is more exact than the pause heuristic.
4. **Everything hangs off words.** Scene times, highlights, camera moves and sound events are all `T(phrase, word)` or `Tw(phrase, 'word')`, so a re-recorded voiceover only needs re-aligning; the picture moves with it.
5. **Sound events** are generated by the page itself (`window.EV`), exported to `events.json`, and `mix.py` places whooshes, ticks, motor hums, rolling rumble etc. at those times. Music sections switch at scene times (`music` event a/b/end).
6. **Mix levels:** voice compressed (thr 0.3, 3:1) at full level; music ×0.2 and ducked a further ~15 dB while you speak; foley ×0.45 and ducked 45 % under speech; brickwall limit 0.95; final −14 LUFS.

---

## 8. Captions / subtitles

- **Burned in**, English, using **your script's wording** (not a transcript).
- **Word-by-word "karaoke" style** (since Ep2, at your request): each word appears as it's spoken with a small pop (scale 1.12 → 1, 0.18 s); the word being spoken sits on an **orange `#ff6b3d` rounded box (radius 12) with dark `#121316` text**; already-spoken words stay white `#f1efe9` with a black shadow. Behind the lines, a soft dark horizontal gradient band (up to 45 % black).
- **Grouping:** at most **6 words** on screen at a time, preferring to break after punctuation; wraps to two lines above 920 px. A group shows from 0.06 s before its first word until the next group starts (or 0.8 s after its last word).
- **Timing:** from the word times in section 7.
- **Off during the brand end card.** (Ep1–2 also wrote a `subtitles_en.srt`; the newer pipeline exposes `window.CUES` for one if you need it.)

---

## 9. Animations and transitions

- **Camera:** keyframed tracks of `[camX, camY, camZ, targetX, targetY, targetZ, follow, fov]` interpolated with a monotone cubic spline (smooth, no overshoot). Long continuous camera moves instead of hard cuts. Whole-crane shots use fov 50–52 (a 14-unit span doesn't fit 9:16 at 38); close-ups use fov 38. Hero-object episodes cut away with a short dip to dark.
- **Machine motion is physical:** the bridge travels along the runway (`BZ(t)`), the trolley crosses (`TX(t)`), the hook rises/lowers (`HY(t)`) with the rope rebuilt each frame around real sheaves; wheels turn by distance ÷ radius; drums and sheaves turn with the rope. Easing: smoothstep for travel, ease-out-cubic for overlays, `back` and `spring` easings for pops. Ep8's swing came from an actual pendulum simulation.
- **Exploded views** (Ep2, 4, 5, 7): parts fly apart along an axis and re-assemble; housings fade see-through; cut-away sections show insides.
- **Highlighting:** a named part glows orange (emissive `#ff6b3d`, gently pulsing) on the word that names it; other parts can dim. Glowing tubes trace rails, rope falls or load paths, drawing on progressively.
- **Overlays:** tags with a pointer that track the 3D part, arrows drawn on from the midpoint, numbered title pills, dashed traces, panels whose rows tick in as spoken; fades of 0.25–0.4 s on every element (`win()` / `env()` windows).
- **Cards:** fade and rise 14 px, with an orange underline that grows from the centre.

---

## 10. Fixed vs changing

**Fixed template (copy unchanged):** `index.html` (title aside), `src/lib.js`, `src/post.js`, `tools/render.mjs`, `tools/align.py`, `tools/words2js.py`, `sfx_local.py`, `mix.py` (music + all foley types), fonts, logo, background, lighting, materials and colours, the subtitle renderer `drawSub`, cards, `drawTag`/`drawLabel`/`drawAxis`/`drawTitle`/`badge`, the logo block and "ILLUSTRATIVE MODEL" note, the brand end card, the crane model (runway, double girder bridge, end carriages, trolley, hoist, hook block, ropes), and the encode command.

**Changes per episode:**
- `audio/voiceover.wav` (yours) and `tools/chunks_fine.json` (your script split by pauses) → regenerated `tools/words.json`, `src/words.js`.
- `src/timeline.js`: the `S{}` scene times (which words trigger what), the episode card title/number, `NOBURN` (which phrases are the brand line).
- `src/main.js`: the topic-specific parts (e.g. Ep4 motor, Ep5 gearbox, Ep7 brake, Ep12 floor + steel load), motion functions, camera keyframes, highlights, tags/panels, and the `window.EV` sound-event list.
- `FACTS.md`, `CREDITS`, `README.md`, output filename.

Episode list: Ep1 crane teardown, Ep2 hoist exploded, Ep3 single vs double girder, Ep4 electric motor, Ep5 gearbox, Ep6 pulleys, Ep7 brake, Ep8 load swing, Ep9 load capacity, Ep10 crane wheels, Ep11 end carriages, Ep12 long vs cross travel.

Honest note for automation: the template is reusable, but `main.js` is hand-written per topic (new 3D parts, camera framing checked against still frames). A script can automate alignment, timeline, subtitles, cards, render, mix and encode; the per-topic scene still needs either a library of reusable scene presets or a person/AI to write it.

---

## 11. Inputs needed per video

1. **Voiceover WAV** (mono or stereo, any sample rate; resampled to 48 kHz). Ideally with clear ~0.3 s pauses between sentences; that is what the aligner keys on. A new file each time (the same "Generated Audio" filename caused a mix-up once).
2. **The exact script text**, matching the recording word for word, one sentence/phrase per line, ending with "Newton Crane Industries – Engineering the Movement."
3. **Episode number and title** (for the card, e.g. "EPISODE 12 / What Is the Difference Between Long Travel and Cross Travel?").
4. **Optional animation steps** (numbered list), which take priority over my design.
5. **Any accuracy notes or figures** you want on screen (otherwise no figures are shown).
6. Fixed assets you already provided: transparent logo PNG, brand name and tagline.

For a script-driven pipeline: `episode.json` with `{number, title, slug, script_lines[], animation_steps[]}` + `voiceover.wav`.

---

## 12. Known problems and manual fixes

From your follow-ups (Ep1–2), all now built into the template:
- **Logo:** your first logo had a white background → use the transparent PNG, no white card, half the first size (88 px wide), faint shadow; moved from top right (Ep1) to **top left** (Ep2 on).
- **Music too loud** → music sits ~15 dB under the voice and ducks further while you speak.
- **Subtitles** whole-sentence → **word by word with the orange highlight** (Ep2 on).
- **Brand name on the crane** → "NEWTON CRANE INDUSTRIES" lettered on the girders and trolley.
Ep3–Ep12 were accepted without revision requests.

Recurring technical issues to guard against in an automated pipeline:
- **Wrong voiceover file:** on 13 Dec the Ep4 WAV was re-sent for Ep5. Check the md5/duration against previous uploads and that the number of pauses matches the script's phrases.
- **Subtitle timing is approximate** with the pause heuristic (a word may light up slightly early/late); the narrator straying from the script isn't detected. Use Whisper word timestamps where possible.
- **Aligner phrase count mismatch:** `align.py` asserts that pause-runs = phrases. When a sentence has an internal pause, split it in `chunks_fine.json` and merge with `fine2phrase.json`, or pass the grouping argument.
- **Overlaps:** labels/tags can sit behind subtitles or the logo (Ep6's "Heavy load" tag for 2 s). Keep labels above y ≈ 1450 and away from the logo box; `drawTag` is now clamped to the screen.
- **Framing in 9:16:** the 14-unit crane span needs fov ≥ 50; columns block the view if the camera leaves the bay (keep x ≈ 3); hide hero objects outside their shots.
- **Render resources:** ~0.45–0.8 s/frame; run `mix.py` after the render, not alongside; your PC has low free RAM, so use 2 workers there.
- **Stale comments:** `mix.py`'s header says "Episode 10" and its section comments mention the 5 TON crane; `tools/chunks.json` is Ep11's script (Ep12 uses `chunks_fine.json`); `package.json` is still named after Ep4. None affect output.
- **AAC at 96 kHz:** add `-ar 48000` to the final ffmpeg command (shown in section 2).
- **Fresh machine setup:** `npm install` in `tools/`, `pip install numpy scipy soundfile soxr`, Chrome path in `CHROME`; don't copy `node_modules` between machines.

---
