# Facts: Gantry Crane or EOT Crane: Which One Do You Need? (Episode 30)

Every claim on screen and its basis. Calculations are textbook and general; the values are examples from the client's steps. No Newton Crane Industries internal data is used.

## From the script (voiceover)
- EOT crane rides on rails high on a building's own columns; the building carries the load and needs a roof.
- Gantry crane stands on its own legs, on rails in the ground; the legs carry the load straight down; no building needed.
- A ten tonne steel coil weighs 98 kN (98.1 kN); with the trolley near one leg, that leg takes most of it.
- Indoors under a roof: EOT. Outdoors in a yard: gantry.

## Sums on screen (same rounding in every line)
- W = m g = 10,000 kg x 9.81 m/s2 = 98,100 N = 98.1 kN (10 t).
- R_B = W x / L = 98.1 kN x 18 m / 20 m = 88.29 kN (about 9 t). R_A = 98.1 - 88.29 = 9.81 kN (about 1 t). Check: 88.29 + 9.81 = 98.1 kN. Moment about leg A: R_B x L = W x.
- At mid span (x = 10 m) each leg carries 49.05 kN (= 98.1 / 2). The live bar graph plots R_B = W x / L and R_A = W - R_B against the trolley position x, measured from leg A.
- The trolley stops at x = 18 m, i.e. 2 m from leg B.
- EOT crane, same sum on its two runway beams: shown for the same 10 t load at 0.9 of its span (Illustrative: its 10 m span is a model size, not a value from the script). R_B = 98.1 x 0.9 = 88.29 kN, R_A = 9.81 kN.
- Force arrows: one scale per view, with a scale bar of 20 kN (gantry sum 1: 0.015 m per kN; leg reactions and EOT reactions: 0.04 m per kN).

## Assumptions (stated on screen)
- Example: 10 t coil, 20 m span, trolley at x = 18 m from leg A.
- Girder, trolley and crane self weight, wind and the dynamic factor for lifting are ignored. Real designs add them, and the choice also depends on duty, height, floor space and site, so real designs differ.

## Model sizes (not shown on screen unless in the script)
- Scale 1 unit = 1 m. Gantry: span 20 m (legs at x = +-10 m), hook height about 10 m under the girder. EOT bay: 10 m span, 6 m column pitch, runway rail top at 7.8 m above the floor. Illustrative.
- Steel coil: outer diameter 1.35 m, eye 0.6 m, width 1.1 m. Volume = pi/4 (1.35^2 - 0.6^2) x 1.1 = 1.26 m3; x 7.85 t/m3 = 9.9 t, rounded to the 10 t of the script. A real coil of this size is lifted by a C-hook through the eye; the film shows a red C-hook with the arm through the eye, stem and ring above the middle of the coil, hook straight above the centre.
- Coil stack in the yard: 10 coils of the same size on timber cradles; the coil on the hook is lifted from the empty cradle at the start of the loop.
- Gantry hoist: 2-fall reeving; rope from the trolley equaliser down round a 0.6 m sheave in the hook block and up to a grooved drum. The drum and the trolley wheels turn with the distance travelled (drum by rope length / radius, trolley wheels by distance / 0.24 m radius).
- The EOT hook block is the 4-fall block of ep50 (rope runs through its wheels).
- Surroundings: plain white models (houses, trees as balls, plates, pipes, beams, crates, shed); two worker() figures, neither under a load or in its path.

## Motion
- Time-lapse: trolley travel, hoisting and bridge travel are faster than real cranes to follow the voice. Speeds: block about 0.19 m/s at start and end of the loop (matched so the last frame equals the first), trolley up to about 1.6 m/s between x = 10 m and x = 18 m.
- Impact: the trolley stops on the beat at 34.0 s (120 bpm grid) with a short camera shake and a clank.

## Sound events (mix.py types)
music (0 to BRAND), motor/pulley (hoisting), roll (trolley travel), whoosh (camera moves), tick and button (each calculation line), jolt and clank (trolley stops).
