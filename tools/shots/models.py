"""Runs real vision models on source photos so overlays are genuine model output, drawn later as crisp vector.
pose: Ultralytics YOLO pose (what Oasis uses).  face: MediaPipe Face Landmarker (478 points + head pose, what OpenFOV-style
tracking produces).  Writes <image>.pose.json / <image>.face.json next to each image.
Usage: .venv/bin/python models.py pose img... | face img..."""
import json, math, sys
from pathlib import Path

def pose(paths):
    from ultralytics import YOLO
    m = YOLO('yolo11x-pose.pt')
    for p in paths:
        r = m(p, verbose=False)[0]
        h, w = r.orig_shape
        people = []
        for b, k in zip(r.boxes, r.keypoints):
            people.append({'box': [round(v, 1) for v in b.xyxy[0].tolist()], 'conf': round(float(b.conf[0]), 3),
                           'kpts': [[round(x, 1), round(y, 1), round(c, 3)] for (x, y), c in zip(k.xy[0].tolist(), k.conf[0].tolist())]})
        Path(p + '.pose.json').write_text(json.dumps({'w': w, 'h': h, 'people': people}))
        print('pose', p, len(people), [pp['conf'] for pp in people])

def face(paths):
    import mediapipe as mp
    from mediapipe.tasks.python import vision, BaseOptions
    opts = vision.FaceLandmarkerOptions(base_options=BaseOptions(model_asset_path='src/face_landmarker.task'),
                                        output_facial_transformation_matrixes=True, num_faces=1)
    lm = vision.FaceLandmarker.create_from_options(opts)
    for p in paths:
        img = mp.Image.create_from_file(p)
        r = lm.detect(img)
        if not r.face_landmarks:
            print('face', p, 'none'); continue
        w, h = img.width, img.height
        pts = [[round(l.x * w, 1), round(l.y * h, 1)] for l in r.face_landmarks[0]]
        M = r.facial_transformation_matrixes[0]
        yaw = math.degrees(math.atan2(-M[2][0], math.hypot(M[2][1], M[2][2])))
        pitch = math.degrees(math.atan2(M[2][1], M[2][2]))
        roll = math.degrees(math.atan2(M[1][0], M[0][0]))
        Path(p + '.face.json').write_text(json.dumps({'w': w, 'h': h, 'pts': pts, 'yaw': round(yaw, 1), 'pitch': round(pitch, 1), 'roll': round(roll, 1)}))
        print('face', p, len(pts), 'yaw', round(yaw, 1), 'pitch', round(pitch, 1), 'roll', round(roll, 1))

if __name__ == '__main__':
    {'pose': pose, 'face': face}[sys.argv[1]](sys.argv[2:])
