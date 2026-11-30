export type StockCategory = "Kopi" | "Non-Kopi" | "Makanan";

export type StockStatus = "Stok Aman" | "Menipis" | "Habis";

export type StockAdjustmentType = "Restock" | "Opname" | "Pemakaian";

export interface StockHistoryEntry {
  id: string;
  timestamp: string;
  delta: number;
  previousStock: number;
  newStock: number;
  type: StockAdjustmentType;
  note: string;
  operator: string;
}

export interface StockItem {
  id: string;
  name: string;
  sku: string;
  category: StockCategory;
  currentStock: number;
  minStock: number;
  maxCapacity: number;
  unit: string;
  priceWarning?: string;
  history: StockHistoryEntry[];
}

export type MembershipTier = "Regular" | "Silver" | "Gold VIP";

export type CustomerStatus = "Aktif" | "Nonaktif";

export interface Customer {
  id: string;
  name: string;
  phone: string;
  address: string;
  tier: MembershipTier;
  status: CustomerStatus;
  transactionCount: number;
  coffeePreference: string;
  joinedAt: string;
}

export type CustomerFormValues = {
  name: string;
  phone: string;
  address: string;
  tier: MembershipTier;
  status: CustomerStatus;
  coffeePreference: string;
};
