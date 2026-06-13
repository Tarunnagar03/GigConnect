# GigConnect Team Structure

## Overview
The roadmap defines a **10‑person core team** that will deliver the GigConnect product from MVP to production. Below is the concrete team composition, their primary responsibilities, and the initial tasks they will own during Phase 0‑Phase 4.

| # | Role | Key Ownership (Phase 0‑4) | Primary Owner (suggested) |
|---|------|--------------------------|----------------------------|
| 1 | **Architect** | System design, DB schema, API contracts, technology decisions | *You can assign a senior backend engineer or technical lead* |
| 2 | **Backend Engineer 1** | Auth service, user & profile APIs, JWT handling, database integration | |
| 3 | **Backend Engineer 2** | Gig CRUD APIs, search & filtering, real‑time chat (Socket.IO) | |
| 4 | **Frontend Engineer 1** | React UI scaffolding, login/registration pages, profile UI | |
| 5 | **Frontend Engineer 2** | Gig feed, search UI, chat interface, responsive design | |
| 6 | **Mobile Engineer** | Set up React‑Native project, share code with web, basic screens | |
| 7 | **Reviewer / QA** | Code reviews, API testing (Postman), security & UX validation | |
| 8 | **Optimizer / DevOps** | CI/CD pipelines, Docker setup, performance profiling, monitoring | |
| 9 | **UI/UX Designer** | Design system (colors, typography, components), Figma mockups, accessibility audit | |
|10| **Product Manager** | Roadmap tracking, sprint planning, backlog grooming, stakeholder communication |

## Phase‑wise Ownership

- **Phase 0 – Foundation**: Architect defines the overall architecture and creates the API contract (`openapi.json`). Backend & Frontend engineers set up project scaffolding (`package.json`, ESLint, Prettier). UI/UX Designer drafts the design system.
- **Phase 1 – Auth & Profiles**: Backend Engineers implement JWT auth and profile CRUD. Frontend Engineers build login/registration UI. Optimizer sets up local dev environment scripts (`npm run dev`).
- **Phase 2 – Gig Posting & Discovery**: Backend Engineer 2 adds gig CRUD endpoints and search filters. Frontend Engineer 2 builds the gig feed and filter panel.
- **Phase 3 – Real‑time Messaging**: Backend Engineer 2 implements Socket.IO chat server. Frontend Engineer 2 creates the chat UI.
- **Phase 4 – Reviews & Payments**: Backend Engineer 1 adds review APIs. Frontend Engineer 1 integrates rating UI. Mobile Engineer begins React‑Native scaffolding (optional at this stage).

## Communication Channels
- **Slack / Teams**: `#gigconnect-dev` for daily sync, `#gigconnect-design` for UI discussions.
- **GitHub**: `main` branch for production, `dev` for ongoing work, feature branches named `feat/<module>`.
- **Figma**: Shared design library for UI/UX.
- **Roadmap Board**: Use GitHub Projects (Kanban) with columns **Backlog → In Progress → Review → Done**.

## Next Steps
1. **Create the `mobile/` folder** (already added) and initialise a React‑Native project (`npx react-native init mobile`).
2. **Assign owners** in the above table (you can edit the file later with actual names).
3. Populate the **GitHub Projects** board with the Phase‑wise tasks outlined in the roadmap.
4. Begin Phase 1 implementation (auth & profiles) – see the `backend/src` and `frontend/src` directories for entry points.

---
*This document is part of the repository and should be kept up‑to‑date as the team evolves.*
