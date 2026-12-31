# EduSkillVision — Production Readiness & Growth Roadmap (v2.0)

Ye document aapka **single source of truth** banega Phase 6 ke baad ke kaam ke liye. Repo ke `docs/GROWTH_ROADMAP.md` me commit karo. Har phase ke baad `docs/PROGRESS.md` update + git tag `growth-Gx`.

---

## Part A: Current State Snapshot (kya ban chuka hai)

| Area | Status | Notes |
|---|---|---|
| Public site (home, courses, apply, verify, contact) | ✅ Production-ready | SEO, rate-limit, honeypot |
| Admin core (applications, franchises, courses, accreditations, pricing, audit) | ✅ Production-ready | Manual credit added |
| Partner core (wallet, Razorpay, enrollments, certificates, CSV) | ✅ Production-ready | 2FA, password change |
| Student panel (OTP login, my certs) | ✅ Production-ready | Email OTP, no DLT |
| Notifications (Email/WhatsApp/In-app, templates) | ✅ Production-ready | Config-driven |
| Ops (backups, reconcile, Sentry, health) | ✅ Production-ready | KVM-1 tuned |
| Security (2FA, forgot password, admin reset) | ✅ Production-ready | TOTP strict window:0 |
| Offline payments (admin manual credit) | ✅ Production-ready | UPI/CASH/NEFT/IMPS |

**Ab jo baaki hai wo "real franchise business" ke liye zaroori features hain.**

---

## Part B: Real Franchise Provider Business — Complete Feature Map

### 🏢 Admin Portal (HQ Operations) — 28 features

| # | Feature | Priority | Effort |
|---|---|---|---|
| A1 | **KPI Dashboard** — total franchises, active students, certs issued (30d/90d), revenue, wallet float, pending applications | P0 | S |
| A2 | **Franchise Detail Editor** — institute name, address, city, state, owner name/email/phone edit; ownership transfer | P0 | S |
| A3 | **Franchise User Management** — add/remove sub-users under a franchise, reset their passwords | P0 | S |
| A4 | **Centre Code Migration** — code change with redirect log (rare but needed) | P1 | XS |
| A5 | **Application Document Review** — inline PDF/image viewer, approve-with-notes, request-more-docs | P0 | M |
| A6 | **Bulk Certificate Revoke** — multi-select + reason + audit | P1 | S |
| A7 | **Certificate Reissue** — correction flow (old revoke + new issue, "reissued" stamp on verify page) | P1 | M |
| A8 | **Renewal Management** — pending renewals list, bulk approve, lapsed centres report | P0 | M |
| A9 | **Renewal Pricing Config** — separate from per-cert price, with grace period days | P0 | S |
| A10 | **Broadcast Notices** — custom message to all/segmented partners (email+WA+in-app) | P1 | S |
| A11 | **Support Tickets** — partner → admin thread, priority, SLA timer | P1 | M |
| A12 | **Sub-Admin Management** — create ADMIN role users, scope permissions | P1 | M |
| A13 | **Reports: Revenue** — monthly recharge vs consumption, per-franchise P&L view | P1 | M |
| A14 | **Reports: Growth** — new franchises, students, certs MoM chart | P1 | S |
| A15 | **Reports: Top Courses** — category-wise breakdown, export CSV | P2 | S |
| A16 | **Compliance Vault** — store HQ's own ISO/MSME/NGO certs, auto-expiry alerts | P2 | S |
| A17 | **Centre Directory Publish Toggle** — approve which franchises show on public directory | P2 | XS |
| A18 | **GST Invoice Generation** — per recharge, downloadable PDF | P2 | M |
| A19 | **Data Export** — franchises/students/certs CSV for accounting | P2 | S |
| A20 | **Login as Franchise** (impersonate for support) | P2 | M |
| A21 | **Webhook Logs Viewer** — Razorpay delivery debug | P2 | XS |
| A22 | **Worker Health Dashboard** — outbox lag, cron last-run, queue depth | P2 | S |
| A23 | **Maintenance Mode Toggle** — block partner actions during ops | P3 | XS |
| A24 | **API Keys for Franchise** (future: allow franchise to integrate) | P3 | M |
| A25 | **Multi-language Templates** (Hindi/English) | P3 | M |
| A26 | **WhatsApp Template Manager** — approve/reject template changes from UI | P2 | S |
| A27 | **Auto-suspend Rules** — e.g., wallet < ₹200 for 30 days → auto-flag | P3 | M |
| A28 | **Annual Compliance Report** — auto-generate PDF for management | P3 | M |

### 🤝 Franchise/Partner Portal — 22 features

| # | Feature | Priority | Effort |
|---|---|---|---|
| F1 | **Dashboard KPIs** — wallet, certs issued (30d), students, pending renewals | P0 | S |
| F2 | **Payment Intimation Queue (G2)** — submit UTR/screenshot → admin approves → auto credit | P0 | S |
| F3 | **Student Edit (G3)** — add email/phone, merge duplicates guard | P0 | S |
| F4 | **Bulk Certificate Issuance** — multi-select pending enrollments → queue → progress UI | P0 | M |
| F5 | **Certificate Reissue Request** — raise correction request to admin (with reason) | P1 | S |
| F6 | **Renewal Status Card** — days remaining, pay-now button, history | P0 | S |
| F7 | **Renewal Payment Flow** — online (Razorpay) + offline intimation, auto-validity extend on approval | P0 | M |
| F8 | **Centre Profile Page** (public) — logo, courses offered, contact, ESV badge | P1 | M |
| F9 | **Student Search** — by name/phone, quick certificate re-download | P1 | S |
| F10 | **Marksheet/ID Card Generation** (template v2) | P2 | M |
| F11 | **Course-wise Certificate Count** — analytics for franchise owner | P1 | S |
| F12 | **Download All Certificates** (ZIP) | P2 | S |
| F13 | **Staff Accounts** — franchise can create "operator" sub-users (read-only or limited) | P2 | M |
| F14 | **Low Balance Alert Threshold** — custom per franchise | P1 | XS |
| F15 | **WhatsApp Share Certificate** — one-click share to student | P1 | XS |
| F16 | **Enrollment Edit** — correction before certificate issue | P1 | S |
| F17 | **Support Ticket Creation** — with attachment (screenshot) | P1 | M |
| F18 | **Notice Board** — read HQ broadcasts, mark as read | P1 | XS |
| F19 | **Affiliation Certificate Re-download** — always accessible | P0 | XS |
| F20 | **Wallet Statement Export** (CSV/PDF) | P2 | S |
| F21 | **Franchise Public Profile Preview** — see how their directory page looks | P2 | XS |
| F22 | **Training Resources** — HQ uploads SOP videos/docs for partners | P3 | M |

### 🎓 Student Portal — 10 features

| # | Feature | Priority | Effort |
|---|---|---|---|
| S1 | **Profile Edit** — add/update email (required for OTP login) | P0 | S |
| S2 | **Share Certificate to WhatsApp** — pre-filled message with verify link | P0 | XS |
| S3 | **Download All Certificates** (ZIP) | P1 | S |
| S4 | **Certificate Validity Info** — show if cert is active/revoked/reissued | P1 | XS |
| S5 | **ID Card** (if franchise enables) | P2 | M |
| S6 | **Marksheet Download** | P2 | M |
| S7 | **Course Completion Letter** (separate from certificate) | P3 | S |
| S8 | **Alumni Network Opt-in** | P3 | XS |
| S9 | **Job Board** (HQ posts openings, students apply) | P3 | M |
| S10 | **Feedback/Rating** for centre | P3 | S |

---

## Part C: Franchise Renewal System — Deep Design

### Business Rules (LOCKED)

1. **Default validity:** 1 year from approval date. Configurable via `AppSetting` key `AFFILIATION_VALIDITY_DAYS` (default 365).
2. **Renewal price:** Separate from per-cert price. Key `RENEWAL_PRICE` in `PriceConfig` (append-only, same pattern).
3. **Reminder schedule:** 90, 60, 30, 7 days before expiry → Email + WhatsApp + In-app.
4. **Grace period:** `GRACE_PERIOD_DAYS` (default 15). During grace:
   - Certificate generation **blocked** (wallet frozen-like state but different flag: `renewalPending`)
   - Existing certificates **still valid** (immutable rule)
   - Partner can still recharge wallet (so they're ready)
5. **Lapsed state:** After grace, status → `LAPSED`. To reactivate: pay renewal + admin approve.
6. **Renewal payment flow:**
   - Partner clicks "Renew Now" → creates `RenewalInvoice` (PENDING)
   - Pays via Razorpay OR submits UTR (offline intimation)
   - Admin approves → validity extended + `RenewalInvoice` → PAID + new affiliation cert PDF re-generated with new validity dates
7. **Auto-renewal opt-in:** Partner can enable auto-debit from wallet (if balance sufficient on expiry date).
8. **Historical validity:** Old affiliation cert PDFs retain original dates; new one shows extended validity.

### Schema Additions

```prisma
model RenewalInvoice {
  id              String   @id @default(cuid())
  franchiseId     String
  franchise       Franchise @relation(fields: [franchiseId], references: [id])
  amountPaise     Int
  status          String   // PENDING | PAID | EXPIRED | CANCELLED
  paymentId       String?  @unique // Razorpay or UTR
  paymentMethod   String?  // RAZORPAY | UPI | NEFT | CASH
  validFrom       DateTime
  validUntil      DateTime
  approvedBy      String?
  approvedAt      DateTime?
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([franchiseId, status])
}

// Franchise model me add:
// renewalDueAt    DateTime?   // next renewal date
// renewalStatus   String      // CURRENT | DUE | GRACE | LAPSED
```

### Cron Jobs (existing reconcile.ts me add)

- **Daily 09:00:** Scan franchises where `renewalDueAt - today ∈ {90, 60, 30, 7}` days → emit `renewal.reminder` event → notification worker sends reminders.
- **Daily 00:00:** Move `DUE` → `GRACE` if `renewalDueAt < today`; move `GRACE` → `LAPSED` if `today > renewalDueAt + graceDays`.

---

## Part D: Phased Execution Plan

### Phase G1 — Foundation for Growth (1 week)
**Goal:** Admin franchise editor + payment intimation + student edit
- A2: Franchise detail editor (name, address, owner, contact)
- A3: Franchise user management (add/remove sub-users)
- F2: Payment intimation queue (partner submits UTR → admin approves → auto credit)
- F3: Student edit (add email/phone, validation)
- A1: KPI dashboard (basic counts)

**Exit:** Admin can edit any franchise detail; partner can submit UTR; student email editable.

### Phase G2 — Renewal Core (1.5 weeks)
**Goal:** Full renewal lifecycle
- Schema: `RenelInvoice`, franchise `renewalDueAt/renewalStatus`
- Renewal pricing config (admin)
- Partner: renewal status card + pay-now (online + offline)
- Admin: renewal approval flow
- Cron: daily expiry scanner + status transitions
- Notification templates: `renewal.reminder` (90/60/30/7 days), `renewal.paid`, `renewal.lapsed`

**Exit:** Franchise can renew, admin approves, validity extends, reminders flow.

### Phase G3 — Certificate Operations (1 week)
- F4: Bulk certificate issuance (multi-select + queue progress)
- A7: Certificate reissue (correction flow)
- F5: Partner reissue request
- A6: Bulk revoke

**Exit:** High-volume certificate ops smooth.

### Phase G4 — Partner Growth Tools (1 week)
- F8: Centre public profile page (with directory toggle A17)
- F9: Student search
- F11: Course-wise analytics
- F14: Low balance threshold
- F15: WhatsApp share certificate
- F16: Enrollment edit

**Exit:** Partner has marketing + operational tools.

### Phase G5 — Admin Intelligence (1 week)
- A10: Broadcast notices
- A11: Support tickets
- A13-A15: Reports (revenue, growth, courses)
- A19: Data export CSV
- A22: Worker health dashboard

**Exit:** HQ has full operational visibility.

### Phase G6 — Student Experience (4 days)
- S1: Profile edit (email add)
- S2: WhatsApp share
- S3: Download all (ZIP)
- S4: Validity info on verify page
- Public: `/directory` page with approved centres

**Exit:** Student self-service complete.

### Phase G7 — Advanced (2 weeks, as needed)
- A12: Sub-admin management
- A18: GST invoices
- A20: Login as franchise (impersonation)
- F10: ID card / marksheet templates
- F13: Staff accounts for franchise
- A26: WhatsApp template manager UI

---

## Part E: Immediate Next Steps (recommended order)

**Start with G1** — ye sabse zyada impact deta hai:

1. **Day 1-2:** Admin franchise editor (A2 + A3) — client ki immediate need
2. **Day 3-4:** Payment intimation queue (F2) — offline payment workflow complete
3. **Day 5:** Student edit (F3) + KPI dashboard (A1)

**Parallel track:** Client se ye confirm karo:
- [ ] Franchise renewal validity kitne din ki rakhein? (default 365)
- [ ] Renewal price kya hoga? (per-cert se alag?)
- [ ] Grace period kitne din? (default 15)
- [ ] Centre directory public karna hai ya nahi?
- [ ] GST invoice chahiye abhi ya baad me?

---

## Part F: Document Maintenance Rules

1. **Har phase complete hone par:**
   - `docs/PROGRESS.md` me row add
   - `docs/DECISIONS.md` me ADR add (agar koi naya design decision liya)
   - Git tag: `growth-G1`, `growth-G2`, etc.
2. **New chat resume:** Ye file paste karo + bolo "Continue from growth-Gx"
3. **Client changes:** `docs/CLIENT_DECISIONS.md` me likho (taaki baad me yaad rahe kyun ye decision liya)

---

## Decision Required From You

**Bolo kahan se start karein:**

- **Option A:** `G1 start` — main franchise editor + payment intimation + student edit ka code dunga (5 din ka kaam)
- **Option B:** `G2 start` — seedha renewal system (agar client ne urgency batayi hai)
- **Option C:** Pehle client se upar wale 5 confirmations lo, phir decide karo

Mera recommendation: **Option A** — G1 ke features sabse zyada "daily use" me aayenge aur client ko turant value dikhegi. Renewal (G2) uske baad smooth chalega kyunki G1 me franchise editor already ban chuka hoga.