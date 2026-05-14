import { useEffect, useMemo, useState } from 'react';
import { Plus, Search, Edit, Trash2, AlertCircle, Package, X, Save } from 'lucide-react';
import type { RawMaterial } from '../../types/entities';
import {
  createRawMaterial,
  deleteRawMaterial,
  subscribeRawMaterials,
  updateRawMaterial,
} from '../../lib/db';
import { UNIT_OPTIONS } from '../../lib/constants';

type RawMaterialFormState = {
  name: string;
  quantity: string;
  unit: string;
  minStock: string;
  batchNumber: string;
  expiryDate: string;
  supplier: string;
  costPerUnit: string;
};

const emptyForm: RawMaterialFormState = {
  name: '',
  quantity: '0',
  unit: 'kg',
  minStock: '0',
  batchNumber: '',
  expiryDate: '',
  supplier: '',
  costPerUnit: '0',
};

const toDateInputValue = (value?: number) => {
  if (!value) return '';
  return new Date(value).toISOString().slice(0, 10);
};

const parseNumber = (value: string) => Number(value || 0);

export function RawMaterials() {
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState<RawMaterial | null>(null);
  const [materials, setMaterials] = useState<RawMaterial[]>([]);
  const [form, setForm] = useState<RawMaterialFormState>(emptyForm);

  useEffect(() => {
    const unsubscribe = subscribeRawMaterials((value) => {
      setMaterials(value ?? []);
    });

    return unsubscribe;
  }, []);

  const filteredMaterials = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return materials;

    return materials.filter((material) =>
      [material.name, material.category, material.supplier, material.batchNumber]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(query)),
    );
  }, [materials, searchQuery]);

  const isExpiringSoon = (expiryDate?: number) => {
    if (!expiryDate) return false;
    const daysUntilExpiry = Math.floor((expiryDate - Date.now()) / (1000 * 60 * 60 * 24));
    return daysUntilExpiry <= 30;
  };

  const isLowStock = (quantity: number, minStock: number) => quantity <= minStock;

  const openCreateModal = () => {
    setEditingMaterial(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEditModal = (material: RawMaterial) => {
    setEditingMaterial(material);
    setForm({
      name: material.name ?? '',
      quantity: String(material.quantity ?? 0),
      unit: material.unit ?? 'kg',
      minStock: String(material.minStock ?? 0),
      batchNumber: material.batchNumber ?? '',
      expiryDate: toDateInputValue(material.expiryDate),
      supplier: material.supplier ?? '',
      costPerUnit: String(material.costPerUnit ?? 0),
    });
    setShowModal(true);
  };

  const closeModal = () => {
    if (saving) return;
    setShowModal(false);
    setEditingMaterial(null);
    setForm(emptyForm);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);

    try {
      const payload = {
        name: form.name.trim(),
        quantity: parseNumber(form.quantity),
        unit: form.unit.trim(),
        minStock: parseNumber(form.minStock),
        batchNumber: form.batchNumber.trim(),
        expiryDate: form.expiryDate ? new Date(form.expiryDate).getTime() : undefined,
        supplier: form.supplier.trim(),
        costPerUnit: parseNumber(form.costPerUnit),
      } as RawMaterial;

      if (editingMaterial?.id) {
        await updateRawMaterial(editingMaterial.id, {
          ...editingMaterial,
          ...payload,
        });
      } else {
        await createRawMaterial(payload);
      }

      closeModal();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (material: RawMaterial) => {
    if (!material.id) return;

    const confirmed = window.confirm(`Delete ${material.name}?`);
    if (!confirmed) return;

    await deleteRawMaterial(material.id);
  };

  const totalValue = useMemo(
    () => materials.reduce((sum, material) => sum + material.quantity * (material.costPerUnit ?? 0), 0),
    [materials],
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1>Raw Materials</h1>
          <p className="text-muted-foreground mt-1">Manage ingredients and supplies with batch tracking</p>
        </div>
        <button
          onClick={openCreateModal}
          className="bg-primary text-primary-foreground px-4 py-2 rounded-lg flex items-center gap-2 hover:opacity-90"
        >
          <Plus className="w-5 h-5" />
          Add Material
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-card rounded-lg border border-border p-4">
          <div className="flex items-center gap-3">
            <div className="bg-red-600 p-3 rounded-lg">
              <Package className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-muted-foreground">Total Items</p>
              <h3>{materials.length}</h3>
            </div>
          </div>
        </div>
        <div className="bg-card rounded-lg border border-border p-4">
          <div className="flex items-center gap-3">
            <div className="bg-orange-600 p-3 rounded-lg">
              <AlertCircle className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-muted-foreground">Low Stock</p>
              <h3>{materials.filter((material) => isLowStock(material.quantity, material.minStock ?? 0)).length}</h3>
            </div>
          </div>
        </div>
        <div className="bg-card rounded-lg border border-border p-4">
          <div className="flex items-center gap-3">
            <div className="bg-yellow-600 p-3 rounded-lg">
              <AlertCircle className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-muted-foreground">Expiring Soon</p>
              <h3>{materials.filter((material) => isExpiringSoon(material.expiryDate)).length}</h3>
            </div>
          </div>
        </div>
        <div className="bg-card rounded-lg border border-border p-4">
          <div className="flex items-center gap-3">
            <div className="bg-green-600 p-3 rounded-lg">
              <Package className="w-5 h-5 text-white" />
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
              placeholder="Search materials by name, category, batch number, or supplier..."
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
                <th className="text-left p-4">Material Name</th>
                <th className="text-left p-4">Category</th>
                <th className="text-left p-4">Quantity</th>
                <th className="text-left p-4">Batch #</th>
                <th className="text-left p-4">Expiry Date</th>
                <th className="text-left p-4">Supplier</th>
                <th className="text-left p-4">Cost/Unit</th>
                <th className="text-left p-4">Status</th>
                <th className="text-left p-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredMaterials.length === 0 ? (
                <tr>
                  <td className="p-6 text-center text-muted-foreground" colSpan={9}>
                    No raw materials found.
                  </td>
                </tr>
              ) : (
                filteredMaterials.map((material) => (
                  <tr key={material.id} className="border-b border-border hover:bg-muted/50">
                    <td className="p-4">{material.name}</td>
                    <td className="p-4">
                      <span className="bg-secondary text-secondary-foreground px-2 py-1 rounded text-sm">
                        {material.category || 'Uncategorized'}
                      </span>
                    </td>
                    <td className="p-4">
                      {material.quantity} {material.unit}
                    </td>
                    <td className="p-4">
                      <code className="text-sm bg-muted px-2 py-1 rounded">{material.batchNumber || '-'}</code>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        {isExpiringSoon(material.expiryDate) && (
                          <AlertCircle className="w-4 h-4 text-orange-600" />
                        )}
                        {material.expiryDate ? new Date(material.expiryDate).toLocaleDateString() : '-'}
                      </div>
                    </td>
                    <td className="p-4">{material.supplier || '-'}</td>
                    <td className="p-4">₱{(material.costPerUnit ?? 0).toLocaleString()}</td>
                    <td className="p-4">
                      {isLowStock(material.quantity, material.minStock ?? 0) ? (
                        <span className="bg-orange-100 text-orange-700 px-2 py-1 rounded text-sm">
                          Low Stock
                        </span>
                      ) : (
                        <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-sm">
                          In Stock
                        </span>
                      )}
                    </td>
                    <td className="p-4">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(material)}
                          className="text-blue-600 hover:text-blue-800"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(material)}
                          className="text-red-600 hover:text-red-800"
                        >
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
                <h2>{editingMaterial ? 'Edit Material' : 'Add Material'}</h2>
                <p className="text-sm text-muted-foreground">{editingMaterial ? 'Update the selected raw material.' : 'Create a new raw material record.'}</p>
              </div>
              <button type="button" onClick={closeModal} className="p-2 rounded-lg hover:bg-muted">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="space-y-2">
                <span className="text-sm">Material Name</span>
                <input
                  required
                  value={form.name}
                  onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                  className="w-full rounded-lg border border-border bg-input-background px-3 py-2"
                />
              </label>

              <label className="space-y-2">
                <span className="text-sm">Quantity</span>
                <input
                  type="number"
                  min="0"
                  
                  required
                  value={form.quantity}
                  onChange={(event) => setForm((current) => ({ ...current, quantity: event.target.value }))}
                  className="w-full rounded-lg border border-border bg-input-background px-3 py-2"
                />
              </label>

              <label className="space-y-2">
                <span className="text-sm">Unit</span>
                <select
                  required
                  value={form.unit}
                  onChange={(event) => setForm((current) => ({ ...current, unit: event.target.value }))}
                  className="w-full rounded-lg border border-border bg-input-background px-3 py-2"
                >
                  {UNIT_OPTIONS.map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-2">
                <span className="text-sm">Minimum Stock</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.minStock}
                  onChange={(event) => setForm((current) => ({ ...current, minStock: event.target.value }))}
                  className="w-full rounded-lg border border-border bg-input-background px-3 py-2"
                />
              </label>

              <label className="space-y-2">
                <span className="text-sm">Batch Number</span>
                <input
                  value={form.batchNumber}
                  onChange={(event) => setForm((current) => ({ ...current, batchNumber: event.target.value }))}
                  className="w-full rounded-lg border border-border bg-input-background px-3 py-2"
                />
              </label>

              <label className="space-y-2">
                <span className="text-sm">Expiry Date</span>
                <input
                  type="date"
                  value={form.expiryDate}
                  onChange={(event) => setForm((current) => ({ ...current, expiryDate: event.target.value }))}
                  className="w-full rounded-lg border border-border bg-input-background px-3 py-2"
                />
              </label>

              <label className="space-y-2">
                <span className="text-sm">Supplier</span>
                <input
                  value={form.supplier}
                  onChange={(event) => setForm((current) => ({ ...current, supplier: event.target.value }))}
                  className="w-full rounded-lg border border-border bg-input-background px-3 py-2"
                />
              </label>

              <label className="space-y-2">
                <span className="text-sm">Cost / Unit</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.costPerUnit}
                  onChange={(event) => setForm((current) => ({ ...current, costPerUnit: event.target.value }))}
                  className="w-full rounded-lg border border-border bg-input-background px-3 py-2"
                />
              </label>

              <div className="md:col-span-2 flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 rounded-lg border border-border hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-primary text-primary-foreground px-4 py-2 rounded-lg flex items-center gap-2 hover:opacity-90 disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving...' : editingMaterial ? 'Update Material' : 'Create Material'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
