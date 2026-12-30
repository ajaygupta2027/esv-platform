## ADR-006: Phase 1 me HQ alert direct sendMail se
Outbox worker Phase 5 me aayega; tab tak apply/contact actions emit() ke saath direct
sendMail karte hain (config na ho to warn-log). Worker aane par direct calls hatengi.
## ADR-007: Docs upload optional jab tak R2 keys nahi
Storage configure na ho to application docs ke bina save hoti hai (docsPending flag);
review ke time documents mangwaye jate hain. Form kabhi block nahi hota.

## ADR-008: Admin mutations redirect-pattern use karte hain
Server actions revalidatePath + redirect(?ok/?error) karte hain — client state minimal, retry-safe. Client forms (course/accreditation) useActionState se inline errors rakhte hain.

## ADR-009: Courses/accreditations delete nahi hote
Enrollments aur cert snapshots ki integrity ke liye soft-disable (active/showOnCert) only.

## ADR-010: Suspend = status SUSPENDED + wallet.isFrozen
Issuance policy (Phase 4) dono checks karti hai; UI alag se kabhi trust nahi karta.

## ADR-011: Webhook source-of-truth + poll self-heal
Credits execute only inside settlePaymentCredit() behind an idempotent CREATED -> CAPTURED gate. Webhooks are primary; clients poll after checkout and settleByFetch() reconciles from Razorpay after 20s if a webhook is delayed.

## ADR-012: Temporary receipt mail (ADR-006); GST tax invoices in Phase 6

## ADR-013: Recharge limits ₹500-₹2,00,000 per transaction; frozen wallets block recharge

## ADR-014: Synchronous PDF + compensation, reconciliation Phase 6
Issuance runs TX1 (debit + certificate row with pdfKey null), renders and uploads outside the transaction, then sets pdfKey. On render/upload failure, a compensation transaction records a REVERSAL, removes the certificate row, and resets the enrollment.

## ADR-015: PriceConfig append-only rows (active = latest effectiveFrom <= now)

## ADR-016: Two R2 buckets
esv-private for KYB documents; esv-public for certificates and accreditation logos.

## ADR-017: Outbox = DB source-of-truth + BullMQ transport + sweep
emit() row likhta hai aur enqueue karta hai; enqueue fail ho to 30s sweep stale rows
uthata hai. Handlers idempotent (processedAt guard). Retry: BullMQ 3 attempts + row attempts counter.
## ADR-018: Affiliation cert = franchise.approved subscriber (worker me), approve action se decoupled
## ADR-019: Student login = phone+OTP (Fast2SMS); dev me OTP console-log, prod me key mandatory
## ADR-020: OTP rules — 5 min TTL, 60s resend cooldown, 5 verify attempts, Redis storage

## ADR-021: Temp password email synchronous rahega (outbox me credentials store nahi karte)
## ADR-022: Notification templates DB-driven; WhatsApp providerTemplateId admin console me map hota hai
## ADR-023: Per-channel failure doosre channels ko nahi rokta; FAILED logs console se resend hote hain

## ADR-024: pino skip — Sentry + /api/health + structured console logs kaafi (volume abhi kam)
## ADR-025: Crons BullMQ job-scheduler se (15-min reconcile), system cron sirf backups ke liye
## ADR-026: Backups aws-cli + R2 endpoint se (egress free), drill weekly automated