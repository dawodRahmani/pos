<?php

namespace Database\Seeders;

use App\Models\BusinessSetting;
use App\Models\Client;
use App\Models\Expense;
use App\Models\InventoryItem;
use App\Models\Invoice;
use App\Models\MailSetting;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // ── Permissions & Roles (must run before users) ─────────
        $this->call([
            PermissionSeeder::class,
            RoleSeeder::class,
        ]);

        // ── Admin User ──────────────────────────────────────────
        $admin = User::firstOrCreate(
            ['email' => 'admin@gmail.com'],
            ['name' => 'Admin', 'password' => Hash::make('1234'), 'is_active' => true],
        );
        $admin->syncRoles(['admin']);

        // ── Business + Mail settings (single-row) ────────────────
        BusinessSetting::firstOrCreate([], [
            'business_name' => 'Top Auto Repair',
            'contact_number' => '(555) 010-2030',
            'address' => '1200 Motorway Blvd, Springfield',
            'default_tax_rate' => 8.25,
            'invoice_prefix' => 'INV-',
            'default_payment_terms' => 'Net 30',
            'default_invoice_notes' => 'Thank you for your business.',
        ]);

        MailSetting::firstOrCreate([], [
            'smtp_host' => '',
            'smtp_port' => '587',
            'smtp_encryption' => 'tls',
            'from_name' => 'Top Auto Repair',
            'from_email' => 'billing@topautorepair.test',
        ]);

        // ── Clients ─────────────────────────────────────────────
        $clients = [
            ['name' => 'Springfield Motors', 'contact_person' => 'John Carter', 'company' => 'Springfield Motors LLC', 'email' => 'john@springfieldmotors.test', 'phone' => '(555) 111-2200', 'address' => '45 Dealer Row', 'is_major_account' => true],
            ['name' => 'Bay City Auto Group', 'contact_person' => 'Maria Lopez', 'company' => 'Bay City Auto', 'email' => 'maria@baycityauto.test', 'phone' => '(555) 333-4400', 'address' => '900 Harbor St', 'is_major_account' => true],
            ['name' => 'Dan Wheeler', 'contact_person' => 'Dan Wheeler', 'company' => null, 'email' => 'dan.wheeler@example.test', 'phone' => '(555) 777-8899', 'address' => '12 Oak Lane', 'is_major_account' => false],
        ];

        $createdClients = [];
        foreach ($clients as $data) {
            $createdClients[] = Client::firstOrCreate(['name' => $data['name']], $data);
        }

        // ── Invoices + items + payments ─────────────────────────
        $invoiceData = [
            [
                'client' => $createdClients[0],
                'invoice_number' => 'INV-1001',
                'invoice_date' => now()->subDays(20)->toDateString(),
                'due_date' => now()->subDays(-10)->toDateString(),
                'model_name' => '2021 Toyota Camry',
                'vin' => '4T1B11HK1MU123456',
                'plate' => 'ABC-1234',
                'stock_number' => 'STK-8891',
                'tax_rate' => 8.25,
                'status' => 'paid',
                'items' => [
                    ['description' => 'Full detail & paint correction', 'qty' => 1, 'rate' => 450],
                    ['description' => 'Ceramic coating', 'qty' => 1, 'rate' => 700],
                ],
                'paid' => true,
            ],
            [
                'client' => $createdClients[1],
                'invoice_number' => 'INV-1002',
                'invoice_date' => now()->subDays(8)->toDateString(),
                'due_date' => now()->addDays(22)->toDateString(),
                'model_name' => '2019 Ford F-150',
                'vin' => '1FTFW1E5XKFA98765',
                'plate' => 'TRK-9090',
                'stock_number' => 'STK-4412',
                'tax_rate' => 8.25,
                'status' => 'pending',
                'items' => [
                    ['description' => 'Headlight restoration', 'qty' => 2, 'rate' => 60],
                    ['description' => 'Interior shampoo', 'qty' => 1, 'rate' => 180],
                ],
                'paid' => false,
            ],
            [
                'client' => $createdClients[2],
                'invoice_number' => 'INV-1003',
                'invoice_date' => now()->subDays(45)->toDateString(),
                'due_date' => now()->subDays(15)->toDateString(),
                'model_name' => '2016 Honda Civic',
                'vin' => '19XFC2F59GE045678',
                'plate' => 'CIV-2016',
                'stock_number' => 'STK-1177',
                'tax_rate' => 8.25,
                'status' => 'overdue',
                'items' => [
                    ['description' => 'Dent removal', 'qty' => 3, 'rate' => 90],
                ],
                'paid' => false,
            ],
        ];

        foreach ($invoiceData as $data) {
            $subtotal = collect($data['items'])->sum(fn ($i) => $i['qty'] * $i['rate']);
            $taxAmount = round($subtotal * ($data['tax_rate'] / 100), 2);
            $total = $subtotal + $taxAmount;

            $invoice = Invoice::firstOrCreate(
                ['invoice_number' => $data['invoice_number']],
                [
                    'client_id' => $data['client']->id,
                    'client_name' => $data['client']->name,
                    'invoice_date' => $data['invoice_date'],
                    'due_date' => $data['due_date'],
                    'model_name' => $data['model_name'],
                    'vin' => $data['vin'],
                    'plate' => $data['plate'],
                    'stock_number' => $data['stock_number'],
                    'subtotal' => $subtotal,
                    'tax_rate' => $data['tax_rate'],
                    'tax_amount' => $taxAmount,
                    'total' => $total,
                    'notes' => 'Thank you for your business.',
                    'status' => $data['status'],
                ],
            );

            if ($invoice->items()->count() === 0) {
                foreach ($data['items'] as $item) {
                    $invoice->items()->create([
                        'description' => $item['description'],
                        'qty' => $item['qty'],
                        'rate' => $item['rate'],
                        'amount' => $item['qty'] * $item['rate'],
                    ]);
                }
            }

            if ($data['paid'] && $invoice->payments()->count() === 0) {
                Payment::create([
                    'invoice_id' => $invoice->id,
                    'amount' => $total,
                    'paid_at' => now()->subDays(15),
                    'method' => 'card',
                ]);
            }
        }

        // ── Inventory (parts) ───────────────────────────────────
        $parts = [
            ['name' => 'Ceramic Coating 50ml', 'description' => 'Premium ceramic coating', 'quantity' => 24, 'min_quantity' => 5, 'price' => 120, 'location' => 'Shelf A1'],
            ['name' => 'Microfiber Towels (pack)', 'description' => 'Pack of 12 towels', 'quantity' => 60, 'min_quantity' => 15, 'price' => 18, 'location' => 'Shelf B2'],
            ['name' => 'Clay Bar Kit', 'description' => 'Paint decontamination kit', 'quantity' => 3, 'min_quantity' => 5, 'price' => 25, 'location' => 'Shelf B3'],
            ['name' => 'Polishing Compound 1L', 'description' => 'Cutting compound', 'quantity' => 10, 'min_quantity' => 4, 'price' => 40, 'location' => 'Shelf A2'],
            ['name' => 'Headlight Restoration Kit', 'description' => 'Full restoration kit', 'quantity' => 8, 'min_quantity' => 3, 'price' => 35, 'location' => 'Shelf C1'],
        ];

        foreach ($parts as $part) {
            InventoryItem::firstOrCreate(
                ['name' => $part['name']],
                array_merge($part, ['is_active' => true]),
            );
        }

        // ── Expenses ────────────────────────────────────────────
        $expenses = [
            ['category' => 'supplies', 'description' => 'Detailing supplies restock', 'amount' => 640, 'date' => now()->subDays(12)->toDateString(), 'vendor' => 'ProDetail Supply Co', 'invoice_ref' => 'PD-5521'],
            ['category' => 'rent', 'description' => 'Shop rent', 'amount' => 2500, 'date' => now()->startOfMonth()->toDateString(), 'vendor' => 'Springfield Properties', 'invoice_ref' => null],
            ['category' => 'electricity', 'description' => 'Utility bill', 'amount' => 320, 'date' => now()->subDays(5)->toDateString(), 'vendor' => 'City Power', 'invoice_ref' => 'CP-99812'],
        ];

        foreach ($expenses as $expense) {
            Expense::firstOrCreate(
                ['description' => $expense['description'], 'date' => $expense['date']],
                array_merge($expense, ['created_by' => $admin->id]),
            );
        }
    }
}
