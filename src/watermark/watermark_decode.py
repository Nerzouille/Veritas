"""
Veritas — Watermark Decoder (DCT block-based)
Recovers the veritas_id from DCT coefficients via majority vote across all blocks.

Usage:
    python watermark_decode.py <image> <uuid_length>

Example:
    python watermark_decode.py screenshot.jpg 14
    (14 = len("8f3a-4b92-9c1d"))
"""

import sys
import numpy as np
from scipy.fft import dct
from PIL import Image

EMBED_POSITIONS = [(2, 3), (3, 2), (2, 4), (4, 2)]


def bits_to_text(bits: list[int]) -> str:
    chars = []
    for i in range(0, len(bits) - 7, 8):
        byte = bits[i:i+8]
        chars.append(chr(sum(b << (7 - j) for j, b in enumerate(byte))))
    return "".join(chars)


def decode(image_path: str, uuid_length: int = 14) -> str | None:
    img = Image.open(image_path).convert("RGB")
    arr = np.array(img, dtype=float)
    h, w, _ = arr.shape

    luma = 0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2]

    n_bits = uuid_length * 8
    votes = [[] for _ in range(n_bits)]
    block_idx = 0

    for row in range(0, h - 7, 8):
        for col in range(0, w - 7, 8):
            block = luma[row:row+8, col:col+8]
            dct_block = dct(dct(block, axis=0, norm="ortho"), axis=1, norm="ortho")

            bit_pos = block_idx % n_bits
            votes_for_block = [1 if dct_block[pos] > 0 else 0 for pos in EMBED_POSITIONS]
            votes[bit_pos].append(round(sum(votes_for_block) / len(votes_for_block)))
            block_idx += 1

    # Majority vote per bit
    decoded_bits = [1 if sum(v) > len(v) / 2 else 0 for v in votes]
    result = bits_to_text(decoded_bits)

    print(f"✅ Decoded veritas_id: {result!r}")
    print(f"   From image       : {image_path}")
    print(f"   Blocks analysed  : {block_idx}  ({block_idx // n_bits}x redundancy)")
    return result


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python watermark_decode.py <image> [uuid_length=14]")
        sys.exit(1)
    length = int(sys.argv[2]) if len(sys.argv) > 2 else 14
    decode(sys.argv[1], length)
