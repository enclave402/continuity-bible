#!/usr/bin/env python3
"""
What this is: A small face finder. It reads a picture and prints where the biggest face is.
Why it exists: Guessing a face from skin colour goes wrong on walls, hands and shadows. A real detector
               is the honest answer, and the gate is told to use it by the settings file.
How to use it: python3 scripts/gates/face-box.py <image.png>
Next step: Run the portrait gate; it calls this and measures the face it finds.
Governance: continuity-bible framework SSOT.

ROLE: Face locator used by the portrait vision gate.
READS LIKE: A metal detector for faces: it sweeps, it reports, it never guesses.
COMPANION: check-portrait-vision.mjs, vision-measure.mjs, thresholds.v1.json.
DO NOT: Never print a made-up box. If no face is found, exit 1 and say so.

Plain explanation for an 8th grader:
This script looks at a picture and finds the biggest human face in it. It prints the box around that
face as JSON. If there is no face, it stops and says so. It never invents a box.

Output (one line of JSON on success):
{"region":[x,y,w,h],"width":W,"height":H,"method":"cv2_haar_frontalface_default","scale":0.09}
"""

import json
import sys


def fail(message, code=1):
    print(json.dumps({"error": message}), file=sys.stderr)
    sys.exit(code)


def main():
    if len(sys.argv) < 2:
        fail("usage: face-box.py <image>")
    path = sys.argv[1]
    try:
        import cv2
    except ImportError:
        fail("opencv (cv2) is not installed; pip install opencv-python-headless")
    import os

    if not os.path.exists(path):
        fail(f"image not found: {path}")
    image = cv2.imread(path)
    if image is None:
        fail(f"cannot read image: {path}")
    grey = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    cascade_path = os.path.join(cv2.data.haarcascades, "haarcascade_frontalface_default.xml")
    cascade = cv2.CascadeClassifier(cascade_path)
    if cascade.empty():
        fail(f"face model not loadable at {cascade_path}")
    faces = cascade.detectMultiScale(grey, scaleFactor=1.1, minNeighbors=5, minSize=(48, 48))
    if len(faces) == 0:
        fail("no face detected by cv2_haar_frontalface_default")
    # Largest face wins: biggest area is the subject, not a background bystander.
    x, y, w, h = max(faces, key=lambda f: int(f[2]) * int(f[3]))
    height, width = image.shape[:2]
    print(
        json.dumps(
            {
                "region": [int(x), int(y), int(w), int(h)],
                "width": int(width),
                "height": int(height),
                "method": "cv2_haar_frontalface_default",
                "faces_found": int(len(faces)),
            }
        )
    )


if __name__ == "__main__":
    main()
