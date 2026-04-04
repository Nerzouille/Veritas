---
type: bmad-distillate
sources:
  - "session-resume-2026-04-04.md"
  - "brainstorming/brainstorming-session-2026-04-03-2100.md"
downstream_consumer: "next-session-context"
created: "2026-04-04"
parts: 1
---

## Project Identity

- Veritas; ETHGlobal Cannes 2026; dev solo Nerzouille
- Concept: prove video authentic at source (Root of Trust), not post-hoc deepfake detection
- Flow: UUID hidden in keyframe via DCT watermark → manifest `{uuid, world_id, hardware, timestamp, location}` anchored on 0G Storage → verifier extracts watermark → O(1) lookup on 0G
- Tracks: 0G (principal); Worldcoin; Ledger; ETHGlobal AI×Crypto; Public Goods
- Solo dev; brainstorming session was framed as 4-dev team but execution is solo

## Stack & Sponsors

- 0G Storage/DA: manifest anchoring; testnet chainId 16600; SDK `@0glabs/0g-ts-sdk`
- World ID 4.0: human accountability; nullifier privacy via SHA-256(raw_nullifier)
- Ledger ERC-7730 / EIP-712: Clear Signing of manifest; fact-checker/moderator co-signs (NOT the cameraperson)
- Frontend: Next.js 16 + Tailwind v4; ES modules; ethers.js
- Python watermark: scipy, opencv-python, pillow in `.venv/`

## Architecture Decisions (frozen)

- Watermark: DCT block-based; NOT LSB; NOT visible QR
- Video storage: external URL (Cloudinary/GitHub) in manifest; video itself NOT on 0G
- Lookup: O(1) exact key-value on 0G by rootHash; NO vector search
- Watermark demo strategy: extract keyframe via ffmpeg; NOT Twitter screenshot (would break)
- Ledger role: fact-checker/moderator co-signs EIP-712; NOT the cameraperson
- Trust representation: detailed fields (device_model, attestation, CVEs); NO numeric score /100
- Privacy: SHA-256(nullifier) stored; raw nullifier never persisted; one-way hash

## File Structure (key paths)

- `scripts/anchor.js` — uploads manifest JSON to 0G testnet; USE_LOCAL_DB=true fallback
- `src/watermark/watermark_encode.py` — DCT invisible watermark, embed UUID in image
- `src/watermark/watermark_decode.py` — majority-vote decode over 8×8 blocks
- `tests/watermark_test.py` — crash test: PNG, crop, scale, JPEG q=85/60/30
- `database/` — local JSON manifests, key = SHA-256 rootHash
- `frontend/app/page.tsx` — camera view; Leica red button (w-20 h-20 border-white); yellow #FFD60A mode switcher; mocked viewfinder (black bg); animated REC indicator
- `frontend/app/verify/page.tsx` — floating search bar; results list (thumbnail+city+date+badge); split detail view (Source/Hardware/Identity/Storage)
- `frontend/app/api/anchor/route.ts` — POST: creates manifest, computes SHA-256 rootHash, saves to database/; applies hashNullifier()
- `frontend/app/api/verify/route.ts` — GET: O(1) lookup by rootHash; full-text search via q=; list all
- `.env` — PRIVATE_KEY (do not commit); `.env.example` exists

## What Is Done

- Watermark DCT: 69× redundancy on 1080p; survives JPEG q=30 and exact copy; breaks on crop/scale (accepted limitation)
- anchor.js: computes real Merkle rootHash via MemData + merkleTree(); USE_LOCAL_DB=true workaround for `require(false)` testnet bug; hashNullifier() applied; wallet 0x26a1214aDF2e389dfE8aF346be3474426D873D47
- API routes: both /api/anchor and /api/verify functional; connected to shared database/
- Frontend: clean build; camera page + verify page both functional; fetches real manifests on mount
- Database: 4 real manifests — 2 authentic (iPhone 15 Pro Max/Cannes; Samsung Galaxy S24 Ultra/Cannes); 1 flagged (Pixel 7/SF; 3 slashing incidents; no SecureEnclave; known CVEs); 1 from real anchor.js run
- UI palette: #000 bg · #E63946 rec · #FFD60A mode · #7C3AED 0G · #22C55E valid · #F97316 invalid

## Priorities (ordered)

- P1 CRITICAL — EIP-712 real signing (~1-2h): without it, Veritas is "a JSON storage app" (Gemini adversarial verdict); satisfies Ledger ERC-7730 bounty
  - domain: `{ name: "Veritas", version: "1", chainId: 16600 }`
  - types: `VeritasManifest { veritasId, rootHash, timestamp, action }`
  - sign with ethers.js `signTypedData()`; store in `manifest.signatures.ledger_erc7730`
  - create `veritas-descriptor.json` (ERC-7730) for Clear Signing readable by Ledger
  - display signature in frontend Detail view
- P2 — Rate limiting API (15 min): N req/min per IP on /api/anchor; body size + required fields validation
- P3 — Camera getUserMedia() real (~1h): `getUserMedia({video,audio})`; live `<video>` stream; MediaRecorder capture; requires HTTPS → Vercel or ngrok for mobile
- P4 — Deploy Vercel: `cd frontend && vercel --prod`; unlocks HTTPS + mobile test + shareable URL
- P5 — World ID SDK real (~2-3h): `@worldcoin/minikit-js`; "Verify with World ID" button in capture flow; inject real nullifier_hash into manifest before anchor
- P6 — Fix 0G testnet: visit 0G booth with `require(false)` error in estimateGas; architecture is correct, suspected contract bytecode bug

## Manifest Schema (contract)

- Fields: veritas_id; timestamp; location {city, lat, lon}; identity {world_id_nullifier (hashed), slashing_history, reputation_tier}; hardware {device_model, secure_enclave_attestation, known_vulnerabilities}; signatures {ledger_erc7730}; _0g_root_hash; _0g_tx; _storage_mode

## Threat Model / Jury Q&A

- Twitter compression destroys watermark → "LSB/DCT is PoC; prod = RivaGAN neural. Demo on original keyframe."
- Hardware injection (desolder camera) → "Oracle Problem assumed. Cost > gain via World ID slashing."
- Analog hole (film a screen) → "Real limit. World ID ties iris to certification — reputation destroyed."
- Blind signing Ledger → "EIP-712 typed data + ERC-7730 descriptor = Clear Signing, human-readable."
- 0G testnet bug → "`require(false)` in contract bytecode — known contract bug, not payload error. Merkle rootHash is real. Architecture identical."
- Rainbow table on hashed nullifier → "World ID nullifier is unique per app/user — infinite space, rainbow table impossible in prod."
- API unauthenticated → "Rate limiting + input validation — sufficient for PoC, full auth in prod."
- Watermark LSB vs prod → jury answer ready: "LSB is PoC. Production = RivaGAN neural. Limit validated empirically."

## Adversarial Review Verdicts (Gemini Round 2)

- Legitimate / to fix: unauthenticated API (→ P2); zero fully-real component (→ P1 EIP-712)
- Valid but out of scope: metadata fingerprinting (common to C2PA and all provenance systems); client-side verification (verify runs on 0G rootHash, not frontend content)
- Bad faith critiques: "testnet bug excuse" — `require(false)` in bytecode is a contract bug; "PoP not PoC" — ETHGlobal juries evaluate architecture + feasibility, not completion degree
- EIP-712 signing resolves the central critique; everything else is either answered or out of scope

## Useful Commands

- Watermark test: `source .venv/bin/activate && python tests/watermark_test.py image.jpg`
- Encode keyframe: `python src/watermark/watermark_encode.py keyframe.png "8f3a-4b92-9c1d"`
- Anchor: `node scripts/anchor.js`
- Frontend dev: `cd frontend && npm run dev`
- Frontend mobile (same WiFi): `cd frontend && npm run dev -- --hostname 0.0.0.0` → `http://192.168.x.x:3000`
- Check 0G wallet balance: `curl -s -X POST https://evmrpc-testnet.0g.ai -H "Content-Type: application/json" -d '{"jsonrpc":"2.0","method":"eth_getBalance","params":["0x26a1214aDF2e389dfE8aF346be3474426D873D47","latest"],"id":1}'`
- Deploy: `cd frontend && vercel --prod`

## Open Issues / Constraints

- 0G testnet: `require(false)` in estimateGas → USE_LOCAL_DB=true workaround; rootHash still cryptographically valid; needs booth visit
- Watermark crop/scale: breaks on both — demo must use exact keyframe, not re-cropped frame
- World ID: depends on World App availability; 2-3h effort; only after EIP-712 done
- Camera: mocked viewfinder (black bg) until getUserMedia implemented; needs HTTPS for mobile
- Single commit so far: a86297a Initial commit
