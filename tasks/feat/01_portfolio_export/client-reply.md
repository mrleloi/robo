# Client Reply — Portfolio Export Feature

> Copy the message below and send to the client. All questions are structured as Yes/No with our recommended option pre-selected.

---

Please confirm yes/no or adjust:

---

**1. Location: Add an "Export" button to the existing User Portfolios page in the Admin panel**

The admin panel already has a User Portfolios page (`/user-portfolios`) that shows all portfolios with search, filter by risk level, and filter by status. I suggest adding the Export button directly on this page rather than building a new page.

=> Yes / No

---

**2. Export format: Excel (.xlsx)**

I suggest Excel format since it's the most common for business reporting — supports formatting, multiple sheets, and easy to open.

=> Yes / No

---

**3. Export data: Basic portfolio summary**

The export will include these columns:
- Portfolio ID
- Assigned User
- Status (Draft / Active / Rebalancing / Closed)
- Primary (Yes / No)
- Risk Level
- Created Date

=> Are these columns enough? Yes / No
If no, what additional data do you need? e.g., fund allocations, account info, valuation amounts

---

**4. Filters: Export respects current screen filters**

If you filter the list (e.g., only "Active" portfolios), the export will export only the filtered results. If no filter is applied, it exports everything.

=> Yes / No

---

**5. Access: Available to System Admin and Back Office / Portfolio Manager roles**

Only these admin roles will see the Export button.

=> Yes / No

---

**Summary of what I'll build:**
- An "Export" button on the existing User Portfolios page in the Admin panel
- Clicking it downloads an Excel file with all portfolios (or filtered results)
- Available to Admin and Back Office roles
