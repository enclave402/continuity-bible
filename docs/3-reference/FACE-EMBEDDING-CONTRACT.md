# Face embedding contract

**What this is:** rules for face identity checks.
**Why it exists:** each story needs a way to find faces and tell them apart.
**How to use it:** set `face_embedding` in the story's settings. Use the portrait check for one person or the scene check for a group.
**Next step:** set the score limit from known same-person and different-person examples.

## Provider adapter

The Bible runs the `command` adapter in the story's settings. That command can use any face tool or model. The Bible does not pick or install it. Each story sets its tool, model, command, score, and test data in its own settings.

`face_embedding.command` is a list of command parts. The Bible fills in `{in}` with the image path, `{here}` with this tool's folder, and `{cwd}` with the work folder. The command reads the image. Its last line must be one JSON object:

```json
{"faces":[{"box":[x,y,width,height],"kps":[[x,y],[x,y],[x,y],[x,y],[x,y]],"embedding":[number]}]}
```

Boxes and key points use pixels in the image. The five points are: left eye, right eye, nose, left mouth, right mouth. Each embedding is a list of numbers. The tool returns every face it finds. The Bible scales each list before it compares faces. It stops if the output is broken.

This version compares vectors with cosine similarity. A higher score means the vectors point in a more similar direction; a score by itself does not prove identity. The Bible sets no pass score for all stories. Each story records its provider, model, adapter, score settings, test set, and calibrated floor (`score.minimum`). The test set must include known same-person and different-person examples. Without a tool or tested score floor, the gate stops. A picture hash is never face identity proof.

## Multi-face assignment

For a scene, the story gives the gate its cast, face samples, and test record. The gate scores each face against each tested cast member. It then picks the set of matches with the highest total score. Each face and person can match once. A person with no face gets `no-face`. A face that is too small gets `not-judgeable`. Too few face samples or no test record gets `uncalibrated`. If the scene has a non-person companion, an extra face gets `face-missing`. If a face might belong to an untested cast member, it gets `ambiguous`.

These results keep missing proof apart from proof of face drift. The scene gate exits 0 only when all checks pass. It exits 1 for `off-model` or `face-missing`. It exits 2 when proof or inputs are missing.

## Judge and rubric

`judge-rubric.mjs` holds the shared questions and answer rules. A tool sends answers in the set format. `calibratedJudges` keeps only judges that passed the story's test. It keeps the story's judge order. It does not name or call a vendor.
