<?php

namespace App\Support;

class Rupiah
{
    public static function format(int $amount): string
    {
        $sign = $amount < 0 ? '-' : '';

        return $sign.'Rp '.number_format(abs($amount), 0, ',', '.');
    }

    /** Parse user input such as "25.000" or "Rp 25.000" into whole rupiah. */
    public static function parse(mixed $value): ?int
    {
        $digits = preg_replace('/\D/', '', (string) $value);

        return $digits === '' ? null : (int) $digits;
    }
}
