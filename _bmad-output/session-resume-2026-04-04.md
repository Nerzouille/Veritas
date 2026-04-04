# Veritas — Session Resume
**Date:** 2026-04-04 | **Hackathon:** ETHGlobal Cannes | **Dev:** Nerzouille (solo)

---

## Le concept (30 secondes)

Veritas prouve qu'une vidéo est vraie **à la source**, plutôt que de détecter les faux après coup.

1. Un UUID est caché invisiblement dans le keyframe de la vidéo (watermark DCT)
2. Un manifeste `{uuid, world_id, hardware, timestamp, location}` est ancré sur **0G Storage**
3. N'importe qui peut uploader une vidéo suspecte → le watermark est extrait → lookup O(1) sur 0G → on sait qui a filmé, avec quoi, quand, et si la source est fiable

**Stack sponsors :** 0G Storage/DA · World ID 4.0 · Ledger ERC-7730 (EIP-712)
**Tracks visées :** 0G (principal) · Worldcoin · Ledger · ETHGlobal AI×Crypto · Public Goods

---

## Structure du projet

```
Veritas/
├── scripts/
│   └── anchor.js              # Upload manifeste JSON sur 0G testnet (USE_LOCAL_DB fallback)
├── src/watermark/
│   ├── watermark_encode.py    # Watermark DCT invisible — embed UUID dans image
│   └── watermark_decode.py    # Décodage par vote majoritaire sur blocs 8x8
├── tests/
│   └── watermark_test.py      # Crash test: PNG, crop, scale, JPEG q=85/60/30
├── database/                  # JSON manifests locaux, clé = rootHash SHA-256
│   ├── 0x0c99480a...json      # Manifest test réel (anchor.js run)
│   ├── 0xc03d611c...json      # Demo: a1b2-c3d4-e5f6 | iPhone | Cannes | Authentic
│   ├── 0x74b230dc...json      # Demo: b7c8-d9e0-f1a2 | Samsung | Cannes | Authentic
│   └── 0x49312911...json      # Demo: c3f4-a5b6-7890 | Pixel 7 | SF | Flagged (3 incidents)
├── frontend/                  # Next.js 16 + Tailwind v4
│   └── app/
│       ├── page.tsx           # Vue caméra — bouton rouge Leica, switcher jaune
│       ├── verify/page.tsx    # Vue vérification — search bar + résultats + détail
│       ├── api/
│       │   ├── anchor/route.ts  # POST: crée manifeste, calcule rootHash, sauvegarde
│       │   └── verify/route.ts  # GET: lookup O(1) par rootHash ou full-text search
│       └── components/
│           └── TopNav.tsx     # Navigation Camera ↔ Verify
├── .env                       # PRIVATE_KEY=... (ne pas commiter)
├── .env.example               # Template
└── package.json               # ES modules, @0glabs/0g-ts-sdk, ethers, dotenv
```

---

## Ce qui est fait ✅

### Watermark DCT (`src/watermark/`)
- Encode l'UUID dans les coefficients DCT mid-fréquence de chaque bloc 8×8
- **69x redondance** sur une image 1080p
- Survit : JPEG jusqu'à q=30, copie exacte
- Casse sur : crop et scale (limitation assumée — démo sur keyframe exact)
- Dépendances Python : `scipy`, `opencv-python`, `pillow` dans `.venv/`
- **Réponse jury prête :** "LSB est le PoC. Production = RivaGAN neuronal. On a validé la limite empiriquement."

### Script 0G (`scripts/anchor.js`)
- Calcule rootHash Merkle réel via `MemData` + `merkleTree()`
- `USE_LOCAL_DB=true` (workaround `require(false)` testnet) — rootHash cryptographiquement valide
- Sauvegarde `database/{rootHash}.json`
- `hashNullifier()` appliqué — nullifier World ID jamais stocké en clair (SHA-256)
- **Wallet :** `0x26a1214aDF2e389dfE8aF346be3474426D873D47`

### API Routes (`frontend/app/api/`)
- `/api/anchor` POST : crée manifeste, calcule SHA-256 rootHash, sauvegarde database/
  - `hashNullifier()` appliqué sur world_id_nullifier avant stockage
  - Accepte : veritas_id, location, world_id_nullifier, device_model
- `/api/verify` GET : lookup O(1) par rootHash, full-text search par q=, list all
- Connecté au `database/` partagé (sibling de frontend/)

### Frontend (`frontend/`)
- Next.js 16, Tailwind v4, build propre
- **Page caméra** : viewfinder mocké (bg noir), bouton rouge Leica (w-20 h-20, border-white), switcher Photo/Video en jaune `#FFD60A`, indicateur REC animé
- **Page verify** : search bar floating, résultats liste (thumbnail + titre + ville + date + badge), vue détail split (Source / Hardware / Identity / Storage)
- **Données réelles** : fetch `/api/verify` au mount — 4 manifests réels en database/
- Palette : `#000` bg · `#E63946` rec · `#FFD60A` mode · `#7C3AED` 0G · `#22C55E` valid · `#F97316` invalid

### Base de données demo (`database/`)
- 4 manifests JSON opérationnels
- 2 authentics (Cannes, iPhone 15 Pro Max + Samsung Galaxy S24 Ultra)
- 1 flagged (San Francisco, Pixel 7, 3 slashing incidents, no SecureEnclave, known CVEs)
- 1 manifest issu d'un vrai run `anchor.js`

---

## Ce qui reste à faire ⏳

### Priorité 1 — EIP-712 real signing ← CRITIQUE POUR LE JURY
**Pourquoi maintenant :** Sans signature cryptographique réelle, Veritas est une "JSON storage app" (Gemini adversarial review). EIP-712 transforme le manifeste en artefact cryptographiquement signé par une vraie clé privée. Satisfait le bounty Ledger ERC-7730.

**Plan :**
```
1. Définir le type EIP-712 du manifeste Veritas
   domain: { name: "Veritas", version: "1", chainId: 16600 (0G testnet) }
   types: VeritasManifest { veritasId, rootHash, timestamp, action }

2. Signer avec ethers.js signTypedData() — n'importe quelle clé (démo avec wallet existant)

3. Stocker la signature dans manifest.signatures.ledger_erc7730

4. Créer veritas-descriptor.json (ERC-7730) pour Clear Signing lisible Ledger

5. Afficher la signature dans la vue Detail du frontend
```

**Effort :** ~1-2h

### Priorité 2 — Rate limiting API (sécurité basique)
- `/api/anchor` : limiter à N requêtes/min par IP
- Sanity checks : taille body, champs requis
- **Effort :** 15 min

### Priorité 3 — Camera getUserMedia() réelle
- `getUserMedia({ video: true, audio: true })` dans `app/page.tsx`
- `<video>` live stream + `MediaRecorder` pour capture
- Nécessite HTTPS → Vercel ou ngrok pour mobile
- **Effort :** 1h

### Priorité 4 — Deploy Vercel
```bash
cd frontend && vercel --prod
```
Débloque : HTTPS, test mobile, URL partageable pour le jury

### Priorité 5 — World ID SDK réel
- `@worldcoin/minikit-js` — bouton "Verify with World ID" dans le flow capture
- Récupérer nullifier_hash réel, injecter dans le manifeste avant anchor
- **Effort :** 2-3h (dépend de la disponibilité du World App)

### Priorité 6 — Fix 0G testnet
- Aller au booth 0G avec le message d'erreur `require(false)` dans estimateGas
- Architecture identique — juste un bug de contrat testnet

---

## Décisions d'architecture figées

| Sujet | Décision |
|-------|----------|
| Watermark | DCT block-based, pas LSB, pas QR visible |
| Stockage vidéo | URL externe (Cloudinary/GitHub) dans le manifeste, pas la vidéo sur 0G |
| Lookup | O(1) exact key-value sur 0G (rootHash), pas de vector search |
| Demo robustesse watermark | Extraction keyframe ffmpeg, pas screenshot Twitter |
| Ledger rôle | Fact-checker/modérateur co-signe EIP-712, pas le caméraman |
| Trust Score | Champs détaillés (device model, attestation, CVEs), pas un score /100 |
| Privacy nullifier | SHA-256(nullifier) stocké, jamais le raw — one-way hash |

---

## Threat model — Q&A jury préparée

| Attaque | Réponse |
|---------|---------|
| Compression Twitter détruit le watermark | "LSB/DCT PoC — prod = RivaGAN. On démo sur keyframe original." |
| Injection matérielle (dessouder la caméra) | "Oracle Problem assumé. Coût > gain grâce au slashing World ID." |
| Filmer un écran (analog hole) | "Limite réelle. World ID lie l'iris à la certification — réputation détruite." |
| Blind signing Ledger | "On utilise EIP-712 typed data + ERC-7730 descriptor → Clear Signing lisible." |
| 0G testnet bug | "require(false) dans le bytecode — bug de contrat connu, rootHash Merkle est réel, architecture identique." |
| Rainbow table sur nullifier hashé | "Nullifier World ID est unique par app/user — espace infini, rainbow table impossible en prod." |
| API non authentifiée | "Rate limiting + validation input — suffisant pour PoC, auth complète en prod." |

---

## Adversarial Review (Gemini Round 2) — Analyse

### Critique légitimes
- **API non-authentifiée** ← À corriger (rate limiting, 15 min)
- **Aucun composant 100% réel** ← EIP-712 résout ça (Priorité 1)

### Critiques valides mais hors scope hackathon
- *Rainbow tables* : nullifier World ID réel = espace unique, pas de rainbow table possible
- *Metadata fingerprinting* : problème réel, non résolvable en 24h, commun à C2PA et tous les systèmes de provenance
- *Client-side verification* : la vérif se fait sur le rootHash 0G (décentralisé), pas sur le contenu du frontend

### Critiques de mauvaise foi
- *"Testnet bug excuse"* : `require(false)` dans bytecode de contrat = bug du contrat, pas erreur de payload
- *"PoP not PoC"* : les juries ETHGlobal évaluent sur l'architecture + la faisabilité, pas le degré de finalisation

### Verdict
EIP-712 signing résout le problème central (zéro composant réel). Tout le reste est soit hors scope, soit réponse jurée préparée.

---

## Manifeste JSON (contrat de données)

```json
{
  "veritas_id": "8f3a-4b92-9c1d",
  "timestamp": "2026-04-04T...",
  "location": { "city": "Cannes, FR", "lat": 43.5528, "lon": 7.0173 },
  "identity": {
    "world_id_nullifier": "0x<SHA256(raw_nullifier)>",
    "slashing_history": 0,
    "reputation_tier": "Verified_Citizen"
  },
  "hardware": {
    "device_model": "iPhone 15 Pro Max",
    "secure_enclave_attestation": "Apple_AppAttest_Valid",
    "known_vulnerabilities": false
  },
  "signatures": {
    "ledger_erc7730": "0x<EIP712_signature>"
  },
  "_0g_root_hash": "0x...",
  "_0g_tx": null,
  "_storage_mode": "local"
}
```

---

## Commandes utiles

```bash
# Watermark test
source .venv/bin/activate
python tests/watermark_test.py image.jpg

# Encoder un keyframe
python src/watermark/watermark_encode.py keyframe.png "8f3a-4b92-9c1d"

# Anchor sur 0G
node scripts/anchor.js

# Frontend dev
cd frontend && npm run dev

# Frontend mobile (même WiFi)
cd frontend && npm run dev -- --hostname 0.0.0.0
# → accès depuis mobile : http://192.168.x.x:3000

# Vérifier balance 0G wallet
curl -s -X POST https://evmrpc-testnet.0g.ai \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","method":"eth_getBalance","params":["0x26a1214aDF2e389dfE8aF346be3474426D873D47","latest"],"id":1}'

# Deploy Vercel
cd frontend && vercel --prod
```

---

## Commits

```
a86297a  Initial commit
```
