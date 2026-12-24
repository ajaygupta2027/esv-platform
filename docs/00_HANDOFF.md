# 00_HANDOFF.md — NEW CHAT START POINT
Project: EduSkillVision Franchise & Certificate Platform
Goal: HQ franchises ko affiliate karta hai → franchise wallet recharge karta hai →
      wallet se student certificates generate (per-cert price, admin-configurable) →
      har certificate public verify hota hai (QR/serial).
Stack: Next.js 16 App Router, TS, Prisma+PostgreSQL, Redis+BullMQ, Cloudflare R2,
       Razorpay, Resend (email), Fast2SMS (WhatsApp BA), Docker on Hostinger VPS.
Repo map: src/modules/* = business domains; src/lib/infra/* = adapters only;
          prisma/schema.prisma = data contract; docs/* = source of truth.
Hard rules: modules cross-import nahi karte (domain events use karo); sab config
            DB-driven; certificate snapshots immutable + template versioned;
            wallet ledger-only; har phase ke baad PROGRESS.md + git tag.
Local dev: postgres 5433 / redis 6380 (compose project "esv-platform") — dusre
           projects ke containers ko touch mat karo (MASTER §15).
Current state: docs/PROGRESS.md (last tag dekhein).
New chat instruction: "Read docs/MASTER.md, docs/PROGRESS.md, docs/03_WORKFLOW.md
and continue from the last git tag."