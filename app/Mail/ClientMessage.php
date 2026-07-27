<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/**
 * Generic client-facing email used for both single "Send Email" and bulk
 * "Marketing Email" actions from the Clients directory. The subject/body are
 * author-supplied plain text; the body is rendered with line breaks preserved.
 */
class ClientMessage extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $subjectLine,
        public string $bodyText,
        public ?string $clientName = null,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: $this->subjectLine !== '' ? $this->subjectLine : 'A message for you',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.client-message',
            with: [
                'bodyText' => $this->bodyText,
                'clientName' => $this->clientName,
            ],
        );
    }
}
