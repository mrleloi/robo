# Datalake Sync Feature — Client Review Pack

> **Feature**: Synchronize master data from UOB Kay Hian's SUS8 Redshift datalake (`utrade_robo` schema) into the Robo Advisory PostgreSQL database.
> **Module**: `ms-robo-admin` → user-sync / import domain
> **Date**: 2026-04-07
> **Status**: Awaiting client confirmation before implementation

---

## What just changed (read this first)

When the Robo platform was originally built, the SUS8 datalake was **empty** — we had no real data to inspect, so the team designed the sync layer based on **assumptions** about column names, data shapes, and business rules.

The datalake **started returning real data a few days ago** (April 2026). Now we can verify those assumptions, see what actually exists in the views (`vw_robo_acct`, `vw_subs8_pw_shldg`, `vw_subs8_pw_tr`, …), and make informed decisions before we finish building the sync.

This pack walks you through what we found, what we plan to build, and the **5 yes/no decisions** we need from you to proceed.

---

## Reading order

| # | File | What it answers | Time |
|---|---|---|---|
| 1 | [01-approach.md](./01-approach.md) | **Why** are we doing this and **in what order** will we deliver? | 3 min |
| 2 | [02-high-level-design.md](./02-high-level-design.md) | **How** is the system designed? (architecture, pipelines, staging) | 3 min |
| 3 | [03-dataflow.md](./03-dataflow.md) | **When** does it run and **what happens** under the hood? (CRON, scenarios, error handling) | 5 min |
| 4 | [04-mapping.md](./04-mapping.md) | **What** datalake column becomes **which** DB column? (field-level mapping summary) | 5 min |
| 5 | [client-reply.md](./client-reply.md) | **5 yes/no decisions** we need from you | 3 min |

**Total reading time: ~20 minutes.** All five files are short by design. If a section raises a question, the answer is usually one click away in the next file.

---

## Status at a glance

| Component | Status | Notes |
|---|---|---|
| User sync from `vw_robo_acct` | ✅ Built | CRON 2 AM daily, manual CLI available |
| Onboarding API integration (iZeno) | ✅ Built | Used during user creation |
| Import staging tables (`imp_*`) | ✅ Built | Schema exists, no code writes to them yet |
| Admin Import UI pages | ✅ Built | Frontend pages exist in `/import` |
| Client / Account / Contact creation | ❌ Missing | User sync only creates User, not the rest |
| Holdings sync (`vw_subs8_pw_shldg`) | ❌ Missing | View has data, no code reads it |
| Trading Rep sync (`vw_subs8_pw_tr`) | ❌ Missing | View has data, no code reads it |
| Activity sync (`vw_subs8_pw_acty09`) | ❌ Blocked | Permission denied for `sit_svc_robo` |
| Backend `/v1/import` API endpoint | ❌ Missing | Frontend calls it but the controller does not exist |
| `ms-robo-dataloader` service | ❌ Empty | Placeholder repository |
| Sync enabled on UAT | ⚠️ Off | `SUS8_SYNC_ENABLED=false` — never run against real data |

---

## How to respond

1. Read files **01 → 04** in order (or skip around — each is standalone).
2. Open [client-reply.md](./client-reply.md) and write **Yes** or **No** under each question.
3. Send the file back to the dev team. We will start implementation as soon as the **5 critical decisions** are confirmed.

If you say **Yes** to all 5, we proceed exactly as described in 01–04. If any **No**, please tell us the alternative you prefer.

---

## For developers (deep references — not required for client review)

The following files contain the full internal detail and are **kept as dev-only references**. The four client-facing docs above summarise the parts you need.

- [`05-low-level-design.md`](./05-low-level-design.md) — Full per-field mapping, conflict matrix, error categories
