# FieldBrieff

[![ElevenLabs](https://img.shields.io/badge/ElevenLabs-Conversational%20AI-orange?style=flat-square&logo=data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0id2hpdGUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHBhdGggZD0iTTEyIDJDNi40OCAyIDIgNi40OCAyIDEyUzYuNDggMjIgMTIgMjIgMjIgMTcuNTIgMjIgMTIgMTcuNTIgMiAxMiAyWk0xMiA5QzEzLjY2IDkgMTUgMTAuMzQgMTUgMTJTMTMuNjYgMTUgMTIgMTUgOSAxMy42NiA5IDEyIDEwLjM0IDkgMTIgOVoiLz48L3N2Zz4=)](https://elevenlabs.io)
[![Firecrawl](https://img.shields.io/badge/Firecrawl-Search%20API-red?style=flat-square)](https://firecrawl.dev)
[![Deployed on Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-black?style=flat-square&logo=vercel)](https://fieldbrieff.vercel.app)
[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)](LICENSE)
[![ElevenHacks](https://img.shields.io/badge/ElevenHacks-2026-purple?style=flat-square)](https://hacks.elevenlabs.io)

![FieldBrieff — Voice Intelligence for Field Workers](public/thumbnail.png)

**Screen-free voice intelligence for field workers.** Ask technical trade questions by phone call or web widget — get cited, authoritative answers in under 8 seconds, hands-free.

Built for electricians, plumbers, HVAC techs, structural engineers, and IT/cabling specialists who need code-compliant answers without taking off their gloves.

---

## How It Works

### Voice Query

```
Voice Question (Phone / Web Widget)
        │
        ▼
  ElevenLabs Conversational AI  ──►  Speech-to-Text
        │
        ▼
  LLM Reasoning (Gemini 2.5 Flash Lite)
        │
        ▼
  Calls /tool/search  ──►  Domain Classification  ──►  Firecrawl Search
        │                                                      │
        ▼                                                      ▼
  Source Authority Scoring  ◄──────────────────────  Ranked Results
        │
        ▼
  Cited Answer  ──►  Text-to-Speech  ──►  User hears response
```

1. Ask a question by voice (phone call or browser widget)
2. ElevenLabs handles speech-to-text and LLM reasoning
3. The server classifies the question into a trade domain (electrical, plumbing, HVAC, structural, IT/cabling)
4. Firecrawl searches authoritative sources — not SEO-ranked results
5. Results are scored by source authority (NFPA, OSHA, ASHRAE, etc.)
6. You hear a cited answer with the relevant code reference

### Photo Query

```
Tap camera button  ──►  Capture frame
        │
        ▼
  POST /tool/analyze-image  ──►  Gemini Vision API (gemini-2.5-flash-lite)
        │
        ▼
  Equipment description (labels, ratings, specs)
        │
        ├── Session active?  ──YES──►  sendContextualUpdate() to ElevenLabs agent
        │                                       │
        └── Session not yet started?            ▼
                    │               Agent silently holds context
                    ▼               Worker asks question verbally
            Queued in memory        Agent answers with visual context
                    │
                    ▼
            Sent automatically on connect
```

1. Tap the camera button in the web widget
2. Point at a panel, junction box, breaker, pipe label, or any equipment
3. Capture — Gemini Vision identifies brands, ratings, wire gauges, model numbers
4. The description is injected into the ElevenLabs session as context (silently — no interruption)
5. Ask your question verbally — the agent answers with full awareness of what it's looking at

---

## Features

- **Voice-first** — call a phone number or tap the web widget, no typing required
- **Photo Query** — point camera at equipment, Gemini Vision identifies specs and injects context into the voice session
- **5 trade domains** — electrical (NEC), plumbing (IPC/UPC), HVAC (ASHRAE), structural (AWC/IBC), IT/cabling (TIA-568)
- **Cited answers** — responses include regulatory citations (e.g., "Per NEC 210.52...")
- **Source authority scoring** — trusted sources like nfpa.org and osha.gov rank higher than generic results
- **Sub-8-second latency** — from question to spoken answer
- **Multi-turn conversations** — ask follow-up questions naturally
- **Phone + web** — Twilio PSTN integration and React web widget

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| **Voice AI** | [ElevenLabs Conversational AI](https://elevenlabs.io) (STT + LLM + TTS) |
| **LLM** | Gemini 2.5 Flash Lite (via ElevenLabs) |
| **Vision** | [Gemini Vision API](https://ai.google.dev) — `gemini-2.5-flash-lite` |
| **Web Search** | [Firecrawl](https://firecrawl.dev) v2 API |
| **Telephony** | [Twilio](https://twilio.com) (PSTN bridge) |
| **Backend** | Node.js, Express 5 |
| **Frontend** | React 19, Vite, @elevenlabs/react SDK |
| **Deployment** | Vercel |

---

## Getting Started

### Prerequisites

- Node.js 18+
- API keys for [ElevenLabs](https://elevenlabs.io), [Firecrawl](https://firecrawl.dev), and optionally [Twilio](https://twilio.com)

### Installation

```bash
# Clone the repository
git clone https://github.com/naazimsnh02/fieldbrieff.git
cd fieldbrieff

# Install backend dependencies
npm install

# Install frontend dependencies
cd client && npm install && cd ..

# Configure environment
cp .env.example .env
# Edit .env with your API keys
```

### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `ELEVENLABS_API_KEY` | Yes | ElevenLabs API key |
| `ELEVENLABS_AGENT_ID` | Yes | ElevenLabs agent identifier |
| `FIRECRAWL_API_KEY` | Yes | Firecrawl API key |
| `GEMINI_API_KEY` | Yes | Google AI Studio API key (for Photo Query vision analysis) |
| `TWILIO_ACCOUNT_SID` | No | Twilio account SID (for phone feature) |
| `TWILIO_AUTH_TOKEN` | No | Twilio auth token |
| `TWILIO_PHONE_NUMBER` | No | Twilio inbound phone number |
| `PORT` | No | Server port (default: `3001`) |
| `BASE_URL` | No | Production URL for webhooks |

### Running Locally

```bash
# Terminal 1 — Backend (port 3001)
npm run dev

# Terminal 2 — Frontend (port 5173, proxies API to :3001)
cd client && npm run dev
```

Open [http://localhost:5173](http://localhost:5173) to use the web voice widget.

---

## API Endpoints

### `GET /health`

Health check endpoint.

```json
{ "status": "ok", "service": "FieldBrieff", "timestamp": "2025-01-01T00:00:00.000Z" }
```

### `POST /tool/search`

Called by the ElevenLabs agent during voice conversations. Accepts a query, classifies the trade domain, searches authoritative sources via Firecrawl, and returns scored results.

```json
// Request
{ "query": "What gauge wire for a 20-amp kitchen circuit?" }

// Response
{
  "domain": "electrical",
  "citation_prefix": "Per NEC",
  "results": [ ... ],
  "elapsed_ms": 1823
}
```

### `GET /tool/search?q=...`

Browser-friendly test endpoint — same logic as POST, useful for validation without spending ElevenLabs credits.

### `POST /tool/analyze-image`

Called by the frontend Photo Query feature. Accepts a base64-encoded image, runs it through Gemini Vision, and returns a field-tech-optimised description of what's visible — labels, ratings, wire gauges, model numbers, pipe sizes, etc.

```json
// Request
{ "imageBase64": "<base64>", "mimeType": "image/jpeg" }

// Response
{
  "description": "Siemens QF220 20A double-pole GFCI breaker. Voltage rating 120/240V AC. Label shows 'GFCI' in red. No visible trip indicator. Panel slot shows standard 1-inch width.",
  "elapsed_ms": 1240
}
```

The description is then injected into the active ElevenLabs session via `sendContextualUpdate()` — silently, so the agent has visual context when the worker asks their question verbally.

### `POST /webhook/twilio`

Twilio webhook that bridges incoming phone calls to the ElevenLabs agent via WebSocket.

---

## Project Structure

```
fieldbrieff/
├── server/
│   ├── index.js                    # Express app entry point
│   ├── routes/
│   │   ├── tool-handler.js         # Search endpoint (domain classify → Firecrawl → score)
│   │   ├── vision-handler.js       # Image analysis endpoint (Gemini Vision)
│   │   ├── health.js               # Health check
│   │   └── webhook.js              # Twilio PSTN webhook
│   ├── lib/
│   │   ├── firecrawl.js            # Firecrawl v2 wrapper with markdown cleaning
│   │   └── source-trust-index.js   # Source authority scoring
│   └── config/
│       └── domains.json            # Trade domains, keywords, trusted sources
├── client/
│   └── src/
│       ├── App.jsx                 # Main layout with hero + voice console
│       └── components/
│           ├── VoiceAgent.jsx      # ElevenLabs WebRTC voice widget + context bridge
│           ├── PhotoQuery.jsx      # Camera capture → Gemini Vision → context inject
│           └── DomainBadge.jsx     # Trade domain indicator
├── scripts/
│   ├── test-e2e.js                 # E2E test suite (15+ queries across all domains)
│   ├── test-firecrawl.js           # Manual Firecrawl testing
│   ├── configure-agent.js          # ElevenLabs agent setup
│   ├── configure-twilio.js         # Twilio webhook setup
│   └── seed-knowledge-base.js      # Upload regulatory docs to ElevenLabs KB
├── vercel.json                     # Vercel deployment config
└── .env.example                    # Environment variable template
```

---

## Deployment

FieldBrieff deploys to **Vercel** as a single serverless function serving both the API and the React frontend.

```bash
# Build and deploy
vercel --prod
```

The `vercel-build` script automatically builds the React client and bundles it with the Express server.

---

## Testing

```bash
# Run E2E tests against the search endpoint
node scripts/test-e2e.js

# Test Firecrawl integration directly
node scripts/test-firecrawl.js
```

The E2E suite validates domain classification, citation prefixes, result quality, and latency across 15+ trade-specific queries.

---

## Knowledge Base

The ElevenLabs agent is backed by a pre-loaded knowledge base of regulatory documents for faster, offline-capable answers. These documents are indexed via RAG and used as a primary source before falling back to live Firecrawl search.

| Document | Source |
|----------|--------|
| OSHA 1910.303 — General Electrical Requirements | [osha.gov/1910.303](https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.303) |
| OSHA 1910.304 — Wiring Design and Protection | [osha.gov/1910.304](https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.304) |
| OSHA 1910.269 — HVAC and Electrical Safety | [osha.gov/1910.269](https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.269) |
| OSHA 1926.416 — Construction Electrical Safety | [osha.gov/1926.416](https://www.osha.gov/laws-regs/regulations/standardnumber/1926/1926.416) |

To add more documents to the knowledge base, use the seed script:

```bash
node scripts/seed-knowledge-base.js
```

---

## Supported Trade Domains

| Domain | Standards | Citation Prefix | Example Question |
|--------|-----------|-----------------|------------------|
| **Electrical** | NEC, NFPA 70 | Per NEC | "What gauge wire for a 20-amp circuit?" |
| **Plumbing** | IPC, UPC | Per IPC | "Minimum slope for a 4-inch drain pipe?" |
| **HVAC** | ASHRAE, EPA 608 | Per ASHRAE | "Recovery requirements for R-410A?" |
| **Structural** | AWC, IBC | Per AWC | "Torque spec for 3/4 inch lag bolt into LVL?" |
| **IT/Cabling** | TIA-568 | Per TIA-568 | "Max distance for Cat6A horizontal run?" |

---

## Truly Hands-Free: Phone Shortcuts

The fastest way to use FieldBrieff on a job site is to make the call a single tap or button press — no unlocking, no dialing.

### iOS

**Action Button (iPhone 16 Pro / 17 series)**
1. Settings → Action Button → set to **Call** → select the FieldBrieff contact
2. One physical press dials instantly, even from a locked screen

**Siri (all iPhones)**
- Save the number as a contact named "FieldBrieff"
- Say: *"Hey Siri, call FieldBrieff"* — works with AirPods in, screen off, gloves on

**Home Screen shortcut**
1. Open the Phone app → Contacts → FieldBrieff → tap the share icon
2. Tap **Add to Home Screen** → place it on your first screen or in a widget stack

**Back Tap (iPhone 8+, iOS 14+)**
1. Settings → Accessibility → Touch → Back Tap
2. Assign **Double Tap** or **Triple Tap** → Shortcuts → create a "Call FieldBrieff" shortcut

### Android

**Direct Dial widget**
1. Long-press home screen → Widgets → search **Direct Dial**
2. Select the FieldBrieff contact → place on home screen — one tap, no unlock needed (if allowed in lock settings)

**Google Assistant (all Android)**
- Save as contact "FieldBrieff"
- Say: *"Hey Google, call FieldBrieff"* — works with screen off and earbuds in

**Quick Shortcut (Samsung One UI)**
1. Long-press home screen → Widgets → Contacts → 1×1 contact shortcut
2. Select FieldBrieff → place it in the corner of your home screen

**Bixby Routines (Samsung)**
- Trigger: connect to Bluetooth headset → Action: call FieldBrieff
- Auto-calls the moment you put in your earpiece at the job site

---

## Roadmap

Current domains cover five core trades. Planned expansions:

**More Trade Domains**
- Welding & metal fab — AWS D1.1, OSHA 1910.252
- Roofing & waterproofing — NRCA guidelines, local wind/uplift codes
- Automotive & fleet — SAE torque specs, OBD diagnostic codes
- Landscaping & irrigation — EPA WaterSense, local watering restrictions
- Fire suppression — NFPA 13, 25 sprinkler installation and inspection

**Platform**
- [x] Photo queries — point camera at equipment, Gemini Vision injects context into the voice session
- [ ] Offline mode — cached answers for common queries with no signal
- [ ] Multilingual support — Spanish first (largest non-English field worker population in the US)
- [ ] Crew accounts — shared query history across a job site team
- [ ] Wearable support — Apple Watch complication and Wear OS tile for direct-dial
- [ ] Job management integrations — Procore, Buildertrend, ServiceTitan

**Hardware**
- Bluetooth push-to-talk button support (e.g., Jabra, Plantronics PTT devices)
- Integration with smart hard hats that include built-in speakers/mic

---

## License

[MIT](LICENSE)
