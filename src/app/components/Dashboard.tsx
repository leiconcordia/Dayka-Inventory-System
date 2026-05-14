import { useEffect, useMemo, useState } from 'react';
import { Package, ShoppingCart, AlertTriangle, TrendingUp, DollarSign, Trash2 } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { subscribeRawMaterials, subscribeFinishedGoods, subscribeWaste } from '../../lib/db';
import type { RawMaterial, FinishedGood, Waste } from '../../types/entities';

export function Dashboard() {
  const [rawMaterials, setRawMaterials] = useState<RawMaterial[]>([]);
  const [finishedGoods, setFinishedGoods] = useState<FinishedGood[]>([]);
  const [wasteEntries, setWasteEntries] = useState<Waste[]>([]);

  useEffect(() => {
    const unsub1 = subscribeRawMaterials((data) => setRawMaterials(data ?? []));
    const unsub2 = subscribeFinishedGoods((data) => setFinishedGoods(data ?? []));
    const unsub3 = subscribeWaste((data) => setWasteEntries(data ?? []));

    return () => {
      unsub1();
      unsub2();
      unsub3();
    };
  }, []);

  const stats = useMemo(() => {
    const lowStockRaw = rawMaterials.filter((m) => m.quantity < (m.minStock ?? 0)).length;
    const totalRawValue = rawMaterials.reduce((sum, m) => sum + m.quantity * (m.costPerUnit ?? 0), 0);
    const totalFinishedValue = finishedGoods.reduce((sum, g) => sum + g.quantity * (g.price ?? 0), 0);
    const totalWasteCost = wasteEntries.reduce((sum, w) => sum + (w.costImpact ?? 0), 0);

    return [
      { title: 'Raw Materials', value: rawMaterials.length.toString(), subtitle: 'Total Items', icon: Package, color: 'bg-red-600' },
      { title: 'Finished Goods', value: finishedGoods.length.toString(), subtitle: 'In Stock', icon: ShoppingCart, color: 'bg-red-500' },
      { title: 'Low Stock Alerts', value: lowStockRaw.toString(), subtitle: 'Need Reorder', icon: AlertTriangle, color: 'bg-orange-600' },
      { title: 'Raw Materials Value', value: `₱${totalRawValue.toLocaleString()}`, subtitle: 'Inventory', icon: TrendingUp, color: 'bg-green-600' },
      { title: 'Finished Goods Value', value: `₱${totalFinishedValue.toLocaleString()}`, subtitle: 'In Stock', icon: DollarSign, color: 'bg-blue-600' },
      { title: 'Waste Cost', value: `₱${totalWasteCost.toLocaleString()}`, subtitle: 'Total', icon: Trash2, color: 'bg-purple-600' }
    ];
  }, [rawMaterials, finishedGoods, wasteEntries]);

  const spoilageData = useMemo(() => {
    const byProduct: Record<string, number> = {};
    wasteEntries.forEach((entry) => {
      byProduct[entry.itemName] = (byProduct[entry.itemName] ?? 0) + entry.quantity;
    });
    return Object.entries(byProduct).map(([name, value]) => ({ name, value }));
  }, [wasteEntries]);

  const COLORS = ['#dc2626', '#ef4444', '#f87171', '#fca5a5', '#fee2e2'];

  return (
    <div className="space-y-6">
      <div>
        <h1>Dashboard</h1>
        <p className="text-muted-foreground mt-1">Welcome to Dayka Bakeshop Inventory System</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {stats.map((stat) => (
          <div key={stat.title} className="bg-card rounded-lg border border-border p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-muted-foreground">{stat.title}</p>
                <h2 className="mt-2">{stat.value}</h2>
                <p className="text-muted-foreground mt-1">{stat.subtitle}</p>
              </div>
              <div className={`${stat.color} p-3 rounded-lg`}>
                <stat.icon className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card rounded-lg border border-border p-6">
          <h3 className="mb-4">Inventory Status</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg border border-green-200">
              <span className="text-green-900">In Stock</span>
              <span className="font-bold text-green-700">{finishedGoods.filter((g) => g.status === 'fresh').length}</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-orange-50 rounded-lg border border-orange-200">
              <span className="text-orange-900">Near Expiry</span>
              <span className="font-bold text-orange-700">{finishedGoods.filter((g) => g.status === 'near_expiry').length}</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-red-50 rounded-lg border border-red-200">
              <span className="text-red-900">Expired</span>
              <span className="font-bold text-red-700">{finishedGoods.filter((g) => g.status === 'expired').length}</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg border border-gray-200">
              <span className="text-gray-900">Reserved</span>
              <span className="font-bold text-gray-700">{finishedGoods.filter((g) => g.status === 'reserved').length}</span>
            </div>
          </div>
        </div>

        <div className="bg-card rounded-lg border border-border p-6">
          <h3 className="mb-4">Waste Breakdown</h3>
          {spoilageData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={spoilageData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={(entry) => `${entry.name}: ${entry.value.toFixed(1)}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {spoilageData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-250 flex items-center justify-center text-muted-foreground">
              No waste data recorded yet
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-card rounded-lg border border-border p-6">
          <h3 className="mb-4">Top Raw Materials</h3>
          <div className="space-y-2">
            {rawMaterials.slice(0, 5).map((m) => (
              <div key={m.id} className="flex justify-between items-center p-2 bg-muted rounded">
                <span className="text-sm">{m.name}</span>
                <span className="font-semibold">{m.quantity} {m.unit}</span>
              </div>
            ))}
            {rawMaterials.length === 0 && (
              <p className="text-sm text-muted-foreground">No raw materials recorded</p>
            )}
          </div>
        </div>

        <div className="bg-card rounded-lg border border-border p-6">
          <h3 className="mb-4">Top Products</h3>
          <div className="space-y-2">
            {finishedGoods.slice(0, 5).map((g) => (
              <div key={g.id} className="flex justify-between items-center p-2 bg-muted rounded">
                <span className="text-sm">{g.name}</span>
                <span className="font-semibold">{g.quantity} {g.unit}</span>
              </div>
            ))}
            {finishedGoods.length === 0 && (
              <p className="text-sm text-muted-foreground">No products recorded</p>
            )}
          </div>
        </div>

        <div className="bg-card rounded-lg border border-border p-6">
          <h3 className="mb-4">Recent Waste</h3>
          <div className="space-y-2">
            {wasteEntries.slice(0, 5).map((w) => (
              <div key={w.id} className="flex justify-between items-center p-2 bg-muted rounded">
                <span className="text-sm">{w.itemName}</span>
                <span className="font-semibold text-red-600">₱{(w.costImpact ?? 0).toLocaleString()}</span>
              </div>
            ))}
            {wasteEntries.length === 0 && (
              <p className="text-sm text-muted-foreground">No waste recorded</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
