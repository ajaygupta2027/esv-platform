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
