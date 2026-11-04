---
id: film-timing-and-caption-sources
title: "Sources for film timing, edit lists, color scripts and caption reading rates"
kind: paper-summary
subjects: ["cinematography-language"]
constructs: ["caption reading rate", "SMPTE timecode", "drop-frame timecode", "edit decision list", "color script", "animating on twos"]
evidence: verified-key
source_keys: ["bbc-subtitle-guidelines", "netflix-timed-text-style-guide-general", "netflix-timed-text-style-guide-english-usa", "dcmp-captioning-key-presentation-rate", "dcmp-captioning-key-text", "smpte-st-12-1-2014-time-and-control-code", "wikipedia-smpte-timecode", "ffmpeg-libavutil-timecode-c", "cmx-1988-edl-diskette-907567", "autodesk-flame-2017-wiretap-edl", "amidi-2011-art-of-pixar-colorscripts", "sarto-2015-awn-eggleston-inside-out", "solarin-2021-hyperallergic-art-of-pixar", "williams-2009-animators-survival-kit", "wikipedia-traditional-animation", "idtech-2026-ones-twos-threes"]
origin: "source check for COA-346 by a coding agent inside this repository, 2026-11-04; each source opened and recorded with scripts/research/verify.mjs"
origin_title: "Sources for film timing, edit lists, color scripts and caption reading rates"
captured: 2026-11-04
status: reviewed
summary: "Summaries of the sources behind the ADR-009 film gates: caption reading rates and on-screen times (BBC, Netflix, DCMP), SMPTE timecode and drop-frame (standard record only, read through Wikipedia and FFmpeg code), the CMX 3600 edit list (CMX's 1988 spec scan and an Autodesk page), the color script (publisher page, an Eggleston interview, a review), and animating on ones, twos and threes (Wikipedia, an education post; the Williams book itself not read)."
source_sha256: 0547fcd2e54e98877c3a10cf977c24f653542aa12de527c5f89c44de19a6c1a7
source_words: 1615
citations: 0
cited_primary: 0
cited_web: 0
figures: 0
---
# Sources for film timing, edit lists, color scripts and caption reading rates

Checked on 2026-11-04 for COA-346, the shot-sheet film gates in ADR-009. Each source below was opened and recorded with `scripts/research/verify.mjs`. These are summaries in our own words, not copies. A number marked "our arithmetic" is a unit change we made. The source does not print it.

## Caption reading rate

### BBC Subtitle Guidelines (version 1.2.5, March 2026)

Source key: `bbc-subtitle-guidelines`. A broadcaster's house guideline for all BBC subtitles.

- Section 4, Timing: the recommended speed is 160 to 180 words per minute. The page also writes this as 0.33 to 0.375 second per word.
- In words per second that is about 2.67 to 3.0 (our arithmetic: 160 / 60 and 180 / 60).
- Section 4.1: aim to keep a subtitle up for at least about 0.3 second per word. Its example is 1.2 seconds for four words.
- The rate may rise to match fast speech, since viewers like word-for-word subtitles. Timing is an editorial call, not a word count alone.
- Section 4 also notes that end times in its file format (EBU-TT) are exclusive.
- Section 20.2, children: subtitles follow the speed of speech. The page gives no fixed word rate for children. A producer asks for advice.
- What was opened: the full page.

### Netflix Timed Text Style Guide

Source keys: `netflix-timed-text-style-guide-general` and `netflix-timed-text-style-guide-english-usa`. A streaming company's delivery rules for its partners.

- General Requirements, section 1, Duration: a subtitle stays up at least 5/6 of a second (20 frames at 24 fps) and at most 7 seconds.
- English (USA) guide, sections I.14 and II.17, Reading Speed Limits: adult programs up to 20 characters per second. Children's programs up to 17 characters per second.
- The same guide allows 42 characters per line.
- The limits count characters, not words. Each language has its own guide. Only English (USA) was opened.
- What was opened: both full pages.

### DCMP Captioning Key

Source keys: `dcmp-captioning-key-presentation-rate` and `dcmp-captioning-key-text`. The US Described and Captioned Media Program's guide for captioned school media.

- Presentation Rate, Specifications: count every word, including speaker names and sound effects.
- Educational media should not go over 130 words per minute for lower levels, 140 for middle levels, and 160 for upper levels.
- That is about 2.17, 2.33 and 2.67 words per second (our arithmetic).
- Quotes, famous speakers, poems and song lyrics are captioned word for word, whatever the rate.
- Text, Caption Duration: a caption stays up at least 40 frames (1 second and 10 frames) and at most 6 seconds.
- What was opened: both pages in full.

## Timecode

### SMPTE ST 12-1:2014, Time and Control Code

Source key: `smpte-st-12-1-2014-time-and-control-code`. The standard that defines SMPTE timecode.

- What was opened: the Crossref record only (title, publisher, approved 2014-02-20).
- What could not be opened: the standard itself. It is paywalled. So its numbers come from the two sources below, not from the standard.

### Wikipedia, "SMPTE timecode"

Source key: `wikipedia-smpte-timecode`. A secondary source, used for the format and the drop-frame rule.

- Timecode is shown as hours, minutes, seconds and frames, written HH:MM:SS:FF.
- Drop-frame skips frame numbers 0 and 1 at the start of each minute, except minutes that divide by ten. That skips 18 numbers every ten minutes.
- No pictures are dropped. Only the numbers are skipped, so the count keeps pace with the clock at 29.97 fps.
- Drop-frame is usually shown with a semicolon or a period: between all pairs, or just before the frames (HH:MM:SS;FF).
- The page gives the rule for 29.97 fps only. It says nothing about 59.94 fps.

### FFmpeg, libavutil/timecode.c

Source key: `ffmpeg-libavutil-timecode-c`. Open-source code used by many video tools, pinned to commit eb5d607 (2026-03-13).

- The frame number shown is the frame count modulo the whole-number rate. So it runs from 0 to the rate minus 1.
- Drop-frame skips (rate / 30) x 2 numbers each minute: 2 at 29.97 and 4 at 59.94. Every tenth minute is spared.
- It refuses drop-frame unless the rate is a multiple of 30000/1001. So it also allows 119.88 fps, which skips 8.
- It writes a semicolon before the frames for drop-frame, and a colon otherwise. When reading, any mark other than a colon means drop-frame.
- A code comment cites ST 12-1:2014 section 12.1: above 30 fps the binary code stores frame pairs (0 to 29 plus a flag). The text form still counts 0 to the rate minus 1.

## Edit list

### CMX, "Description of the CMX EDL Diskette" (1988)

Source key: `cmx-1988-edl-diskette-907567`. CMX's own document, drawing 907567, revision B. A third party posts the scan.

- Pages 12 to 14: each event line has nine fields. They are event number, reel, channels, transition, transition length, source in, source out, record in, and record out (or duration).
- Transition codes: C is a cut, D is a dissolve, W plus three digits is a wipe, and K codes are keys.
- For a dissolve, wipe or key, field 5 is the length in frames, from 001 to 255.
- Timecodes use colons. Frames run up to 29 (24 for PAL).
- Field 9 is for reference only. CMX systems work out the edit from fields 6 to 8.
- Appendix D, page 29: a dissolve has one event number but two lines. The first is the From source. The second is the To source, marked D.
- Page 27, cut example: in 02:00:00:00, out 02:00:10:00, duration 00:00:10:00. So the duration is out minus in.
- Page 32, dissolve case 3: the cut line records 01:00:00:00 to 01:00:09:00. The D 030 line records 01:00:09:00 to 01:00:10:00. One line's record out is the next line's record in.
- Page 53, sample list: each event's record in equals the last event's record out.
- What could not be read as text: the PDF is a scan, so its pages were read as images. The document never says "exclusive" in words. We read that from its examples. The formal standard, SMPTE 258M, was not opened.

### Autodesk Flame 2017 help, "Clip Node Metadata (EDL)"

Source key: `autodesk-flame-2017-wiretap-edl`. A vendor's page for its own EDL, which follows CMX 3600.

- C is a cut. D is a dissolve, followed by a three-digit length in frames.
- The last four timecodes are source in, source out, record in and record out.
- A four-frame segment is written 00:00:00:00 to 00:00:00:04. The next event starts at 00:00:00:04.
- Its first example lists eight frame IDs for a clip from 00:00:00:00 to 00:00:00:08.
- What was opened: the full page. It adds Autodesk-only comment lines that plain CMX tools treat as notes.

## Color script

### Amidi, "The Art of Pixar" (Chronicle Books, 2011)

Source key: `amidi-2011-art-of-pixar-colorscripts`.

- Amid Amidi, with a foreword by John Lasseter. 320 pages, published 2011-10-19, ISBN 9780811879637.
- The publisher says it prints in full, for the first time, the color scripts for every Pixar film to that date.
- What was opened: the publisher's page only. The book was not read.

### Ralph Eggleston interview (Animation World Network, 2015)

Source key: `sarto-2015-awn-eggleston-inside-out`. Dan Sarto interviews the production designer of Inside Out, 2015-05-26.

- A color script is a short version of the film that covers its emotions in color and light.
- For Inside Out he painted 500 to 600 panels and cut them to about 200.
- Panels could be moved like a storyboard. He tracked color change from sequence to sequence.
- The interviewer notes that the lighting team went back to one of his early pastels to light a shot.
- No opened page uses the word "pre-production". That the color script comes before lighting is our reading of this interview.
- What was opened: the full page.

### Solarin, Hyperallergic review (2021)

Source key: `solarin-2021-hyperallergic-art-of-pixar`. A review of the 2020 edition, 2021-01-14.

- Color scripts map a story's emotional beats, so the whole crew sees one vision.
- For Toy Story, Eggleston planned scenes in chalk pastel on long strips of black paper.
- Color scripts were not invented by Eggleston or Pixar. Pixar became the first studio to make one for each of its films.
- That last claim is the reviewer's. We did not trace it further.
- What could not be opened: a MoMA audio page on Pixar's first color script. It answered with a bot check (HTTP 403), which we do not get around.

## Ones, twos and threes

### Williams, "The Animator's Survival Kit" (Faber)

Source key: `williams-2009-animators-survival-kit`.

- Richard E. Williams. Faber paperback, ISBN 9780571238347, published 2009-11-05.
- What was opened: the publisher's page only. The book was not read, so what it says about ones and twos is UNVERIFIED here.

### Wikipedia, "Traditional animation"

Source key: `wikipedia-traditional-animation`. A secondary source, used for the definition.

- Section "Shooting on twos": one drawing is shown for every two frames of 24 fps film. That makes 12 drawings a second.
- Fast moves go back to "on ones": a new drawing each frame.
- "On threes" or "on fours" holds each drawing 1/8 to 1/6 of a second.
- Animation that averages 8 drawings a second is also called "on threes".

### iD Tech, "What does animating on ones, twos, and threes mean?" (2026)

Source key: `idtech-2026-ones-twos-threes`. A short post from a tech education company, 2026-09-11.

- At 24 fps, on 1s is 24 new drawings a second, on 2s is 12, and on 3s is 8.
- Twos are the most common and suit everyday motion. Threes suit slow scenes.
- One animation can mix all three.
