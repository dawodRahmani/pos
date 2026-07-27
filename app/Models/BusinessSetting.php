<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BusinessSetting extends Model
{
    protected $fillable = [
        'business_name', 'contact_number', 'address', 'logo_path', 'default_tax_rate',
        'invoice_prefix', 'default_payment_terms', 'default_invoice_notes', 'notification_prefs',
    ];

    protected $casts = [
        'default_tax_rate' => 'decimal:2',
        'notification_prefs' => 'array',
    ];

    protected $appends = ['logo_url'];

    /**
     * Get the single settings row (creates a default one if none exists).
     */
    public static function current(): self
    {
        return static::query()->firstOrCreate([]);
    }

    /**
     * Public URL of the uploaded logo (cache-busted), or null when none is set.
     */
    public function getLogoUrlAttribute(): ?string
    {
        if (blank($this->logo_path)) {
            return null;
        }

        $absolute = public_path($this->logo_path);

        return asset($this->logo_path).(is_file($absolute) ? '?v='.filemtime($absolute) : '');
    }

    /**
     * Absolute filesystem path of the logo (for PDF embedding), or null.
     */
    public function logoAbsolutePath(): ?string
    {
        if (blank($this->logo_path)) {
            return null;
        }

        $absolute = public_path($this->logo_path);

        return is_file($absolute) ? $absolute : null;
    }
}
