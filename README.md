# PrecinctPulse

## Agentic AI for Cyber Patrolling and Digital Intelligence

PrecinctPulse is a Police Hackathon project for investigators reviewing National Cyber Crime Reporting Portal (NCRP) complaints. The goal is to reduce manual review and help officers verify leads against supporting evidence.

The planned workflow extracts URLs, domains, phone numbers, social media profiles, email addresses, UPI IDs and payment links from complaints. AI agents will help correlate these indicators with existing records, review authorized website evidence and prepare risk assessments and intelligence reports for officer review.

See the [original problem statement](<Agentic AI for Cyber Patrolling & Digital Intelligence.pdf>) for the full scope.

## Phase 1

Phase 1 provides local sign-in, role-based access, officer provisioning, and a recent activity log. Use synthetic accounts for the hackathon.

## Run locally

Use PowerShell in this directory with a running Podman machine and Compose provider. On a fresh checkout, run `.\setup.ps1` once to generate the ignored `.env`. Keep the file private and retain it with the database volume.

```powershell
podman build -t localhost/precinctpulse:local -f Containerfile .
podman compose up -d --no-build
podman compose ps
```

Open http://127.0.0.1:8080 and sign in as **admin** using **ADMIN_PASSWORD** from `.env`. The app applies migrations and creates the administrator only when the user table is empty. Editing the bootstrap password later does not reset an existing account. Check `/health` for database connectivity. Stop with `podman compose down` to retain MySQL data.

## Development

- Open `PrecinctPulse.slnx` with the .NET 10 SDK. Domain contains roles and audit records. Application owns service logic and repository contracts. Infrastructure implements repositories with Identity and EF Core. API hosts MVC controllers and the compiled React app.
- For frontend development, start the Visual Studio API profile, enter `frontend`, and run `npm ci`, then `npm run dev` with Node 22.16+. Open http://localhost:5173. Vite calls https://localhost:57946 directly using development-only CORS. Production uses same-origin API paths. Run `npm run build` to type-check and bundle.
- To add migrations, set `ConnectionStrings__Pulse` and `JWT_KEY` in your development shell, run `dotnet tool restore`, then `dotnet tool run dotnet-ef migrations add NameHere --project backend/PrecinctPulse.Infrastructure --startup-project backend/PrecinctPulse.API`.
- Run `node tests/smoke.mjs` from the root against the local stack. It provisions **demo.officer** once, stores its generated password as **DEMO_PASSWORD** in the ignored .env, and checks access boundaries and activity visibility.

## Boundaries

The API stores hashed passwords through ASP.NET Core Identity. The browser keeps its 30-minute bearer token in memory, so refreshing or signing out clears the browser session. Admins see the latest 20 events. Officers see only their own successful activity. Failed sign-ins are logged without the submitted username.

This is a local HTTP prototype. Before using real records, add TLS, managed secrets, account recovery and revocation, audit protection and a deployment security review. No complaint processing, background worker or AI requests are enabled in Phase 1.

## Visual Studio development

Select PrecinctPulse.API as the startup project and use its Development launch profile. Right-click the API project and choose Manage User Secrets. The current machine uses three entries here.

- `ConnectionStrings:Pulse` connects to the separate local MySQL instance on port 3306.
- `JWT_KEY` is a private random signing key, at least 32 characters.
- `ADMIN_PASSWORD` initializes the admin account only on an empty database. Use at least 12 characters including uppercase, lowercase, a digit and a symbol.

Open https://localhost:57946/health or http://localhost:57947/health. POST credentials to /api/v1/auth/login and send the returned bearer token to GET /api/v1/workspace. This profile serves the API. The Podman deployment on port 8080 uses its own database and .env settings.
