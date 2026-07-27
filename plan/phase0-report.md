# Phase 0 — Foundation Report

Converts the Restaurant app into the **Car Repair Shop Invoicing** base. App is now **English / LTR only**.
Everything below is ready for the four parallel Phase 1 feature agents.

## Verification (all green)
- `php artisan migrate:fresh --seed` — PASS (28 migrations, seed OK)
- `npm run build` — PASS (Vite build, all pages compile)
- `npm run types:check` — PASS (0 errors; fixed pre-existing bugs in accounting/inventory modules)
- `composer lint` (Pint) — PASS (auto-formatted)
- `php artisan route:list` — 90 routes, all module routes resolve

Admin login: `admin@gmail.com` / `1234`

---

## A. Removed (restaurant-specific)
- **Models:** Floor, Table, MenuItem, Category, Order, OrderItem
- **Controllers:** Floor, Table, MenuItem, Category, Order, Pos, Kitchen, Kiosk, PublicMenu, **Finance** (referenced Order)
- **Events:** MenuAvailabilityChanged, NewOrderCreated, OrderStatusChanged, TableStatusChanged
- **Services:** OrderService
- **Migrations:** create_floors/tables/categories/menu_items/orders/order_items
- **Frontend pages:** pos, kitchen, kiosk, digital-menu, orders, tables, menu, finance
- **Frontend modules:** orders, tables, menu, pos, kitchen, kiosk, digital-menu, finance, dashboard
- **Hooks:** use-order-events.ts
- DashboardController and ReportController were **rewritten as stubs** (previously referenced Order).

## Kept & reused (do not re-create)
User + Fortify auth + Spatie roles/permissions; InventoryItem, InventoryCategory, InventoryUnit, Supplier,
StockTransaction, PurchaseOrder(+Item); Expense, ExpenseCategory, LedgerEntry; Employee, Salary (dormant,
hidden from nav); AccountingController (dormant, not in nav); all shadcn/ui components; app layout shell.

---

## B. New database layer (all migrated + seeded)
New models in `app/Models/`:

| Model | Table | Key columns / casts | Relationships |
|---|---|---|---|
| `Client` | clients | name, contact_person, company, email, phone, address, notes, is_major_account(bool) | hasMany Invoice |
| `Invoice` | invoices | invoice_number(unique), client_id(FK null), client_name, invoice_date, due_date, model_name, vin, plate, stock_number, subtotal/tax_rate/tax_amount/total(decimal:2), notes, status enum(paid/pending/overdue) default pending | belongsTo Client; hasMany InvoiceItem `items()`; hasMany Payment `payments()` |
| `InvoiceItem` | invoice_items | invoice_id(FK), description, qty/rate/amount(decimal:2) | belongsTo Invoice |
| `Payment` | payments | invoice_id(FK), amount(decimal:2), paid_at(datetime), method | belongsTo Invoice |
| `BusinessSetting` | business_settings | business_name, contact_number, address, default_tax_rate, invoice_prefix('INV-'), default_payment_terms, default_invoice_notes, notification_prefs(array/json) | `BusinessSetting::current()` returns/creates the single row |
| `MailSetting` | mail_settings | smtp_host, smtp_port, smtp_username, smtp_password, smtp_encryption, from_name, from_email | `MailSetting::current()` returns/creates the single row |

**Adapted (alter migrations, non-destructive, guarded with `Schema::hasColumn`):**
- `inventory_items` — added: description, category_id, quantity, min_quantity, price, supplier_id, location, notes.
  (Legacy columns unit/cost_per_unit/current_stock/min_stock_level/category still exist — Agent C decides which to use.)
- `expenses` — added: vendor, invoice_ref.

Fillables updated on `InventoryItem` and `Expense` to include the new columns.

---

## C. Layout / branding (English, LTR)
- `resources/views/app.blade.php` — `lang="en" dir="ltr"`, removed vazirmatn font.
- `resources/js/i18n/index.ts` — default + fallback locale now `en`.
- `resources/js/app.tsx` — `appName = 'Repair Shop'`.
- `resources/js/components/app-logo.tsx` — plain "Repair Shop" label (no i18n).
- `resources/js/components/app-sidebar.tsx` — **rewritten**, `side="left"`, plain English strings, new nav order:
  **Dashboard, Invoices, Clients, Inventory, Expenses, Reports, Settings**. Includes a persistent
  **"Create Invoice"** primary button (links `/invoices/create`). Employees/Salaries NOT shown.
- i18n is still wired (react-i18next) but defaults to English; new pages use plain English strings — prefer
  plain strings going forward, do not add translation keys.

---

## D. Route + page stubs (per module) — each is safe for a feature agent to fully own

| Module | Route name(s) → URI | Controller | Page file(s) |
|---|---|---|---|
| Dashboard | `dashboard` → /dashboard | `DashboardController@index` | `resources/js/pages/dashboard.tsx` |
| Invoices | `invoices.index` → /invoices, `invoices.create` → /invoices/create, `invoices.edit` → /invoices/{invoice}/edit | `InvoiceController` | `resources/js/pages/invoices/{index,create,edit}.tsx` |
| Clients | `clients.index` → /clients | `ClientController@index` | `resources/js/pages/clients/index.tsx` |
| Inventory | `inventory.index` → /inventory (+ existing inventory/* sub-routes kept) | `Inventory\InventoryDashboardController@index` | `resources/js/pages/inventory/*` (existing, restaurant-flavored — adapt) |
| Expenses | `expenses.index` → /expenses (+ store/update/destroy kept) | `ExpenseController` | `resources/js/pages/expenses/index.tsx` (existing — adapt) |
| Reports | `reports.index` → /reports | `ReportController@index` (stub) | `resources/js/pages/reports/index.tsx` (stub) |
| Settings | `settings.index` → /settings | `SettingsController@index` | `resources/js/pages/settings/index.tsx` (stub) |

Routes live in `routes/web.php` inside the `['auth','verified']` group. New module routes (invoices, clients,
reports, settings) are **NOT permission-gated** yet (avoids needing new permission seeds) — add gating in Phase 2.
Account settings (profile/security/appearance/restaurant-logo) stay in `routes/settings.php`.

`SettingsController@index` already passes `business` (BusinessSetting) and `mail` (MailSetting) props.
`InvoiceController@edit` eager-loads `items`, `payments`, `client`.

---

## Notes for Phase 1 agents
- **Conventions:** pages are `.tsx`, wrap content in `AppLayout` (`@/layouts/app-layout`) with a `breadcrumbs`
  array and a `<Head title="...">`. Use shadcn/ui from `@/components/ui/*`. Use logical CSS (start/end) — LTR.
- **Shared files — coordinate, don't clobber:** `routes/web.php`, `resources/js/components/app-sidebar.tsx`,
  `app/Http/Middleware/HandleInertiaRequests.php` (shared Inertia props). Each agent should confine changes to
  its own controller + `pages/<module>/*` + any new `modules/<module>/*`.
- **Wayfinder** regenerates on `npm run dev`/`build` (`formVariants: true` in `vite.config.ts`). Do NOT run
  `php artisan wayfinder:generate` manually — it drops form variants and breaks auth pages until the next build.
  `resources/js/actions` and `resources/js/routes` are gitignored/generated.
- **Invoice numbering:** use `BusinessSetting::current()->invoice_prefix` (default `INV-`). Seed uses INV-1001..1003.
- **Revenue logic:** "paid revenue" = sum of `payments.amount`; invoice `status` is independent (paid/pending/overdue).
- **Email (Phase 1 Settings/Clients/Invoices):** SMTP creds live in `mail_settings` (DB) — build a runtime mail
  config transport that reads `MailSetting::current()`; client fills values via the Settings > Mail tab.
- **Employees/Salaries/Accounting** remain routable + working but are intentionally absent from the sidebar.
- Pre-existing type bugs fixed as part of leaving a clean baseline: `modules/inventory/types` (bad
  `InventoryUnitSlug`/`InventoryUnitItem` rename), `modules/accounting/.../ledger-filters` (missing `fund`
  filter), `pages/inventory/purchase-orders.tsx` (router payload cast).
