---
id: explainers-e-g-plain-language-answers
title: "Explainers E–G: plain-language help for time and motion, editing, and scale and staging (raw answers)"
kind: owner-research
subjects: ["cinematography-language", "narrative-ssot"]
constructs: ["plain-language explainer", "frame rate", "shutter angle", "motion blur", "motion cadence", "time-lapse", "slow motion", "speed ramp", "time scale", "miniature faking", "square-root rule", "shot length", "average shot length", "timecode", "edit decision list", "animatic", "cut", "dissolve", "fade", "match cut", "smash cut", "whip pan", "transition length", "target runtime", "model scale", "HO scale", "N scale", "figure height", "forced perspective", "minimum subject size", "DORI", "blocking", "staging", "how it feels to watch", "safe default"]
evidence: mixed
source_keys: ["autodesk-flame-2017-wiretap-edl", "canon-ts-e-tilt-and-shift", "cml-miniature-formula", "cmx-1988-edl-diskette-907567", "cutting-2011-quicker-faster-darker", "ffmpeg-libavutil-timecode-c", "idtech-2026-ones-twos-threes", "red-101-shutter-angle", "smpte-st-12-1-2014-time-and-control-code", "thinkbox-tv-ads-explained", "tp-link-dori-standards", "wikipedia-blocking-stage", "wikipedia-dissolve-filmmaking", "wikipedia-film-transition", "wikipedia-forced-perspective", "wikipedia-ho-scale", "wikipedia-match-cut", "wikipedia-miniature-faking", "wikipedia-n-scale", "wikipedia-rotary-disc-shutter", "wikipedia-shot-filmmaking", "wikipedia-slow-motion", "wikipedia-smash-cut", "wikipedia-smpte-timecode", "wikipedia-storyboard", "wikipedia-time-lapse-photography", "wikipedia-traditional-animation", "wikipedia-twelve-principles-animation", "wikipedia-whip-pan"]
origin: "research prompt COA-72 run 2026-11-04 by a coding agent inside this repository; sources checked the same session"
origin_title: "Explainers E–G: plain-language help for time and motion, editing, and scale and staging (raw answers)"
captured: 2026-11-04
status: reviewed
summary: "Raw answers to the COA-72 research prompt: 19 terms from groups E to G of the COA-69 scope bracket (time and motion, editing, scale and staging), each with a plain one-sentence meaning, what it does to the picture, when to pick it, a safe default, a sketch description, two beginner mistakes, a source and how it feels to watch. Eleven first drafts from COA-74 were checked and rewritten, and eight terms are new. Checked against a peer-reviewed study of shot length (Cutting and others 2011), a camera maker's teaching page (RED), a cinematographers' mailing list, a TV industry body (Thinkbox), a CCTV standard summary (DORI) and reference pages, all recorded in SOURCES.json. The entries readers use are in scripts/film-terms.v1.json; the record is docs/3-reference/TIME-EDITING-AND-SCALE-EXPLAINERS-E-G.md."
source_sha256: 6015e70d4757c3212e702d620d959dc9b9ae68fc808b4f87bdb09bd90faf02cd
source_words: 5648
citations: 29
cited_primary: 2
cited_web: 27
figures: 0
---
# Explainers E–G: plain-language help for time and motion, editing, and scale and staging (raw answers)

Raw output of the COA-72 research prompt (`research/corpus/prompts/explainers-e-g-plain-language-prompt.md`), run 2026-11-04 by a coding agent inside this repository. Each entry was checked the same session against the sources listed at the end, all loaded by `scripts/research/verify.mjs` and recorded in `research/SOURCES.json`. Fields per term, as the prompt asked: (1) plain words, (2) what it does to the picture, (3) when to pick it, (4) if you are not sure, (5) sketch, (6) beginner mistakes, (7) source, (8) how it feels to watch. Where a term has an everyday measure of time or size, it is added as *Feels like*. Eleven of the terms had first drafts in the glossary (COA-74, most marked UNVERIFIED); this run checked them, rewrote what the sources did not support, and added eight new terms: shutter angle, time-lapse, speed ramp, average shot length, animatic, figure height, forced perspective and blocking. Words in this card are the run's words before the eighth-grade dry run; fixes from the dry run are in the glossary and in the record page.

## [E] Time and motion

### Frame rate (fps)

1. **Plain words** How many still pictures the film shows each second, written as fps (frames per second).
2. **On the picture** 24 looks like a movie. 30 looks like TV or a phone video. More frames make motion smoother.
3. **Pick it when** Once for the whole film, at the start. Change it for one shot only if that shot must move differently.
4. **Not sure?** 24. It is the usual movie rate, and drawn animation is planned around it.
5. **Sketch** A one-second strip of film cut into 24 small frames, with a bracket over it labeled 1 s.
6. **Mistakes** Mixing 24 and 30 in one cut, so motion stutters. Planning timecode at 30 when the film runs at 24.
7. **Source** iD Tech 2026 (24 fps is the usual rate for drawn animation); Wikipedia, SMPTE timecode.
8. **How it feels to watch** 24 feels like a movie at the cinema. More frames feel smoother, more like live video.

*Feels like:* 24 frames go by in one second, about the time it takes to say "one hippo".

### Shutter angle (motion blur)

1. **Plain words** How long each frame catches light, as part of a circle: 180 degrees is half the time between two frames.
2. **On the picture** A big angle smears fast moves into a soft blur. A small angle makes each frame crisp, so motion stutters.
3. **Pick it when** Keep 180 for most shots. Go small for a jolting fight, and big for a dreamy blur.
4. **Not sure?** 180 degrees, the usual movie setting. A drawn film has no shutter, so ask for normal motion blur.
5. **Sketch** Three shutter discs, open 45, 180 and 270 degrees, each above a ball whose blur grows with the opening.
6. **Mistakes** Thinking a bigger angle makes the film faster. It only adds blur. A small angle on a calm shot, so a gentle walk looks jerky.
7. **Source** RED 101, Shutter Angles and Creative Control (near 180 is the most common, about 1/48 s at 24 fps; bigger smears, smaller stutters; well under 180 looks like 1950s newsreels); Wikipedia, Rotary disc shutter (the formula; tight shutters in action and war films).
8. **How it feels to watch** At 180, motion feels normal, like a movie. Near 45, it feels jumpy and tense, like an old newsreel.

*Feels like:* At 24 fps and 180 degrees, each frame catches light for 1/48 of a second.

### Ones, twos and threes (motion cadence)

1. **Plain words** How many frames each drawing stays on screen. On ones is a new drawing every frame; on twos, every two frames.
2. **On the picture** Ones look smooth and fast. Twos look like classic hand-drawn cartoons. Threes look slower and choppier.
3. **Pick it when** Twos for most animation. Ones for fast action. Threes or held poses for slow, calm moments.
4. **Not sure?** Twos. At 24 fps that is 12 drawings a second, the most common choice.
5. **Sketch** Two rows of eight frame boxes. Top row, on ones: A B C D E F G H. Bottom row, on twos: A A B B C C D D.
6. **Mistakes** Thinking twos halves the frame rate; the film still plays at 24. Fast action on threes, so it looks jerky.
7. **Source** Wikipedia, Traditional animation (shooting on twos); iD Tech 2026 (ones, twos and threes).
8. **How it feels to watch** Ones feel smooth and quick. Twos feel lively and hand-made. Threes feel slow and steppy.

*Feels like:* On twos, each drawing stays up for one twelfth of a second, quicker than a blink.

### Time scale (time-lapse and slow motion)

1. **Plain words** How fast the world inside the shot moves, apart from the camera. 1 is real time.
2. **On the picture** Above 1, clouds race and people zip by (time-lapse). Below 1, a splash hangs in the air (slow motion).
3. **Pick it when** Time-lapse to show time passing. Slow motion for one big moment. A little above 1 makes a real place look like toys.
4. **Not sure?** 1, real time, for a life-size film. For a toy look, about 4: real places look tiny when they move too fast.
5. **Sketch** Three clocks: 0.5 with one short arrow, 1 with a normal arrow, 10 with a fan of arrows.
6. **Mistakes** Speeding up the world when you meant the camera; the camera has its own move speed. Slow motion in a toy-town film. Slow things look big and heavy, so the toy look breaks.
7. **Source** Wikipedia, Time-lapse photography (pictures taken slower than they play: 1 a second played at 30 looks 30 times faster) and Slow motion (taken faster than they play). Toy look: Wikipedia, Miniature faking (video run faster looks more like a model); the Cinematography Mailing List (a model slowed by the square root of its scale looks full size, so at 1:87 the most is about 9). The 4 is this repo's pick inside that range.
8. **How it feels to watch** Fast feels busy, funny or toy-like. Slow feels huge and heavy, as if the moment is too big to pass.

*Feels like:* At 10, one real minute flies by in 6 seconds. At 0.5, a one-second jump takes two seconds.

### Time-lapse

1. **Plain words** Pictures taken far apart in time, then played at normal speed, so hours go by in seconds.
2. **On the picture** Clouds race, shadows swing across the ground, and a plant grows before your eyes.
3. **Pick it when** To show time passing, like a day going by over a town.
4. **Not sure?** Write it as a time scale of 30: one real minute goes by in 2 seconds.
5. **Sketch** A sky with one cloud drawn in five places as it races across, a house below, and: 2 real minutes become 4 seconds.
6. **Mistakes** A time-lapse on a talking character, so lips and steps race too. A shot too short for the change to show. The clouds need time to move.
7. **Source** Wikipedia, Time-lapse photography (pictures taken much slower than they play; 1 a second played at 30 looks 30 times faster; slower than about 8 a second, so 3 times or more at 24, counts as time-lapse) and Slow motion (a growing plant seen to grow).
8. **How it feels to watch** Time feels like it is flying. It can feel calm and dreamy, or busy as the world rushes past.

*Feels like:* At 30, a 4-second shot shows 2 real minutes.

### Speed ramp (a speed change in one shot)

1. **Plain words** A change of speed inside one shot, like real speed that slides into slow motion, then back.
2. **On the picture** The action glides into slow motion at the key moment, then snaps back to normal.
3. **Pick it when** One key moment inside fast action, like a jump at its highest point.
4. **Not sure?** Leave it out, and give each shot one speed. The shot sheet holds one time scale for each shot.
5. **Sketch** A speed graph over one shot: flat at 1, a smooth dip down to 0.25, then a smooth climb back to 1.
6. **Mistakes** A ramp on every shot, so no moment stands out. Changing speed in one jump, with no easing, so it looks like a skip.
7. **Source** Wikipedia, Slow motion (speed ramping is a change of the camera's frame rate over time, as in The Matrix). One time scale per shot: this repo's shot sheet (ADR-009).
8. **How it feels to watch** Time seems to stretch at the big moment, then snap back. Used a lot, it feels showy.

## [F] Editing: length, order and joins

### Shot length (duration)

1. **Plain words** How long the shot stays on screen, in seconds.
2. **On the picture** Short shots feel quick and urgent. Long shots feel calm, or let a feeling sink in.
3. **Pick it when** Every shot in a film. Give a shot with words enough time to read them.
4. **Not sure?** 4 seconds for a normal shot, near the average of recent films. Establishing shots 2 to 3; inserts 2 or less.
5. **Sketch** A ruler in seconds from 0 to 6, with one bar from 0 to 4 labeled 4 s.
6. **Mistakes** Shots so short the eye cannot find the subject. Typing the whole film's length here instead of in the target runtime.
7. **Source** Cutting and others 2011 (160 films, 1935 to 2010: the average shot fell from about 10 seconds to below 4 after 2000). The 2 to 3 and the 2 or less come from the Establishing shot and Insert entries.
8. **How it feels to watch** Quick cuts feel like a chase. A long hold feels like standing still with the character.

*Feels like:* 4 seconds is about one slow breath in and out.

### Average shot length (ASL)

1. **Plain words** The film's length divided by how many shots it has: the length of a typical shot.
2. **On the picture** Nothing inside one frame. A low number means many quick cuts; a high one means long, slow shots.
3. **Pick it when** To check the pace of a whole film, after you set every shot length.
4. **Not sure?** About 4 seconds, like many recent films. A 30-second film then has about 7 or 8 shots.
5. **Sketch** A 30-second bar split into 7 shots of different lengths, and the sum: 30 s divided by 7 shots is about 4.3 s.
6. **Mistakes** Making every shot the same length to hit the average. Real cuts vary. Thinking a lower number is always better. A calm film needs long shots.
7. **Source** Wikipedia, Shot (filmmaking) (ASL is the length divided by the shots: The Mist, 117 minutes in 1292 shots, is 5.4 seconds); Cutting and others 2011 (about 10 seconds in the 1930s and 1940s, below 4 after 2000).
8. **How it feels to watch** About 4 feels like a film today. About 10 feels slow and patient, like a film from the 1940s.

*Feels like:* 4 seconds a shot is 15 shots a minute.

### Timecode

1. **Plain words** A clock written on every frame, as hours:minutes:seconds:frames, like 00:00:05:12.
2. **On the picture** Nothing you can see. It tells every tool where a shot starts and ends in the cut, to the frame.
3. **Pick it when** When an editor or another tool must line shots up to the frame. Otherwise use shot length.
4. **Not sure?** Leave it out and use shot length. The tool adds up the time for you.
5. **Sketch** A clock split into four boxes, 00, 00, 05 and 12, labeled hours, minutes, seconds and frames.
6. **Mistakes** Counting frames from 01 instead of 00. Starting a shot one frame after the last one ends; the next shot starts on the same label, or the cut has a gap.
7. **Source** SMPTE ST 12-1:2014, read through Wikipedia, SMPTE timecode; FFmpeg's timecode code; the CMX EDL spec.
8. **How it feels to watch** You never see it. You feel it only when it is wrong: a flash of black, or one frame of the wrong shot.

*Feels like:* 00:00:01:00 is one second in. The last two digits count frames, 00 to 23 at 24 fps.

### Transition (cut, dissolve, fade)

1. **Plain words** How one shot turns into the next: a cut jumps at once, and a dissolve melts one into the other.
2. **On the picture** A cut keeps things moving. A dissolve or fade says time has passed. A whip or smash cut jolts.
3. **Pick it when** Cut almost always. Dissolve or fade for a jump in time or place. Fade from black to open, and to black to end.
4. **Not sure?** cut. Most shots in every film are joined by cuts.
5. **Sketch** Two shot bars, A and B. Cut: they meet at one line. Dissolve: they overlap, A fading out as B fades in.
6. **Mistakes** A dissolve between two shots of the same moment, which looks like time jumped. Many kinds in one short film, so it feels like a slideshow.
7. **Source** The CMX EDL spec and Autodesk's Flame EDL help (C is a cut, D a dissolve, W a wipe). Wikipedia: Film transition (the cut is the most common; fades open and close a film or act), Dissolve (filmmaking) (time has passed), Match cut, Smash cut and Whip pan.
8. **How it feels to watch** A cut feels like a blink: you hardly notice it. A dissolve feels like time drifting by. A smash cut feels like a shock.

*Feels like:* A cut takes no time at all. A one-second dissolve is one slow blink.

### Transition length

1. **Plain words** How many seconds a dissolve, fade or wipe takes.
2. **On the picture** The two shots overlap, or the screen sits in black, for that many seconds.
3. **Pick it when** Only with a dissolve, fade or wipe. A cut has no length.
4. **Not sure?** 1 second. Fades and dissolves usually last 1 to 2 seconds.
5. **Sketch** Two overlapping shot bars with a bracket over the overlap, labeled 1 s.
6. **Mistakes** A length on a cut, which does nothing. A dissolve longer than one of the two shots.
7. **Source** The CMX EDL spec (a dissolve's length is counted in frames); Wikipedia, Dissolve (filmmaking) (fades and dissolves usually last 1 to 2 seconds, 24 to 48 frames; short ones of 6 to 12 frames soften a hard cut).
8. **How it feels to watch** A short one feels light and quick. A long one feels slow, sleepy or sad, like a memory.

*Feels like:* Half a second is a quick blink. Two seconds is a slow sigh.

### Cut order (edit decision list, EDL)

1. **Plain words** The list of shots in the order the finished film plays them.
2. **On the picture** Nothing inside a frame. It sets which shot comes after which.
3. **Pick it when** Only when the film plays shots in a different order from the sheet, like a flashback moved earlier.
4. **Not sure?** Leave it out. The film then plays the shots in the order the sheet lists them.
5. **Sketch** Five numbered cards, rearranged into a row with arrows: 1, 3, 2, 4, 5.
6. **Mistakes** Listing a shot twice. Naming a shot that is not in the sheet.
7. **Source** The CMX EDL spec; Autodesk's Flame EDL help.
8. **How it feels to watch** Viewers feel only the order the film plays. A shot moved earlier can feel like a memory or a twist.

### Animatic (timed storyboard)

1. **Plain words** The storyboard pictures played in order as a rough film, each held for its shot length, often with rough sound.
2. **On the picture** No final pictures yet. You watch still sketches change at each cut, so you can feel the timing.
3. **Pick it when** Before you make any final frames, to test whether the shot lengths and order work.
4. **Not sure?** One still per shot, held for its shot length, with any sound you have. Fix the timing here first.
5. **Sketch** A strip of storyboard frames of different widths, each as long as its shot, over a rough sound wave and a ruler in seconds.
6. **Mistakes** Polishing the final pictures first, then finding the timing is wrong. Holding every still for the same time, so the animatic tests nothing.
7. **Source** Wikipedia, Storyboard, section Animatics (stills from a storyboard, in time with rough sound, show how a scene will look and feel with motion and timing; editing at this stage saves work).
8. **How it feels to watch** It feels like a slideshow, but you can already tell if a moment drags or rushes.

### Target runtime

1. **Plain words** How long you want the whole film to last, in seconds.
2. **On the picture** Nothing inside a frame. The tool adds up your shots and tells you if they run long or short.
3. **Pick it when** Once, at the start, as your aim.
4. **Not sure?** Whatever your brief asks. If it says nothing, 30 seconds: the length of a usual TV ad.
5. **Sketch** A bar from 0 to 30 s, filled by shot blocks of different widths, with a flag at 30.
6. **Mistakes** Typing the real total by hand; the tool adds it up for you. Planning shots with no target, so the film keeps growing.
7. **Source** This repo's shot sheet fields (ADR-009). The 30 seconds: Thinkbox, TV ads explained (the standard TV ad is 30 seconds long).
8. **How it feels to watch** 30 seconds feels like a TV ad: just enough for one small story with a start and an end.

*Feels like:* 30 seconds is counting slowly from 1 to 30.

## [G] Scale and staging

### Model scale (scene scale)

1. **Plain words** How big the world should look, written 1:N. 1:87 means everything looks 87 times smaller than real life.
2. **On the picture** 1:1 looks life-size. 1:87 looks like a model railway on a table. Smaller worlds need more blur to sell it.
3. **Pick it when** A toy-town or model film. Leave it out for a life-size story.
4. **Not sure?** Leave it out, which means life size. For a model look, 1:87, model-railway size.
5. **Sketch** A house next to a tiny model house beside a ruler, labeled 1:1 and 1:87.
6. **Mistakes** Writing 87:1, which means 87 times bigger. A model scale with no blur, no high angle and no speed-up, so it just looks like a real place.
7. **Source** Wikipedia, HO scale (1:87, from the NMRA and NEM standards) and N scale (1:160, or 1:148 for British models). The model look: Wikipedia, Miniature faking (blur, a high angle, and video run faster); Canon, tilt and shift on TS-E lenses.
8. **How it feels to watch** A small scale feels cute and toy-like, as if you could reach in and pick the world up.

### Figure height (how tall people are in the world)

1. **Plain words** How tall a person is in the world of the film: their real height divided by the model scale.
2. **On the picture** It sets how big everything else must be beside them: a door, a step, a train.
3. **Pick it when** A model-look film, when you put people next to trains, houses or a ruler.
4. **Not sure?** A grown-up 175 cm tall is about 2 cm at 1:87, and about 1 cm at 1:160.
5. **Sketch** A ruler in millimeters with two little people: 20 mm tall at 1:87 and 11 mm tall at 1:160.
6. **Mistakes** Multiplying by the scale number instead of dividing by it. People of two scales in one shot, so one looks like a giant.
7. **Source** Arithmetic: real height divided by N (175 cm / 87 is 20 mm; 175 cm / 160 is 11 mm). The scales: Wikipedia, HO scale (1:87, 3.5 mm to the foot) and N scale (1:160).
8. **How it feels to watch** When people match the world around them, it feels real. One person too big or too small breaks the spell.

*Feels like:* At 1:87 a grown-up is about as tall as a penny is wide.

### Forced perspective

1. **Plain words** A trick of distance: a thing near the camera looks big, and a thing far away looks small, whatever its real size.
2. **On the picture** A small model up close can look like a huge building far off. Two people side by side can look giant and tiny.
3. **Pick it when** To make a giant, a tiny person or a huge place out of a small set.
4. **Not sure?** Leave it out. If you use it, keep near and far parts both sharp and lit the same, or the trick shows.
5. **Sketch** Side view: a camera, a small house close to it and a big house far away, both filling the same view lines.
6. **Mistakes** A blurry near model, which gives away that it is small and close. Light on the model that does not match the far scene.
7. **Source** Wikipedia, Forced perspective (scaled objects and their distance from the camera; actors placed several feet apart in The Lord of the Rings; both parts sharp and lit to match).
8. **How it feels to watch** When it works, viewers just believe it. When it fails, it feels cheap, like a cardboard set.

### Smallest subject size (pixels)

1. **Plain words** The smallest height, in pixels, that a talking character may have on screen, so the face can still be read.
2. **On the picture** Nothing by itself. The tool warns when a speaker may be too small to know.
3. **Pick it when** A film with wide shots where people talk, or a model look where people are tiny.
4. **Not sure?** About one fifth of the frame height: 216 on a frame 1080 tall. Smaller, and viewers may not know who is who.
5. **Sketch** A frame 1080 pixels tall with a small figure and a bracket beside it labeled 216 px.
6. **Mistakes** A number taller than the frame itself. Setting it, then making a speaker a speck in an extreme wide shot.
7. **Source** This repo's shot sheet fields (ADR-009). The one-fifth guide: TP-Link, DORI standards (from the camera standard IEC 62676-4: you can tell if a person is someone seen before at 125 pixels a meter, so a grown-up 175 cm tall needs about 219).
8. **How it feels to watch** Big enough, and you know who is talking at a glance. Too small, and you hunt the screen for the speaker.

### Blocking (where people stand and move)

1. **Plain words** The plan of where each character stands and moves in a scene, and when, worked out before the shots.
2. **On the picture** It decides who is near, who is far, who crosses the frame, and where the eye goes first.
3. **Pick it when** Every scene with more than one character, or with someone who walks.
4. **Not sure?** Draw the scene from above: a dot for each character, an arrow for each move, and the camera. Keep the main one clearest.
5. **Sketch** Top view of a set: two character dots with numbered arrows for their moves, and a camera at the bottom.
6. **Mistakes** Moving everyone at once, so the eye does not know where to look. A character who ends a move in one place, then starts the next shot somewhere else.
7. **Source** Wikipedia, Blocking (stage) (the precise arrangement of actors, set in rehearsal for sight lines and lighting); Wikipedia, Twelve basic principles of animation (staging makes what matters most completely clear).
8. **How it feels to watch** Good blocking feels natural: you look where you should without knowing why. Bad blocking feels busy.


## Works cited

Each line is a key of `research/SOURCES.json`, loaded by `scripts/research/verify.mjs`, then what the entries above use it for.

1. `autodesk-flame-2017-wiretap-edl`: [Clip Node Metadata (EDL)](https://help.autodesk.com/cloudhelp/2017/ENU/Flame-API/files/GUID-7B9C5ECD-0983-4B1D-8AEA-2B7C902EC09A.htm). Autodesk Flame 2017 API help, Clip Node Metadata (EDL): its EDL follows CMX 3600; transition C is a cut, D is a dissolve followed by a 3-digit length in frames; the last four timecodes are source in, source out, record in, record out; a 4-frame segment is written 00:00:00:00 00:00:00:04 and the next event starts at the same record time
2. `canon-ts-e-tilt-and-shift`: [Support](https://support.usa.canon.com/kb/s/article/ART174524). Tilt angles the lens axis so the plane of focus tilts (sharp front to back, or a narrow sharp band); shift moves the axis parallel to the sensor to straighten converging verticals
3. `cml-miniature-formula`: [Miniature Formula](https://cinematography.net/edited-pages/MiniatureFormula.htm). Cinematography Mailing List, Miniature Formula (cinematographers Jim Sofranko, Geoff Boyle, Art Adams): to make a model look full size, film it at normal speed times the square root of the scale number: a 1:36 model at 6 times normal (144 fps at 24), a 1:48 model at about 6.9 times (166 fps); test it, since it depends on the action
4. `cmx-1988-edl-diskette-907567`: [https://xmil.biz/EDL-X/CMX3600.pdf](https://xmil.biz/EDL-X/CMX3600.pdf). CMX, Description of the CMX EDL Diskette (drawing 907567 rev B, 1988), pages 12-14 and appendix D: each event line has 9 fields (event number, reel, channels, transition C/D/Wxxx/K, transition length in frames 001-255, source in, source out, record in, record out or duration); a dissolve is two lines with the same event number, From source then To source with D and a 3-digit frame count; worked examples show out minus in equals duration and each record in equals the previous record out
5. `cutting-2011-quicker-faster-darker`: [Quicker, Faster, Darker: Changes in Hollywood Film over 75 Years](https://doi.org/10.1068/i0441aap). Cutting, Brunick, DeLong, Iricinschi and Candan (2011), 160 English-language films from 1935 to 2010: average shot lengths fell from about 10 s in the 1930s and 1940s to below 4 s after 2000; in recent films, shorter shots also carry more motion
6. `ffmpeg-libavutil-timecode-c`: [FFmpeg/libavutil/timecode.c at eb5d60786121249f35499c160f9937a1c7fd9c55 · FFmpeg/FFmpeg · GitHub](https://github.com/FFmpeg/FFmpeg/blob/eb5d60786121249f35499c160f9937a1c7fd9c55/libavutil/timecode.c). FFmpeg's timecode code (libavutil/timecode.c, commit eb5d607, 2026-03-13) drops fps/30 x 2 frame numbers per minute (2 at 29.97, 4 at 59.94) except every tenth minute; it refuses drop-frame unless the rate is a multiple of 30000/1001; it writes ';' before the frames for drop-frame and ':' otherwise, reads any separator other than ':' as drop-frame, and shows frames as framenum modulo the whole-number rate (0 to rate-1)
7. `idtech-2026-ones-twos-threes`: [What Does Animating on Ones, Twos & Threes Mean? | Definitions & More](https://www.idtech.com/blog/what-does-animating-on-ones-twos-and-threes-mean). iD Tech blog (Ryan Barone, 2026-09-11): at 24 fps, on 1s is 24 new drawings a second, on 2s is 12 (the most common, best for everyday motion), on 3s is 8 (slow scenes, often anime); timings can be mixed in one animation
8. `red-101-shutter-angle`: [Shutter Angles & Creative Control](https://www.reddigitalcinema.com/red-101/shutter-angle-tutorial). RED 101, Shutter Angles and Creative Control: shutter angle describes the shutter speed relative to the frame rate; the most common cinema setting is near 180 degrees, about 1/48 s at 24 fps; larger angles make motion look more smeared, smaller ones more stuttered and disjointed; angles much below 180 mimic 1950s newsreels; a larger angle can give softer, more fluid motion, a smaller one crisper detail in fast action
9. `smpte-st-12-1-2014-time-and-control-code`: [Time and Control Code](https://doi.org/10.5594/SMPTE.ST12-1.2014). SMPTE ST 12-1:2014 Time and Control Code is the standard that defines SMPTE timecode (hours, minutes, seconds, frames) and its drop-frame flag
10. `thinkbox-tv-ads-explained`: [TV ads explained](https://www.thinkbox.tv/getting-on-tv/tv-advertising-basics/tv-ads-explained). Thinkbox, TV ads explained, Length of ads: the standard TV ad is 30 seconds long; lengths vary, typically in 10-second steps, to fit ad breaks of about 2.5 to 3.5 minutes
11. `tp-link-dori-standards`: [DORI Standards for Choosing the Right VIGI Camera Distance | TP-Link United Kingdom](https://www.tp-link.com/uk/support/faq/4098/). TP-Link (VIGI), DORI standards: based on IEC EN 62676-4:2015, a security camera detects a person at 25 pixels per meter, observes distinctive clothing at 62, recognizes (tells with high certainty whether it is someone seen before) at 125, and identifies at 250
12. `wikipedia-blocking-stage`: [Blocking (stage) - Wikipedia](https://en.wikipedia.org/wiki/Blocking_(stage)). Blocking (stage): the precise arrangement of actors (where they stand and move) to perform a play, ballet, film or opera; the director works it out in rehearsal, for sight lines and the lighting, one scene at a time, and notes are kept of each position and move
13. `wikipedia-dissolve-filmmaking`: [Dissolve (filmmaking) - Wikipedia](https://en.wikipedia.org/wiki/Dissolve_(filmmaking)). Dissolve (filmmaking): a dissolve overlaps two shots for the length of the effect and generally, but not always, shows that time has passed; fades and dissolves typically last 1 to 2 seconds (24 to 48 frames); short dissolves of 6 to 12 frames soften a hard cut; the length follows the mood or pace wanted
14. `wikipedia-film-transition`: [Film transition - Wikipedia](https://en.wikipedia.org/wiki/Film_transition). Film transition: the cut is the most basic and common transition, one image instantly replaced by another; other transitions include dissolves, L cuts, fades (usually to black), match cuts and wipes; fade-ins generally open a film or act and fade-outs end one; a dissolve changes one shot into another gradually
15. `wikipedia-forced-perspective`: [Forced perspective - Wikipedia](https://en.wikipedia.org/wiki/Forced_perspective). Forced perspective: scaled objects and their distance from the camera make something look farther, closer, larger or smaller than it is; in the Lord of the Rings films, actors who seem to stand side by side were several feet apart in depth; near and far parts must both be sharp, with enough depth of field, and lit to match
16. `wikipedia-ho-scale`: [HO scale - Wikipedia](https://en.wikipedia.org/wiki/HO_scale). HO scale: a model railway scale of 1:87 (3.5 mm to 1 foot); the NMRA standard S-1.2 defines it as 1:87.1, and the European NEM 010 as exactly 1:87
17. `wikipedia-match-cut`: [Match cut - Wikipedia](https://en.wikipedia.org/wiki/Match_cut). Match cut: a cut between two shots whose compositions are matched by action or subject, such as the spinning bone that becomes a satellite in 2001: A Space Odyssey
18. `wikipedia-miniature-faking`: [Miniature faking - Wikipedia](https://en.wikipedia.org/wiki/Miniature_faking). Miniature faking (diorama effect): a photo of a life-size place made to look like a model; blur imitates the shallow depth of field of close-up photography; many are shot from a high angle; for video, running it faster than it was recorded strengthens the miniature look, since it seems to remove the inertia of large objects
19. `wikipedia-n-scale`: [N scale - Wikipedia](https://en.wikipedia.org/wiki/N_scale). N scale: 1:148 to 1:160 depending on maker and country; standard-gauge models in the US and Europe are 1:160, and British commercial models 1:148
20. `wikipedia-rotary-disc-shutter`: [Rotary disc shutter - Wikipedia](https://en.wikipedia.org/wiki/Rotary_disc_shutter). Rotary disc shutter, section Shutter angle: shutter angle / 360 degrees = exposure time / frame interval; cinematographers set it to control motion blur; 180 degrees is considered normal; tight shutters create a stuttering stop-motion look popular in action and war films
21. `wikipedia-shot-filmmaking`: [Shot (filmmaking) - Wikipedia](https://en.wikipedia.org/wiki/Shot_(filmmaking)). Shot (filmmaking): the average shot length (ASL) of a film is one of its cinemetric measures, its length divided by its number of shots; The Mist runs 117 minutes in 1292 shots, an ASL of 5.4 s; Russian Ark is one 96-minute take, an ASL of about 5,760 s
22. `wikipedia-slow-motion`: [Slow motion - Wikipedia](https://en.wikipedia.org/wiki/Slow_motion). Slow motion: frames are captured much faster than they are played back (overcranking, faster than 24 frames a second); speed ramping is a change of the capture frame rate over time, for example from 60 to 24 frames a second within 10 seconds of capture, as in The Matrix
23. `wikipedia-smash-cut`: [Smash cut - Wikipedia](https://en.wikipedia.org/wiki/Smash_cut). Smash cut: one scene abruptly cuts to another, at a moment where a cut would not be expected, for comic, story or emotional effect, such as a character waking from a nightmare
24. `wikipedia-smpte-timecode`: [SMPTE timecode - Wikipedia](https://en.wikipedia.org/wiki/SMPTE_timecode). SMPTE timecode is shown as hour:minute:second:frame (HH:MM:SS:FF); drop-frame timecode skips frame numbers 0 and 1 at the start of every minute except minutes divisible by ten (18 numbers per 10 minutes at 29.97 fps); drop-frame is usually shown with a semicolon or period before the frames (HH:MM:SS;FF) or between all pairs; no video frames are dropped, only numbers
25. `wikipedia-storyboard`: [Storyboard - Wikipedia](https://en.wikipedia.org/wiki/Storyboard). Storyboard, section Animatics: an animatic is a sequence of still images, usually from a storyboard, shown in sync with rough dialogue or a rough soundtrack, to show how a scene will look and feel with motion and timing; editing at the animatic stage saves animating scenes that would later be cut; agencies use animatics as cheap test commercials
26. `wikipedia-time-lapse-photography`: [Time-lapse photography - Wikipedia](https://en.wikipedia.org/wiki/Time-lapse_photography). Time-lapse photography: frames are captured at a much lower rate than they are played; 1 frame a second played at 30 frames a second looks 30 times faster; mild forms near normal speed are called fast motion or fast forward; camera speeds of 8 to 22 frames a second usually count as undercranked fast motion, slower ones as time-lapse
27. `wikipedia-traditional-animation`: [Traditional animation - Wikipedia](https://en.wikipedia.org/wiki/Traditional_animation). Traditional animation, section 'Shooting on twos': on twos, one drawing is shown for every two frames of 24 fps film, so 12 drawings a second; quick moves go back to 'on ones' (a new drawing every frame); 'on threes' or 'on fours' holds each drawing 1/8 to 1/6 of a second, and an average of 8 drawings a second is also called on threes
28. `wikipedia-twelve-principles-animation`: [Twelve basic principles of animation - Wikipedia](https://en.wikipedia.org/wiki/Twelve_basic_principles_of_animation). Twelve basic principles of animation, Staging: akin to staging in theatre and film, it directs the audience's attention and makes clear what matters most in a scene; Johnston and Thomas defined it as the presentation of any idea so that it is completely and unmistakably clear
29. `wikipedia-whip-pan`: [Whip pan - Wikipedia](https://en.wikipedia.org/wiki/Whip_pan). Whip pan: the camera pans so fast that the picture blurs into streaks; like a natural wipe, it gives a motivated way to move from one shot to the next
