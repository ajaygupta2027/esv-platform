# 03_WORKFLOW.md

- No cross-module imports; communicate via domain events / outbox.
- Wallet mutations only through append-only ledger entries + optimistic locking.
- Every phase ends with green checks, updated docs, version bump, and git tag phase-N.
