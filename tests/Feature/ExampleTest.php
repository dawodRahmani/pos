<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ExampleTest extends TestCase
{
    use RefreshDatabase;

    public function test_returns_a_successful_response()
    {
        // The root path redirects unauthenticated visitors to the login screen.
        $response = $this->get(route('home'));

        $response->assertRedirect('/login');
    }
}
