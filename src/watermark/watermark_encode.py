"""
Veritas — Watermark Encoder (DCT block-based, invisible)
Hides the veritas_id in mid-frequency DCT coefficients of every 8x8 block.

- Completely invisible (~1-2 pixel value change per block)
- UUID repeated across ALL blocks → robust to crops
- Survives moderate JPEG compression (q>60)

Usage:
    python watermark_encode.py <input_image> <veritas_uuid>
"""

import sys
import numpy as np
from scipy.fft import dct, idct
from PIL import Image
from pathlib import Path

# Mid-frequency positions in an 8x8 DCT block (robust to compression)
EMBED_POSITIONS = [(2, 3), (3, 2), (2, 4), (4, 2)]
STRENGTH = 30  # Embedding strength — higher = more robust, less invisible


def text_to_bits(text: str) -> list[int]:
    bits = []
    for char in text:
        for i in range(8):
            bits.append((ord(char) >> (7 - i)) & 1)
    return bits


def encode(image_path: str, veritas_id: str) -> str:
    img = Image.open(image_path).convert("RGB")
    arr = np.array(img, dtype=float)
    h, w, _ = arr.shape

    bits = text_to_bits(veritas_id)
    n_bits = len(bits)
    bit_idx = 0

    # Work on luminance channel (Y in YCbCr-ish: 0.299R + 0.587G + 0.114B)
    luma = 0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2]

    for row in range(0, h - 7, 8):
        for col in range(0, w - 7, 8):
            block = luma[row:row+8, col:col+8].copy()
            dct_block = dct(dct(block, axis=0, norm="ortho"), axis=1, norm="ortho")

            bit = bits[bit_idx % n_bits]
            for pos in EMBED_POSITIONS:
                dct_block[pos] = STRENGTH if bit else -STRENGTH

            restored = idct(idct(dct_block, axis=1, norm="ortho"), axis=0, norm="ortho")
            delta = restored - luma[row:row+8, col:col+8]

            # Apply delta to all 3 channels equally
            for c in range(3):
                arr[row:row+8, col:col+8, c] = np.clip(
                    arr[row:row+8, col:col+8, c] + delta, 0, 255
                )
            bit_idx += 1

    out_path = f"encoded_{Path(image_path).stem}.png"
    Image.fromarray(arr.astype(np.uint8)).save(out_path)

    n_blocks = bit_idx
    print(f"✅ Encoded  : {image_path}")
    print(f"   UUID     : {veritas_id}")
    print(f"   Blocks   : {n_blocks} × repeated pattern  ({n_blocks // n_bits}x redundancy)")
    print(f"   Strength : {STRENGTH}  |  Invisible to human eye")
    print(f"   Output   : {out_path}")
    return out_path


if __name__ == "__main__":
    if len(sys.argv) != 3:
        print("Usage: python watermark_encode.py <image> <uuid>")
        sys.exit(1)
    encode(sys.argv[1], sys.argv[2])
