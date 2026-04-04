# Veritas

**Decentralized media provenance — prove reality at the source.**

Instead of detecting deepfakes after the fact, Veritas certifies video authenticity at capture time via cryptographic anchoring, invisible watermarking, and human accountability.

## Stack

| Layer | Technology |
|-------|-----------|
| Storage / DA | 0G Storage (testnet) |
| Identity | World ID 4.0 |
| Signing | Ledger ERC-7730 (EIP-712 Clear Signing) |
| Watermark | DCT block-based invisible embedding |
| Provenance standard | C2PA (simulated for PoC) |

## How it works

1. **Capture** — a UUID is invisibly embedded in the video keyframe (DCT watermark)
2. **Anchor** — a manifest `{uuid, world_id, hardware_attestation, timestamp}` is stored on 0G
3. **Verify** — anyone can extract the UUID from a video frame and fetch the original manifest from 0G in O(1)

## Project structure

```
veritas/
├── src/
│   └── watermark/
│       ├── watermark_encode.py   # DCT invisible watermark encoder
│       └── watermark_decode.py   # DCT decoder (majority vote across blocks)
├── scripts/
│   └── anchor.js                 # 0G Storage upload — anchors manifest on-chain
├── tests/
│   └── watermark_test.py         # Crash test: JPEG compression, crop, scale
├── .env.example                  # PRIVATE_KEY template
└── package.json
```

## Setup

```bash
# Python (watermark)
uv venv && source .venv/bin/activate
uv pip install scipy opencv-python pillow

# Node.js (0G anchor)
npm install

# Config
cp .env.example .env
# edit .env — add your testnet wallet private key
```

## Usage

```bash
# Encode watermark into a keyframe
python src/watermark/watermark_encode.py keyframe.png "8f3a-4b92-9c1d"

# Decode watermark from any (unscaled, unscaled) frame
python src/watermark/watermark_decode.py encoded_keyframe.png

# Anchor manifest on 0G testnet
node scripts/anchor.js

# Run crash tests
python tests/watermark_test.py your_image.jpg
```

## PoC scope (30h)

| Feature | Status |
|---------|--------|
| DCT invisible watermark | ✅ Done |
| 0G manifest anchor | ⏳ Needs testnet ETH |
| World ID integration | 🔜 Next |
| Ledger ERC-7730 signing | 🔜 Next |
| Front-end scanner UI | 🔜 Next |

## Known limitations (assumed in threat model)

- DCT watermark breaks on crop/scale — demo uses exact keyframe extraction via ffmpeg
- TEE/Secure Enclave attestation is simulated for PoC
- Hardware trust score is hardcoded (Apple App Attest / Google Play Integrity in production)
