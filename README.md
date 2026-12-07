# The Loom Project store

The Loom Project' ecommerce website: a **Medusa v2** commerce engine with a Shopify-like admin, and a **Next.js** storefront. It started as a copy of the Stancil store and shares its checkout, accounts, admin and deployment.

```
apps/
  backend/      Medusa server + admin (http://localhost:9000, admin at /app)
  storefront/   Next.js website (http://localhost:8000)
  game/         Online play server: live games and arena tournaments (Socket.IO, http://localhost:9200)
```

## What is built so far

| Area | Status |
| --- | --- |
| Store setup | India region, INR, prices include 18% GST (confirm the rate for HSN 9504), warehouse, free standard delivery |
| Catalogue | Categories (Chess Sets, Boards, Pieces, Clocks, Books, Accessories), Colour and Material options, Signature Collection, 6 **sample** products |
| Content | Homepage, About us, help pages, blog (The Loom Project Journal), menu and footer, all edited in the admin |
| Checkout | Razorpay + Cash on Delivery, pincode check (Delhivery when its token is set), order emails via Resend, GST invoices, customer accounts (email code, password, Google) |
| Admin | Staff roles (Admin / Moderator), activity log, scheduled publishing, mailbox, chat bot |
| Keys | Razorpay, Resend, Google and Delhivery keys: the main admin (OWNER_EMAIL) enters them in Settings → Payments & delivery → Keys, or on the server with deploy/set-keys.sh |
| Tournaments | Online and over-the-board events, free registration with a QR ticket (T64-XXXXXX), admin check-in and CSV export. Online events are always free to enter (Online Gaming Act 2025); paid entry is for offline events, paid at the venue |
| Online play | /play hub: Play online (rated pairing by Glicko-2 rating, leaderboard), Play the computer (Stockfish in the browser, 8 levels, hint and takeback), Play a friend by link, Arena tournaments. Board: drag or click, legal-move dots, highlights, sounds, themes, move replay; games survive closed tabs (return banner, claim win if the opponent leaves); game history and rematch |
| Social & profiles | Guests can play without an account (casual games). Profiles with picture, username, city and bio; XP levels (Pawn → Grandmaster); friends with requests, online status and direct challenges |
| Fair play | Every rated game is checked with a chess engine (accuracy vs rating, engine match, average loss, even timing, leaving the game during own moves). Suspicious players appear in the admin under Fair play with the evidence; the admin clears, warns or bans (a ban refunds opponents' rating points). Nobody is banned automatically |
| Next | Real products, then the Android and iOS apps |

## Run it locally

Needs Node 22+, PostgreSQL 15+ and Redis.

```bash
npm install

# Backend
cp apps/backend/.env.template apps/backend/.env      # then edit DATABASE_URL, OWNER_EMAIL etc.
createdb theloomproject
cd apps/backend
npx medusa db:migrate                                 # also runs the first-time store setup
npx medusa user -e you@example.com -p 'a-strong-password'
npm run dev                                           # http://localhost:9000/app

# Storefront (new terminal)
cd apps/storefront
# .env.local needs MEDUSA_BACKEND_URL=http://localhost:9000 and the publishable key from
# Admin > Settings > Publishable API Keys
npm run dev                                           # http://localhost:8000

# Online play (new terminal; uses the same database)
cd apps/game
DATABASE_URL=postgres://... STORE_CORS=http://localhost:8000 npm run dev   # http://localhost:9200
# Two scripted players: npx tsx scripts/smoke.ts
```

## Deploying to the VPS

The store runs on the same Hostinger VPS as Stancil (KVM 2: 2 CPU, 8 GB), fully separated from it:

| | Stancil | The Loom Project |
| --- | --- | --- |
| Folder and Linux user | `/opt/stancil`, `stancil` | `/opt/theloomproject`, `theloomproject` |
| Services | backend + worker + storefront | `theloomproject-backend`, `theloomproject-worker`, `theloomproject-storefront`, `theloomproject-game` |
| Ports | 9000, 9001, 8000 | 9100, 9101, 8100, 9200 (play, served at https://api…/game/) |
| Database | PostgreSQL `stancil` | PostgreSQL `theloomproject` |
| Redis | database 0 | database 1 |
| Web server file | `stancil.conf` | `theloomproject.conf` |

Memory limits per service: backend 1.5 GB, worker 1 GB, storefront 1.2 GB. Builds run inside a 3.5 GB limit (deploy/build.sh) so a runaway build can never take memory from Stancil.

First time (as root on the server, after adding a deploy key for this repo on GitHub as `/root/.ssh/loom_deploy`):

```bash
git clone git@github.com:stancilworld/theloomproject-store.git /opt/theloomproject/app
OWNER_EMAIL=you@example.com SSL_EMAIL=you@example.com bash /opt/theloomproject/app/deploy/setup-vps.sh
```

It runs first on staging addresses (https://staging.theloomproject.in, admin at https://api-staging.theloomproject.in/app), which need A records pointing at the server. It prints the admin password at the end.

- Go live on theloomproject.in: `bash /opt/theloomproject/app/deploy/go-live.sh`
- Update after pushing to GitHub: `bash /opt/theloomproject/app/deploy/update.sh`
- Keys: `bash /opt/theloomproject/app/deploy/set-keys.sh`
- Logs: `journalctl -u theloomproject-backend -f` (same for the worker, storefront and game)
- Uploaded images: `/opt/theloomproject/uploads`
- Backups (nightly, 14 days): `/opt/theloomproject/backups`
- Secrets: `/opt/theloomproject/secrets.env` (root only)

## Custom code map

| Path | What it is |
| --- | --- |
| `apps/backend/src/modules/content` | Page content blocks, help pages, chat and mailbox records |
| `apps/backend/src/modules/blog` | Blog posts |
| `apps/backend/src/modules/newsletter` | Newsletter subscribers |
| `apps/backend/src/modules/razorpay`, `resend`, `otp-auth`, `google-auth` | Payments, email, sign-in |
| `apps/backend/src/workflows/*` | Create / update / delete logic with automatic rollback |
| `apps/backend/src/api/store/*`, `api/admin/*` | Public and admin routes |
| `apps/backend/src/admin/*` | Admin pages and widgets |
| `apps/backend/src/migration-scripts/initial-data-seed.ts` | First-run store setup and sample data |
| `apps/storefront/src/lib/data.ts` | All storefront data fetching (cached) |
| `apps/storefront/src/lib/cart.ts` | Cart server actions |
