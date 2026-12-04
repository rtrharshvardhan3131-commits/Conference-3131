# Copy changes still needed in Admin (Supabase-seeded content)

The public copy in `src/content/initial-site.ts` has been rewritten for delegates. That file is only a **fallback**: when Supabase is connected, the live site shows the rows stored in the database. Those rows were seeded by migrations and **will not update from a code deploy**. An editor needs to update each row below in the admin area.

## Where the rows come from

| Table | Seeded by | Later edited by |
| --- | --- | --- |
| `highlights` | `20261014120000_conference_platform.sql` | – |
| `site_pages` | `20261014133000_seed_public_copy.sql` (`on conflict (slug) do nothing`) | `20261023114500_unpublish_host_club.sql`, `20261124120000_easebuzz_payment_attempts.sql` (`privacy`, `refunds`), `20261204143000_publish_host_clubs.sql` |
| `faqs` | `20261014133000_seed_public_copy.sql` | `20261014235900_bank_transfer_payment_copy.sql` (payment answer) |
| `registration_slabs` (descriptions and benefits only) | `20261014120000_conference_platform.sql` | `20261204152000_reset_slab_windows_unopened.sql` (dates only) |

Note: the `faqs` and `site_pages` inserts are in the `seed_public_copy` migration rather than the main `conference_platform` migration. `highlights` and the slab rows are in `conference_platform`.

Do not change slab prices, dates, or limits as part of this copy pass. Only the wording fields listed below.

Words to remove wherever they appear: *server*, *configured*, *approved*, *unpublished*, *claimed*, *authorised administrators*, *until the district approves*, *provisional*.

---

## 1. `highlights`

Identify by `title`. Update `detail`.

| Identifying field (`title`) | Old gist | Suggested new `detail` |
| --- | --- | --- |
| Two-day residential format | Conference held across 13 and 14 February 2027. | No change needed. |
| One night’s stay | Accommodation is part of the format "once the venue is approved". | Accommodation is part of the residential format. Details will follow with the venue announcement. |
| Leadership sessions | Sessions will be published "after they are confirmed". | The programme will be shared here as sessions are confirmed. |
| Guest speakers | Profiles appear "only when the person and biography are approved". | Speakers will be announced soon. |
| Networking | Time for clubs to meet and work together. | No change needed. |
| Fellowship and entertainment | "An approved social programme" will be announced with the agenda. | The social programme will be announced along with the agenda. |
| Delegate souvenir | Souvenir planned for registered delegates. | No change needed. |

---

## 2. `faqs`

Identify by `question` (or `category`). Update `answer`.

| Identifying field (`question`) | Old gist | Suggested new `answer` |
| --- | --- | --- |
| How do I register? (Registration) | Place reserved only after "the server" creates the registration and payment is verified. | Choose Register, fill in your delegate details, select the open registration slab, and accept the policies. Your seat is confirmed once your payment is verified, and we will email you a confirmation with your delegate pass. |
| How is payment collected? (Payment) | Seed text: "approved payment provider… once its credentials are configured". The bank-transfer migration replaced it with a transfer-and-screenshot answer that does not mention online payment. | You can pay online through Easebuzz when it is available, or by online transfer to the Rotaract District 3131 account shown on the registration form, followed by uploading a screenshot of the payment. Card numbers and UPI PINs are never stored on this website. A screenshot on its own does not confirm your seat. Our finance team verifies the payment first. |
| When is my registration confirmed? (Registration confirmation) | Confirmed "after the payment is verified on the server"; email "when email is configured". | As soon as your payment is verified, My registration shows Confirmed and you receive a confirmation email. Please keep your payment reference handy, as it is the quickest way for us to find your payment if you need help. A success message in your banking app is not enough on its own. |
| Where will delegates stay? (Accommodation) | "The venue has not been approved"; allocations visible to "authorised administrators". | The Summit is a one-night residential stay. Room details will be shared once the venue is announced. Your room allocation will be visible only to you and the organising team. |
| Are meals included? (Meals) | Meal schedule after venue and catering plan "are approved". | Yes, meals are part of the residential format. The meal schedule will be shared with the venue announcement. The dietary preferences you give at registration go only to the team that needs them. |
| Is transport provided? (Transportation) | "Nothing is promised here before that approval." | Transport details will be shared with the venue announcement. We will not promise anything before the venue is confirmed. |
| When will the programme be published? (Agenda) | Page shows only sessions "an administrator has published". | The agenda page fills in as sessions are confirmed. Until then it shows Conference Programme Coming Soon. |
| Where is the conference? (Venue) | Final venue announced after the DRR "approves it". | We are looking at resorts in Lonavala, Mahabaleshwar, Mulshi, or another suitable place outside Pune city limits. The final venue will be announced soon. |
| Is there a delegate souvenir? (Souvenir) | Souvenir is "part of the approved conference plan". | Yes. A conference souvenir is planned for registered delegates. Collection details will be shared closer to the event. |
| Can I cancel? (Refunds and cancellations) | Finance reviews; "No fixed refund percentage has been published yet." | Yes, you can submit a cancellation request. Our finance team reviews each request, and approved refunds are returned through the original payment route. A fixed refund percentage has not been announced yet, so please read the Refund and Cancellation Policy for the latest. |
| Who do I contact? (Delegate support) | Contact mailbox shown "only after the committee publishes it". | Please use the contact form. If you have already registered, you can also send a support request from the delegate portal. A public phone number and email will be shown here as soon as they are available. |

---

## 3. `site_pages`

Identify by `slug`. Update `summary` and `body`. For the long bodies, paste the matching `pages.<slug>.body` from `src/content/initial-site.ts` (the code is the reviewed source of truth). The gist of each change is below. Facts (dates, format, host clubs, payment providers, refund process) are unchanged.

| Identifying field (`slug`) | Old gist (current DB row) | Suggested new copy |
| --- | --- | --- |
| `home_intro` | Venue "once the venue is approved by the District Rotaract Representative"; host clubs appended by the host-club migration. | Paste `pages.home_intro.body`. Says "with the venue to be announced soon" and keeps the four host clubs. |
| `about` | Programme published "only after they are approved"; accommodation, meals and transport "remain unpublished"; "managed on this website"; "Approved guidelines will appear on this page". | Paste `pages.about.body`. Warmer wording: "celebrate the work of the year", details "shared with the venue announcement", guidelines "will be shared on this page". Keeps the four host clubs paragraph. |
| `guidelines` | Committee "approves the change in writing"; may "refuse entry where payment is not verified"; updated "if the District Rotaract Representative approves additional rules". Summary: "Conduct and participation expectations for delegates." | Paste `pages.guidelines.body`. Suggested summary: "What we ask of every delegate, so the Summit is welcoming for everyone." |
| `privacy` | "Payment is handled by Easebuzz… or by district bank transfer" (after the Easebuzz migration); visible to "administrators whose role requires it"; "not a certified legal opinion". | Paste `pages.privacy.body`. Same facts in plain language; "members of the organising team who need it to do their work"; "event notice and not legal advice". |
| `terms` | Price "recorded on the server at the moment your registration is created"; place confirmed after "authorised manual review"; venue and programme can change "until they are published"; "subject to the approved venue". | Paste `pages.terms.body`. Price is "the slab that applies when your registration is created"; confirmation by the provider or "for bank transfers, by our team"; venue "subject to the final venue". |
| `refunds` | Reviewed by "an authorised finance administrator"; "authorised administrator records a manual settlement"; no fixed percentage or cutoff published. | Paste `pages.refunds.body`. Finance team reviews every request; Easebuzz refunds go back through Easebuzz; bank transfers settled by finance with a written reason; no fixed percentage or cutoff announced yet. |
| `accessibility` | Venue accessibility "published only after the venue is approved"; committee "will respond with what the confirmed venue can support". | Paste `pages.accessibility.body`. Information "shared once the venue is confirmed and we have checked the details with them". |

---

## 4. `registration_slabs` (wording only)

Identify by `name` (ids `10000000-0000-4000-8000-00000000000{1-4}`). Update `description` and `benefits`. Leave `price_paise`, `starts_at`, `ends_at`, `status` and limits alone.

| Identifying field (`name`) | Old gist | Suggested new copy |
| --- | --- | --- |
| Early Bird | "Provisional early registration. An administrator can revise future slabs…" | Description: The first registration window for The SOVEREIGN Summit, and the first to open. |
| Slab 1 | "Provisional registration slab." | Description: The second registration window, following Early Bird. |
| Slab 2 | "Provisional registration slab." | Description: The third registration window, following Slab 1. |
| Final | "Provisional final registration slab." | Description: The last registration window before the Summit. |
| All four slabs | Benefit "Residential delegate package as finally published". | Benefit: "Residential delegate package, with details to follow" (keep "Conference registration"). |

---

## Out of scope for this note

- Page strings that live in code (layout banners, register page, home page, sponsors hero, payment step sentence) are updated in code and need no admin edit.
- `event_settings` values (for example `payment_review_note`) were not part of this pass.
- Venue, speaker, and sponsor pages still contain some "approved/unpublished" wording in code. They were not in this task and should be reviewed separately.
