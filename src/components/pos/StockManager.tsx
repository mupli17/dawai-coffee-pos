"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Archive,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Coffee,
  CupSoda,
  Download,
  History,
  Info,
  PackageCheck,
  Plus,
  RefreshCw,
  Search,
  Utensils,
  Warehouse,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { SummaryCard } from "@/components/pos/SummaryCard";
import { usePosStore } from "@/context/PosStoreContext";
import { getStockStatus } from "@/data/mockPosData";
import { downloadCsv } from "@/lib/exportCsv";
import type {
  StockAdjustmentType,
  StockCategory,
  StockItem,
  StockStatus,
} from "@/types/pos";

const ITEMS_PER_PAGE = 12;

type StatusFilter = "Semua" | "Kritis" | StockStatus;

function CategoryIcon({ category }: { category: StockCategory }) {
  if (category === "Kopi") {
    return (
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#EAE0D5] bg-[#FAF4EC] text-[#6B4226]">
        <Coffee className="h-4 w-4" />
      </div>
    );
  }
  if (category === "Non-Kopi") {
    return (
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#DCE8DD] bg-[#F1F8F2] text-[#2F6B43]">
        <CupSoda className="h-4 w-4" />
      </div>
    );
  }
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#F0E1D2] bg-[#FCF4EB] text-[#9A5B25]">
      <Utensils className="h-4 w-4" />
    </div>
  );
}

export function StockManager() {
  const searchParams = useSearchParams();
  const { stockItems, criticalStats, adjustStock, setStockQuantity, showToast } =
    usePosStore();

  const searchInputRef = useRef<HTMLInputElement>(null);
  const urlStatus = searchParams.get("status");
  const [prevUrlStatus, setPrevUrlStatus] = useState<string | null>(urlStatus);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"Semua" | StockCategory>(
    "Semua"
  );
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(() =>
    urlStatus === "kritis" ? "Kritis" : "Semua"
  );
  const [currentPage, setCurrentPage] = useState(1);

  if (urlStatus !== prevUrlStatus) {
    setPrevUrlStatus(urlStatus);
    if (urlStatus === "kritis") {
      setStatusFilter("Kritis");
      setCurrentPage(1);
    }
  }

  // Quick Restock / Opname Modal state
  const [opnameOpen, setOpnameOpen] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string>("");
  const [adjustmentMode, setAdjustmentMode] = useState<"add" | "subtract" | "set">(
    "add"
  );
  const [adjustmentType, setAdjustmentType] =
    useState<StockAdjustmentType>("Restock");
  const [adjustmentQty, setAdjustmentQty] = useState<string>("10");
  const [adjustmentNote, setAdjustmentNote] = useState<string>("");

  // History Modal state
  const [historyItem, setHistoryItem] = useState<StockItem | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return stockItems.filter((item) => {
      const status = getStockStatus(item.currentStock, item.minStock);
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      const matchesCategory =
        categoryFilter === "Semua" || item.category === categoryFilter;
      const matchesStatus =
        statusFilter === "Semua" ||
        (statusFilter === "Kritis" &&
          (status === "Menipis" || status === "Habis")) ||
        status === statusFilter;
      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [stockItems, searchQuery, categoryFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredItems.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredItems, safePage]);

  const openOpnameModal = (
    item?: StockItem,
    defaultMode: "add" | "subtract" | "set" = "add",
    defaultType: StockAdjustmentType = "Restock"
  ) => {
    const target = item ?? stockItems[0];
    if (!target) return;
    setSelectedItemId(target.id);
    setAdjustmentMode(defaultMode);
    setAdjustmentType(defaultType);
    setAdjustmentQty(
      defaultMode === "set" ? String(target.currentStock) : "10"
    );
    setAdjustmentNote("");
    setOpnameOpen(true);
  };

  const handleSaveOpname = (event: React.FormEvent) => {
    event.preventDefault();
    const target = stockItems.find((item) => item.id === selectedItemId);
    if (!target) return;

    const numericQty = Number.parseInt(adjustmentQty, 10);
    if (Number.isNaN(numericQty) || numericQty < 0) {
      showToast("Jumlah tidak valid", "Masukkan angka stok 0 atau lebih.");
      return;
    }

    if (adjustmentMode === "add") {
      adjustStock(
        target.id,
        numericQty,
        adjustmentType,
        adjustmentNote || `Penambahan +${numericQty} ${target.unit}`
      );
      showToast(
        `Stok ${target.name} diperbarui`,
        `Ditambahkan +${numericQty} ${target.unit} (total: ${
          target.currentStock + numericQty
        } ${target.unit}).`
      );
    } else if (adjustmentMode === "subtract") {
      adjustStock(
        target.id,
        -numericQty,
        adjustmentType,
        adjustmentNote || `Pengurangan -${numericQty} ${target.unit}`
      );
      showToast(
        `Stok ${target.name} diperbarui`,
        `Dikurangi ${numericQty} ${target.unit} (total: ${Math.max(
          0,
          target.currentStock - numericQty
        )} ${target.unit}).`
      );
    } else {
      setStockQuantity(
        target.id,
        numericQty,
        "Opname",
        adjustmentNote || `Stok opname fisik menjadi ${numericQty} ${target.unit}`
      );
      showToast(
        `Stok opname ${target.name} tersimpan`,
        `Stok saat ini diatur menjadi ${numericQty} ${target.unit}.`
      );
    }
    setOpnameOpen(false);
  };

  const handleExport = () => {
    downloadCsv(
      "dawai-coffee-kelola-stok.csv",
      ["Nama Menu", "SKU", "Kategori", "Stok Saat Ini", "Stok Minimum", "Satuan", "Status"],
      filteredItems.map((item) => [
        item.name,
        item.sku,
        item.category,
        item.currentStock,
        item.minStock,
        item.unit,
        getStockStatus(item.currentStock, item.minStock),
      ])
    );
    showToast(
      "Data stok diekspor",
      `${filteredItems.length} item inventaris diunduh dalam format CSV.`
    );
  };

  const handleResetFilters = () => {
    setSearchQuery("");
    setCategoryFilter("Semua");
    setStatusFilter("Semua");
    setCurrentPage(1);
    showToast("Filter stok direset", "Menampilkan seluruh data inventaris.");
  };

  const selectedModalItem = stockItems.find((i) => i.id === selectedItemId);

  return (
    <div className="mx-auto max-w-[1380px] space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-semibold tracking-wider text-[#9A6840] uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-[#C67B3E]" />
            <span>OPERASIONAL POS / INVENTARIS</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#2B180C] sm:text-[28px]">
            Kelola Stok
          </h1>
          <p className="mt-1 text-sm text-[#7A6354]">
            Pantau dan perbarui sisa kuantitas inventaris menu kopi, non-kopi,
            dan makanan secara real-time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-xl border border-[#DFD2C3] bg-white px-4 py-2.5 text-xs font-semibold text-[#3B2314] shadow-xs transition-colors hover:bg-[#F7EFE6]"
          >
            <Download className="h-4 w-4" />
            <span>Ekspor Data</span>
          </button>
          <button
            type="button"
            onClick={() => openOpnameModal(undefined, "set", "Opname")}
            className="inline-flex items-center gap-2 rounded-xl bg-[#4A2E1B] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#3B2314]"
          >
            <Plus className="h-4 w-4" />
            <span>Penyesuaian Stok (Opname)</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <SummaryCard
          label="TOTAL STOK TERPANTAU"
          value={criticalStats.totalItems}
          unit="Item Menu Terdaftar"
          icon={<Archive className="h-5 w-5" />}
          footerLeft={
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Sinkron dengan Kasir
            </span>
          }
          footerRight="Update 2 mnt lalu"
        />

        <SummaryCard
          label="STOK KRITIS / MENIPIS"
          value={criticalStats.criticalCount}
          unit="Item (Perlu Pengadaan)"
          icon={<AlertTriangle className="h-5 w-5 text-[#B45309]" />}
          iconBgClass="bg-[#FEF3C7] text-[#B45309]"
          footerLeft={
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#C2410C]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
              {criticalStats.outOfStockCount} Habis Total,{" "}
              {criticalStats.lowStockCount} Menipis
            </span>
          }
          footerRight={
            <button
              type="button"
              onClick={() => {
                setStatusFilter("Kritis");
                setCurrentPage(1);
              }}
              className="font-semibold text-[#5C3A21] underline-offset-2 hover:underline"
            >
              Tinjau Segera
            </button>
          }
        />

        <SummaryCard
          label="STATUS GUDANG BAHAN"
          value={`${criticalStats.readinessPercent}%`}
          unit="Siap Jual"
          icon={<Warehouse className="h-5 w-5" />}
          progressPercent={criticalStats.readinessPercent}
          footerLeft="Kapasitas Optimal"
          footerRight={`${criticalStats.normalCount} / ${criticalStats.totalItems} Normal`}
        />
      </div>

      {/* Filter & Table Card */}
      <div className="overflow-hidden rounded-2xl border border-[#EAE0D5] bg-white shadow-[0_1px_3px_rgba(59,35,20,0.04)]">
        {/* Search & Filters */}
        <div className="flex flex-col gap-3 border-b border-[#EFE6DC] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9A8575]" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari stok bahan atau nama menu..."
              className="w-full rounded-xl border border-[#EAE0D5] bg-[#FAF6F0] py-2.5 pr-14 pl-10 text-sm text-[#2B180C] placeholder:text-[#9A8575] focus:border-[#6B4226] focus:bg-white focus:outline-none"
            />
            <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded-md border border-[#E2D6C8] bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#8C7565] sm:inline-block">
              ⌘ K
            </kbd>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value as "Semua" | StockCategory);
                setCurrentPage(1);
              }}
              aria-label="Filter kategori stok"
              className="rounded-xl border border-[#EAE0D5] bg-[#FAF6F0] px-3 py-2.5 text-xs font-medium text-[#3B2314] focus:border-[#6B4226] focus:outline-none"
            >
              <option value="Semua">Semua Kategori</option>
              <option value="Kopi">Kopi</option>
              <option value="Non-Kopi">Non-Kopi</option>
              <option value="Makanan">Makanan</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as StatusFilter);
                setCurrentPage(1);
              }}
              aria-label="Filter status stok"
              className="rounded-xl border border-[#EAE0D5] bg-[#FAF6F0] px-3 py-2.5 text-xs font-medium text-[#3B2314] focus:border-[#6B4226] focus:outline-none"
            >
              <option value="Semua">Semua Status Stok</option>
              <option value="Kritis">Kritis (Menipis & Habis)</option>
              <option value="Stok Aman">Stok Aman</option>
              <option value="Menipis">Menipis</option>
              <option value="Habis">Habis</option>
            </select>

            <button
              type="button"
              onClick={handleResetFilters}
              title="Reset filter & muat ulang"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#EAE0D5] bg-white text-[#5C3A21] transition-colors hover:bg-[#FAF6F0]"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Stock Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#EFE6DC] bg-[#FBF8F4] text-[11px] font-semibold tracking-wider text-[#8C7565] uppercase">
                <th className="px-5 py-3.5">NAMA MENU & SKU</th>
                <th className="px-4 py-3.5">KATEGORI</th>
                <th className="px-4 py-3.5">STOK SAAT INI</th>
                <th className="px-4 py-3.5">STOK MINIMUM</th>
                <th className="px-4 py-3.5">STATUS STOK</th>
                <th className="px-5 py-3.5 text-right">AKSI CEPAT</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EAE0] text-sm">
              {paginatedItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-12 text-center text-sm text-[#8C7565]"
                  >
                    Tidak ada item stok yang cocok dengan filter pencarian Anda.
                  </td>
                </tr>
              ) : (
                paginatedItems.map((item) => {
                  const status = getStockStatus(item.currentStock, item.minStock);
                  const pct = Math.min(
                    100,
                    Math.round((item.currentStock / item.maxCapacity) * 100)
                  );

                  const rowBg =
                    status === "Habis"
                      ? "bg-[#FFF5F5] hover:bg-[#FEECEC]"
                      : status === "Menipis"
                        ? "bg-[#FFFDF5] hover:bg-[#FEF7E0]"
                        : "hover:bg-[#FAF6F0]/70";

                  const barColor =
                    status === "Habis"
                      ? "bg-[#DC2626]"
                      : status === "Menipis"
                        ? "bg-[#D97706]"
                        : "bg-[#6B4226]";

                  return (
                    <tr key={item.id} className={`transition-colors ${rowBg}`}>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <CategoryIcon category={item.category} />
                          <div>
                            <p className="font-semibold text-[#2B180C]">
                              {item.name}
                            </p>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#8C7565]">
                              <span>SKU: {item.sku}</span>
                              {item.priceWarning ? (
                                <span className="inline-flex items-center gap-1 rounded-md bg-[#FEF3C7] px-1.5 py-0.5 text-[10px] font-semibold text-[#B45309]">
                                  ⚠ {item.priceWarning}
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <span className="inline-flex rounded-full border border-[#EAE0D5] bg-[#FAF6F0] px-2.5 py-1 text-xs font-medium text-[#5C3A21]">
                          {item.category}
                        </span>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="w-28">
                          <p
                            className={`text-sm font-bold ${
                              status === "Habis"
                                ? "text-[#DC2626]"
                                : status === "Menipis"
                                  ? "text-[#B45309]"
                                  : "text-[#2B180C]"
                            }`}
                          >
                            {item.currentStock} {item.unit}
                          </p>
                          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EAE0D5]">
                            <div
                              className={`h-full rounded-full transition-all ${barColor}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-xs font-medium text-[#7A6354]">
                        {item.minStock} {item.unit}
                      </td>

                      <td className="px-4 py-3.5">
                        {status === "Stok Aman" ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            Stok Aman
                          </span>
                        ) : status === "Menipis" ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
                            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                            Menipis
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-red-600" />
                            Habis
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          {status === "Habis" ? (
                            <button
                              type="button"
                              onClick={() => openOpnameModal(item, "add", "Restock")}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#C93B2B] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#A62E20]"
                            >
                              <span>! Restock</span>
                            </button>
                          ) : status === "Menipis" ? (
                            <button
                              type="button"
                              onClick={() => openOpnameModal(item, "add", "Restock")}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#4A2E1B] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#3B2314]"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              <span>Tambah</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openOpnameModal(item, "add", "Restock")}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#E2D6C8] bg-white px-3 py-1.5 text-xs font-semibold text-[#4A2E1B] transition-colors hover:bg-[#FAF6F0]"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              <span>Tambah</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setHistoryItem(item)}
                            title="Riwayat perubahan stok"
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#EAE0D5] bg-white text-[#7A6354] transition-colors hover:bg-[#FAF6F0] hover:text-[#2B180C]"
                          >
                            <History className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer & Pagination */}
        <div className="flex flex-col justify-between gap-3 border-t border-[#EFE6DC] bg-[#FBF8F4] px-5 py-3.5 sm:flex-row sm:items-center">
          <p className="flex items-center gap-2 text-xs text-[#8C7565]">
            <Info className="h-3.5 w-3.5 shrink-0" />
            <span>
              Catatan: Data stok di atas merupakan data contoh prototipe untuk
              simulasi sistem SKPL, bukan inventaris fisik aktual.
            </span>
          </p>

          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <span className="text-xs text-[#7A6354]">
              Menampilkan{" "}
              <strong className="text-[#2B180C]">
                {filteredItems.length === 0
                  ? 0
                  : (safePage - 1) * ITEMS_PER_PAGE + 1}
                –{Math.min(safePage * ITEMS_PER_PAGE, filteredItems.length)}
              </strong>{" "}
              dari <strong className="text-[#2B180C]">{filteredItems.length}</strong>{" "}
              Item
            </span>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2D6C8] bg-white text-[#5C3A21] disabled:opacity-40"
                aria-label="Halaman sebelumnya"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
                (page) => (
                  <button
                    key={page}
                    type="button"
                    onClick={() => setCurrentPage(page)}
                    className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-semibold transition-colors ${
                      page === safePage
                        ? "bg-[#4A2E1B] text-white"
                        : "border border-[#E2D6C8] bg-white text-[#5C3A21] hover:bg-[#FAF6F0]"
                    }`}
                  >
                    {page}
                  </button>
                )
              )}
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2D6C8] bg-white text-[#5C3A21] disabled:opacity-40"
                aria-label="Halaman berikutnya"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom flow link to Kelola Pelanggan */}
      <div className="flex items-center justify-between rounded-2xl border border-[#EAE0D5] bg-white px-5 py-3.5">
        <div className="flex items-center gap-2.5 text-xs text-[#6D5647]">
          <PackageCheck className="h-4 w-4 text-[#6B4226]" />
          <span>
            Alur Operasional POS berikutnya: kelola keanggotaan dan preferensi
            pelanggan Dawai Coffee.
          </span>
        </div>
        <Link
          href="/pelanggan"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#F7EFE6] px-3.5 py-2 text-xs font-semibold text-[#4A2E1B] transition-colors hover:bg-[#EFE2D3]"
        >
          <span>Buka Kelola Pelanggan</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Modal Penyesuaian / Restock Stok */}
      {opnameOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-md rounded-2xl border border-[#EAE0D5] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-[#9A6840] uppercase">
                  PENYESUAIAN INVENTARIS
                </p>
                <h2 className="mt-0.5 text-lg font-bold text-[#2B180C]">
                  {adjustmentType === "Restock"
                    ? "Tambah / Restock Stok"
                    : "Penyesuaian Stok (Opname)"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpnameOpen(false)}
                className="rounded-lg p-1 text-[#8C7565] hover:bg-[#FAF6F0]"
                aria-label="Tutup modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveOpname} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#3B2314]">
                  Pilih Menu / Bahan
                </label>
                <select
                  value={selectedItemId}
                  onChange={(e) => setSelectedItemId(e.target.value)}
                  className="w-full rounded-xl border border-[#E2D6C8] bg-[#FAF6F0] px-3 py-2.5 text-sm text-[#2B180C] focus:border-[#6B4226] focus:bg-white focus:outline-none"
                >
                  {stockItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} — Sisa {item.currentStock} {item.unit}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#3B2314]">
                  Jenis Penyesuaian
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { key: "add", label: "+ Tambah" },
                    { key: "subtract", label: "- Kurangi" },
                    { key: "set", label: "= Set Fisik" },
                  ].map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => {
                        const mode = opt.key as "add" | "subtract" | "set";
                        setAdjustmentMode(mode);
                        setAdjustmentType(mode === "add" ? "Restock" : "Opname");
                      }}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                        adjustmentMode === opt.key
                          ? "border-[#4A2E1B] bg-[#4A2E1B] text-white"
                          : "border-[#E2D6C8] bg-[#FAF6F0] text-[#5C3A21] hover:bg-[#F3E9DD]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#3B2314]">
                  {adjustmentMode === "set"
                    ? `Stok Fisik Akhir (${selectedModalItem?.unit ?? "Porsi"})`
                    : `Jumlah (${selectedModalItem?.unit ?? "Porsi"})`}
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={adjustmentQty}
                  onChange={(e) => setAdjustmentQty(e.target.value)}
                  className="w-full rounded-xl border border-[#E2D6C8] bg-[#FAF6F0] px-3.5 py-2.5 text-sm font-semibold text-[#2B180C] focus:border-[#6B4226] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#3B2314]">
                  Catatan / Alasan (Opsional)
                </label>
                <input
                  type="text"
                  value={adjustmentNote}
                  onChange={(e) => setAdjustmentNote(e.target.value)}
                  placeholder="misal: Pengiriman bahan shift siang"
                  className="w-full rounded-xl border border-[#E2D6C8] bg-[#FAF6F0] px-3.5 py-2.5 text-sm text-[#2B180C] placeholder:text-[#9A8575] focus:border-[#6B4226] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setOpnameOpen(false)}
                  className="rounded-xl border border-[#DFD2C3] px-4 py-2 text-xs font-semibold text-[#5C3A21] hover:bg-[#FAF6F0]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#4A2E1B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3B2314]"
                >
                  Simpan Perubahan Stok
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Modal Riwayat Perubahan Stok */}
      {historyItem ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-lg rounded-2xl border border-[#EAE0D5] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-[#EFE6DC] pb-4">
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-[#9A6840] uppercase">
                  RIWAYAT PERUBAHAN STOK
                </p>
                <h2 className="mt-0.5 text-lg font-bold text-[#2B180C]">
                  {historyItem.name}
                </h2>
                <p className="text-xs text-[#8C7565]">
                  SKU: {historyItem.sku} • Stok saat ini:{" "}
                  <strong className="text-[#2B180C]">
                    {historyItem.currentStock} {historyItem.unit}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryItem(null)}
                className="rounded-lg p-1 text-[#8C7565] hover:bg-[#FAF6F0]"
                aria-label="Tutup riwayat"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 max-h-80 space-y-3 overflow-y-auto pr-1">
              {(
                stockItems.find((i) => i.id === historyItem.id)?.history ?? []
              ).length === 0 ? (
                <p className="py-8 text-center text-xs text-[#8C7565]">
                  Belum ada catatan riwayat perubahan untuk item ini.
                </p>
              ) : (
                (
                  stockItems.find((i) => i.id === historyItem.id)?.history ?? []
                ).map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-xl border border-[#EFE6DC] bg-[#FAF6F0] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-[#4A2E1B]">
                        {entry.type}
                      </span>
                      <span className="text-[11px] text-[#8C7565]">
                        {entry.timestamp}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs font-medium text-[#2B180C]">
                      {entry.note}
                    </p>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-[#7A6354]">
                      <span>Operator: {entry.operator}</span>
                      <span
                        className={`font-bold ${
                          entry.delta >= 0 ? "text-emerald-700" : "text-[#C2410C]"
                        }`}
                      >
                        {entry.delta >= 0 ? `+${entry.delta}` : entry.delta}{" "}
                        ({entry.previousStock} → {entry.newStock})
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setHistoryItem(null)}
                className="rounded-xl bg-[#4A2E1B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3B2314]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
