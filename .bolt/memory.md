# Project memory

## Product intent & audience

- **ART 4.30 Running Club** — a club dashboard app (Vite + React) for running club members/admins.
- Core dashboard ("Tổng quan") shows: club-wide milestones (total Run/Bike/Swim km), countdown to next race event, today's workout, weekly output, Grand Prix leaderboard ("bảng vàng"), and monthly training-volume trend chart.
- Vietnamese-language UI and audience (Vietnamese running club).
- Current phase: UI polish/upgrade; member-only area behind auth is desired long-term.

## Brand personality & voice

- Energetic, sporty, community-oriented club identity; Vietnamese copy throughout.

## Visual design & UX direction

- Dashboard layout with multiple widgets/sections on one overview page: stat milestones, countdown card, daily workout, weekly summary, leaderboard table, and a monthly volume trend chart.
- Data-dense overview; user is actively iterating on visual upgrades — expect frequent styling change requests.

## Decisions, constraints & rationale

- Auth check on the home page is **temporarily disabled** so the user can preview/upgrade the Overview UI without logging in. Other member-area pages still require login. Auth must be restored for the home page when the user asks.
- npm install initially failed on peer dependency resolution; installed successfully with `--legacy-peer-deps` compatibility mode. Use this flag (or consider pnpm) for future installs in this project.

## Open questions & assumptions

- When/how to re-enable the login check on the home page (pending user request).
- Whether dashboard data is currently mocked or wired to a real backend — not yet confirmed.