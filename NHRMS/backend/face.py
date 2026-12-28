"""Read two bounded JPEG frames from stdin. No camera or network access."""
from pathlib import Path
import sys
import cv2
import numpy as np

models = Path(__file__).parent / "models"
cv2.setNumThreads(2)
detector = cv2.FaceDetectorYN.create(str(models / "face_detection_yunet_2023mar.onnx"), "", (320, 320), 0.85)
recognizer = cv2.FaceRecognizerSF.create(str(models / "face_recognition_sface_2021dec.onnx"), "")

def embedding():
    size = int.from_bytes(sys.stdin.buffer.read(4), "big")
    if not 0 < size <= 4000000:
        raise ValueError("Frame size")
    image = cv2.imdecode(np.frombuffer(sys.stdin.buffer.read(size), dtype=np.uint8), cv2.IMREAD_COLOR)
    height, width = image.shape[:2]
    detector.setInputSize((width, height))
    _, faces = detector.detect(image)
    if faces is None or len(faces) != 1 or min(faces[0][2:4]) < 70:
        return None
    return recognizer.feature(recognizer.alignCrop(image, faces[0])).copy()

reference, capture = embedding(), embedding()
if reference is None:
    print("reference")
elif capture is None:
    print("capture")
else:
    score = recognizer.match(reference, capture, cv2.FaceRecognizerSF_FR_COSINE)
    print("match" if score >= 0.50 else "mismatch")
