# Client Reply 2 — Portfolio Export (Round 2)

> Copy the message below and send to the client. Round-1 answers in `client-answer.txt` resolved most questions; this round covers the few decisions we could not infer safely from your previous reply. We've already started implementation on everything that was clear — these questions only block the items listed under each block.

---

Hi — thanks for the detailed answers last round. Based on them, we've started building both buttons. A handful of points need one more confirmation from you. Everything else is already under way and will be ready on the agreed timeline.

Please reply **Yes / No** (or pick one of the options) against each point:

---

### **1. "Outstanding Balance" — how should we calculate it?**

You asked for an **Outstanding Balance** column in the portfolio-level export, but there is no matching field in our current schema. We see four possible meanings:

- **(a)** `Portfolio Valuation + Cash Valuation` (the user's total net position)
- **(b)** Pending **funding-request** amount (money the client has requested to deposit but that hasn't been approved yet)
- **(c)** Pending **withdraw-request** amount (approved / in-flight withdrawals not yet settled)
- **(d)** Unsettled trade value (we do **not** track this today — would require new data from FNZ / SUS8)

We will **ship v1 without this column** so the rest of the report is not delayed. Once you pick an option we add it as a follow-up (half a day for (a), (b) or (c); option (d) is a separate project).

=> **Which definition?** (a) / (b) / (c) / (d) / other — please describe

---

### **2. Holdings & Target Allocations report (Button 2) — scope**

In our current database, a portfolio is linked to a **user**, not directly to an **account**. Holdings and cash live at the account layer. A user can have multiple portfolios at the same time but only one is flagged as the user's **primary** (this is the portfolio your system currently lets them change).

We propose to generate the Button 2 report for **primary portfolios only**, so the actual-vs-target comparison is unambiguous.

- **(a) Primary portfolios only** — Button 2 includes one block of rows per primary portfolio, excludes non-primary ones. (RECOMMENDED — ready now, no schema change)
- **(b) All portfolios** — requires us to add a new database table (`portfolio_accounts`) that records which accounts back which portfolio. Adds roughly 2 more days of work and a data back-fill for existing records.

=> Which option do you want? **(a)** / (b)

---

### **3. Portfolio Valuation / Cash Valuation (Button 1) when a user has more than one portfolio**

Because holdings sit at the account layer (see point 2), when one user owns, say, two portfolios, **both rows of that user will show the same Portfolio Valuation and Cash Valuation** — those dollars belong to the user's accounts, not to a specific portfolio.

- **(a) Show the same valuation on every row** of a user's portfolios — it's the truthful amount the user holds in total. (RECOMMENDED)
- **(b) Show valuation only on the primary portfolio row**, leave it blank on non-primary rows.

=> Which option? **(a)** / (b)

---

### **4. Who can export — clarify "Staff" role**

Your round-1 answer said: *"Backoffice, Portfolio Manager only. System Admin should not be able to export."*

We have explicitly **blocked System Administrator** from both export buttons (it was a wildcard-permission side-effect in our previous setup — now fixed).

One role you did not mention is **Staff** — an internal read-only role that currently also has the export permission (it was added along with the first button). Should we remove it?

- **(a) Remove Staff's export permission** — only Back Office / Portfolio Manager can export. (RECOMMENDED, strictest match to your answer)
- **(b) Keep Staff** — internal staff can also download exports for their own reporting.

=> Which option? (a) / (b)

---

### **5. Quick verification — everything else we decided without asking**

Please confirm nothing here surprises you. If anything does, tell us and we'll change it.

**Button 1 — portfolio-level export.** One row per portfolio, 8 columns:
Portfolio ID · Client ID (`CLI-...`) · Portfolio Valuation · Cash Valuation · Risk Level · Status · Primary (Yes/No) · Created Date.

**Button 2 — holdings & target allocations.** Multiple rows per portfolio, 10 columns:
Portfolio ID · Client ID · Product ID (ISIN, falling back to internal instrument ID if the instrument has no ISIN) · Instrument Name · Qty · Price · Holding Value · % Allocation (Actual) · % Target Allocation · Row Type (`holding` / `cash` / `target_only`).

Other decisions made for you:
- **Cash rows (Button 2)**: Product ID = `CASH-USD`, `CASH-SGD`, etc.; Qty and Price left blank; the cash amount goes in the Holding Value column.
- **Joint accounts**: where a user is a joint holder on an account, we count the account once (primary-holder view) so positions aren't duplicated.
- **Currency**: all monetary columns are in the account's base currency as reported by FNZ / SUS8. We do not convert between currencies.
- **Filters**: no filter is applied — both buttons export the full set, as you requested.
- **Row cap**: we refuse exports larger than 10,000 rows and return a clear error (safety net; unlikely to hit today).

=> All of the above — **OK? Yes / No.** If no, which line should change?

---

### **Summary of what we'll deliver**

- Two buttons on the User Portfolios page in the Admin panel, next to each other.
- Button 1: portfolio-level Excel (.xlsx) — 8 columns as above. Outstanding Balance column is **omitted until you answer Q1**; nothing else is blocked.
- Button 2: holdings & target allocations Excel (.xlsx) — 10 columns as above, **primary portfolios only** unless you pick option (b) in Q2.
- Only **Back Office / Portfolio Manager** (plus Staff unless you remove them in Q4) can see and use the buttons. System Administrator is explicitly blocked.

Please reply with your answers to Q1–Q4 and Yes/No on Q5. We'll loop back with the final file and any follow-up column you asked for.
