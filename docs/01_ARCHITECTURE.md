# 01_ARCHITECTURE.md

- Module boundaries: src/modules/{auth,franchise,wallet,payment,certificate,notification,accreditation,student,settings}
- Infra adapters: src/lib/infra/{db,storage,mail,whatsapp,payment,queue}
- Config-driven pricing, accreditations, templates, and immutable certificate snapshots.
