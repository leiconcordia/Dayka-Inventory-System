import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Plus, Search, Edit, Trash2, BookOpen, ChevronDown, ChevronUp, X, Save } from 'lucide-react';
import type { Ingredient, Recipe, RawMaterial } from '../../types/entities';
import { createRecipe, deleteRecipe, subscribeRecipes, updateRecipe, getAllRawMaterials } from '../../lib/db';
import { UNIT_OPTIONS } from '../../lib/constants';

type RecipeFormState = {
  productName: string;
  category: string;
  yield: string;
  yieldUnit: string;
  instructions: string;
  costPerUnit: string;
};

const emptyForm: RecipeFormState = {
  productName: '',
  category: '',
  yield: '0',
  yieldUnit: 'pcs',
  instructions: '',
  costPerUnit: '0',
};

const parseNumber = (value: string) => Number(value || 0);

export function Recipes() {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedRecipe, setExpandedRecipe] = useState<string | null>(null);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [rawMaterials, setRawMaterials] = useState<RawMaterial[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
  const [form, setForm] = useState<RecipeFormState>(emptyForm);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [loadingMaterials, setLoadingMaterials] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeRecipes((value) => {
      setRecipes(value ?? []);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    const loadMaterials = async () => {
      setLoadingMaterials(true);
      try {
        const materials = await getAllRawMaterials();
        setRawMaterials(materials);
      } finally {
        setLoadingMaterials(false);
      }
    };

    loadMaterials();
  }, []);

  const filteredRecipes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return recipes;

    return recipes.filter((recipe) =>
      [recipe.productName, recipe.category, recipe.instructions]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(query)),
    );
  }, [recipes, searchQuery]);

  const averageCost = recipes.length ? recipes.reduce((sum, recipe) => sum + (recipe.costPerUnit ?? 0), 0) / recipes.length : 0;

  const openCreateModal = () => {
    setEditingRecipe(null);
    setForm(emptyForm);
    setIngredients([{ materialId: '', materialName: '', quantity: 0, unit: 'kg' }]);
    setShowModal(true);
  };

  const openEditModal = (recipe: Recipe) => {
    setEditingRecipe(recipe);
    setForm({
      productName: recipe.productName ?? '',
      category: recipe.category ?? '',
      yield: String(recipe.yield ?? 0),
      yieldUnit: recipe.yieldUnit ?? 'pcs',
      instructions: recipe.instructions ?? '',
      costPerUnit: String(recipe.costPerUnit ?? 0),
    });
    setIngredients(Object.values(recipe.ingredients ?? {}));
    setShowModal(true);
  };

  const closeModal = () => {
    if (saving) return;
    setShowModal(false);
    setEditingRecipe(null);
    setForm(emptyForm);
    setIngredients([]);
  };

  const handleAddIngredient = () => {
    setIngredients([...ingredients, { materialId: '', materialName: '', quantity: 0, unit: 'kg' }]);
  };

  const handleRemoveIngredient = (index: number) => {
    setIngredients(ingredients.filter((_, i) => i !== index));
  };

  const handleIngredientChange = (index: number, field: keyof Ingredient, value: any) => {
    const updated = [...ingredients];
    updated[index] = { ...updated[index], [field]: value };

    if (field === 'materialId') {
      const material = rawMaterials.find((m) => m.id === value);
      if (material) {
        updated[index].materialName = material.name;
      }
    }

    setIngredients(updated);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);

    try {
      const ingredientMap: Record<string, Ingredient> = {};
      ingredients.forEach((ing, index) => {
        if (ing.materialId?.trim()) {
          const key = ing.materialId.trim();
          ingredientMap[key] = {
            materialId: ing.materialId.trim(),
            materialName: ing.materialName?.trim(),
            quantity: parseNumber(String(ing.quantity)),
            unit: ing.unit?.trim() || 'kg',
            costEstimate: ing.costEstimate ? parseNumber(String(ing.costEstimate)) : undefined,
          };
        }
      });

      const payload: Omit<Recipe, 'id'> = {
        productName: form.productName.trim(),
        category: form.category.trim(),
        yield: parseNumber(form.yield),
        yieldUnit: form.yieldUnit.trim(),
        instructions: form.instructions.trim(),
        costPerUnit: parseNumber(form.costPerUnit),
        ingredients: ingredientMap,
      };

      if (editingRecipe?.id) {
        await updateRecipe(editingRecipe.id, payload as Recipe);
      } else {
        await createRecipe(payload as Recipe);
      }

      closeModal();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (recipe: Recipe) => {
    if (!recipe.id) return;
    if (!window.confirm(`Delete ${recipe.productName}?`)) return;
    await deleteRecipe(recipe.id);
  };

  const toggleRecipe = (recipeId: string) => {
    setExpandedRecipe(expandedRecipe === recipeId ? null : recipeId);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1>Recipe & BOM Management</h1>
          <p className="text-muted-foreground mt-1">Manage product recipes and bill of materials</p>
        </div>
        <button onClick={openCreateModal} className="bg-primary text-primary-foreground px-4 py-2 rounded-lg flex items-center gap-2 hover:opacity-90">
          <Plus className="w-5 h-5" />
          Add Recipe
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-card rounded-lg border border-border p-4">
          <div className="flex items-center gap-3">
            <div className="bg-red-600 p-3 rounded-lg">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-muted-foreground">Total Recipes</p>
              <h3>{recipes.length}</h3>
            </div>
          </div>
        </div>
        <div className="bg-card rounded-lg border border-border p-4">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-3 rounded-lg">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-muted-foreground">Avg Cost/Recipe</p>
              <h3>₱{averageCost.toFixed(2)}</h3>
            </div>
          </div>
        </div>
        <div className="bg-card rounded-lg border border-border p-4">
          <div className="flex items-center gap-3">
            <div className="bg-green-600 p-3 rounded-lg">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-muted-foreground">Categories</p>
              <h3>{new Set(recipes.map((recipe) => recipe.category).filter(Boolean)).size}</h3>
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
              placeholder="Search recipes..."
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-input-background rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </div>

        <div className="divide-y divide-border">
          {filteredRecipes.length === 0 ? (
            <div className="p-6 text-center text-muted-foreground">No recipes found.</div>
          ) : (
            filteredRecipes.map((recipe) => (
              <div key={recipe.id} className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <h3>{recipe.productName}</h3>
                      <span className="bg-secondary text-secondary-foreground px-2 py-1 rounded text-sm">
                        {recipe.category || 'Uncategorized'}
                      </span>
                    </div>
                    <div className="flex gap-4 mt-2 text-muted-foreground">
                      <span>Yield: {recipe.yield} {recipe.yieldUnit}</span>
                      <span>Cost per unit: ₱{(recipe.costPerUnit ?? 0).toLocaleString()}</span>
                      <span>Ingredients: {Object.keys(recipe.ingredients ?? {}).length}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => openEditModal(recipe)} className="text-blue-600 hover:text-blue-800">
                      <Edit className="w-5 h-5" />
                    </button>
                    <button type="button" onClick={() => handleDelete(recipe)} className="text-red-600 hover:text-red-800">
                      <Trash2 className="w-5 h-5" />
                    </button>
                    <button type="button" onClick={() => toggleRecipe(recipe.id ?? '')} className="text-muted-foreground hover:text-foreground">
                      {expandedRecipe === recipe.id ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                {expandedRecipe === recipe.id && (
                  <div className="mt-4 space-y-4 bg-muted p-4 rounded-lg">
                    <div>
                      <h4 className="mb-2">Ingredients (BOM)</h4>
                      <div className="bg-card rounded border border-border overflow-hidden">
                        <table className="w-full">
                          <thead className="bg-muted">
                            <tr>
                              <th className="text-left p-3">Material</th>
                              <th className="text-left p-3">Quantity</th>
                              <th className="text-left p-3">Unit</th>
                            </tr>
                          </thead>
                          <tbody>
                            {Object.values(recipe.ingredients ?? {}).map((ingredient, index) => (
                              <tr key={`${ingredient.materialId}-${index}`} className="border-t border-border">
                                <td className="p-3">{ingredient.materialName || ingredient.materialId}</td>
                                <td className="p-3">{ingredient.quantity}</td>
                                <td className="p-3">{ingredient.unit}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div>
                      <h4 className="mb-2">Instructions</h4>
                      <p className="text-muted-foreground bg-card p-3 rounded border border-border">
                        {recipe.instructions || '-'}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-3xl rounded-2xl bg-card border border-border shadow-xl my-8">
            <div className="flex items-center justify-between border-b border-border p-4 sticky top-0 bg-card">
              <div>
                <h2>{editingRecipe ? 'Edit Recipe' : 'Add Recipe'}</h2>
                <p className="text-sm text-muted-foreground">Create or update a recipe and bill of materials.</p>
              </div>
              <button type="button" onClick={closeModal} className="p-2 rounded-lg hover:bg-muted">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="space-y-2">
                  <span className="text-sm">Product Name</span>
                  <input required value={form.productName} onChange={(event) => setForm((current) => ({ ...current, productName: event.target.value }))} className="w-full rounded-lg border border-border bg-input-background px-3 py-2" />
                </label>
                <label className="space-y-2">
                  <span className="text-sm">Category</span>
                  <input value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))} className="w-full rounded-lg border border-border bg-input-background px-3 py-2" />
                </label>
                <label className="space-y-2">
                  <span className="text-sm">Yield</span>
                  <input type="number" min="0" step="1" required value={form.yield} onChange={(event) => setForm((current) => ({ ...current, yield: event.target.value }))} className="w-full rounded-lg border border-border bg-input-background px-3 py-2" />
                </label>
                <label className="space-y-2">
                  <span className="text-sm">Yield Unit</span>
                  <select required value={form.yieldUnit} onChange={(event) => setForm((current) => ({ ...current, yieldUnit: event.target.value }))} className="w-full rounded-lg border border-border bg-input-background px-3 py-2">
                    {UNIT_OPTIONS.map((unit) => (
                      <option key={unit} value={unit}>
                        {unit}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-2 md:col-span-2">
                  <span className="text-sm">Cost per Unit</span>
                  <input type="number" min="0" step="1" required value={form.costPerUnit} onChange={(event) => setForm((current) => ({ ...current, costPerUnit: event.target.value }))} className="w-full rounded-lg border border-border bg-input-background px-3 py-2" />
                </label>
                <label className="space-y-2 md:col-span-2">
                  <span className="text-sm">Instructions</span>
                  <textarea rows={4} value={form.instructions} onChange={(event) => setForm((current) => ({ ...current, instructions: event.target.value }))} className="w-full rounded-lg border border-border bg-input-background px-3 py-2" />
                </label>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4>Ingredients</h4>
                  <button type="button" onClick={handleAddIngredient} className="bg-secondary text-secondary-foreground px-3 py-1 rounded text-sm flex items-center gap-1 hover:opacity-90">
                    <Plus className="w-4 h-4" /> Add Ingredient
                  </button>
                </div>

                <div className="border border-border rounded-lg overflow-x-auto bg-muted/30">
                  <table className="w-full">
                    <thead className="bg-muted">
                      <tr>
                        <th className="text-left p-3">Material</th>
                        <th className="text-left p-3">Quantity</th>
                        <th className="text-left p-3">Unit</th>
                        <th className="text-left p-3">Cost Est.</th>
                        <th className="text-left p-3">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ingredients.map((ingredient, index) => (
                        <tr key={index} className="border-t border-border">
                          <td className="p-3">
                            <select value={ingredient.materialId || ''} onChange={(event) => handleIngredientChange(index, 'materialId', event.target.value)} className="w-full rounded border border-border bg-input-background px-2 py-1 text-sm" disabled={loadingMaterials}>
                              <option value="">-- Select Material --</option>
                              {rawMaterials.map((material) => (
                                <option key={material.id} value={material.id}>
                                  {material.name}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="p-3">
                            <input type="number" min="0" step="1" value={ingredient.quantity} onChange={(event) => handleIngredientChange(index, 'quantity', parseNumber(event.target.value))} className="w-full rounded border border-border bg-input-background px-2 py-1 text-sm" />
                          </td>
                          <td className="p-3">
                            <select value={ingredient.unit || 'kg'} onChange={(event) => handleIngredientChange(index, 'unit', event.target.value)} className="w-full rounded border border-border bg-input-background px-2 py-1 text-sm">
                              {UNIT_OPTIONS.map((unit) => (
                                <option key={unit} value={unit}>
                                  {unit}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="p-3">
                            <input type="number" min="0" step="1" value={ingredient.costEstimate || ''} onChange={(event) => handleIngredientChange(index, 'costEstimate', event.target.value ? parseNumber(event.target.value) : undefined)} className="w-full rounded border border-border bg-input-background px-2 py-1 text-sm" />
                          </td>
                          <td className="p-3">
                            <button type="button" onClick={() => handleRemoveIngredient(index)} className="text-red-600 hover:text-red-800">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                <button type="button" onClick={closeModal} className="px-4 py-2 rounded-lg border border-border hover:bg-muted">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="bg-primary text-primary-foreground px-4 py-2 rounded-lg flex items-center gap-2 hover:opacity-90 disabled:opacity-60">
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving...' : editingRecipe ? 'Update Recipe' : 'Create Recipe'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
