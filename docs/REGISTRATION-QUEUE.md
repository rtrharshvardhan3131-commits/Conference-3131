# Registration form queue (Early Bird late window)

Status: **designed and partially shipped; currently disabled in production.**  
Capacity for Early Bird is still enforced. The virtual waiting line is not.

This document describes what we tried to build, how it was supposed to work, why it failed in practice, and what is true in production today.

---

## 1. Problem we were solving

Early Bird has a hard cap of **25** paid/held seats. Near the end of that window (when only a few seats remain), many people can open `/register` at once and sit on the form for several minutes.

Without a queue:

| Risk | What happens |
| --- | --- |
| Last-seat race | Several people fill the form; only the first successful submit gets the seat; others get a capacity error at payment. |
| Abandoned tabs | Tabs left open (or backgrounded) look “in progress” while nobody is actually registering. |
| Harsh UX | Failure only appears at the end of a long form, not up front. |

The queue was meant to be a **form access line**, not a seat reservation:

- Real seats are still only taken when `create_pending_registration` inserts a registration (`pending_payment` / later).
- The queue only decides **who may open and submit the form** when few seats remain.

---

## 2. Design summary (intended)

### When the queue starts

```text
remaining = Early Bird quantity_limit − seats already held in registrations
```

| Condition | Mode |
| --- | --- |
| `remaining > 3` | **Open** — normal form, no token |
| `1 ≤ remaining ≤ 3` | **Late window / queue** — waiting line + form token |
| `remaining = 0` | **Full** — no new registrations |

`3` is the late-window trigger (`REGISTRATION_QUEUE_TRIGGER_REMAINING` in `src/domain/registration-access.ts`).

### Intended user journey (late window)

1. User opens `/register` with the tab **visible**.
2. Browser keeps a `session_key` in `sessionStorage` and polls `claim_registration_access` with a **heartbeat**.
3. User enters **waiting**; position is among other heartbeat-alive waiters.
4. When a form slot frees and they are next, they become **admitted** and receive an `access_token` (about **5 minutes** to finish the form).
5. On the **payment** step they move to **checkout**: a fixed **10-minute** hold that does **not** need heartbeats (so UPI / banking apps can background the tab).
6. Successful submit **consumes** the hold and creates the registration under the slab row lock.

### Timing constants (final intended design)

| Constant | Value | Purpose |
| --- | --- | --- |
| Early Bird cap | 25 | Hard seat limit |
| Queue trigger | ≤ 3 seats left | Start waiting line |
| Heartbeat grace | 45 seconds | Drop abandoned waiting / admitted tabs |
| Admitted form hold | 5 minutes | Time to fill steps 1–3 (deadline does not renew on poll) |
| Checkout / payment hold | 10 minutes | Time to pay + upload screenshot |
| Visible-queue poll | ~2.5 seconds | Keep place while waiting |
| Access rate limit | 360 requests / 10 minutes / IP | Allow queue polling without false “closed” |

---

## 3. Data model

Table: `public.registration_form_holds`  
(Created in `supabase/migrations/20261209120000_early_bird_cap_and_queue.sql`.)

| Column | Role |
| --- | --- |
| `slab_id` | Which registration slab |
| `session_key` | One browser session (tab) |
| `status` | Lifecycle (below) |
| `access_token` | Token required to submit in late window |
| `expires_at` | Admit or checkout deadline |
| `last_heartbeat_at` | Last visible-tab poll (45s grace) |
| `position` | Queue ordinal (informational) |

### Hold statuses

| Status | Meaning |
| --- | --- |
| `waiting` | In line; needs visible-tab heartbeat |
| `admitted` | May fill the form; 5-minute deadline + heartbeat |
| `checkout` | On payment step; 10-minute deadline, **no** heartbeat |
| `consumed` | Registration created successfully |
| `expired` | Missed heartbeat or deadline |
| `released` | Left queue (seats opened up, or queue disabled) |

Important: **`registration_seats_held` counts registrations only**, not form holds. Holds limit concurrent form access; they do not invent extra seats.

---

## 4. Backend RPCs

| RPC | Role |
| --- | --- |
| `claim_registration_access(session, slab?, heartbeat?)` | Join / renew / admit / report open·queued·admitted·checkout·full·closed |
| `expire_registration_form_holds(slab?)` | Expire stale waiting / admitted / checkout rows |
| `begin_registration_checkout(session, token)` | `admitted` → `checkout` (10 minutes) |
| `leave_registration_checkout(session, token)` | `checkout` → `admitted` (fresh 5 minutes) |
| `create_pending_registration(..., access_token?)` | Create registration; in late window requires a valid admitted/checkout token |

Server wrappers: `src/server/registration-access.ts`, `src/server/checkout.ts`.  
Browser never calls these RPCs directly; the Next.js access gate and wizard call server actions.

---

## 5. Frontend pieces

| Piece | Path | Job |
| --- | --- | --- |
| Access gate | `src/components/register/access-gate.tsx` | Session key, visibility-aware polling, queue / full / closed screens |
| Register flow | `src/components/register/register-flow.tsx` | Wires gate → wizard |
| Wizard | `src/components/register/wizard.tsx` | Starts checkout hold on payment step; countdown; passes `accessToken` on submit |
| Domain constants | `src/domain/registration-access.ts` | Trigger / 5m / 10m / 45s helpers and tests |
| Rate limits | `src/app/actions/public.ts` | `register_access` (360/10m), `register_checkout` (20/10m) |

---

## 6. What we shipped (timeline)

| When (migration) | Change |
| --- | --- |
| `20261209120000_early_bird_cap_and_queue.sql` | Cap Early Bird at 25; first queue (12-minute holds; waiting expired only after ~2 hours; no heartbeat). |
| `20261214190851_disable_registration_form_queue.sql` | **Disabled** — abandoned waiting rows were blocking the last seats. |
| `20261214191844_heartbeat_registration_form_queue.sql` | **Re-enabled** with 45s heartbeats and 5-minute admit windows. |
| `20261214193214_checkout_hold_payment_step.sql` | Added **checkout** status (10 minutes, no heartbeat) for UPI / bank-app switches. |
| `20261214194847_disable_registration_form_queue_again.sql` | **Disabled again** so Early Bird could stay open without queue incidents. |

Ops helpers (not product UI): `scripts/verify-queue-disabled.mjs`, `scripts/verify-heartbeat-queue.mjs`, `scripts/verify-checkout-hold.mjs`, `scripts/inspect-queue-holds.mjs`.

---

## 7. Why it kept failing

| Failure | Root cause | What we tried |
| --- | --- | --- |
| Last seats blocked by ghosts | v1 waiting rows lived for hours without proving the tab was alive | Disable #1; then heartbeat (45s) |
| “Registration unavailable” on devices | Access polls (~2.5s) hit a low rate limit (40/10m) and the gate showed **closed** | Raised limit to 360/10m; keep previous gate state on some errors |
| Payment step loses the hold | Heartbeat required visibility; UPI apps background the tab | Checkout hold (10m, no heartbeat) |
| Operational risk near sell-out | Queue + heartbeats + checkout + rate limits was too fragile for a live Early Bird push | Disable #2; force gate to treat queue modes as open |
| Harsh concurrency without queue | Multiple forms can still race; first successful submit wins under slab lock | Accepted for now; capacity still cannot oversell |

The queue is not “wrong” as a design. The combination of **live scarcity**, **mobile banking UX**, **polling**, and **rate limits** made it fail under real traffic before it was trustworthy.

---

## 8. Production state today

After `20261214194847_disable_registration_form_queue_again.sql` and the matching access-gate bypass:

| Layer | Behaviour |
| --- | --- |
| `claim_registration_access` | Returns only `open` / `full` / `closed`. Never queues. No token. |
| Checkout RPCs | No-ops that call `claim` (no payment freeze). |
| `create_pending_registration` | Ignores access tokens. Enforces Early Bird cap under slab `FOR UPDATE`. |
| Access gate UI | If a queue mode ever appears, it is forced to **open** so the form still loads. |
| Table / columns | Still in the database for a future re-enable. |

### What still works without the queue

- Early Bird **25** seat cap  
- Serialized inserts under the slab lock (no oversell)  
- Duplicate-email and eligibility checks  
- Stale `pending_payment` cleanup  
- Public availability probe (`open` vs `full`)

### What does **not** work while disabled

- Waiting position / admit order  
- Form access tokens  
- 5-minute admitted holds  
- 10-minute payment checkout holds  
- Concurrent form-session cap tied to seats remaining  

Near sell-out, users get a normal form; losers learn at **submit** via capacity error.

---

## 9. Re-enable checklist (when we try again)

Do not flip SQL alone. Treat this as a product feature with a rehearsal plan.

1. **Rehearse on a non-production project** with a tiny `quantity_limit` (e.g. 3) and `queue_trigger` behaviour visible.
2. Restore peak RPC bodies from:
   - `20261214191844_heartbeat_registration_form_queue.sql`
   - `20261214193214_checkout_hold_payment_step.sql`
3. Remove the access-gate bypass that forces queue modes to `open`.
4. Confirm rate limit **≥** expected queue poll rate (2.5s × concurrent waiters × IPs).
5. Verify sticky gate behaviour on RPC / rate-limit errors (do not flash “Registration unavailable”).
6. Verify UPI path: enter payment → leave tab → return within 10 minutes → submit still accepted.
7. Verify abandoned tab: wait >45s in background while waiting → lose place; next visible waiter admits.
8. Run `scripts/verify-heartbeat-queue.mjs` and `scripts/verify-checkout-hold.mjs` against that environment.
9. Only then apply to production, with a one-command disable migration ready (same pattern as `20261214194847_...`).

---

## 10. Key files

| Area | Path |
| --- | --- |
| Cap + original queue | `supabase/migrations/20261209120000_early_bird_cap_and_queue.sql` |
| Disable #1 | `supabase/migrations/20261214190851_disable_registration_form_queue.sql` |
| Heartbeat queue | `supabase/migrations/20261214191844_heartbeat_registration_form_queue.sql` |
| Checkout hold | `supabase/migrations/20261214193214_checkout_hold_payment_step.sql` |
| Disable #2 (current) | `supabase/migrations/20261214194847_disable_registration_form_queue_again.sql` |
| Gate | `src/components/register/access-gate.tsx` |
| Constants | `src/domain/registration-access.ts` |
| Server access | `src/server/registration-access.ts` |

---

## 11. One-line verdict

We built a late-window **form queue + heartbeat + payment hold** so the last Early Bird seats would not be wasted on abandoned tabs or lost during UPI; it was **disabled twice** because abandoned holds, rate limits, and mobile payment UX made it block real registrants — **seat capacity still holds**; the waiting line does not.
