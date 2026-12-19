# CareerPilot AI — Phase 1

A responsive React frontend prototype for an AI career assistant focused on Sri Lankan job seekers.

## Included in this phase

- Overview dashboard and career profile progress
- ChatGPT-inspired career assistant UI (mock responses)
- Job discovery with search, location and category filters
- Save-job interaction and add-to-application-tracker interaction
- Application tracker with status filters
- PDF CV selection interface
- Career preferences form UI
- Interview preparation landing page
- Responsive sidebar for mobile and desktop

> This phase uses sample job data and simulated assistant replies. No AI API, database, authentication, live job feed or real CV upload is connected yet.

## Requirements

- Node.js 18 or newer (Node.js 20 LTS recommended)
- npm

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

## Build for production

```bash
npm run build
npm run preview
```

## Next phases

1. FastAPI backend and secure environment configuration
2. PDF text extraction and structured CV analysis
3. Sri Lankan job-source integrations
4. Job matching and LangGraph agent workflows
5. Authentication, PostgreSQL and application persistence
6. Testing and deployment
