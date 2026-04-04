"""
Veritas — Crash Test (DCT invisible watermark)

Usage:
    python watermark_test.py <any_image.jpg|png>
"""

import sys
import os
import cv2

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src", "watermark"))
from watermark_encode import encode
from watermark_decode import decode

TEST_UUID = "8f3a-4b92-9c1d"
UUID_LEN = len(TEST_UUID)


def stress_crop(path, pct=0.15):
    img = cv2.imread(path)
    h, w = img.shape[:2]
    out = "stress_crop.jpg"
    cv2.imwrite(out, img[int(h*pct):int(h*(1-pct)), int(w*pct):int(w*(1-pct))],
                [cv2.IMWRITE_JPEG_QUALITY, 85])
    return out


def stress_jpeg(path, quality):
    img = cv2.imread(path)
    out = f"stress_q{quality}.jpg"
    cv2.imwrite(out, img, [cv2.IMWRITE_JPEG_QUALITY, quality])
    return out


def stress_scale(path):
    img = cv2.imread(path)
    h, w = img.shape[:2]
    out = "stress_480p.jpg"
    cv2.imwrite(out, cv2.resize(img, (480, int(480 * h / w))),
                [cv2.IMWRITE_JPEG_QUALITY, 70])
    return out


TESTS = [
    ("PNG original (baseline)",         lambda p: p),
    ("Crop 15% + JPEG q=85",            stress_crop),
    ("Scale 480p + JPEG q=70",          stress_scale),
    ("JPEG q=85",                        lambda p: stress_jpeg(p, 85)),
    ("JPEG q=60",                        lambda p: stress_jpeg(p, 60)),
    ("JPEG q=30  (brutal)",              lambda p: stress_jpeg(p, 30)),
]


def run():
    if len(sys.argv) != 2:
        print("Usage: python watermark_test.py <image>")
        sys.exit(1)

    source = sys.argv[1]
    print(f"🔬 Crash test — source: {source}")
    print(f"   Embedding UUID : {TEST_UUID}\n")

    encoded = encode(source, TEST_UUID)
    print()

    results = []
    for label, transform in TESTS:
        stressed = transform(encoded)
        result = decode(stressed, UUID_LEN)
        ok = result == TEST_UUID
        results.append((label, ok, result))
        if stressed != encoded and os.path.exists(stressed):
            os.remove(stressed)
        print()

    print("=" * 60)
    print("RESULTS:")
    for label, ok, got in results:
        icon = "✅" if ok else "💀"
        note = "" if ok else f"  got: {got!r}"
        print(f"  {icon}  {label}{note}")
    print("=" * 60)
    print(f"\n💾 Encoded image kept: encoded_{source.rsplit('.', 1)[0]}.png")


if __name__ == "__main__":
    run()
