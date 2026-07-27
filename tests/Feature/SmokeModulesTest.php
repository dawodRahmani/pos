<?php

namespace Tests\Feature;

use App\Models\Invoice;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SmokeModulesTest extends TestCase
{
    use RefreshDatabase;

    public function test_all_module_pages_render_for_admin(): void
    {
        $this->seed(DatabaseSeeder::class);

        $admin = User::where('email', 'admin@gmail.com')->first();
        $this->assertNotNull($admin, 'Admin user was not seeded.');

        $invoice = Invoice::first();

        $gets = [
            '/dashboard',
            '/invoices',
            '/invoices/create',
            "/invoices/{$invoice->id}",
            "/invoices/{$invoice->id}/edit",
            '/clients',
            '/inventory',
            '/expenses',
            '/reports',
            '/settings',
        ];

        foreach ($gets as $uri) {
            $response = $this->actingAs($admin)->get($uri);
            $this->assertContains(
                $response->status(),
                [200, 302],
                "GET {$uri} returned {$response->status()}"
            );
        }
    }
}
