<?php

namespace Tests\Feature;

use App\Models\BusinessSetting;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Tests\TestCase;

class LogoUploadTest extends TestCase
{
    use RefreshDatabase;

    public function test_logo_uploads_and_removes(): void
    {
        $this->seed(DatabaseSeeder::class);
        $admin = User::where('email', 'admin@gmail.com')->first();

        $this->actingAs($admin)
            ->post('/settings/business/logo', ['logo' => UploadedFile::fake()->image('logo.png', 300, 120)])
            ->assertRedirect();

        $path = BusinessSetting::current()->logo_path;
        $this->assertNotNull($path, 'logo_path was not saved');
        $this->assertFileExists(public_path($path));

        $this->actingAs($admin)->delete('/settings/business/logo')->assertRedirect();
        $this->assertNull(BusinessSetting::current()->logo_path);
        $this->assertFileDoesNotExist(public_path($path));
    }
}
