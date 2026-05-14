import { useEffect, useMemo, useState } from 'react';
import { TrendingUp, DollarSign, Package, AlertTriangle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { subscribeRawMaterials, subscribeFinishedGoods, subscribeWaste, subscribeRecipes } from '../../lib/db';
import type { RawMaterial, FinishedGood, Waste, Recipe } from '../../types/entities';

export function Analytics() {
  const [rawMaterials, setRawMaterials] = useState<RawMaterial[]>([]);
  const [finishedGoods, setFinishedGoods] = useState<FinishedGood[]>([]);
  const [wasteEntries, setWasteEntries] = useState<Waste[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);

  useEffect(() => {
    const unsub1 = subscribeRawMaterials((data) => setRawMaterials(data ?? []));
    const unsub2 = subscribeFinishedGoods((data) => setFinishedGoods(data ?? []));
    const unsub3 = subscribeWaste((data) => setWasteEntries(data ?? []));
    const unsub4 = subscribeRecipes((data) => setRecipes(data ?? []));

    return () => {
      unsub1();
      unsub2();
      unsub3();
      unsub4();
    };
  }, []);

  const ingredientCostData = useMemo(() => {
    return rawMaterials
      .sort((a, b) => (b.costPerUnit ?? 0) * b.quantity - (a.costPerUnit ?? 0) * a.quantity)
      .slice(0, 5)
      .map((m) => ({
        name: m.name,
        cost: (m.costPerUnit ?? 0) * m.quantity,
        quantity: m.quantity
      }));
  }, [rawMaterials]);

  const totalIngredientCost = useMemo(() => {
    return rawMaterials.reduce((sum, m) => sum + (m.costPerUnit ?? 0) * m.quantity, 0);
  }, [rawMaterials]);

  const totalSpoilageCost = useMemo(() => {
    return wasteEntries.reduce((sum, w) => sum + (w.costImpact ?? 0), 0);
  }, [wasteEntries]);

  const spoilageByProduct = useMemo(() => {
    const byProduct: Record<string, { count: number; cost: number }> = {};
    wasteEntries.forEach((w) => {
      if (!byProduct[w.itemName]) {
        byProduct[w.itemName] = { count: 0, cost: 0 };
      }
      byProduct[w.itemName].count += w.quantity;
      byProduct[w.itemName].cost += w.costImpact ?? 0;
    });
    return Object.entries(byProduct)
      .map(([product, data]) => ({ product, ...data }))
      .sort((a, b) => b.cost - a.cost);
  }, [wasteEntries]);

  const avgProfitMargin = useMemo(() => {
    if (finishedGoods.length === 0) return 0;
    const margins = finishedGoods
      .map((g) => {
        const recipeId = g.recipeId;
        const recipe = recipes.find((r) => r.id === recipeId);
        if (!recipe || !g.price) return 0;
        return ((g.price - (recipe.costPerUnit ?? 0)) / g.price) * 100;
      })
      .filter((m) => m > 0);
    return margins.length > 0 ? margins.reduce((a, b) => a + b, 0) / margins.length : 0;
  }, [finishedGoods, recipes]);

  const productCosting = useMemo(() => {
    return finishedGoods
      .map((g) => {
        const recipe = recipes.find((r) => r.id === g.recipeId);
        const ingredientCost = recipe?.costPerUnit ?? 0;
        const sellingPrice = g.price ?? 0;
        const margin = sellingPrice > 0 ? ((sellingPrice - ingredientCost) / sellingPrice) * 100 : 0;
        return {
          id: g.id,
          name: g.name,
          ingredientCost: ingredientCost,
          sellingPrice: sellingPrice,
          margin: margin,
          profitPerUnit: sellingPrice - ingredientCost
        };
      })
      .sort((a, b) => b.sellingPrice - a.sellingPrice);
  }, [finishedGoods, recipes]);

  return (
    <div className="space-y-6">
      <div>
        <h1>Analytics Dashboard</h1>
        <p className="text-muted-foreground mt-1">Track costs, yields, and optimize production</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-card rounded-lg border border-border p-4">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-3 rounded-lg">
              <DollarSign className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-muted-foreground">Total Ingredient Cost</p>
              <h3>₱{totalIngredientCost.toLocaleString()}</h3>
            </div>
          </div>
        </div>
        <div className="bg-card rounded-lg border border-border p-4">
          <div className="flex items-center gap-3">
            <div className="bg-green-600 p-3 rounded-lg">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-muted-foreground">Avg Profit Margin</p>
              <h3>{avgProfitMargin.toFixed(1)}%</h3>
            </div>
          </div>
        </div>
        <div className="bg-card rounded-lg border border-border p-4">
          <div className="flex items-center gap-3">
            <div className="bg-red-600 p-3 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-muted-foreground">Spoilage Cost</p>
              <h3>₱{totalSpoilageCost.toLocaleString()}</h3>
            </div>
          </div>
        </div>
        <div className="bg-card rounded-lg border border-border p-4">
          <div className="flex items-center gap-3">
            <div className="bg-purple-600 p-3 rounded-lg">
              <Package className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-muted-foreground">Active Products</p>
              <h3>{finishedGoods.length}</h3>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-card rounded-lg border border-border p-6">
        <h3 className="mb-4">Top Ingredient Costs</h3>
        {ingredientCostData.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={ingredientCostData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
              <YAxis />
              <Tooltip formatter={(value) => `₱${value.toLocaleString()}`} />
              <Legend />
              <Bar dataKey="cost" fill="#dc2626" name="Cost (₱)" />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-300 flex items-center justify-center text-muted-foreground">
            No ingredient data available
          </div>
        )}
      </div>

      <div className="bg-card rounded-lg border border-border p-6">
        <h3 className="mb-4">Product Costing Analysis</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted">
              <tr>
                <th className="text-left p-4">Product</th>
                <th className="text-left p-4">Ingredient Cost</th>
                <th className="text-left p-4">Selling Price</th>
                <th className="text-left p-4">Profit Margin</th>
                <th className="text-left p-4">Profit per Unit</th>
                <th className="text-left p-4">Status</th>
              </tr>
            </thead>
            <tbody>
              {productCosting.length > 0 ? (
                productCosting.map((product) => (
                  <tr key={product.id} className="border-b border-border">
                    <td className="p-4">{product.name}</td>
                    <td className="p-4">₱{product.ingredientCost.toFixed(2)}</td>
                    <td className="p-4">₱{product.sellingPrice.toFixed(2)}</td>
                    <td className="p-4 text-green-600 font-semibold">{product.margin.toFixed(1)}%</td>
                    <td className="p-4">₱{product.profitPerUnit.toFixed(2)}</td>
                    <td className="p-4">
                      {product.margin > 50 && (
                        <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs">
                          Excellent
                        </span>
                      )}
                      {product.margin > 30 && product.margin <= 50 && (
                        <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs">
                          Good
                        </span>
                      )}
                      {product.margin <= 30 && (
                        <span className="bg-yellow-100 text-yellow-700 px-2 py-1 rounded text-xs">
                          Monitor
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-muted-foreground">
                    No product data available
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-card rounded-lg border border-border p-6">
        <h3 className="mb-4">Spoilage by Product</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted">
              <tr>
                <th className="text-left p-4">Product</th>
                <th className="text-left p-4">Quantity Wasted</th>
                <th className="text-left p-4">Cost Impact</th>
              </tr>
            </thead>
            <tbody>
              {spoilageByProduct.length > 0 ? (
                spoilageByProduct.map((item, idx) => (
                  <tr key={idx} className="border-b border-border">
                    <td className="p-4">{item.product}</td>
                    <td className="p-4">{item.count.toFixed(2)}</td>
                    <td className="p-4 text-red-600">₱{item.cost.toLocaleString()}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={3} className="p-6 text-center text-muted-foreground">
                    No waste data recorded
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-card rounded-lg border border-border p-6">
        <h3 className="mb-4">Key Insights & Recommendations</h3>
        <div className="space-y-3">
          {totalSpoilageCost > totalIngredientCost * 0.1 && (
            <div className="flex gap-3 p-3 bg-orange-50 border border-orange-200 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-orange-900">High Spoilage Alert</h4>
                <p className="text-orange-700 text-sm">Waste cost is {((totalSpoilageCost / totalIngredientCost) * 100).toFixed(1)}% of ingredient costs. Review storage conditions.</p>
              </div>
            </div>
          )}
          {avgProfitMargin > 40 && (
            <div className="flex gap-3 p-3 bg-green-50 border border-green-200 rounded-lg">
              <TrendingUp className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-green-900">Strong Margins</h4>
                <p className="text-green-700 text-sm">Average profit margin is {avgProfitMargin.toFixed(1)}%. Current pricing strategy is performing well.</p>
              </div>
            </div>
          )}
          {finishedGoods.length > 0 && (
            <div className="flex gap-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <Package className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-blue-900">Product Portfolio</h4>
                <p className="text-blue-700 text-sm">You have {finishedGoods.length} products in inventory with {recipes.length} active recipes.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
