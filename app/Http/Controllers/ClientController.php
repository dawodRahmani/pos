<?php

namespace App\Http\Controllers;

use App\Mail\ClientMessage;
use App\Models\Client;
use App\Services\MailConfigurator;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Inertia\Inertia;
use Inertia\Response;

class ClientController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('clients/index', [
            'clients' => Client::latest()->get(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validated($request);

        Client::create($data);

        return back();
    }

    public function update(Request $request, Client $client): RedirectResponse
    {
        $data = $this->validated($request);

        $client->update($data);

        return back();
    }

    public function destroy(Client $client): RedirectResponse
    {
        $client->delete();

        return back();
    }

    /**
     * Send a single email to one client.
     */
    public function email(Request $request, Client $client): RedirectResponse
    {
        $data = $request->validate([
            'subject' => ['required', 'string', 'max:255'],
            'body' => ['required', 'string'],
        ]);

        if (blank($client->email)) {
            return back()->withErrors(['email' => 'This client has no email address.']);
        }

        if (! MailConfigurator::apply()) {
            return back()->withErrors(['smtp' => 'Configure SMTP in Settings first']);
        }

        Mail::to($client->email)->send(
            new ClientMessage($data['subject'], $data['body'], $client->name)
        );

        return back();
    }

    /**
     * Bulk marketing email to all clients or a selected subset.
     */
    public function marketingEmail(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'subject' => ['required', 'string', 'max:255'],
            'body' => ['required', 'string'],
            'client_ids' => ['nullable', 'array'],
            'client_ids.*' => ['integer'],
        ]);

        if (! MailConfigurator::apply()) {
            return back()->withErrors(['smtp' => 'Configure SMTP in Settings first']);
        }

        $query = Client::query()->whereNotNull('email')->where('email', '!=', '');

        if (! empty($data['client_ids'])) {
            $query->whereIn('id', $data['client_ids']);
        }

        $recipients = $query->get();

        if ($recipients->isEmpty()) {
            return back()->withErrors(['client_ids' => 'No clients with an email address were selected.']);
        }

        foreach ($recipients as $client) {
            Mail::to($client->email)->send(
                new ClientMessage($data['subject'], $data['body'], $client->name)
            );
        }

        return back();
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:50'],
            'contact_person' => ['nullable', 'string', 'max:255'],
            'company' => ['nullable', 'string', 'max:255'],
            'address' => ['nullable', 'string', 'max:1000'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'is_major_account' => ['boolean'],
        ]);
    }
}
