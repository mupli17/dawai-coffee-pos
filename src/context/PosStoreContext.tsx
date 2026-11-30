"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  INITIAL_CUSTOMERS,
  INITIAL_STOCK_ITEMS,
  getStockStatus,
} from "@/data/mockPosData";
import type {
  Customer,
  CustomerFormValues,
  StockAdjustmentType,
  StockHistoryEntry,
  StockItem,
} from "@/types/pos";

const STOCK_STORAGE_KEY = "dawai_pos_stock_v1";
const CUSTOMER_STORAGE_KEY = "dawai_pos_customers_v1";

interface ToastMessage {
  id: number;
  title: string;
  description?: string;
}

interface PosStoreContextValue {
  stockItems: StockItem[];
  customers: Customer[];
  criticalStats: {
    totalItems: number;
    outOfStockCount: number;
    lowStockCount: number;
    criticalCount: number;
    normalCount: number;
    readinessPercent: number;
  };
  adjustStock: (
    itemId: string,
    delta: number,
    type: StockAdjustmentType,
    note: string
  ) => void;
  setStockQuantity: (
    itemId: string,
    targetQuantity: number,
    type: StockAdjustmentType,
    note: string
  ) => void;
  addCustomer: (values: CustomerFormValues) => Customer;
  updateCustomer: (id: string, values: CustomerFormValues) => void;
  deleteCustomer: (id: string) => void;
  toast: ToastMessage | null;
  showToast: (title: string, description?: string) => void;
  dismissToast: () => void;
}

function createPersistedStore<T>(key: string, fallback: T[]) {
  let cached: T[] | null = null;
  const listeners = new Set<() => void>();

  const readSnapshot = (): T[] => {
    if (cached !== null) return cached;
    if (typeof window === "undefined") return fallback;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw) as T[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          cached = parsed;
          return cached;
        }
      }
    } catch {
      // Ignore storage read errors and fall back to mock data.
    }
    cached = fallback;
    return cached;
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  const setValue = (updater: (prev: T[]) => T[]) => {
    const next = updater(readSnapshot());
    cached = next;
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors in prototype mode.
      }
    }
    listeners.forEach((listener) => listener());
  };

  const getServerSnapshot = () => fallback;

  return { subscribe, readSnapshot, getServerSnapshot, setValue };
}

const stockStore = createPersistedStore<StockItem>(
  STOCK_STORAGE_KEY,
  INITIAL_STOCK_ITEMS
);
const customerStore = createPersistedStore<Customer>(
  CUSTOMER_STORAGE_KEY,
  INITIAL_CUSTOMERS
);

const PosStoreContext = createContext<PosStoreContextValue | null>(null);

function formatNowTimestamp(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `24 Okt 2026, ${hh}:${mm}`;
}

export function PosStoreProvider({ children }: { children: ReactNode }) {
  const stockItems = useSyncExternalStore(
    stockStore.subscribe,
    stockStore.readSnapshot,
    stockStore.getServerSnapshot
  );
  const customers = useSyncExternalStore(
    customerStore.subscribe,
    customerStore.readSnapshot,
    customerStore.getServerSnapshot
  );

  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((title: string, description?: string) => {
    setToast({ id: Date.now(), title, description });
  }, []);

  const dismissToast = useCallback(() => {
    setToast(null);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast(null);
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const applyStockUpdate = useCallback(
    (
      itemId: string,
      computeNext: (current: number) => number,
      type: StockAdjustmentType,
      note: string
    ) => {
      stockStore.setValue((prev) =>
        prev.map((item) => {
          if (item.id !== itemId) return item;
          const previousStock = item.currentStock;
          const newStock = Math.max(0, computeNext(previousStock));
          const delta = newStock - previousStock;
          const entry: StockHistoryEntry = {
            id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            timestamp: formatNowTimestamp(),
            delta,
            previousStock,
            newStock,
            type,
            note: note.trim() || `${type} inventaris manual`,
            operator: "Siti Rahma",
          };
          return {
            ...item,
            currentStock: newStock,
            maxCapacity: Math.max(item.maxCapacity, newStock),
            history: [entry, ...item.history],
          };
        })
      );
    },
    []
  );

  const adjustStock = useCallback(
    (itemId: string, delta: number, type: StockAdjustmentType, note: string) => {
      applyStockUpdate(itemId, (curr) => curr + delta, type, note);
    },
    [applyStockUpdate]
  );

  const setStockQuantity = useCallback(
    (
      itemId: string,
      targetQuantity: number,
      type: StockAdjustmentType,
      note: string
    ) => {
      applyStockUpdate(itemId, () => targetQuantity, type, note);
    },
    [applyStockUpdate]
  );

  const addCustomer = useCallback((values: CustomerFormValues): Customer => {
    const newCustomer: Customer = {
      id: `cust-${Date.now()}`,
      name: values.name.trim(),
      phone: values.phone.trim(),
      address: values.address.trim() || "Makassar",
      tier: values.tier,
      status: values.status,
      transactionCount: 0,
      coffeePreference: values.coffeePreference.trim(),
      joinedAt: "24 Okt 2026",
    };
    customerStore.setValue((prev) => [newCustomer, ...prev]);
    return newCustomer;
  }, []);

  const updateCustomer = useCallback(
    (id: string, values: CustomerFormValues) => {
      customerStore.setValue((prev) =>
        prev.map((customer) =>
          customer.id === id
            ? {
                ...customer,
                name: values.name.trim(),
                phone: values.phone.trim(),
                address: values.address.trim() || "Makassar",
                tier: values.tier,
                status: values.status,
                coffeePreference: values.coffeePreference.trim(),
              }
            : customer
        )
      );
    },
    []
  );

  const deleteCustomer = useCallback((id: string) => {
    customerStore.setValue((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const criticalStats = useMemo(() => {
    let outOfStockCount = 0;
    let lowStockCount = 0;
    let normalCount = 0;

    for (const item of stockItems) {
      const status = getStockStatus(item.currentStock, item.minStock);
      if (status === "Habis") outOfStockCount += 1;
      else if (status === "Menipis") lowStockCount += 1;
      else normalCount += 1;
    }

    const totalItems = stockItems.length;
    const criticalCount = outOfStockCount + lowStockCount;
    const readinessPercent =
      totalItems > 0
        ? Number((((totalItems - outOfStockCount) / totalItems) * 100).toFixed(1))
        : 100;

    return {
      totalItems,
      outOfStockCount,
      lowStockCount,
      criticalCount,
      normalCount,
      readinessPercent,
    };
  }, [stockItems]);

  const value = useMemo<PosStoreContextValue>(
    () => ({
      stockItems,
      customers,
      criticalStats,
      adjustStock,
      setStockQuantity,
      addCustomer,
      updateCustomer,
      deleteCustomer,
      toast,
      showToast,
      dismissToast,
    }),
    [
      stockItems,
      customers,
      criticalStats,
      adjustStock,
      setStockQuantity,
      addCustomer,
      updateCustomer,
      deleteCustomer,
      toast,
      showToast,
      dismissToast,
    ]
  );

  return (
    <PosStoreContext.Provider value={value}>
      {children}
    </PosStoreContext.Provider>
  );
}

export function usePosStore(): PosStoreContextValue {
  const ctx = useContext(PosStoreContext);
  if (!ctx) {
    throw new Error("usePosStore must be used inside PosStoreProvider");
  }
  return ctx;
}
