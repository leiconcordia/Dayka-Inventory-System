import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Plus, Search, Edit, Trash2, ShoppingBag, TrendingUp, X, Save } from 'lucide-react';
import type { FinishedGood, Recipe } from '../../types/entities';
import {
  createFinishedGood,
  deleteFinishedGood,
  subscribeFinishedGoods,
  updateFinishedGood,
  getAllRecipes,
} from '../../lib/db';
import { UNIT_OPTIONS } from '../../lib/constants';

type FinishedGoodFormState = {
  name: string;
  category: string;
  quantity: string;
  unit: string;
  price: string;
  productionDate: string;
  shelfLifeDays: string;
  status: 'fresh' | 'near_expiry' | 'expired' | 'reserved';
  recipeId: string;
};

const emptyForm: FinishedGoodFormState = {
  name: '',
  category: '',
  quantity: '0',
  unit: 'pcs',
  price: '0',
  productionDate: '',
  shelfLifeDays: '0',
  status: 'fresh',
  recipeId: '',
};

const parseNumber = (value: string) => Number(value || 0);
const toDateInputValue = (value?: number) => (value ? new Date(value).toISOString().slice(0, 10) : '');

const getStatusLabel = (status?: FinishedGood['status']) => {
  switch (status) {
    case 'expired':
      return 'Expired';
    case 'near_expiry':
      return 'Near Expiry';
    case 'reserved':
      return 'Reserved';
    default:
      return 'Fresh';
  }
};

export function FinishedGoods() {
  const [searchQuery, setSearchQuery] = useState('');
  const [items, setItems] = useState<FinishedGood[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingItem, setEditingItem] = useState<FinishedGood | null>(null);
  const [form, setForm] = useState<FinishedGoodFormState>(emptyForm);
  const [loadingRecipes, setLoadingRecipes] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeFinishedGoods((value) => {
      setItems(value ?? []);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    const loadRecipes = async () => {
      setLoadingRecipes(true);
      try {
        const loadedRecipes = await getAllRecipes();
        setRecipes(loadedRecipes);
      } finally {
        setLoadingRecipes(false);
      }
    };

    loadRecipes();
  }, []);

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return items;

    return items.filter((item) =>
      [item.name, item.category, item.unit, item.status]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(query)),
    );
  }, [items, searchQuery]);

  const totalValue = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity * (item.price ?? 0), 0),
    [items],
  );

  const freshItems = items.filter((item) => item.status === 'fresh').length;
  const nearExpiryItems = items.filter((item) => item.status === 'near_expiry').length;

  const openCreateModal = () => {
    setEditingItem(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEditModal = (item: FinishedGood) => {
    setEditingItem(item);
    setForm({
      name: item.name ?? '',
      category: item.category ?? '',
      quantity: String(item.quantity ?? 0),
      unit: item.unit ?? 'pcs',
      price: String(item.price ?? 0),
      productionDate: toDateInputValue(item.productionDate),
      shelfLifeDays: String(item.shelfLifeDays ?? 0),
      status: item.status ?? 'fresh',
      recipeId: item.recipeId ?? '',
    });
    setShowModal(true);
  };

  const closeModal = () => {
    if (saving) return;
    setShowModal(false);
    setEditingItem(null);
    setForm(emptyForm);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);

    try {
      const payload: Omit<FinishedGood, 'id'> = {
        name: form.name.trim(),
        category: form.category.trim(),
        quantity: parseNumber(form.quantity),
        unit: form.unit.trim(),
        price: parseNumber(form.price),
        productionDate: form.productionDate ? new Date(form.productionDate).getTime() : undefined,
        shelfLifeDays: parseNumber(form.shelfLifeDays),
        status: form.status,
        recipeId: form.recipeId.trim() || undefined,
      };

      if (editingItem?.id) {
        await updateFinishedGood(editingItem.id, payload as FinishedGood);
      } else {
        await createFinishedGood(payload as FinishedGood);
      }

      closeModal();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: FinishedGood) => {
    if (!item.id) return;
    if (!window.confirm(`Delete ${item.name}?`)) return;
    await deleteFinishedGood(item.id);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1>Finished Goods</h1>
          <p className="text-muted-foreground mt-1">Manage baked products ready for sale</p>
        </div>
        <button
          onClick={openCreateModal}
          className="bg-primary text-primary-foreground px-4 py-2 rounded-lg flex items-center gap-2 hover:opacity-90"
        >
          <Plus className="w-5 h-5" />
          Add Product
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-card rounded-lg border border-border p-4">
          <div className="flex items-center gap-3">
            <div className="bg-red-600 p-3 rounded-lg">
              <ShoppingBag className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-muted-foreground">Total Products</p>
              <h3>{items.length}</h3>
            </div>
          </div>
        </div>
        <div className="bg-card rounded-lg border border-border p-4">
          <div className="flex items-center gap-3">
            <div className="bg-green-600 p-3 rounded-lg">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-muted-foreground">Fresh Items</p>
              <h3>{freshItems}</h3>
            </div>
          </div>
        </div>
        <div className="bg-card rounded-lg border border-border p-4">
          <div className="flex items-center gap-3">
            <div className="bg-orange-600 p-3 rounded-lg">
              <ShoppingBag className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-muted-foreground">Near Expiry</p>
              <h3>{nearExpiryItems}</h3>
            </div>
          </div>
        </div>
        <div className="bg-card rounded-lg border border-border p-4">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-3 rounded-lg">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-muted-foreground">Total Value</p>
              <h3>₱{totalValue.toLocaleString()}</h3>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-card rounded-lg border border-border">
        <div className="p-4 border-b border-border">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-5 h-5" />
            <input
              type="text"
              placeholder="Search products..."
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-input-background rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted">
              <tr>
                <th className="text-left p-4">Product Name</th>
                <th className="text-left p-4">Category</th>
                <th className="text-left p-4">Quantity</th>
                <th className="text-left p-4">Price</th>
                <th className="text-left p-4">Production Date</th>
                <th className="text-left p-4">Shelf Life</th>
                <th className="text-left p-4">Status</th>
                <th className="text-left p-4">Total Value</th>
                <th className="text-left p-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.length === 0 ? (
                <tr>
                  <td className="p-6 text-center text-muted-foreground" colSpan={9}>
                    No finished goods found.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr key={item.id} className="border-b border-border hover:bg-muted/50">
                    <td className="p-4">{item.name}</td>
                    <td className="p-4">
                      <span className="bg-secondary text-secondary-foreground px-2 py-1 rounded text-sm">
                        {item.category || 'Uncategorized'}
                      </span>
                    </td>
                    <td className="p-4">
                      {item.quantity} {item.unit}
                    </td>
                    <td className="p-4">₱{(item.price ?? 0).toLocaleString()}</td>
                    <td className="p-4">{item.productionDate ? new Date(item.productionDate).toLocaleDateString() : '-'}</td>
                    <td className="p-4">{item.shelfLifeDays ?? 0} days</td>
                    <td className="p-4">
                      {getStatusLabel(item.status) === 'Fresh' && <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-sm">Fresh</span>}
                      {getStatusLabel(item.status) === 'Near Expiry' && <span className="bg-orange-100 text-orange-700 px-2 py-1 rounded text-sm">Near Expiry</span>}
                      {getStatusLabel(item.status) === 'Expired' && <span className="bg-red-100 text-red-700 px-2 py-1 rounded text-sm">Expired</span>}
                      {getStatusLabel(item.status) === 'Reserved' && <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded text-sm">Reserved</span>}
                    </td>
                    <td className="p-4">₱{(item.quantity * (item.price ?? 0)).toLocaleString()}</td>
                    <td className="p-4">
                      <div className="flex gap-2">
                        <button type="button" onClick={() => openEditModal(item)} className="text-blue-600 hover:text-blue-800">
                          <Edit className="w-4 h-4" />
                        </button>
                        <button type="button" onClick={() => handleDelete(item)} className="text-red-600 hover:text-red-800">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-card border border-border shadow-xl">
            <div className="flex items-center justify-between border-b border-border p-4">
              <div>
                <h2>{editingItem ? 'Edit Product' : 'Add Product'}</h2>
                <p className="text-sm text-muted-foreground">Create or update a finished good record.</p>
              </div>
              <button type="button" onClick={closeModal} className="p-2 rounded-lg hover:bg-muted">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="space-y-2">
                <span className="text-sm">Recipe</span>
                <select value={form.recipeId} onChange={(event) => {
                  const recipeId = event.target.value;
                  setForm((current) => ({ ...current, recipeId }));
                  const recipe = recipes.find(r => r.id === recipeId);
                  if (recipe) {
                    setForm((current) => ({ ...current, name: recipe.productName || current.name, category: recipe.category || current.category }));
                  }
                }} className="w-full rounded-lg border border-border bg-input-background px-3 py-2" disabled={loadingRecipes}>
                  <option value="">-- Select Recipe (Optional) --</option>
                  {recipes.map((recipe) => (
                    <option key={recipe.id} value={recipe.id}>
                      {recipe.productName}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-2">
                <span className="text-sm">Category</span>
                <input value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))} className="w-full rounded-lg border border-border bg-input-background px-3 py-2" />
              </label>
              <label className="space-y-2">
                <span className="text-sm">Quantity</span>
                <input type="number" min="0" step="1" required value={form.quantity} onChange={(event) => setForm((current) => ({ ...current, quantity: event.target.value }))} className="w-full rounded-lg border border-border bg-input-background px-3 py-2" />
              </label>
              <label className="space-y-2">
                <span className="text-sm">Unit</span>
                <select required value={form.unit} onChange={(event) => setForm((current) => ({ ...current, unit: event.target.value }))} className="w-full rounded-lg border border-border bg-input-background px-3 py-2">
                  {UNIT_OPTIONS.map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-2">
                <span className="text-sm">Price</span>
                <input type="number" min="0" step="1" required value={form.price} onChange={(event) => setForm((current) => ({ ...current, price: event.target.value }))} className="w-full rounded-lg border border-border bg-input-background px-3 py-2" />
              </label>
              <label className="space-y-2">
                <span className="text-sm">Production Date</span>
                <input type="date" value={form.productionDate} onChange={(event) => setForm((current) => ({ ...current, productionDate: event.target.value }))} className="w-full rounded-lg border border-border bg-input-background px-3 py-2" />
              </label>
              <label className="space-y-2">
                <span className="text-sm">Shelf Life (days)</span>
                <input type="number" min="0" step="1" value={form.shelfLifeDays} onChange={(event) => setForm((current) => ({ ...current, shelfLifeDays: event.target.value }))} className="w-full rounded-lg border border-border bg-input-background px-3 py-2" />
              </label>
              <label className="space-y-2">
                <span className="text-sm">Status</span>
                <select value={form.status} onChange={(event) => setForm((current) => ({ ...current, status: event.target.value as FinishedGoodFormState['status'] }))} className="w-full rounded-lg border border-border bg-input-background px-3 py-2">
                  <option value="fresh">Fresh</option>
                  <option value="near_expiry">Near Expiry</option>
                  <option value="expired">Expired</option>
                  <option value="reserved">Reserved</option>
                </select>
              </label>

              <div className="md:col-span-2 flex items-center justify-end gap-3 pt-2">
                <button type="button" onClick={closeModal} className="px-4 py-2 rounded-lg border border-border hover:bg-muted">Cancel</button>
                <button type="submit" disabled={saving} className="bg-primary text-primary-foreground px-4 py-2 rounded-lg flex items-center gap-2 hover:opacity-90 disabled:opacity-60">
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving...' : editingItem ? 'Update Product' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
