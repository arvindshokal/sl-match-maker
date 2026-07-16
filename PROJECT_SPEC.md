# Cricket Random Team Generator — Project Spec

## 1. Overview
A multi-tenant web app for companies to manage internal cricket players and auto-generate
balanced teams for matches, based on each player's batting and bowling skill percentages.

---

## 2. Roles

| Role | Scope | Capabilities |
|---|---|---|
| **SuperAdmin** | Platform-wide | Create companies, create the first Admin user for each company |
| **Admin** | Single company | Manage members, create matches, select players, generate/edit teams, export PDF |

Members themselves do **not** log in — they are data records managed by the Admin.

---

## 3. Data Models (MongoDB / Mongoose)

### User
```
{
  _id,
  name: String,
  email: String (unique),
  passwordHash: String,
  role: 'superadmin' | 'admin',
  companyId: ObjectId | null,   // null for superadmin
  createdAt
}
```

### Company
```
{
  _id,
  name: String,
  createdAt
}
```

### Member
```
{
  _id,
  companyId: ObjectId,
  name: String,
  battingSkill: Number (0-100),
  bowlingSkill: Number (0-100),
  active: Boolean (default true),   // soft delete
  createdAt
}
```
> Skill fields are deliberately kept as a flat, extensible map internally
> (see §7 — Extensibility) so adding "fielding" etc. later doesn't require a schema rewrite.

### Match
```
{
  _id,
  companyId: ObjectId,
  title: String,
  matchDate: Date,
  status: 'draft' | 'selecting' | 'generated' | 'finalized',
  selectedMemberIds: [ObjectId],   // members confirmed as "playing" this match
  createdAt
}
```

### Team
```
{
  _id,
  matchId: ObjectId,
  name: String,                    // 'Team A' / 'Team B' / custom
  captainId: ObjectId | null,
  memberIds: [ObjectId],
  generationMethod: 'auto' | 'manual',
  createdAt
}
```

---

## 4. Core Flow

1. **SuperAdmin** logs in → creates a Company → creates the Admin user for that company.
2. **Admin** logs in → adds Members with `battingSkill` and `bowlingSkill` (0–100 each).
3. **Admin** creates a **Match** (title + date).
4. **Admin** selects which members are playing this match (checklist of all active members).
   Unselected members are dropped from this match's context — the "select" screen should
   show all members as selected by default, and Admin removes the ones not playing.
5. **Admin** clicks **Generate Teams** → auto-balancing algorithm splits selected players into
   two teams.
6. **Admin** can:
   - **Regenerate** (re-run the algorithm, e.g. if unhappy with result)
   - **Swap** individual players between Team A / Team B (manual override, drag-and-drop or select-and-swap)
   - **Choose captain** per team
   - Alternatively, skip auto-generation entirely and use **Manual Team Creation**
     (Admin assigns each selected player to a team by hand)
7. **Admin** exports a **PDF** with match title, date, and both team rosters (captain marked).

---

## 5. Team Balancing Algorithm

**Do not just average the two skills.** A player with 80% batting / 20% bowling is a
specialist batter — averaging to 50% would misrepresent them and let the algorithm treat
two very different player types as equivalent. The goal is: **each team should end up with
a comparable total batting strength AND a comparable total bowling strength**, not just a
comparable "overall" number.

### Step 1 — Classify each selected player
For each player, compare `battingSkill` vs `bowlingSkill`:
- **All-rounder**: both skills ≥ 60
- **Batsman**: `battingSkill - bowlingSkill` ≥ 20 (batting clearly dominant)
- **Bowler**: `bowlingSkill - battingSkill` ≥ 20 (bowling clearly dominant)
- **Balanced/Utility**: doesn't meet above thresholds — treat as flexible filler

### Step 2 — Snake-draft distribution by category
Process categories in this order: All-rounders → Batsmen → Bowlers → Utility.
Within each category, sort players descending by their dominant skill.
Distribute using a **snake draft** (Team A, Team B, Team B, Team A, Team A, Team B, …) so
the strongest players in each category are spread rather than stacked on one team.

This alone guarantees both teams get a fair share of specialists in each category —
solving the "each team needs both batters and bowlers" requirement structurally, not
by luck.

### Step 3 — Local swap optimization
After the draft pass, compute for each team:
- `teamBattingSum` = sum of `battingSkill` of its members
- `teamBowlingSum` = sum of `bowlingSkill` of its members

Run a bounded local search (try all pairwise swaps between Team A and Team B, keep any
swap that reduces `|battingSumA - battingSumB| + |bowlingSumA - bowlingSumB|`, repeat until
no improving swap exists or a max iteration cap is hit e.g. 50). This fixes residual
imbalance from the draft step without needing a heavy optimizer — the player pool per match
is small (a company cricket team, not the IPL), so brute-force pairwise swap search is fast
and deterministic enough.

### Step 4 — Team size balance
If the number of selected players is odd, the last player goes to whichever team currently
has the lower combined (batting+bowling) sum.

### Regenerate
"Regenerate" re-runs Step 1–4 with a shuffled random seed for tie-breaking order within
equal-skill groups, so repeated clicks give varied — but still balanced — results.

### Manual mode
Bypasses the algorithm entirely. Admin drags/assigns each selected member into Team A or
Team B directly. Same `Team` schema is used; `generationMethod: 'manual'`.

---

## 6. API Endpoints

### Auth
```
POST /api/auth/login
POST /api/auth/logout
GET  /api/auth/me
```

### SuperAdmin
```
POST /api/companies              { name, adminName, adminEmail, adminPassword }
GET  /api/companies
```

### Members (Admin, company-scoped via JWT)
```
GET    /api/members
POST   /api/members               { name, battingSkill, bowlingSkill }
PUT    /api/members/:id
DELETE /api/members/:id           (soft delete → active:false)
```

### Matches
```
GET    /api/matches
POST   /api/matches               { title, matchDate }
GET    /api/matches/:id
PUT    /api/matches/:id           (update title/date/status)
PUT    /api/matches/:id/selection { selectedMemberIds: [] }
DELETE /api/matches/:id
```

### Teams
```
POST /api/matches/:id/teams/generate      → auto-generate (algorithm above)
POST /api/matches/:id/teams/regenerate    → re-run with new random seed
POST /api/matches/:id/teams/manual        { teamA: [ids], teamB: [ids] }
PUT  /api/matches/:id/teams/:teamId/swap  { memberOutId, memberInId, otherTeamId }
PUT  /api/matches/:id/teams/:teamId/captain { memberId }
GET  /api/matches/:id/teams
```

### PDF
```
GET /api/matches/:id/pdf   → streams a generated PDF
```

---

## 7. Extensibility (explicitly asked for)
`battingSkill` / `bowlingSkill` today, more skills later (fielding, wicketkeeping, etc).
To support this cleanly from day one:
- Store skills as a `skills: { batting: Number, bowling: Number }` sub-object on Member
  instead of flat top-level fields — new skills are just new keys, no migration needed.
- Keep the classification thresholds (§5 Step 1) in a small config object, not hardcoded
  inline, so adding a skill later means updating one config, not the algorithm logic.

---

## 8. Frontend Pages
- `/login`
- `/superadmin` — company list + create company & admin modal
- `/dashboard` — admin home (recent matches, quick stats)
- `/members` — member list, add/edit/deactivate, skill sliders (0-100)
- `/matches` — match list
- `/matches/:id` — the core screen:
  - Player selection checklist (all shown selected by default, admin unchecks non-players)
  - Generate / Regenerate button
  - Two team columns with drag-or-click swap, captain picker (star icon)
  - "Switch to manual mode" toggle
  - "Export PDF" button

---

## 9. Tech Stack (locked)
- **Backend**: Node.js + Express + Mongoose + MongoDB
- **Auth**: JWT (access token in httpOnly cookie), bcrypt for password hashing
- **Validation**: zod (shared-shape validation on backend routes)
- **Frontend**: React (Vite) + TailwindCSS + React Router + Zustand for state
- **PDF**: `pdfkit` on the backend (server-rendered, no headless browser needed —
  lighter than Puppeteer for a simple roster layout)
- **Dev**: nodemon (backend), Vite dev server (frontend), concurrently to run both

---

## 10. Out of Scope (v1)
- Member login / member-facing app
- Live match scoring
- Multiple sports
- Payment/billing per company
