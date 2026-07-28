email password : P~I#QAx8=xL
info@autoedgeappearance.ca
https://mail.hostinger.com/


SMTP Host	smtp.hostinger.com
SMTP Port	465
Encryption	SSL
SMTP Username	info@autoedgeappearance.ca
SMTP Password	P~I#QAx8=xL
From Name	AutoEdge Appearance
From Email	info@autoedgeappearance.ca


Report show a Graph 
# Car Repair Shop — Invoicing & Management System

Modeled on **NTI Invoicing** (ntihq.com), an automotive appearance-shop invoicing/light-ERP app.
Built by stripping the existing Restaurant Management app down to a reusable base, then building
the car-repair modules on the same **Laravel 12 + React 19 + Inertia + Tailwind v4 + shadcn/ui + SQLite** stack.

---

## 1. What we're building

A B2B invoicing + business-management system for a car repair shop. Core idea: create **vehicle-linked
invoices** for clients (often dealerships), track parts inventory and expenses, and report on revenue.

### Modules (from screenshot analysis of NTI Invoicing)

| Module | Key features |
|---|---|
| **Auth / Account** | Login (reuse Fortify), account menu, sign out |
| **Dashboard** | KPI cards (Total Invoices, Total Revenue, Paid Revenue, Pending Payments, Overdue Invoices, Total Clients, Inventory Items); time filter (All-Time / This Month / Custom month+year); Revenue Breakdown (major account vs. all others); Quick Actions |
| **Invoices** | List (search by #/client, status filter, inline status edit; row actions View / Edit / PDF / Email / Delete). Create/Edit with **vehicle fields** (Model, VIN#, Plate#, Stock#), line items (Description / Qty / Rate / Amount), tax %, subtotal/total, notes, live **preview**, auto-numbering with prefix (INV-####), statuses (Paid / Pending / Overdue) |
| **Clients** | Card directory, search, Add/Edit/Delete (Name, Contact person, Email, Phone, Company, Address, Notes), per-client **Send Email**, bulk **Marketing Email**, **major-account** flag |
| **Inventory (parts)** | List, search, category filter, Add/Edit (Name, Description, Category, Quantity, Min Quantity, Price, Supplier, Location, Notes), low-stock alerts via Min Quantity |
| **Expenses** | Summary cards (Total, This Month, Records), category breakdown, table (Date, Description, Category, Vendor, Amount, invoice Ref), Add/Edit/Delete |
| **Reports** | Client statements & financial reports filtered by Client / Status / date range; PDF/print |
| **Settings** | Tabs: Business Info (name, contact, address); Invoices (default tax rate, prefix, payment terms, default notes); Notifications; Data (import/export/backup) |
| **Cross-cutting** | PDF generation (invoice download), Email (send invoice, bulk marketing email) |

**Car-repair additions beyond NTI** (optional, confirm scope): saved **Vehicle** records per client, and a
**Service/Job** concept if the shop wants job tracking distinct from a plain invoice.

---

## 2. Reuse map — from the Restaurant app

### Keep (shared foundation)
- User + Fortify auth + roles/permissions tables
- Inertia setup, app layout, sidebar shell, shadcn/ui component library
- `InventoryItem`, `InventoryCategory`, `Supplier`, `StockTransaction` → adapt for **parts**
- `Expense`, `ExpenseCategory` → add **vendor** + **invoice ref**
- `Employee`, `Salary` → optional (mechanics/staff), keep if wanted
- Reports scaffolding

### Remove (restaurant-specific)
- `Floor`, `Table`, `MenuItem`, `Category` (menu), `Order`, `OrderItem`
- Kitchen, Kiosk, PublicMenu / digital-menu
- Related controllers, pages, routes, migrations

### Build new
- `Client` (dealership/customer directory, major-account flag)
- `Invoice` + `InvoiceItem` (vehicle fields, line items, tax, totals, status, numbering)
- `Payment` (paid vs. pending revenue)
- `BusinessSetting` (business info + invoice defaults)
- `Vehicle` (optional, if saving vehicles per client)

---

## 3. Data model (new/changed tables)

- **clients** — id, name, contact_person, company, email, phone, address, notes, is_major_account, created_at
- **invoices** — id, invoice_number, client_id, invoice_date, due_date, model_name, vin, plate, stock_number, subtotal, tax_rate, tax_amount, total, notes, status(paid/pending/overdue), created_at
- **invoice_items** — id, invoice_id, description, qty, rate, amount
- **payments** — id, invoice_id, amount, paid_at, method
- **inventory_items** — (adapt) id, name, description, category_id, quantity, min_quantity, price, supplier_id, location, notes
- **expenses** — (adapt) id, date, description, category_id, vendor, amount, invoice_ref
- **business_settings** — id, business_name, contact_number, address, default_tax_rate, invoice_prefix, default_payment_terms, default_invoice_notes, notification_prefs(json)

---

## 4. Multi-agent execution plan

**Constraint:** parallel agents editing the same Laravel repo collide on migrations, `routes/web.php`, and
the sidebar nav. So we do a **sequential foundation first**, then **parallel vertical feature slices** where
each agent owns its own controller + page files.

### Phase 0 — Cleanup + Foundation (1 Opus agent, sequential) — must finish before Phase 1
1. Strip restaurant-specific modules (models, controllers, pages, routes, migrations listed above).
2. Create all new migrations + models + relationships (clients, invoices, invoice_items, payments, business_settings; adapt inventory/expenses).
3. Register **route stubs** for every module and add **sidebar nav entries** (Dashboard, Invoices, Clients, Inventory, Expenses, Reports, Settings) so feature agents don't touch shared files.
4. Add shared TypeScript types + a seeder with sample clients/invoices.
5. Verify: migrations run, app boots, nav renders.

### Phase 1 — Feature slices (parallel Opus agents) — each owns its own files
- **Agent A — Invoices** (largest): list + create/edit with vehicle fields, line items, tax/totals, preview, PDF, statuses, inline status edit, email-send.
- **Agent B — Clients + Email**: card directory, CRUD modal, major-account flag, per-client + bulk marketing email.
- **Agent C — Inventory + Expenses**: parts list/CRUD, categories, low-stock; expenses summary/breakdown/CRUD.
- **Agent D — Dashboard + Reports + Settings**: KPI dashboard with time filters + revenue breakdown, reports generator, settings tabs.

### Phase 2 — Integration (1 agent + review)
- Wire cross-module bits (dashboard KPIs pull from invoices/payments/clients/inventory; expense invoice-ref links; report PDF).
- Run `npm run lint:check`, `types:check`, `php artisan test`; fix conflicts; seed + manual smoke test.

**Speed:** Phase 0 is the bottleneck (~1 pass). Phase 1's four agents run concurrently, so total wall-clock ≈ Phase 0 + slowest single feature slice + integration, rather than the sum of all modules.

---

## 5. Decisions (locked)
1. **Vehicles/Jobs:** Mirror NTI — vehicle fields (Model, VIN, Plate, Stock#) live on the invoice only. No separate vehicle/job entity.
2. **Employees/Salaries:** Keep the models/backend, but **hide from the frontend** (remove from sidebar/nav; routes can stay dormant).
3. **Email + PDF:** Build **both fully**. PDF via a Laravel PDF lib. Email uses **SMTP credentials entered in Settings** (dynamic DB-backed mail config, read at runtime) — client will fill them in later; we build the Settings UI + the mailer wiring now.
4. **Language/layout:** **English only, LTR.** Remove Dari/RTL and i18n. Rebuild the layout + sidebar fresh for the new system (new nav, new branding).

### Settings must include a Mail/SMTP tab
Fields: SMTP host, port, username, password, encryption, from-name, from-email — stored in DB, used by the mailer at runtime so the client can configure email without touching `.env`.
