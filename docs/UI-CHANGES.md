# UI changes — SOVEREIGN Summit public site

## What changed

1. **Bugs**
   - Contrast fixes on contact/sponsorship forms (navy labels on cream), sponsors empty state, agenda empty/coming-soon copy, agenda board text.
   - Agenda day tabs: active tab uses cranberry; arrow-key support with `role="tablist"`.
   - Single SSR countdown inside the hero (no second clock, no `--` flash). Days hide when zero. Respects `prefers-reduced-motion`.
   - About page lists the same four host clubs via `HostClubsSection`.

2. **Copy**
   - Public fallback copy rewritten for delegates (`src/content/initial-site.ts` and public pages).
   - Remaining Supabase-seeded rows: see `docs/COPY-CHANGES.md`.

3. **Home structure**
   - Order: Hero → Early Bird alert (when closed) → At a glance → Slabs → Benefits → Host clubs → Speakers (if published) → FAQ → Sponsors → Footer.
   - Empty programme / empty sponsor tiers no longer render placeholder cards.
   - Hero CTAs: Early Bird alert when closed, Register when open; View agenda only if sessions exist.

4. **Early Bird alert**
   - New form (name, email, optional WhatsApp, club search) on home `#early-bird-alert` and `/register` while closed.
   - Server action `subscribeEarlyBirdAlert`; CSV export at `/api/admin/exports/interest-signups` (Reports page link).
   - Migration to apply: `supabase/migrations/20261204160000_early_bird_alert_signups.sql` (adds `early_bird` topic + `full_name` / `phone` / `club`). **Not applied to production by this change.**

5. **Header / nav**
   - Closed CTA: “Get early-bird alert”.
   - Hide My registration while closed; hide Speakers / Venue / Sponsors when unpublished.
   - Mobile: menu drawer + sticky Early Bird / Register button (44px targets).

6. **Other pages**
   - Sponsors hero uses brand gradient + logo unless venue is published.
   - Contact shows public email/phone only when set (`event_settings.public_email` / `public_phone` already exist — no new column).
   - Agenda / Speakers / Venue empty states link to the Early Bird alert.
   - Footer contact wording and consistent host-club logo sizes.

7. **Sharing**
   - Per-page metadata; OG image with Summit logo on navy; Event JSON-LD on home (location only if venue published).

8. **A11y**
   - Gold focus rings; skip link; lazy club logos; priority hero mark.

## Editor follow-up

1. Apply `20261204160000_early_bird_alert_signups.sql` in Supabase before Early Bird signups can persist the new fields.
2. Update live FAQ / page / highlight rows per `docs/COPY-CHANGES.md`.
3. Optional: set `public_email` / `public_phone` in admin Settings so Contact and Footer show them.
