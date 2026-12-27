# PrecinctPulse parallel development plan

Start both tracks from the same Phase 1 revision. Share this folder first. The examples are synthetic. The expected results are hand-written test fixtures, with illustrative confidence values.

## Shared contract v1

Use one request and result per complaint, with a stable complaintId and a distinct analysisId per run. Match both IDs before saving results. Retrying the same run must not create duplicate findings. Keep previous runs and officer decisions separate.

- Kiruba maps the CSV columns to request fields. Preserve the original narrative. Supply empty arrays when optional evidence or history is unavailable.
- The AI owner provides an asynchronous analyzer accepting the request and a cancellation token. Return the matching result shape. The first pass can extract indicators with no evidence. A later run can use authorized evidence and history supplied by the application.
- Kiruba uses a fixture analyzer reading results.json until the live analyzer is registered. The AI owner can run requests.json directly through a test harness. The arrays in these files are test batches.
- Each extracted value needs a source field or evidence ID and a verbatim quote. Link a match to its earlier complaint. Confidence is 0 to 1 or null if unavailable. Suggested flags have stable codes. Kiruba maps those codes to configurable weights. Unknown criteria are not negative findings.
- The analyzer returns completed, partial or failed with errors. Missing evidence should not prevent narrative extraction. The app displays pending review until an officer decides. AI cannot approve, block, send notices or assign the final risk score.

## Work in parallel

| Milestone | Kiruba — general | AI owner |
|---|---|---|
| 1. First working flow | CSV/XLSX validation, import batches, duplicate checks, complaint list/detail, fixture results and job status | Local Ollama and optional OpenRouter adapters, structured output validation, contextual extraction with patterns and NLP, direct fixture runner |
| 2. Intelligence | Store normalized indicators, query exact matches, supply candidate history, collect authorized website evidence, redirects, screenshots, timestamps, SHA-256, domain and blacklist data, record failures | Identify look-alike domains and related records, explain matches, analyze supplied page text and payment evidence, propose website and fraud categories with reasons and evidence |
| 3. Officer workflow | Configurable weighted website and payment scores, counts and percentages, dashboard, relationship graph, review and corrections, audit trail | Suggest red flags and explanations, distinguish missing evidence, generate supported summaries, coordinate analysis stages and retries within a run |
| 4. Outputs and monitoring | PDF reports, CSV/XLSX exports, human-approved category and evidence for Section 79(3)(b) draft DOCX/PDF templates, scheduled checks and alerts | Summarize changes, suggest follow-up and evidence-linked report text, evaluate extraction, unsupported claims and false positives |

Kiruba owns EF migrations, persisted entities, API endpoints, worker scheduling, frontend and report layouts. The AI owner owns the analyzer interface, DTOs, provider wiring, prompts, orchestration and evaluation tests. Keep the contract in the Application project. Kiruba handles the final registration in Program.cs. Agree on schema changes before editing both sides.

Use local inference for real complaints. Use OpenRouter only with synthetic or explicitly approved anonymized data. No automatic cloud fallback. Never submit credentials or payments during website analysis.

## First integration check

Import complaints.csv. Switch the fixture analyzer to the real one without changing the screen. The first two records should share a payment identifier. Show the original quotes and the prior complaint link. The third record has no suspect identifier and should remain unclassified. Verify officer review, then export. Do not require exact model wording or confidence numbers.
