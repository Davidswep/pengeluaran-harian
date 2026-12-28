<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public const CATEGORIES = [
        'Makan', 'Transport', 'Belanja', 'Tagihan', 'Hiburan', 'Kesehatan', 'Lainnya',
    ];

    public function run(): void
    {
        foreach (self::CATEGORIES as $i => $name) {
            Category::firstOrCreate(['name' => $name], ['sort' => $i]);
        }
    }
}
