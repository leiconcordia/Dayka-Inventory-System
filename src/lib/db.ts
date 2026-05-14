import { rtdb } from './firebase';
import {
  ref,
  onValue,
  get,
  push,
  set,
  update,
  runTransaction,
  remove,
} from 'firebase/database';
import type {
  RawMaterial,
  FinishedGood,
  Recipe,
  Production,
  Waste,
  User,
} from '../types/entities';

export const getRef = (path: string) => ref(rtdb, path);

export const listen = <T = any>(path: string, cb: (val: T | null) => void) => {
  const r = getRef(path);
  const unsub = onValue(r, (snap) => {
    cb(snap.exists() ? (snap.val() as T) : null);
  });
  return () => unsub();
};

export const getOnce = async <T = any>(path: string): Promise<T | null> => {
  const snap = await get(getRef(path));
  return snap.exists() ? (snap.val() as T) : null;
};

export const pushData = async (path: string, data: any) => {
  const newRef = push(getRef(path));
  await set(newRef, data);
  return newRef.key as string;
};

export const setData = async (path: string, data: any) => {
  await set(getRef(path), data);
};

export const updateMulti = async (updates: Record<string, any>) => {
  await update(ref(rtdb), updates);
};

export const removeData = async (path: string) => {
  await remove(getRef(path));
};

export const transaction = async <T = any>(path: string, updater: (current: any) => T) => {
  const refPath = getRef(path);
  const result = await runTransaction(refPath, (current) => updater(current));
  return result;
};

// Domain helpers
export const createRawMaterial = async (raw: RawMaterial) => {
  const now = Date.now();
  const payload = { ...raw, createdAt: now, updatedAt: now } as any;
  const key = await pushData('/rawMaterials', payload);
  return key;
};

export const subscribeRawMaterials = (cb: (materials: RawMaterial[] | null) => void) => {
  return listen<Record<string, RawMaterial>>('/rawMaterials', (value) => {
    if (!value) {
      cb(null);
      return;
    }

    const materials = Object.entries(value).map(([id, material]) => ({
      ...material,
      id,
    }));

    cb(materials);
  });
};

export const updateRawMaterial = async (materialId: string, material: RawMaterial) => {
  const now = Date.now();
  await setData(`/rawMaterials/${materialId}`, {
    ...material,
    id: materialId,
    updatedAt: now,
    createdAt: material.createdAt ?? now,
  });
};

export const deleteRawMaterial = async (materialId: string) => {
  await removeData(`/rawMaterials/${materialId}`);
};

export const subscribeFinishedGoods = (cb: (goods: FinishedGood[] | null) => void) => {
  return listen<Record<string, FinishedGood>>('/finishedGoods', (value) => {
    if (!value) {
      cb(null);
      return;
    }

    cb(
      Object.entries(value).map(([id, good]) => ({
        ...good,
        id,
      })),
    );
  });
};

export const createFinishedGood = async (good: FinishedGood) => {
  const now = Date.now();
  return pushData('/finishedGoods', {
    ...good,
    createdAt: now,
    updatedAt: now,
  });
};

export const updateFinishedGood = async (goodId: string, good: FinishedGood) => {
  const now = Date.now();
  await setData(`/finishedGoods/${goodId}`, {
    ...good,
    id: goodId,
    updatedAt: now,
    createdAt: good.createdAt ?? now,
  });
};

export const deleteFinishedGood = async (goodId: string) => {
  await removeData(`/finishedGoods/${goodId}`);
};

export const subscribeRecipes = (cb: (recipes: Recipe[] | null) => void) => {
  return listen<Record<string, Recipe>>('/recipes', (value) => {
    if (!value) {
      cb(null);
      return;
    }

    cb(
      Object.entries(value).map(([id, recipe]) => ({
        ...recipe,
        id,
      })),
    );
  });
};

export const createRecipe = async (recipe: Recipe) => {
  const now = Date.now();
  return pushData('/recipes', {
    ...recipe,
    createdAt: now,
    updatedAt: now,
  });
};

export const updateRecipe = async (recipeId: string, recipe: Recipe) => {
  const now = Date.now();
  await setData(`/recipes/${recipeId}`, {
    ...recipe,
    id: recipeId,
    updatedAt: now,
    createdAt: recipe.createdAt ?? now,
  });
};

export const deleteRecipe = async (recipeId: string) => {
  await removeData(`/recipes/${recipeId}`);
};

export const subscribeProduction = (cb: (items: Production[] | null) => void) => {
  return listen<Record<string, Production>>('/production', (value) => {
    if (!value) {
      cb(null);
      return;
    }

    cb(
      Object.entries(value).map(([id, item]) => ({
        ...item,
        id,
      })),
    );
  });
};

export const createProductionEntry = async (entry: Production) => {
  const now = Date.now();
  return pushData('/production', {
    ...entry,
    createdAt: now,
    updatedAt: now,
  });
};

export const updateProductionEntry = async (entryId: string, entry: Production) => {
  const now = Date.now();
  await setData(`/production/${entryId}`, {
    ...entry,
    id: entryId,
    updatedAt: now,
    createdAt: entry.createdAt ?? now,
  });
};

export const deleteProductionEntry = async (entryId: string) => {
  await removeData(`/production/${entryId}`);
};

export const subscribeWaste = (cb: (entries: Waste[] | null) => void) => {
  return listen<Record<string, Waste>>('/waste', (value) => {
    if (!value) {
      cb(null);
      return;
    }

    cb(
      Object.entries(value).map(([id, entry]) => ({
        ...entry,
        id,
      })),
    );
  });
};

export const createWasteEntry = async (entry: Waste) => {
  const now = Date.now();
  return pushData('/waste', {
    ...entry,
    createdAt: now,
    date: entry.date ?? now,
  });
};

export const updateWasteEntry = async (entryId: string, entry: Waste) => {
  const now = Date.now();
  await setData(`/waste/${entryId}`, {
    ...entry,
    id: entryId,
    updatedAt: now,
    createdAt: entry.createdAt ?? now,
  });
};

export const deleteWasteEntry = async (entryId: string) => {
  await removeData(`/waste/${entryId}`);
};

// Dropdown/List fetchers
export const getAllRawMaterials = async (): Promise<RawMaterial[]> => {
  const value = await getOnce<Record<string, RawMaterial>>('/rawMaterials');
  if (!value) return [];
  return Object.entries(value).map(([id, material]) => ({
    ...material,
    id,
  }));
};

export const getAllRecipes = async (): Promise<Recipe[]> => {
  const value = await getOnce<Record<string, Recipe>>('/recipes');
  if (!value) return [];
  return Object.entries(value).map(([id, recipe]) => ({
    ...recipe,
    id,
  }));
};

export const getAllFinishedGoods = async (): Promise<FinishedGood[]> => {
  const value = await getOnce<Record<string, FinishedGood>>('/finishedGoods');
  if (!value) return [];
  return Object.entries(value).map(([id, good]) => ({
    ...good,
    id,
  }));
};

export const updateStock = async (materialId: string, delta: number) => {
  const path = `/rawMaterials/${materialId}/quantity`;
  const res = await runTransaction(getRef(path), (current) => {
    const currentVal = typeof current === 'number' ? current : 0;
    return currentVal + delta;
  });
  return res;
};

export const createProduction = async (prod: Production) => {
  const now = Date.now();
  const payload = { ...prod, createdAt: now, updatedAt: now } as any;
  const key = await pushData('/production', payload);
  return key;
};

export const completeProduction = async (productionId: string, producedQuantity: number, finishedGoodId?: string) => {
  const now = Date.now();
  const updates: Record<string, any> = {};
  updates[`/production/${productionId}/status`] = 'completed';
  updates[`/production/${productionId}/producedQuantity`] = producedQuantity;
  updates[`/production/${productionId}/endTime`] = now;
  updates[`/production/${productionId}/updatedAt`] = now;

  if (finishedGoodId) {
    // increment finished good quantity via transaction
    await runTransaction(getRef(`/finishedGoods/${finishedGoodId}/quantity`), (current) => {
      const cur = typeof current === 'number' ? current : 0;
      return cur + producedQuantity;
    });
  }

  await updateMulti(updates);
};

export const createWaste = async (w: Waste) => {
  const now = Date.now();
  const payload = { ...w, createdAt: now, date: w.date ?? now } as any;
  const key = await pushData('/waste', payload);
  if (w.itemType === 'raw' && w.itemId) {
    await updateStock(w.itemId, -Math.abs(w.quantity));
  }
  if (w.itemType === 'finished' && w.itemId) {
    await runTransaction(getRef(`/finishedGoods/${w.itemId}/quantity`), (current) => {
      const cur = typeof current === 'number' ? current : 0;
      return cur - Math.abs(w.quantity);
    });
  }
  return key;
};
