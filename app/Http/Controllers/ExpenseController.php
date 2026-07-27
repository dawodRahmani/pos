<?php

namespace App\Http\Controllers;

use App\Models\Expense;
use App\Models\ExpenseCategory;
use App\Models\LedgerEntry;
use App\Services\LedgerService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class ExpenseController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Expense::with('expenseCategory')
            ->orderByDesc('date')
            ->orderByDesc('id');

        if ($request->filled('category')) {
            $query->where('expense_category_id', $request->category);
        }

        if ($request->filled('search')) {
            $query->where('description', 'like', '%'.$request->search.'%');
        }

        $expenses = $query->get()->map(fn ($e) => $this->format($e));

        $categories = ExpenseCategory::orderBy('name')->get()->map(fn ($c) => [
            'id' => $c->id,
            'name' => $c->name,
            'slug' => $c->slug,
        ]);

        return Inertia::render('expenses/index', [
            'expenses' => $expenses,
            'categories' => $categories,
        ]);
    }

    public function storeCategory(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => 'required|string|max:100',
        ]);

        ExpenseCategory::firstOrCreate(
            ['slug' => Str::slug($data['name'], '-')],
            ['name' => $data['name']],
        );

        return back();
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validated($request);

        $expense = Expense::create([
            ...$data,
            'created_by' => auth()->id(),
        ]);

        LedgerService::record(
            type: 'expense',
            reference: 'EXP-'.$expense->id,
            description: $expense->description,
            amount: $expense->amount,
            direction: 'out',
            category: $expense->expenseCategory?->slug ?? 'other',
        );

        return back();
    }

    public function update(Request $request, Expense $expense): RedirectResponse
    {
        $expense->update($this->validated($request));

        // Keep the ledger entry in sync with the updated expense
        $fresh = $expense->fresh();
        LedgerEntry::where('reference', 'EXP-'.$expense->id)->update([
            'description' => $fresh->description,
            'amount' => $fresh->amount,
            'category' => $fresh->expenseCategory?->slug ?? 'other',
        ]);

        return back();
    }

    /**
     * Validate the expense form and resolve the category name to a category_id.
     *
     * @return array<string, mixed>
     */
    private function validated(Request $request): array
    {
        $data = $request->validate([
            'category' => 'required|string|max:100',
            'description' => 'required|string|max:255',
            'amount' => 'required|integer|min:1',
            'date' => 'required|date',
            'vendor' => 'nullable|string|max:150',
            'invoice_ref' => 'nullable|string|max:100',
            'notes' => 'nullable|string|max:500',
        ]);

        $category = ExpenseCategory::firstOrCreate(
            ['slug' => Str::slug($data['category'], '-')],
            ['name' => $data['category']],
        );

        // The legacy `category` column carries a CHECK constraint limited to a
        // fixed set of slugs; the real category is tracked via expense_category_id.
        $legacy = ['groceries', 'rent', 'electricity', 'gas', 'supplies', 'other'];
        $legacyCategory = in_array($category->slug, $legacy, true) ? $category->slug : 'other';

        return [
            'expense_category_id' => $category->id,
            'category' => $legacyCategory,
            'description' => $data['description'],
            'amount' => $data['amount'],
            'date' => $data['date'],
            'vendor' => $data['vendor'] ?? null,
            'invoice_ref' => $data['invoice_ref'] ?? null,
            'notes' => $data['notes'] ?? null,
        ];
    }

    public function destroy(Expense $expense): RedirectResponse
    {
        LedgerEntry::where('reference', 'EXP-'.$expense->id)->delete();
        $expense->delete();

        return back();
    }

    private function format(Expense $e): array
    {
        return [
            'id' => $e->id,
            'expense_category_id' => $e->expense_category_id,
            'category' => $e->expenseCategory?->slug ?? $e->category,
            'category_name' => $e->expenseCategory?->name ?? $e->category,
            'description' => $e->description,
            'amount' => $e->amount,
            'date' => $e->date->toDateString(),
            'vendor' => $e->vendor,
            'invoice_ref' => $e->invoice_ref,
            'notes' => $e->notes,
        ];
    }
}
