<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Candidate;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\User as SocialiteUser;
use Tests\TestCase;

class SocialAuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_social_redirect_returns_url()
    {
        $mockProvider = \Mockery::mock(\Laravel\Socialite\Two\AbstractProvider::class);
        $mockProvider->shouldReceive('stateless')->andReturnSelf();
        $mockProvider->shouldReceive('redirect')->andReturnSelf();
        $mockProvider->shouldReceive('getTargetUrl')->andReturn('https://mock-oauth-url.com');

        Socialite::shouldReceive('driver')->with('google')->andReturn($mockProvider);

        $response = $this->getJson(route('auth.social.redirect', ['provider' => 'google']));

        $response->assertStatus(200);
        $response->assertJson(['url' => 'https://mock-oauth-url.com']);
    }

    public function test_social_callback_login_existing_user()
    {
        $existingUser = User::factory()->create([
            'email' => 'existing@example.com',
            'account' => 2, // Company (Employer)
        ]);

        $mockSocialUser = \Mockery::mock(SocialiteUser::class);
        $mockSocialUser->shouldReceive('getEmail')->andReturn('existing@example.com');
        $mockSocialUser->shouldReceive('getId')->andReturn('123456');
        $mockSocialUser->shouldReceive('getName')->andReturn('Existing User');
        $mockSocialUser->shouldReceive('getAvatar')->andReturn('avatar-url');

        $mockProvider = \Mockery::mock(\Laravel\Socialite\Two\AbstractProvider::class);
        $mockProvider->shouldReceive('stateless')->andReturnSelf();
        $mockProvider->shouldReceive('user')->andReturn($mockSocialUser);

        Socialite::shouldReceive('driver')->with('google')->andReturn($mockProvider);

        $response = $this->getJson(route('auth.social.callback', ['provider' => 'google']));

        $response->assertStatus(200);
        $response->assertJsonStructure(['token', 'user']);
        $this->assertEquals('existing@example.com', $response->json('user.email'));
        $this->assertEquals('company', $response->json('user.role')); // Successfully logged in as Employer

        // Verify google_id was updated
        $existingUser->refresh();
        $this->assertEquals('123456', $existingUser->google_id);
    }

    public function test_social_callback_registers_new_user_as_candidate()
    {
        $mockSocialUser = \Mockery::mock(SocialiteUser::class);
        $mockSocialUser->shouldReceive('getEmail')->andReturn('newuser@example.com');
        $mockSocialUser->shouldReceive('getId')->andReturn('78910');
        $mockSocialUser->shouldReceive('getName')->andReturn('New Candidate');
        $mockSocialUser->shouldReceive('getAvatar')->andReturn('avatar-url');

        $mockProvider = \Mockery::mock(\Laravel\Socialite\Two\AbstractProvider::class);
        $mockProvider->shouldReceive('stateless')->andReturnSelf();
        $mockProvider->shouldReceive('user')->andReturn($mockSocialUser);

        Socialite::shouldReceive('driver')->with('github')->andReturn($mockProvider);

        $response = $this->getJson(route('auth.social.callback', ['provider' => 'github']));

        $response->assertStatus(200);
        $response->assertJsonStructure(['token', 'user']);
        
        $this->assertEquals('newuser@example.com', $response->json('user.email'));
        $this->assertEquals('user', $response->json('user.role')); // Candidate/User role is 1 (default role name is 'user')

        // Verify user and candidate were created
        $user = User::where('email', 'newuser@example.com')->first();
        $this->assertNotNull($user);
        $this->assertEquals('78910', $user->github_id);
        $this->assertEquals(1, $user->account);

        $candidate = Candidate::where('user_id', $user->id)->first();
        $this->assertNotNull($candidate);
    }
}
