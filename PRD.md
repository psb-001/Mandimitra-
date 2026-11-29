# PRD — Mandi Mitra

**Tagline:** Right mandi. Right price. In your language.
**Problem statement:** Nerds Room Hackathon PS 04 — Farmers • Markets & Fair Income (MandiLens)
**Team:** Unknown God · Prathamesh Bhujbal

---

## 1. Problem
- Small farmers sell at the nearest mandi or to a middleman because they can't compare markets.
- A higher headline price can mean **less money in hand** after transport, commission and labour.
- Selling alone = no bargaining power, a costly truck per farmer, no record of payments.
- Existing tools (eNAM, Farmitra, KhetiTools, Mandi Mitra Play Store app) are text-heavy price lists or calculators. None combine **voice in Marathi + collective selling + an FPO tool**.
- ~86% of Indian farmers are small & marginal (Agriculture Census 2015-16).

## 2. Users
| Persona | Need |
|---|---|
| **Ramesh – small farmer** (Nashik, onion, 20 qtl, prefers Marathi, low literacy) | "Where do I sell and how much will I actually get?" |
| **FPO manager** (Nashik Kisan FPO, ~50 members) | Pool members' produce, find buyer, arrange truck, track who is paid |

## 3. Goals & success metrics
- Farmer gets a ranked money-in-hand answer in **< 30 seconds** (voice or form).
- Demo shows one full loop: ask → join lot → FPO assigns truck → mark paid → farmer sees update live.
- Impact metrics (from PS): extra ₹/qtl vs nearest mandi, lots matched, time from sale to payment, unsold produce reduced.

## 4. Scope — MVP (3-hour build)
### Farmer (mobile PWA) — wireframes M0–M9
| ID | Feature | Acceptance criteria |
|---|---|---|
| F1 | Language select | EN / हिंदी / मराठी, persisted, switches all UI text |
| F2 | Register / Login | Phone + password, role Farmer/FPO, village, location consent; role routes to correct app |
| F3 | My Produce | Add crop, qty (qtl), grade, ready date; list on Home |
| F4 | Best Mandi ranking | Top mandis sorted by money in hand; shows price, costs, ≈ km, total ₹, source + date, disclaimer |
| F5 | Map | Leaflet map with user + numbered mandi pins, best highlighted |
| F6 | Voice agent ⭐ | Tap mic → ElevenLabs agent in chosen language → calls `/best-mandi` → speaks answer; results also on screen |
| F7 | Nearby lots + Join | List open lots by crop & distance; join with own qty; privacy note |
| F8 | My Lot | Fill bar, status (Joined → Buyer → Truck → Paid), truck number, driver, **Call driver** (`tel:`), payment status |
| F9 | Profile | Language, location toggle, my FPO, logout |

### FPO (desktop web) — wireframes D0–D5
| ID | Feature | Acceptance criteria |
|---|---|---|
| P1 | FPO login | Same auth, role = fpo |
| P2 | Overview | KPIs: farmers, open lots, quantity, pending payments; live lots table |
| P3 | Create lot | Crop, target qty, grade, close date, target mandi, pickup point on map |
| P4 | Lot detail | Members table (first name · village, qty, amount), buyer offer (name, ₹/qtl), truck card |
| P5 | Assign truck | Truck no., driver name, phone, pickup time → farmers see it instantly |
| P6 | Payments | Pending/Paid tabs; mark paid with method (UPI/Bank/Cash) + reference; farmer sees ✓ live |
| P7 | Farmers | Member list with crops & language; phone/location hidden |

## 5. Out of scope → Future scope
- Live GPS truck tracking (driver location sharing)
- Real UPI payments / escrow (needs gateway + KYC)
- My Money ledger (earnings, expenses, profit per season)
- OTP login, SMS / keypad-phone channel
- Road-distance routing, price-trend "when to sell" forecasts
- Buyer & transporter accounts, more crops/states/languages, native app

## 6. Data model (Convex)
| Table | Key fields | Indexes |
|---|---|---|
| `users` | name, phone, role(farmer/fpo), village, lat, lng, lang, locationConsent, fpoId? | by_phone |
| `fpos` | name, district, managerId | — |
| `mandis` | name, district, lat, lng, commissionPct, labourPerQtl | by_district |
| `prices` | mandiId, crop, minPrice, maxPrice, modalPrice, date, source | by_crop_date |
| `produce` | farmerId, crop, qty, grade, readyDate, status | by_farmer |
| `lots` | fpoId, crop, targetQty, filledQty, grade, closesOn, targetMandiId, pickupLat/Lng, status, buyerName?, buyerPrice? | by_crop_status, by_fpo |
| `lotMembers` | lotId, farmerId, produceId, qty | by_lot, by_farmer |
| `trucks` | lotId, number, driverName, driverPhone, pickupAt | by_lot |
| `payments` | lotId, farmerId, amount, status(pending/paid/disputed), method, reference, paidAt | by_lot, by_farmer, by_status |

## 7. Core logic
```
net/qtl  = modalPrice − (distanceKm × transportRatePerKmPerQtl) − modalPrice×commissionPct − labourPerQtl
total    = net/qtl × qty
lot bonus: shared truck → transport cost divided by lot fill ratio (shown as "≈ +₹X/qtl")
```
Defaults (declared, editable in seed): transport ₹2.5/km/qtl, labour ₹15/qtl, commission per mandi.

## 8. APIs
- Convex queries: `mandis.rank({crop, qty, lat, lng})`, `lots.nearby`, `lots.byFpo`, `lots.detail`, `payments.byStatus`, `produce.mine`
- Convex mutations: `produce.add`, `lots.create`, `lots.join`, `lots.setBuyer`, `trucks.assign`, `payments.markPaid`, `payments.dispute`
- HTTP action: `POST /best-mandi` → `{ top: [{mandi, km, pricePerQtl, costsPerQtl, total}], source, date }`

## 9. Responsible design
- No guaranteed prices; source + date on every number.
- Exact location never shared; lot members see first name + village.
- Minimal PII (no Aadhaar/bank); location & mic only with consent.
- Payments recorded only; "Not received?" dispute button for trust.

## 10. Business model
Free for farmers. FPO / cooperative SaaS subscription (per member / month) for dashboard, lots, trucks and payment records.

## 11. Risks & mitigations
| Risk | Mitigation |
|---|---|
| ElevenLabs Marathi unsupported / flaky on stage | Hindi voice fallback; typed form always works |
| data.gov.in API slow | Pre-seeded JSON; live fetch optional |
| Wi-Fi at venue | Hotspot; recorded backup video of demo |
| Scope creep | Anything not in §4 goes to §5 |
