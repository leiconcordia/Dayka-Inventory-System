export interface BaseEntity {
  id?: string;
  createdAt: number;
  updatedAt?: number;
  createdBy?: string;
}

export interface User extends BaseEntity {
  displayName?: string;
  email?: string;
  role?: 'admin' | 'manager' | 'staff';
}

export interface RawMaterial extends BaseEntity {
  name: string;
  category?: string;
  quantity: number;
  unit: string;
  minStock?: number;
  batchNumber?: string;
  expiryDate?: number; // unix ms
  supplier?: string;
  costPerUnit?: number;
}

export interface FinishedGood extends BaseEntity {
  name: string;
  category?: string;
  quantity: number;
  unit: string;
  price?: number;
  productionDate?: number;
  shelfLifeDays?: number;
  status?: 'fresh' | 'near_expiry' | 'expired' | 'reserved';
  recipeId?: string;
  producedBy?: string;
  producedAt?: number;
}

export interface Ingredient {
  materialId: string;
  materialName?: string;
  quantity: number;
  unit: string;
  costEstimate?: number;
}

export interface Recipe extends BaseEntity {
  productName: string;
  category?: string;
  yield: number;
  yieldUnit: string;
  instructions?: string;
  ingredients: Record<string, Ingredient>;
  costPerUnit?: number;
}

export interface Production extends BaseEntity {
  productId: string;
  productName?: string;
  plannedQuantity: number;
  producedQuantity?: number;
  unit: string;
  status: 'pending' | 'in_progress' | 'completed';
  assignedToUid?: string;
  startTime?: number;
  endTime?: number;
  notes?: string;
}

export interface Waste extends BaseEntity {
  itemId?: string;
  itemType: 'raw' | 'finished';
  itemName: string;
  quantity: number;
  unit: string;
  reason?: string;
  costImpact?: number;
  date?: number;
  loggedByUid?: string;
}

export interface Counters {
  lowStockCount?: number;
  totalWasteCostDaily?: Record<string, number>;
}
