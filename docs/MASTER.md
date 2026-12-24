# EduSkillVision Platform — Master Developer Document (v1.0)

Vikram Sir, ye ek hi document pura project samjhane ke liye kaafi hai. Phase 0 me ye repo me `docs/MASTER.md` ke roop me commit hoga, aur har phase ke baad iska version bump hoga (v1.1, v1.2…) + "Changes" row add hogi. Iske alawa aapka Docker/Postgres isolation issue bhi section 15 me fully solve kiya hai.

---

## 0. Is document ko use kaise karna hai

- **Full understanding:** ek baar top-to-bottom padho (~15 min).
- **Daily kaam:** `docs/PROGRESS.md` (kya bana hai) + `docs/03_WORKFLOW.md` (rules).
- **New chat resume:** neeche wala block paste karo, kuch aur explain karne ki zaroorat nahi:

```text
Read docs/MASTER.md, docs/PROGRESS.md and docs/03_WORKFLOW.md from the repo.
Continue from the last git tag (phase-N). Follow the hard rules in MASTER.md §5.
```

---

## 1. Project ek paragraph me

EduSkillVision (ESV) ek **franchise-driven certification platform** hai: HQ institutes (computer academy, coaching, beauty & salon, baking, plumbing, tailoring, electrician etc.) ko affiliate karta hai → approve hone par franchise ko **Affiliation Certificate** + portal milta hai → franchise **wallet recharge** karta hai (Razorpay) → wallet balance se **student certificates** generate karta hai (per-cert price, abhi ₹200, admin-configurable) → har certificate **publicly verify** hota hai (serial/QR) → certificate par ISO/MSME/NGO jaisi **accreditations dynamic registry** se aati hain (nayi registration add ho to sirf nayi certs me dikhe).

---

## 2. Business Rules (LOCKED — inko bina client approval nahi badalna)

1. Franchise approve hote hi: franchise code (`FR-2026-0001`), wallet (₹0), user invite, affiliation certificate — ek atomic step me.
2. Wallet **ledger-only**: balance kabhi direct update nahi; har movement `WalletTransaction` (CREDIT/DEBIT/REVERSAL).
3. Certificate deduction = **issuance moment ka active price**. Price change future-dated (`effectiveFrom`, default +7 din) + sab partners ko Email/WhatsApp/in-app notice.
4. Certificates **immutable**: student/course/badges/signer snapshots + `templateVersion` stored. Purana cert kabhi nahi badlega.
5. Accreditations admin-managed registry se: toggle/order/logo/cert-no. Issue date par jo active the wahi us cert ke snapshot me.
6. Har certificate public verify: `/verify/[code]` → ACTIVE/REVOKED + details + PDF.
7. Revocation sirf admin, reason mandatory, audit log.
8. Student accounts franchise banata hai (enrollment par); student login = mobile OTP.
9. Admin actions sab audit-log hote hain; admin login par TOTP 2FA.
10. Payments sirf webhook-verified (`payment.captured`, signature check, replay-safe).

---

## 3. Roles & Panels

| Panel | Prefix | Users | Core screens |
|---|---|---|---|
| Public | `/` | visitors | Home (+verify widget), About+Team, Courses, Accreditations, Franchise Apply + status track, Contact, `/verify/[code]` |
| Admin | `/admin` | SUPER_ADMIN, ADMIN | Applications queue, Franchises, Courses, Accreditation registry, Price config+history, Wallets, Certificates+revoke, Reports, Broadcast, Audit |
| Partner | `/partner` | FRANCHISE | Dashboard, Affiliation cert, Wallet+recharge+ledger, Enrollments (single/CSV), Certificate generation, Notices, Support |
| Student | `/student` | STUDENT | My certificates, download, share/verify link, profile |

---

## 4. Tech Stack

Next.js 16 (App Router, RSC, Server Actions) · TypeScript strict · Tailwind 4 + shadcn/ui · PostgreSQL 16 + Prisma · Redis 7 + BullMQ · Cloudflare R2 · Razorpay (adapter ke peeche) · @react-pdf/renderer (versioned templates) · Auth.js v5 (+TOTP admin, OTP student) · Resend (email) · Fast2SMS WhatsApp Business API · Zod contracts · Sentry + Better Stack · Docker Compose on Hostinger VPS + GitHub Actions + Cloudflare CDN/WAF.

---

## 5. Architecture: 6 Change-Safety Rules (sabse important)

1. **Module boundaries:** `src/modules/{auth,franchise,wallet,payment,certificate,notification,accreditation,student,settings}` — har module apne `actions/service/schemas/events/components` rakhta hai. Cross-module import **forbidden**; communication sirf **domain events** (outbox) se. Naya feature = naya subscriber.
2. **Infra adapters:** `src/lib/infra/{db,storage,mail,whatsapp,payment,queue}` interfaces ke peeche. R2→S3, Resend→Brevo, Razorpay→Cashfree, VPS-PG→Neon = adapter swap, core untouched.
3. **Config-driven:** price, badges, serial formats, notification templates, verify-page fields — sab DB me admin-editable. Nayi registration = nayi row, deploy nahi.
4. **Snapshots + template versioning** (rule 4 & 5 section 2).
5. **Ledger-first wallet** + optimistic locking (`Wallet.version`).
6. **Docs as memory:** MASTER/PROGRESS/WORKFLOW/DECISIONS/OPS/CLIENT_DATA — har phase par update + git tag.

---

## 6. Repo Map

```
esv-platform/
├── docs/            MASTER.md, 00_HANDOFF.md, 01_ARCHITECTURE.md, 02_CLIENT_DATA.md,
│                    03_WORKFLOW.md, PROGRESS.md, DECISIONS.md, OPS.md
├── prisma/schema.prisma, seed.ts
├── docker-compose.yml (local dev), docker-compose.prod.yml, Dockerfile
├── .github/workflows/deploy.yml
└── src/
    ├── app/ (public) (auth) admin/ partner/ student/ api/webhooks/razorpay/
    ├── modules/…        # §5 rule 1
    ├── lib/infra/…      # §5 rule 2
    ├── contracts/       # shared Zod
    ├── components/ui layout/
    └── workers/         # pdf, notify, backup-report processors
```

---

## 7. Data Model & Invariants

| Model | Purpose | Key fields |
|---|---|---|
| User | sab logins | role, email/phone, passwordHash, totpSecret, franchiseId?, studentId? |
| Franchise | affiliated centre | code, instituteName, status, walletId, affiliationCertId, docs(R2 keys) |
| Wallet | balance | balancePaise, version |
| WalletTransaction | ledger | type, amountPaise, balanceAfterPaise, refType, refId |
| Payment | gateway orders | orderId, paymentId(unique), status, webhookRaw |
| Course | catalog | slug, title, category, durationMonths, active |
| Enrollment | student-course-franchise link | studentName, fatherName, courseSnapshot input, franchiseCode |
| Certificate | issued cert | serial, enrollmentNo, snapshots(student/course/badges/signer), templateVersion, pdfKey, verifyCode, status |
| Accreditation | registration registry | key, name, logoKey, certNo, order, showOnCert, validFrom/To |
| PriceConfig / PriceHistory | pricing + audit | valuePaise, effectiveFrom / old-new, noticeSent |
| NotificationTemplate / OutboxEvent / NotificationLog | messaging | channel, eventKey, providerTemplateId / payload / status, attempts |
| AuditLog | HQ audit trail | actor, action, entity, meta |

**Invariants:** ledger-only wallet · snapshots immutable · `paymentId`/`orderId` unique = webhook replay safe · `serial`, `enrollmentNo`, `verifyCode` unique · price = active-at-issuance · badge grid dynamic count handle karta hai · har money/cert action audit-log.

---

## 8. Core Workflows

**8.1 Franchise onboarding:** public form (+KYB docs → R2 private) → `SUBMITTED` → admin review → `APPROVED` → atomic: Franchise+code+wallet+invite+affiliation PDF → welcome Email+WhatsApp → applicant `/apply/status` se track karta hai.

**8.2 Wallet recharge:** partner ₹ amount choose → Razorpay order → checkout → webhook signature verify → `paymentId` dup check → CREDIT entry → receipt email → ledger UI update.

**8.3 Certificate issuance:** enrollment select → price lock → balance check → **ek DB transaction:** DEBIT entry + Certificate row(snapshot) → queue job: PDF render (@react-pdf, template version) → R2 upload → QR(verify URL) embed → status update → `certificate.issued` event → student account provision + notifications. PDF fail → **REVERSAL entry** auto + alert.

**8.4 Public verify:** `/verify/[code]` (rate-limited) → snapshot se render → ACTIVE green / REVOKED red+reason → PDF download.

**8.5 Price change:** admin new value + effectiveFrom → PriceHistory → broadcast (Email + WhatsApp template + in-app banner) → `noticeSent=true`.

**8.6 Revocation:** admin → reason → status REVOKED + audit → verify page instant update.

**8.7 Notification pipeline:** action → `OutboxEvent` row (same transaction) → worker → channel adapter (Resend / Fast2SMS / in-app) → retry with backoff → `NotificationLog`. WhatsApp fail → email fallback.

---

## 9. Auth & Security Checklist

Auth.js v5 sessions; middleware prefix-guard **plus** har server action me RBAC policy check (client-side guard sirf UX hai). Admin: TOTP 2FA. Student: mobile OTP (rate-limited, 5 tries/10 min). Razorpay webhook signature verify. Verify page + apply form rate-limited. R2: cert PDFs public-read path, KYB docs private. Secrets env-only, rotate yearly. Audit log on every admin mutation.

---

## 10–12. Payments · Notifications · Certificate Rules

- **Payments:** Razorpay primary (UPI/cards/NB/wallets, T+2 settlement, MSME+Pvt Ltd KYC easy). Credit sirf `payment.captured` par. Adapter interface = future Cashfree/PhonePe plug-in.
- **Notifications:** Email = Resend + SPF/DKIM/DMARC on eduskillvision.com. WhatsApp = Fast2SMS **WhatsApp Business API** — Meta-approved templates, IDs DB me (`providerTemplateId`), code me hardcode nahi. **DLT registration ki zaroorat nahi** (DLT sirf Indian SMS traffic par; WhatsApp BA templates Meta approve karta hai).
- **Certificates:** serial formats config-driven (`ESV/2026/####`, `ESV/ENR/####`, `ESV/FR/2026/####`). Template v1 = aapke shared samples. Signatures snapshot (Centre Co-ordinator + CEO Ajay Kumar Gupta). Badge row dynamic wrap.

---

## 13. Hosting & Deploy

Hostinger KVM 2 VPS (2 vCPU/8 GB/100 NVMe) — launch ke liye sufficient. Services: app(Node), postgres, redis, caddy — **prod me postgres/redis host par expose nahi**, sirf internal network. Cloudflare front: DNS+CDN+WAF. Deploy: GitHub Actions → SSH → `docker compose pull && up -d app` (zero-downtime). Scale path: KVM 4 → managed PG (Neon/Supabase) — adapter ki wajah se 1-hour migration, rewrite nahi.

---

## 14. Backup & Restore

| Asset | Primary | Backup |
|---|---|---|
| Postgres | VPS | nightly `pg_dump -Fc` → gzip → **R2** (versioning, 35-day lifecycle, monthly yearly) |
| PDFs/logos/KYB | **R2 (day 1)** | R2 versioning |
| Code/infra | GitHub | source of truth |
| Secrets | VPS .env | encrypted offline copy |

Weekly automated **restore drill** staging container me + quarterly manual drill (`docs/OPS.md`). VPS total loss → R2 + GitHub se <1 hr me rebuild.

---

## 15. Local Dev Setup — Docker/Postgres Isolation (aapka existing-container issue)

Aapke machine par dusre project ka Postgres container already hai (probably port 5432). Collision 4 cheezon se hoti hai: **compose project name, container_name, host port, volume name**. Charo isolate karte hain:

```yaml
# docker-compose.yml (LOCAL DEV only)
name: esv-platform          # compose project name unique → dusre project se zero overlap

services:
  postgres:
    image: postgres:16-alpine
    container_name: esv-postgres        # unique name
    restart: unless-stopped
    environment:
      POSTGRES_USER: esv
      POSTGRES_PASSWORD: esv_local_pass
      POSTGRES_DB: esv
    ports:
      - "5433:5432"          # 5432 occupied hai → hum 5433 use karenge
    volumes:
      - esv_pgdata:/var/lib/postgresql/data   # prefixed volume
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U esv -d esv"]
      interval: 5s
      timeout: 3s
      retries: 10

  redis:
    image: redis:7-alpine
    container_name: esv-redis
    restart: unless-stopped
    command: redis-server --appendonly yes
    ports:
      - "6380:6379"          # 6379 occupied ho to yahi safe default hai
    volumes:
      - esv_redisdata:/data

volumes:
  esv_pgdata:
  esv_redisdata:
```

```bash
# .env (project-local, kabhi global nahi)
DATABASE_URL="postgresql://esv:esv_local_pass@localhost:5433/esv?schema=public"
REDIS_URL="redis://localhost:6380"
```

```bash
# pehle dekho kya chal raha hai
docker compose ls
docker ps -a --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"

# port free hai confirm karo (5433/6380 occupied ho to 5434/6381 le lo)
ss -tlnp | grep -E '5433|6380'

# sirf ESV stack uthao — dusre project ko touch nahi karega
docker compose up -d postgres redis
docker compose ps

npx prisma migrate dev --name init
npx prisma db seed        # superadmin + accreditations + price config
```

**Edge cases & rules:**
- GUI (pgAdmin/DBeaver/TablePlus): host `localhost`, port **5433**, user `esv`, db `esv`.
- `docker compose down` sirf **isi folder/project** ko rokta hai; `down -v` sirf `esv_*` volumes delete karta hai — dusre project ka data safe. Phir bhi `-v` soch samajh kar.
- Compose v2 use karo (`docker compose`), purana `docker-compose` (v1) nahi.
- WSL par ho to commands WSL terminal me, ports Windows se bhi accessible hote hain.
- **Option B (lightweight):** agar RAM kam hai to existing Postgres container me alag database bana lo: `docker exec -it <old_pg_container> psql -U postgres -c "CREATE DATABASE esv;"` aur DATABASE_URL me wahi host:5432 + db=esv. Chalega, par default **Option A** hi rakho — alag container = alag version/upgrade/backup/maintenance, projects couple nahi hote.
- **Prod compose alag hai:** wahan postgres/redis ke `ports:` block bilkul nahi honge (sirf internal network), isliye local aur prod configs deliberately different hain — `docker-compose.prod.yml` me ye galti prevent ki jayegi.

---

## 16. Phase Roadmap & Exit Criteria

| Phase | Scope | Exit criteria |
|---|---|---|
| 0 Foundation (2–3 d) | Repo, docs commit (MASTER v1.0), compose files, CI/CD, VPS+Cloudflare+SSL, Prisma init+schema+seed, auth skeleton, brand tokens | Staging live, login works, tag `phase-0` |
| 1 Public site (4–5 d) | Home+verify widget, About/Team, Courses, Accreditations, Apply+status, Contact, SEO, genuine copy | Apply saves + HQ alert; tag `phase-1` |
| 2 Admin core (4–5 d) | RBAC, applications queue, franchises/courses CRUD, accreditation registry, price config+history, audit | Approve → code+wallet created |
| 3 Wallet+Payments (3–4 d) | Ledger, Razorpay checkout+webhook, receipts, wallet UI | Sandbox recharge → credit → receipt |
| 4 Cert engine+Student (6–8 d) | Template v1, enrollments+CSV, atomic issuance, PDF→R2, QR, real verify, affiliation cert, student OTP login | End-to-end issue→verify→download; reversal tested |
| 5 Notifications (3–4 d) | Outbox worker, Resend, Fast2SMS mapping, price broadcast, in-app bell | Delivery logs green |
| 6 Ops hardening (2–3 d) | Backup cron→R2 + restore drill, Sentry, uptime, rate limits, reports, reconciliation | Restore drill success |
| 7 Growth (ongoing) | Franchise public profiles, ID cards/marksheets, renewals/AMC, regional copy | — |

**Definition of Done (har phase):** tests green → staging deploy → `PROGRESS.md` update → `MASTER.md` version bump → git tag `phase-N`.

---

## 17. Brand & Content Rules ("AI-written" na lage)

Colors: navy `#0A2540/#12365F`, gold `#C9A227/#E4C465`, paper `#F7F5F0`. Fonts: Playfair Display (display/certs) + Manrope (UI). Tone: factual Indian business English — concrete numbers, real addresses, real registration numbers; koi generic hero fluff nahi. Homepage par **working verify box**, trust bar (ISO/MSME/IAF logos), founder message signed Ajay Gupta, team photos + diye gaye bios, centre gallery, plain-language FAQ.

---

## 18. Client Data Sheet (verify karke `02_CLIENT_DATA.md` me lock karenge)

Legal: EduSkillVision, unit of EduSkillVision Education Pvt. Ltd.; run under Maa Mahamaya Shivam Shivam Samaj Seva Samiti (spelling client se confirm). Address: Flat 04, Near Sai Mandir, Gandhinagar, Ambikapur, Surguja, Chhattisgarh 497001. Contacts: +91 8463065317, info@eduskillvision.com (sample certs me 91111 37575 bhi hai — active numbers confirm). Team: Ajay Gupta (Founder & CEO, 15+ yrs), Rahul Mishra (Head of Education, 12+ yrs), Neha Singh (Placement Head). Registrations: ISO 9001:2015, ISO 21001, MSME (Udyam no. pending from client), NGO affiliation, IAF (sample me visible). Price: ₹200/cert starting.

---

## 19. Decision Log (short ADRs)

Razorpay (India coverage+webhooks) · R2 over S3 (egress free, Cloudflare already front) · @react-pdf over Puppeteer (deterministic, light) · Auth.js v5 (roles+adapters) · Resend (DX+deliverability) · Fast2SMS WA BA (client choice, template-driven) · Docker Compose over Coolify (control+simple ops) · VPS Postgres start, managed later via adapter · Ledger wallet over balance-mutation (audit+reversals).

---

## 20. Glossary

**Outbox event** = DB row jo batata hai "ye hua, notify karo" · **Snapshot** = issue-time ka frozen data · **Template version** = cert design ka immutable revision · **effectiveFrom** = price/notice ka future start date · **DLT** = Indian SMS registry (WhatsApp BA par लागू नहीं) · **Ledger** = append-only money history · **Adapter** = swappable provider wrapper.

---

## Ab aage

Document ready hai. Phase 0 me main ye sab repo me commit kar dunga (MASTER.md v1.0 samet) aur sabse pehle **compose files + `.env.example` + Prisma schema + seed + auth skeleton + deploy workflow** generate karunga — upar wale 5433/6380 isolation ke saath.

Client-side pending inputs (Udyam number, ISO cert numbers, logo SVGs, active phone numbers, final cert format confirmation) parallel me collect karte rahenge — Phase 1 ke content ke liye chahiye.

**Bolo "Phase 0 start"** — main scaffold + code generate karna shuru karta hoon.