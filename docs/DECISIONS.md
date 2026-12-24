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

