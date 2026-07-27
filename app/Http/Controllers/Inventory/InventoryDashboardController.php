<?php

namespace App\Http\Controllers\Inventory;

use App\Http\Controllers\Controller;
use App\Models\InventoryCategory;
use App\Models\InventoryItem;
use App\Models\Supplier;
use Inertia\Inertia;
use Inertia\Response;

class InventoryDashboardController extends Controller
{
    public function index(): Response
    {
        $items = InventoryItem::with(['partCategory', 'supplier'])
            ->where('is_active', true)
            ->orderBy('name')
            ->get()
            ->map(fn (InventoryItem $i) => [
                'id' => $i->id,
                'name' => $i->name,
                'description' => $i->description,
                'category_id' => $i->category_id,
                'category_name' => $i->partCategory?->name,
                'quantity' => (float) $i->quantity,
                'min_quantity' => (float) $i->min_quantity,
                'price' => (float) $i->price,
                'supplier_id' => $i->supplier_id,
                'supplier_name' => $i->supplier?->name,
                'location' => $i->location,
                'notes' => $i->notes,
                'low_stock' => (float) $i->quantity <= (float) $i->min_quantity,
            ]);

        $categories = InventoryCategory::orderBy('name')->get()->map(fn ($c) => [
            'id' => $c->id,
            'name' => $c->name,
        ]);

        $suppliers = Supplier::orderBy('name')->get()->map(fn ($s) => [
            'id' => $s->id,
            'name' => $s->name,
        ]);

        return Inertia::render('inventory/index', [
            'items' => $items,
            'categories' => $categories,
            'suppliers' => $suppliers,
        ]);
    }
}
