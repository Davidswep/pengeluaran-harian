<x-layout title="Ubah pengeluaran">
    <main class="page-narrow">
        <section class="panel">
            <h1 class="panel-title">Ubah pengeluaran</h1>
            <x-expense-form :categories="$categories" :expense="$expense" :date="$expense->spent_on"
                            :action="route('expenses.update', $expense)" method="PUT" submit="Simpan perubahan">
                <a class="btn btn-ghost" href="{{ route('home', ['tanggal' => $expense->spent_on->toDateString()]) }}">Batal</a>
            </x-expense-form>
        </section>
    </main>
</x-layout>
