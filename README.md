# Brindhavanam Hotel & Resort — Complete Hospitality Platform & 3D Architectural Experience

> **"Delivering Memorable Stays, Creating Lifetime Relationships."**  
> Homepage 3D Narrative: **"From Blueprint to Paradise."**

---

## Architecture Overview

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Three.js, React Three Fiber (`@react-three/fiber`), Drei, GSAP ScrollTrigger
- **Backend:** Node.js, Express.js, TypeScript (`tsx`), JWT Authentication, Role-Based Access Control (RBAC), Zod validation
- **Database:** PostgreSQL (`pg`) — 36 relational tables covering properties, rooms, 6 revenue pillars, 7-stage guest journey, 8 operational departments, partner aggregation pipeline, financial model (EBITDA & Net Profit), and audit trails

## 10-Scene Scroll-Driven 3D Construction Sequence

Located in `client/src/pages/public/HomePage.tsx` and `client/src/components/scenes/`:
1. **0%–8% Empty Land:** Dark atmospheric ground, topographic contours, horizon silhouette
2. **8%–16% Architectural Blueprint:** Champagne-gold structural grid & footprint lines
3. **16%–26% Foundation Construction:** Travertine plinths, wing slabs, arrival terrace & pool basin
4. **26%–38% Structural Frame:** Staggered columns, tie-beams, multi-level floor slabs
5. **38%–50% Building Takes Shape:** Walls, suite divisions, cantilevered balconies, porte-cochère & pitched roofs
6. **50%–62% Glass, Facade & Interiors:** PBR glass panels, instanced teak timber louvers & brass railings
7. **62%–74% The Resort Experience:** Infinity pool water, cabanas, loungers & instanced botanical trees
8. **74%–86% Light, Life & Atmosphere:** Golden hour sky/sun transition, warm interior suite glow, bollards & pool glow
9. **86%–96% Completed Resort:** Symmetrical hero framing & primary stay CTAs
10. **96%–100% Enter the Experience:** Camera dolly toward main entrance into the live hospitality platform

## Business Pillars & Portals

- **20 Public Pages:** Homepage, About, Rooms, Room Details, Dining, Menu, Events, Venue Details, Experiences, Packages, Partner Properties, Destinations, Contact, Enquiry, Login, Registration, Partner Registration, FAQ, Privacy, Terms
- **8 Guest Portal Views:** Dashboard, Profile, My Bookings, Booking Details (with Pre-Stay preparation & folio), My Services, Service Requests, Feedback, Loyalty & Referrals
- **23 Management Portal Views:** Executive Dashboard, Reservations (5 channels), Rooms, Room Categories, Guests CRM, Front Office, Housekeeping, Maintenance (Out-of-Service booking lock), F&B Management, Events & Quotations, Leisure Participation, Packages, Ancillary & Support Dispatch, Partner Onboarding Pipeline (7 stages), Property Owners, Aggregators & Social Builders, Leads, Feedback Moderation, Marketing, BI Analytics (Occupancy, ADR, RevPAR, Satisfaction, Repeat Rate), Financial Statements (Gross Sales − Operating Costs = EBITDA − Depreciation & Financing = Net Profit), Staff/Roles/Vendors, Configurable Settings & Audit Logs

## Configurable Assumptions & Transparency

- **3D Model:** Conceptual architectural visualization modularized so actual Brindhavanam CAD/BIM `.glb` files can replace the procedural geometry later.
- **Policies & Rates:** Tax rate (`12%`), check-in/out times (`14:00` / `11:00`), cancellation summary, and loyalty thresholds are stored in `business_settings` as configurable assumptions rather than hardcoded unconfirmed business rules.
- **PMS / Channel Manager:** Native database PMS & centralized multi-channel reservation ledger is live; external third-party channel-manager sync is honestly flagged as integration-ready (`externalPmsConnected: false`).
- **Evaluation Feedback Entries:** Initial seeded reviews in `seed.ts` are labeled as illustrative development evaluation data.

## Setup & Running Locally

```powershell
# 1. Start PostgreSQL 17 (if using local extracted binaries)
powershell -ExecutionPolicy Bypass -File scripts/setup-postgres.ps1

# 2. Install dependencies
npm --prefix server install
npm --prefix client install

# 3. Migrate & seed PostgreSQL
npm --prefix server run db:migrate
npm --prefix server run db:seed

# 4. Run full-stack tests
npm --prefix server test

# 5. Start backend + frontend dev servers
npm run dev
```

Demo password for all seeded evaluation accounts: `Brindhavanam@2026` (see `/login` for the full role directory).

---

## Deploying to Vercel

1. Connect your GitHub repository to Vercel (Framework Preset: **Other** / auto-detected via `vercel.json`).
2. Provision a cloud PostgreSQL database (Neon, Supabase, or Vercel Postgres) and configure these Environment Variables in Vercel Project Settings:
   - `DATABASE_URL` — your PostgreSQL connection string (`postgresql://...?sslmode=require`)
   - `JWT_SECRET` — a strong random secret string
   - `CLIENT_ORIGIN` — `*` or your Vercel domain (`https://your-project.vercel.app`)
   - `NODE_ENV` — `production`
3. Deploy: `vercel.json` builds both `server/dist` and `client/dist`, routes `/api/*` to the serverless Express entrypoint (`api/index.mjs`), and auto-initializes the 36-table PostgreSQL schema and baseline seed on first cold start.
