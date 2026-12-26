# RABWA Tennis Camp — website

Static site for a two-week high-performance tennis camp in Sheikh Zayed, Egypt.
Camp dates: **27–31 December 2026** and **3–7 January 2027** (Sunday–Thursday, rest Friday and Saturday).
Head coach: **Walid Mazen**.

No build step, no framework, no dependencies to install. Open `index.html` and it works.

---

## Pages

| File | What it does |
|---|---|
| `index.html` | Home — positioning, the two groups, why-this-camp, price snapshots |
| `program.html` | Training volumes vs published guidance, both group programmes, intensity distribution, 3-court capacity model |
| `schedule.html` | Daily timetables for both groups, plus the rest-day protocol |
| `pricing.html` | Fees, deposit, payment methods for Egypt, refund policy, cost-per-hour comparison |
| `register.html` | Registration form → composes a WhatsApp message (**no server, no payment on site**) |
| `faq.html` | 16 questions, with FAQPage structured data for Google |
| `contact.html` | WhatsApp / email / location, quick message builder |
| `legal.html` | Privacy notice, terms, waiver summary (draft — needs a lawyer's eye) |
| `assets/style.css` | The whole design system, CSS variables at the top |
| `assets/app.js` | Nav toggle, form → WhatsApp, price calculation |

---

## Before launch — replace these

1. **Photos.** Nine of the ten photos on the site (`assets/img/*.webp`) are **AI-generated concept images** supplied as visual placeholders — not real camp photos. The courts aerial (`courts-aerial.webp`) is a **real photo** of the venue. Replace the remaining nine with real photos (same filenames, 1600px wide, WebP) before launch; the mapping is in the Photos section below. The 1200×630 `assets/og.png` link preview is still a rendered placeholder card.
2. **Venue.** Named as Al Rabwa Clubhouse, Sheikh Zayed (from the shared Google Maps pin). Still to confirm with the club: gate instructions to include in the booking message.
3. **Coach profile.** The home page carries Walid Mazen's record (ranked 9th in Egypt, ITF circuit, 7 years coaching). Add certifications (ITF / USPTA / PTR level) and playing history when confirmed.
4. **Email address.** Still `tennis.champion.eg@gmail.com` — change if the camp uses a different one.
5. **Legal page.** Legal entity, commercial registration number, and an **Arabic** version of the privacy notice — required under Egyptian PDPL, not optional.
6. **Test the form end to end** on a real phone: submit → WhatsApp opens → message contains every field → price is correct.

### Done and live

- **WhatsApp / phone:** `+20 110 366 0450` (`201103660450`) in every footer, the sticky bar, and `CAMP_WA` in `assets/app.js`.
- **Prices (EGP, per day):** Morning 700 (630 for 5+ days), Evening 400 (350), Full day 950 (880) — meals included on the full day only. 10 days: 6,300 / 3,500 / 8,800. Periods: morning 10:00 am–1:30 pm, evening 3:00–4:30 pm, full day 10:00 am–4:30 pm.
- **Meals:** healthy meals included for the Performance group; juniors bring a snack.
- **Junior load:** juniors train 3 h 30 min a day (1.5 h fitness, 2 h tennis; 17.5 h per week) inside a 4 h 15 min day (refuel, mental skills, review). Group A adds a daily 30-min mental-skills session and an experience-exchange Q&A with professional players (14:30–15:00, inside the lunch window).

## Icon

App icon supplied as `icon.png` (lime ball, pines and sun). Cut out and exported as:
`favicon.ico` (16/32/48/64), `assets/favicon-32.png`, `assets/icon-192.png`, `assets/icon-512.png`,
`assets/apple-touch-icon.png` (180, cream background) and `site.webmanifest`. Linked in the `<head>` of every page.

## Photos

All images live in `assets/img/` as WebP (82 quality, max 1280 px wide, ~1.5 MB total).

| File | Used on | Shows |
|---|---|---|
| `courts-aerial.webp` | `index.html` gallery (wide) | Real photo — aerial of the five clay courts |
| `analysis-bench.webp` | `index.html` gallery | Coach and player reviewing a tablet on a bench |
| `match-clay.webp` | `index.html` gallery | Forehand rally on clay |
| `conditioning.webp` | `index.html` gallery | Medicine-ball throw with coach watching |
| `meal.webp` | `index.html` gallery | Lunch plate (Performance group meal) |
| `gear.webp` | `index.html` gallery | Kit flat lay |
| `ball-strings.webp` | `index.html` gallery | Macro of ball on strings |
| `serve.webp` | `index.html` — "The shape of a day" | Serve on clay |
| `coach-walid.webp` | `index.html` — coach section | Head coach portrait (2:3) |
| `juniors-coaching.webp` | `program.html` — Sources panel | Coach briefing with two juniors |

Gallery captions are in `index.html`; image boxes use CSS `aspect-ratio` + `object-fit: cover`, so replacement files can be any orientation, though 4:3, 16:9 (aerial) and 2:3 (portrait) need the least cropping.

## Where the prices live (two places, both must match)

| Place | What |
|---|---|
| `pricing.html` | the rate card table, the three headline cards, and the cost-per-hour table |
| `assets/app.js` and `backend/Code.gs` | the `PLANS` tables (one week, both weeks) |

Prices also appear in `index.html`, `faq.html` and `register.html`. Nothing publishes a daily rate. The site never states how many coaches are on court, and no camp week is longer than 5 days.

## Local preview

```bash
cd site
python3 -m http.server 8000
# open http://localhost:8000
```

## Deploy

Hosted on GitHub Pages from the `main` branch root — push and it rebuilds.

```bash
git add -A && git commit -m "Update site" && git push
```

Any static host works the same way (Cloudflare Pages, Netlify, Vercel). Cloudflare Pages is the cheapest good option for a business site: unlimited free bandwidth, free HTTPS, free custom domain.

---

## Registration model

Deliberately no backend:

1. The form validates in the browser.
2. On submit it builds a plain-text message and opens `https://wa.me/<number>?text=...`.
3. Nothing is stored anywhere — no database, no consent-log server, no third-party booking fee.

**Limitation to know about:** because nothing is stored, you have no automatic consent log or backup of registrations. The WhatsApp message is the record. If you need a proper consent register (recommended once you exceed roughly 60 registrations a season), point the form at a Google Form or Tally form as well, or add a tiny serverless function — ask and it can be added.

## Payments

No card form on the site. Deposit is paid by InstaPay, bank transfer, cash, or a Paymob payment link sent on request.

- InstaPay (bank transfer app): parent pays max EGP 20 per transfer.
- Paymob / Kashier card link: **2.75% + EGP 3** per transaction, no monthly fee.
- PayTabs Egypt: **2.5% + EGP 2**, cheapest published rate.
- Stripe does not onboard Egyptian businesses — do not plan around it.

## Docs

- `docs/TRAINING-PROGRAM.md` — the coaching document behind `program.html`: load assessment, timetables, court allocation, junior safety, sources.
- `docs/RESEARCH.md` — market/tech/legal research for the site itself.
- `docs/CONTENT-INTAKE.md` — what to collect from the camp owner.

## Notes on the build

- Vanilla HTML/CSS/JS. No framework, so nothing to patch or upgrade.
- System fallback fonts if Google Fonts is blocked (the site stays readable).
- Mobile sticky CTA bar under 620px.
- Palette: court green `#143D2B`, clay `#B8461F`, ball lime `#D7F24A`, cream `#F7F3EA`, ink `#1A1F1C`. Type: Bricolage Grotesque (headings) + DM Sans (body). Pill buttons, 16px rounded cards.
- Accessibility: skip link, 48px minimum tap targets, visible focus rings, labelled form fields, `prefers-reduced-motion` not currently needed (no animation beyond a 2px hover shift).
