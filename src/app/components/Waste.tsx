import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Plus, Search, Trash2, AlertTriangle, TrendingDown, X, Save } from 'lucide-react';
import type { Waste, RawMaterial, FinishedGood } from '../../types/entities';
import { createWasteEntry, deleteWasteEntry, subscribeWaste, updateWasteEntry, getAllRawMaterials, getAllFinishedGoods } from '../../lib/db';
import { UNIT_OPTIONS, WASTE_REASON_OPTIONS } from '../../lib/constants';

type WasteFormState = {
  itemName: string;
  itemType: Waste['itemType'];
  quantity: string;
  unit: string;
  reason: string;
  costImpact: string;
  date: string;
  loggedByUid: string;
  itemId: string;
};

const emptyForm: WasteFormState = {
  itemName: '',
  itemType: 'raw',
  quantity: '0',
  unit: 'pcs',
  reason: '',
  costImpact: '0',
  date: '',
  loggedByUid: '',
  itemId: '',
};

const parseNumber = (value: string) => Number(value || 0);
const toDateInputValue = (value?: number) => (value ? new Date(value).toISOString().slice(0, 10) : '');

export function Waste() {
  const [searchQuery, setSearchQuery] = useState('');
  const [wasteEntries, setWasteEntries] = useState<Waste[]>([]);
  const [rawMaterials, setRawMaterials] = useState<RawMaterial[]>([]);
  const [finishedGoods, setFinishedGoods] = useState<FinishedGood[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingEntry, setEditingEntry] = useState<Waste | null>(null);
  const [form, setForm] = useState<WasteFormState>(emptyForm);
  const [loadingItems, setLoadingItems] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeWaste((value) => {
      setWasteEntries(value ?? []);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    const loadItems = async () => {
      setLoadingItems(true);
      try {
        const materials = await getAllRawMaterials();
        const goods = await getAllFinishedGoods();
        setRawMaterials(materials);
        setFinishedGoods(goods);
      } finally {
        setLoadingItems(false);
      }
    };

    loadItems();
  }, []);

  const filteredEntries = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return wasteEntries;

    return wasteEntries.filter((entry) =>
      [entry.itemName, entry.reason, entry.itemType, entry.loggedByUid].filter(Boolean).some((field) =>
        String(field).toLowerCase().includes(query),
      ),
    );
  }, [wasteEntries, searchQuery]);

  const totalWasteCost = wasteEntries.reduce((sum, entry) => sum + (entry.costImpact ?? 0), 0);
  const rawMaterialWaste = wasteEntries.filter((entry) => entry.itemType === 'raw').length;
  const finishedGoodWaste = wasteEntries.filter((entry) => entry.itemType === 'finished').length;

  const wasteByReason = wasteEntries.reduce((acc, entry) => {
    acc[entry.reason || 'Unspecified'] = (acc[entry.reason || 'Unspecified'] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const topReasons = Object.entries(wasteByReason)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  const openCreateModal = () => {
    setEditingEntry(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEditModal = (entry: Waste) => {
    setEditingEntry(entry);
    setForm({
      itemName: entry.itemName ?? '',
      itemType: entry.itemType ?? 'raw',
      quantity: String(entry.quantity ?? 0),
      unit: entry.unit ?? 'pcs',
      reason: entry.reason ?? '',
      costImpact: String(entry.costImpact ?? 0),
      date: toDateInputValue(entry.date),
      loggedByUid: entry.loggedByUid ?? '',
      itemId: entry.itemId ?? '',
    });
    setShowModal(true);
  };

  const closeModal = () => {
    if (saving) return;
    setShowModal(false);
    setEditingEntry(null);
    setForm(emptyForm);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);

    try {
      const payload: Omit<Waste, 'id'> = {
        itemName: form.itemName.trim(),
        itemType: form.itemType,
        quantity: parseNumber(form.quantity),
        unit: form.unit.trim(),
        reason: form.reason.trim(),
        costImpact: parseNumber(form.costImpact),
        date: form.date ? new Date(form.date).getTime() : undefined,
        loggedByUid: form.loggedByUid.trim() || undefined,
        itemId: form.itemId.trim() || undefined,
      };

      if (editingEntry?.id) {
        await updateWasteEntry(editingEntry.id, payload as Waste);
      } else {
        await createWasteEntry(payload as Waste);
      }

      closeModal();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (entry: Waste) => {
    if (!entry.id) return;
    if (!window.confirm(`Delete waste entry for ${entry.itemName}?`)) return;
    await deleteWasteEntry(entry.id);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1>Waste & Spoilage Management</h1>
          <p className="text-muted-foreground mt-1">Track and analyze waste to reduce losses</p>
        </div>
        <button onClick={openCreateModal} className="bg-primary text-primary-foreground px-4 py-2 rounded-lg flex items-center gap-2 hover:opacity-90">
          <Plus className="w-5 h-5" />
          Log Waste
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-card rounded-lg border border-border p-4"><div className="flex items-center gap-3"><div className="bg-red-600 p-3 rounded-lg"><Trash2 className="w-5 h-5 text-white" /></div><div><p className="text-muted-foreground">Total Waste Cost</p><h3>₱{totalWasteCost.toLocaleString()}</h3></div></div></div>
        <div className="bg-card rounded-lg border border-border p-4"><div className="flex items-center gap-3"><div className="bg-orange-600 p-3 rounded-lg"><AlertTriangle className="w-5 h-5 text-white" /></div><div><p className="text-muted-foreground">Total Entries</p><h3>{wasteEntries.length}</h3></div></div></div>
        <div className="bg-card rounded-lg border border-border p-4"><div className="flex items-center gap-3"><div className="bg-blue-600 p-3 rounded-lg"><TrendingDown className="w-5 h-5 text-white" /></div><div><p className="text-muted-foreground">Raw Materials</p><h3>{rawMaterialWaste} items</h3></div></div></div>
        <div className="bg-card rounded-lg border border-border p-4"><div className="flex items-center gap-3"><div className="bg-purple-600 p-3 rounded-lg"><TrendingDown className="w-5 h-5 text-white" /></div><div><p className="text-muted-foreground">Finished Goods</p><h3>{finishedGoodWaste} items</h3></div></div></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-card rounded-lg border border-border">
          <div className="p-4 border-b border-border">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-5 h-5" />
              <input type="text" placeholder="Search waste entries..." value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} className="w-full pl-10 pr-4 py-2 bg-input-background rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-ring" />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted">
                <tr>
                  <th className="text-left p-4">Item Name</th>
                  <th className="text-left p-4">Type</th>
                  <th className="text-left p-4">Quantity</th>
                  <th className="text-left p-4">Reason</th>
                  <th className="text-left p-4">Cost Impact</th>
                  <th className="text-left p-4">Date</th>
                  <th className="text-left p-4">Logged By</th>
                  <th className="text-left p-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredEntries.length === 0 ? (
                  <tr><td className="p-6 text-center text-muted-foreground" colSpan={8}>No waste entries found.</td></tr>
                ) : (
                  filteredEntries.map((entry) => (
                    <tr key={entry.id} className="border-b border-border hover:bg-muted/50">
                      <td className="p-4">{entry.itemName}</td>
                      <td className="p-4"><span className={`px-2 py-1 rounded text-sm ${entry.itemType === 'raw' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>{entry.itemType === 'raw' ? 'Raw Material' : 'Finished Good'}</span></td>
                      <td className="p-4">{entry.quantity} {entry.unit}</td>
                      <td className="p-4">{entry.reason || '-'}</td>
                      <td className="p-4 text-red-600">₱{(entry.costImpact ?? 0).toLocaleString()}</td>
                      <td className="p-4">{entry.date ? new Date(entry.date).toLocaleDateString() : '-'}</td>
                      <td className="p-4">{entry.loggedByUid || '-'}</td>
                      <td className="p-4">
                        <div className="flex gap-2">
                          <button type="button" onClick={() => openEditModal(entry)} className="text-blue-600 hover:text-blue-800"><Save className="w-4 h-4" /></button>
                          <button type="button" onClick={() => handleDelete(entry)} className="text-red-600 hover:text-red-800"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-card rounded-lg border border-border p-6">
            <h3 className="mb-4">Top Waste Reasons</h3>
            <div className="space-y-3">
              {topReasons.length === 0 ? <p className="text-sm text-muted-foreground">No waste reasons yet.</p> : topReasons.map(([reason, count], index) => (
                <div key={reason} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${index === 0 ? 'bg-red-600' : index === 1 ? 'bg-orange-600' : 'bg-yellow-600'}`} />
                    <span>{reason}</span>
                  </div>
                  <span className="text-muted-foreground">{count} times</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-card rounded-lg border border-border p-6">
            <h3 className="mb-4">Insights</h3>
            <div className="space-y-3 text-muted-foreground">
              <div className="flex gap-2"><AlertTriangle className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" /><p>Burnt items account for the highest single waste event</p></div>
              <div className="flex gap-2"><AlertTriangle className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" /><p>Consider reducing Pandesal production to minimize expiry waste</p></div>
              <div className="flex gap-2"><AlertTriangle className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" /><p>Implement FEFO system to reduce expired raw materials</p></div>
            </div>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-card border border-border shadow-xl">
            <div className="flex items-center justify-between border-b border-border p-4">
              <div>
                <h2>{editingEntry ? 'Edit Waste Entry' : 'Log Waste'}</h2>
                <p className="text-sm text-muted-foreground">Create or update a waste record.</p>
              </div>
              <button type="button" onClick={closeModal} className="p-2 rounded-lg hover:bg-muted"><X className="w-5 h-5" /></button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="space-y-2"><span className="text-sm">Item Name</span><select required value={form.itemId} onChange={(event) => {
                const itemId = event.target.value;
                const [type, id] = itemId.split(':');
                if (type === 'raw') {
                  const material = rawMaterials.find(m => m.id === id);
                  if (material) {
                    setForm((current) => ({ ...current, itemId, itemName: material.name, itemType: 'raw', unit: material.unit }));
                  }
                } else {
                  const good = finishedGoods.find(g => g.id === id);
                  if (good) {
                    setForm((current) => ({ ...current, itemId, itemName: good.name, itemType: 'finished', unit: good.unit }));
                  }
                }
              }} className="w-full rounded-lg border border-border bg-input-background px-3 py-2" disabled={loadingItems}><option value="">-- Select Item --</option><optgroup label="Raw Materials">{rawMaterials.map(m => <option key={`raw:${m.id}`} value={`raw:${m.id}`}>{m.name}</option>)}</optgroup><optgroup label="Finished Goods">{finishedGoods.map(g => <option key={`finished:${g.id}`} value={`finished:${g.id}`}>{g.name}</option>)}</optgroup></select></label>
              <label className="space-y-2"><span className="text-sm">Item Type</span><select value={form.itemType} onChange={(event) => setForm((current) => ({ ...current, itemType: event.target.value as Waste['itemType'] }))} className="w-full rounded-lg border border-border bg-input-background px-3 py-2"><option value="raw">Raw Material</option><option value="finished">Finished Good</option></select></label>
              <label className="space-y-2"><span className="text-sm">Quantity</span><input type="number" min="0"  required value={form.quantity} onChange={(event) => setForm((current) => ({ ...current, quantity: event.target.value }))} className="w-full rounded-lg border border-border bg-input-background px-3 py-2" /></label>
              <label className="space-y-2"><span className="text-sm">Unit</span><select required value={form.unit} onChange={(event) => setForm((current) => ({ ...current, unit: event.target.value }))} className="w-full rounded-lg border border-border bg-input-background px-3 py-2">{UNIT_OPTIONS.map((unit) => (<option key={unit} value={unit}>{unit}</option>))}</select></label>
              <label className="space-y-2"><span className="text-sm">Reason</span><select required value={form.reason} onChange={(event) => setForm((current) => ({ ...current, reason: event.target.value }))} className="w-full rounded-lg border border-border bg-input-background px-3 py-2"><option value="">-- Select Reason --</option>{WASTE_REASON_OPTIONS.map((reason) => (<option key={reason} value={reason}>{reason}</option>))}</select></label>
              <label className="space-y-2"><span className="text-sm">Cost Impact</span><input type="number" min="0" step="1" required value={form.costImpact} onChange={(event) => setForm((current) => ({ ...current, costImpact: event.target.value }))} className="w-full rounded-lg border border-border bg-input-background px-3 py-2" /></label>
              <label className="space-y-2"><span className="text-sm">Date</span><input type="date" value={form.date} onChange={(event) => setForm((current) => ({ ...current, date: event.target.value }))} className="w-full rounded-lg border border-border bg-input-background px-3 py-2" /></label>
              <label className="space-y-2"><span className="text-sm">Logged By UID</span><input value={form.loggedByUid} onChange={(event) => setForm((current) => ({ ...current, loggedByUid: event.target.value }))} className="w-full rounded-lg border border-border bg-input-background px-3 py-2" /></label>

              <div className="md:col-span-2 flex items-center justify-end gap-3 pt-2">
                <button type="button" onClick={closeModal} className="px-4 py-2 rounded-lg border border-border hover:bg-muted">Cancel</button>
                <button type="submit" disabled={saving} className="bg-primary text-primary-foreground px-4 py-2 rounded-lg flex items-center gap-2 hover:opacity-90 disabled:opacity-60"><Save className="w-4 h-4" />{saving ? 'Saving...' : editingEntry ? 'Update Waste' : 'Create Waste'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
