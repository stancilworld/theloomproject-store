# The Loom Project store

The Loom Project's website and shop: woven furniture, lighting and objects. A **Medusa v2** commerce engine with its admin, and a **Next.js** storefront. It is built on the same store code as Stancil and The 64 Squares (checkout, accounts, admin, marketing and deployment), with its own design, pages and catalogue.

```
apps/
  backend/      Medusa server + admin (http://localhost:9000, admin at /app)
  storefront/   Next.js website (http://localhost:8000)
```

## The website

The layout and the way it moves follow gufram.it (a design-led furniture house), redrawn for The Loom Project: its own name, woven logo, words, pictures and colours. Nothing of Gufram's (logo, typeface, photos, texts) is used.

| Page | What it does |
| --- | --- |
| Header box | Floating box at the top: menu, page title (the logo on hover), search with live results, bag. The menu holds the pages, **Ship to India ₹ / World $**, newsletter sign-up and account links. On split pages it moves into the side column |
| Homepage | **Space**: the collection floating in depth, moved by scrolling, with the wordmark in the middle. **Grid**: every piece in square cells that cycle through colours on hover. The choice is remembered |
| Cursor label | On computers, a label follows the pointer with the piece's name and designer (big words on designers and exhibitions) |
| Shop | Category bar with counts, colour swatches, search results (`/shop?q=`), edge-to-edge grid |
| Product | Pictures on the left (they change with the colour), side column with name, price, designer, year, colour and frame choices, description, rows that open full-page panels (dimensions, care, delivery, designer, exhibitions, questions, reviews) and a sticky **Add to bag** |
| Bag | Slide-in bag panel and a bag page (tick what to buy now, save the rest for later) |
| Checkout | India: pincode check, Cash on Delivery, Razorpay or PayU, prices with GST. Abroad: country list, prices in US dollars, shipping charge, Razorpay |
| History | Chapters of the story; each opens over the page at its own address (`/history/<chapter>`) |
| Designers, Exhibitions, News | Portrait wall, exhibition index with picture preview, news grid with topics; each with its own split page |
| Contact, Help, Account, Saved | Contact details and form, help centre with search, account with orders, invite code and addresses, saved pieces |

## What the store has

| Area | Status |
| --- | --- |
| Regions | **India**: rupees, prices include GST (18% set, see below), free delivery, Cash on Delivery + Razorpay + PayU. **International**: US dollars for 25 countries, flat shipping per order, Razorpay |
| Catalogue | 7 categories, colours and frame options, 12 **sample** products with pictures for every colour (drawn for this store), prices in ₹ and $ |
| Studio (admin) | Designers, exhibitions and History chapters, with a box on each product to link its designer and exhibitions |
| Content | Homepage text, newsletter, menu and footer, help pages, news, contact page, pop-up, chat bot, pictures and icons, all edited in the admin |
| Orders | Order emails (Resend), GST invoices for orders in rupees, abandoned-bag reminders, back-in-stock alerts, reviews with photos, invite codes for friends |
| Accounts | Email code, password or Google sign-in; orders, addresses, account deletion |
| Search engines | Page titles and descriptions (editable per address in the admin), sitemap, robots, redirects, real 404s, structured data (products, designers, articles, exhibitions, breadcrumbs, FAQ), Google Merchant / Meta product feed in ₹ (`/feeds/products.xml`) and $ (`?currency=usd`) |
| Marketing | GA4, Meta, Google Ads, Microsoft Ads and others with consent (see `docs/marketing-integrations.md`), browser notifications |

Sample content is marked as sample (in its text or with the `sample` tag) so it can be replaced in the admin: Products, Studio, Website.

### To confirm before going live

- **GST**: prices are set to include 18% GST. Confirm the rate for your products' HSN codes with your accountant and change it in the admin (Settings → Tax regions) if needed.
- **Shipping abroad**: $120 per order is a placeholder (Settings → Locations & shipping → International). Customers pay their country's import duties on delivery.
- **Razorpay abroad**: switch on international payments in your Razorpay account, or orders in dollars can't be paid. PayU takes rupees only, so it is offered in India only.
- **Export invoices**: orders paid in dollars don't get the automatic GST invoice; issue those with your accountant (usually under a letter of undertaking).
- **Domain**: `theloomproject.in` and `hello@theloomproject.in` are placeholders; change them in `deploy/setup-vps.sh`, `deploy/go-live.sh` and the admin if the real ones differ.

## Run it locally

Needs Node 22.22+, PostgreSQL 15+ and Redis.

```bash
npm install

# Backend
cp apps/backend/.env.template apps/backend/.env      # then edit DATABASE_URL, OWNER_EMAIL etc.
createdb theloomproject
cd apps/backend
npx medusa db:migrate                                 # also runs the first-time store setup and samples
npx medusa user -e you@example.com -p 'a-strong-password'
npm run dev                                           # http://localhost:9000/app

# Storefront (new terminal)
cd apps/storefront
# .env.local needs MEDUSA_BACKEND_URL=http://localhost:9000 and the publishable key from
# Admin > Settings > Publishable API Keys ("The Loom Project Storefront")
npm run dev                                           # http://localhost:8000
```

## Deploying to the VPS

The store runs on the same Hostinger VPS as Stancil and The 64 Squares, fully separated from them:

| | Stancil | The 64 Squares | The Loom Project |
| --- | --- | --- | --- |
| Folder and Linux user | `/opt/stancil` | `/opt/the64squares` | `/opt/theloomproject`, `theloomproject` |
| Ports | 9000, 9001, 8000 | 9100, 9101, 8100, 9200 | **9300** (API), **9301** (worker), **8300** (website) |
| Database | `stancil` | `the64squares` | `theloomproject` |
| Redis | database 0 | database 1 | **database 2** |
| Services | | | `theloomproject-backend`, `theloomproject-worker`, `theloomproject-storefront` |
| Web server file | `stancil.conf` | `the64squares.conf` | `theloomproject.conf` |

Memory limits per service: backend 1.5 GB, worker 1 GB, website 1.2 GB (limits, not reservations). Builds run inside a 3 GB limit so a build can never take memory from the other stores. With three stores on a KVM 2 (8 GB), watch `free -h` after the first week; KVM 4 gives room to grow.

First time, as root on the server (after creating the private repository `stancilworld/theloomproject-store` on GitHub, pushing this code to it, and adding a deploy key for it on the server as `/root/.ssh/loom_deploy`):

```bash
git clone git@github.com:stancilworld/theloomproject-store.git /opt/theloomproject/app
OWNER_EMAIL=you@example.com SSL_EMAIL=you@example.com bash /opt/theloomproject/app/deploy/setup-vps.sh
```

It runs first on staging addresses (https://staging.theloomproject.in, admin at https://api-staging.theloomproject.in/app; search engines are told not to index staging), which need A records pointing at the server. It prints the admin password at the end.

- Go live on theloomproject.in: `bash /opt/theloomproject/app/deploy/go-live.sh`
- Update after pushing to GitHub: `bash /opt/theloomproject/app/deploy/update.sh`
- Keys (Razorpay, PayU, Resend, Google, Delhivery): in the admin under Settings → Payments & delivery → Keys, or `bash /opt/theloomproject/app/deploy/set-keys.sh`
- Logs: `journalctl -u theloomproject-backend -f` (same for the worker and storefront)
- Uploaded images: `/opt/theloomproject/uploads`
- Backups (nightly, 14 days): `/opt/theloomproject/backups`; off-site copies: `deploy/offsite-backup.sh`
- Secrets: `/opt/theloomproject/secrets.env` (root only)

## Custom code map

| Path | What it is |
| --- | --- |
| `apps/backend/src/modules/studio` | Designers, exhibitions and History chapters (with links to products) |
| `apps/backend/src/modules/content`, `news`, `newsletter`, `review`, `seo`, `marketing` | Page content and help pages, news, subscribers, reviews, search settings, marketing |
| `apps/backend/src/modules/razorpay`, `payu`, `resend`, `otp-auth`, `google-auth` | Payments, email, sign-in |
| `apps/backend/src/workflows/*` | Create / update / delete logic with automatic rollback |
| `apps/backend/src/api/store/*`, `api/admin/*` | Public and admin routes |
| `apps/backend/src/admin/*` | Admin pages (Studio, Website, Content…) and widgets |
| `apps/backend/src/data/sample-catalog.ts` | The sample products, designers, exhibitions, chapters and news |
| `apps/backend/src/migration-scripts/` | First-run store setup (`initial-data-seed.ts`) and one-time data changes |
| `apps/storefront/src/components/loom/*` | The website's own pieces: full-width top bar (`shell.tsx`), Space, Grid, cursor label, galleries, panels; `lib/piece-flight.ts` moves a piece from the Grid into its page |
| `apps/storefront/src/app/globals.css` | The design system (Poppins; ink black #1A1A1A, unbleached cotton #F1EEE6, paper white; square corners. The wordmark is Jost, drawn like the logo in `public/brand`) |
| `apps/storefront/src/lib/data.ts` | All storefront data fetching (cached about a minute) |
| `apps/storefront/src/lib/region.ts`, `cart.ts`, `checkout.ts` | Ship-to region, bag and checkout server actions |
