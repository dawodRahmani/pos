<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MailSetting extends Model
{
    protected $fillable = [
        'smtp_host', 'smtp_port', 'smtp_username', 'smtp_password',
        'smtp_encryption', 'from_name', 'from_email',
    ];

    /**
     * Get the single mail settings row (creates a default one if none exists).
     */
    public static function current(): self
    {
        return static::query()->firstOrCreate([]);
    }
}
