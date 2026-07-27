<?php

namespace App\Http\Controllers\Inventory;

use App\Http\Controllers\Controller;
use App\Models\InventoryCategory;
use App\Models\InventoryItem;
use App\Models\InventoryUnit;
use App\Services\InventoryService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class InventoryItemController extends Controller
{
    public function index(Request $request): Response
    {
        $query = InventoryItem::with(['inventoryCategory', 'inventoryUnit'])
            ->where('is_active', true)
            ->orderBy('name');

        if ($request->filled('category')) {
            $query->where('inventory_category_id', $request->category);
        }

        if ($request->filled('search')) {
            $query->where('name', 'like', '%'.$request->search.'%');
        }

        $items = $query->get()->map(fn ($i) => $this->format($i));
        $alerts = InventoryService::getAlerts();

        $categories = InventoryCategory::orderBy('name')->get()->map(fn ($c) => [
            'id' => $c->id,
            'name' => $c->name,
            'slug' => $c->slug,
        ]);

        $units = InventoryUnit::orderBy('name')->get()->map(fn ($u) => [
            'id' => $u->id,
            'name' => $u->name,
            'slug' => $u->slug,
        ]);

        return Inertia::render('inventory/items', [
            'items' => $items,
            'alerts' => $alerts,
            'categories' => $categories,
            'units' => $units,
        ]);
    }

    public function storeCategory(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => 'required|string|max:100',
        ]);

        InventoryCategory::firstOrCreate(
            ['slug' => Str::slug($data['name'], '-')],
            ['name' => $data['name']],
        );

        return back();
    }

    public function storeUnit(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => 'required|string|max:100',
        ]);

        InventoryUnit::create([
            'name' => $data['name'],
            'slug' => Str::slug($data['name'], '-'),
        ]);

        return back();
    }

    public function store(Request $request): RedirectResponse
    {
        InventoryItem::create($this->validated($request));

        return back();
    }

    public function update(Request $request, InventoryItem $inventoryItem): RedirectResponse
    {
        $inventoryItem->update($this->validated($request));

        return back();
    }

    /**
     * Validate the parts form and resolve the category name to a category_id.
     *
     * @return array<string, mixed>
     */
    private function validated(Request $request): array
    {
        $data = $request->validate([
            'name' => 'required|string|max:150',
            'description' => 'nullable|string|max:500',
            'category' => 'required|string|max:100',
            'quantity' => 'nullable|numeric|min:0',
            'min_quantity' => 'nullable|numeric|min:0',
            'price' => 'nullable|numeric|min:0',
            'supplier_id' => 'nullable|exists:suppliers,id',
            'location' => 'nullable|string|max:150',
            'notes' => 'nullable|string|max:500',
        ]);

        $category = InventoryCategory::firstOrCreate(
            ['slug' => Str::slug($data['category'], '-')],
            ['name' => $data['category']],
        );

        return [
            'name' => $data['name'],
            'description' => $data['description'] ?? null,
            'category_id' => $category->id,
            'category' => $category->slug,
            'quantity' => $data['quantity'] ?? 0,
            'min_quantity' => $data['min_quantity'] ?? 0,
            'price' => $data['price'] ?? 0,
            'supplier_id' => $data['supplier_id'] ?? null,
            'location' => $data['location'] ?? null,
            'notes' => $data['notes'] ?? null,
            'is_active' => true,
        ];
    }

    public function destroy(InventoryItem $inventoryItem): RedirectResponse
    {
        $inventoryItem->delete();

        return back();
    }

    private function format(InventoryItem $i): array
    {
        return [
            'id' => $i->id,
            'name' => $i->name,
            'unit' => $i->inventoryUnit?->slug ?? $i->unit,
            'unit_name' => $i->inventoryUnit?->name ?? $i->unit,
            'inventory_unit_id' => $i->inventory_unit_id,
            'cost_per_unit' => $i->cost_per_unit,
            'current_stock' => (float) $i->current_stock,
            'min_stock_level' => (float) $i->min_stock_level,
            'category' => $i->inventoryCategory?->slug ?? $i->category,
            'category_name' => $i->inventoryCategory?->name ?? $i->category,
            'inventory_category_id' => $i->inventory_category_id,
            'is_active' => $i->is_active,
            'last_restocked' => $i->last_restocked?->toDateString(),
            'created_at' => $i->created_at->toDateString(),
        ];
    }
}
