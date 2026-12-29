<?php

use App\Models\Budget;
use App\Models\Category;
use App\Models\Expense;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

it('redirects guests to login', function () {
    $this->get('/')->assertRedirect('/masuk');
});

it('registers a new user and logs them in', function () {
    $this->post('/daftar', [
        'name' => 'Budi',
        'email' => 'budi@example.com',
        'password' => 'rahasia123',
        'password_confirmation' => 'rahasia123',
    ])->assertRedirect('/');

    $this->assertAuthenticated();
    expect(User::where('email', 'budi@example.com')->exists())->toBeTrue();
});

it('logs in and logs out an existing user', function () {
    $user = User::factory()->create(['email' => 'siti@example.com', 'password' => 'rahasia123']);

    $this->post('/masuk', [
        'email' => 'siti@example.com',
        'password' => 'salah-banget',
    ])->assertSessionHasErrors('email');
    $this->assertGuest();

    $this->post('/masuk', [
        'email' => 'siti@example.com',
        'password' => 'rahasia123',
    ])->assertRedirect('/');
    $this->assertAuthenticatedAs($user);

    $this->post('/keluar')->assertRedirect('/masuk');
    $this->assertGuest();
});

it('locks out login after 5 failed attempts', function () {
    User::factory()->create(['email' => 'limit@example.com', 'password' => 'rahasia123']);

    for ($i = 0; $i < 5; $i++) {
        $this->post('/masuk', [
            'email' => 'limit@example.com',
            'password' => 'salah-terus',
        ])->assertSessionHasErrors('email');
    }

    $this->post('/masuk', [
        'email' => 'limit@example.com',
        'password' => 'rahasia123',
    ])->assertSessionHasErrors('email');
    $this->assertGuest();
});

it('prevents users from viewing, editing or deleting another users expenses', function () {
    $owner = User::factory()->create();
    $other = User::factory()->create();
    $cat = Category::create(['name' => 'Makan', 'sort' => 0]);

    Budget::create(['user_id' => $other->id, 'amount' => 70000, 'period' => 'weekly']);
    $expense = Expense::create([
        'user_id' => $owner->id,
        'name' => 'Rahasia Owner',
        'category_id' => $cat->id,
        'amount' => 50000,
        'spent_on' => now()->toDateString(),
    ]);

    $this->actingAs($other)
        ->get('/')
        ->assertOk()
        ->assertDontSee('Rahasia Owner');

    $this->actingAs($other)->get(route('expenses.edit', $expense))->assertForbidden();
    $this->actingAs($other)->put(route('expenses.update', $expense), [
        'amount' => '1000', 'name' => 'Hack', 'category_id' => $cat->id, 'spent_on' => now()->toDateString(),
    ])->assertForbidden();
    $this->actingAs($other)->delete(route('expenses.destroy', $expense))->assertForbidden();

    expect($expense->fresh()->name)->toBe('Rahasia Owner');
});
