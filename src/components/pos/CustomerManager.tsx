"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Info,
  Pencil,
  Phone,
  PlusCircle,
  Receipt,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { SummaryCard } from "@/components/pos/SummaryCard";
import { usePosStore } from "@/context/PosStoreContext";
import { getInitials } from "@/data/mockPosData";
import { downloadCsv } from "@/lib/exportCsv";
import type {
  Customer,
  CustomerFormValues,
  CustomerStatus,
  MembershipTier,
} from "@/types/pos";

const ITEMS_PER_PAGE = 5;

const EMPTY_FORM: CustomerFormValues = {
  name: "",
  phone: "",
  address: "",
  tier: "Regular",
  status: "Aktif",
  coffeePreference: "",
};

const TIER_OPTIONS: {
  value: MembershipTier;
  title: string;
  subtitle: string;
}[] = [
  { value: "Regular", title: "Regular", subtitle: "Standar" },
  { value: "Silver", title: "Silver", subtitle: "Diskon 5%" },
  { value: "Gold VIP", title: "Gold VIP", subtitle: "Diskon 10%" },
];

function TierBadge({ tier }: { tier: MembershipTier }) {
  if (tier === "Gold VIP") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
        ★ Member Gold
      </span>
    );
  }
  if (tier === "Silver") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
        ★ Member Silver
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-[#F3ECE4] px-2 py-0.5 text-[11px] font-medium text-[#6D5647]">
      Regular
    </span>
  );
}

export function CustomerManager() {
  const {
    customers,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    showToast,
  } = usePosStore();

  const searchInputRef = useRef<HTMLInputElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [tierFilter, setTierFilter] = useState<"Semua" | MembershipTier>("Semua");
  const [statusFilter, setStatusFilter] = useState<"Semua" | CustomerStatus>(
    "Aktif"
  );
  const [currentPage, setCurrentPage] = useState(1);

  const [editingCustomerId, setEditingCustomerId] = useState<string | null>(
    null
  );
  const [formValues, setFormValues] = useState<CustomerFormValues>(EMPTY_FORM);
  const [confirmDelete, setConfirmDelete] = useState<Customer | null>(null);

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

  const stats = useMemo(() => {
    const activeCount = customers.filter((c) => c.status === "Aktif").length;
    const goldCount = customers.filter((c) => c.tier === "Gold VIP").length;
    const totalTransactions = customers.reduce(
      (sum, c) => sum + c.transactionCount,
      0
    );
    return { activeCount, goldCount, totalTransactions };
  }, [customers]);

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return customers.filter((customer) => {
      const matchesSearch =
        !q ||
        customer.name.toLowerCase().includes(q) ||
        customer.phone.toLowerCase().includes(q) ||
        customer.address.toLowerCase().includes(q);
      const matchesTier =
        tierFilter === "Semua" || customer.tier === tierFilter;
      const matchesStatus =
        statusFilter === "Semua" || customer.status === statusFilter;
      return matchesSearch && matchesTier && matchesStatus;
    });
  }, [customers, searchQuery, tierFilter, statusFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredCustomers.length / ITEMS_PER_PAGE)
  );
  const safePage = Math.min(currentPage, totalPages);

  const paginatedCustomers = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredCustomers.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredCustomers, safePage]);

  const startCreateNew = () => {
    setEditingCustomerId(null);
    setFormValues(EMPTY_FORM);
    nameInputRef.current?.focus();
  };

  const startEditing = (customer: Customer) => {
    setEditingCustomerId(customer.id);
    setFormValues({
      name: customer.name,
      phone: customer.phone,
      address: customer.address,
      tier: customer.tier,
      status: customer.status,
      coffeePreference: customer.coffeePreference,
    });
    nameInputRef.current?.focus();
  };

  const handleCancelForm = () => {
    setEditingCustomerId(null);
    setFormValues(EMPTY_FORM);
  };

  const handleSubmitForm = (event: React.FormEvent) => {
    event.preventDefault();
    if (!formValues.name.trim() || !formValues.phone.trim()) {
      showToast(
        "Data belum lengkap",
        "Nama pelanggan dan nomor HP (WhatsApp) wajib diisi."
      );
      return;
    }

    if (editingCustomerId) {
      updateCustomer(editingCustomerId, formValues);
      showToast(
        "Data pelanggan diperbarui",
        `${formValues.name.trim()} (${formValues.tier}) berhasil disimpan.`
      );
      setEditingCustomerId(null);
      setFormValues(EMPTY_FORM);
    } else {
      const created = addCustomer(formValues);
      setCurrentPage(1);
      setStatusFilter("Aktif");
      showToast(
        "Pelanggan baru ditambahkan",
        `${created.name} terdaftar sebagai member ${created.tier}.`
      );
      setFormValues(EMPTY_FORM);
    }
  };

  const handleConfirmDelete = () => {
    if (!confirmDelete) return;
    deleteCustomer(confirmDelete.id);
    if (editingCustomerId === confirmDelete.id) {
      setEditingCustomerId(null);
      setFormValues(EMPTY_FORM);
    }
    showToast(
      "Pelanggan dihapus",
      `${confirmDelete.name} telah dihapus dari direktori pelanggan.`
    );
    setConfirmDelete(null);
  };

  const handleExport = () => {
    downloadCsv(
      "dawai-coffee-data-pelanggan.csv",
      [
        "Nama Pelanggan",
        "Nomor HP",
        "Tier Membership",
        "Status",
        "Jumlah Transaksi",
        "Alamat",
        "Preferensi Kopi",
      ],
      filteredCustomers.map((c) => [
        c.name,
        c.phone,
        c.tier,
        c.status,
        c.transactionCount,
        c.address,
        c.coffeePreference,
      ])
    );
    showToast(
      "Data pelanggan diekspor",
      `${filteredCustomers.length} data pelanggan diunduh dalam format CSV.`
    );
  };

  const handleResetFilters = () => {
    setSearchQuery("");
    setTierFilter("Semua");
    setStatusFilter("Aktif");
    setCurrentPage(1);
    showToast("Filter pelanggan direset", "Menampilkan daftar pelanggan aktif.");
  };

  return (
    <div className="mx-auto max-w-[1380px] space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-semibold tracking-wider text-[#9A6840] uppercase">
            <span>OPERASIONAL POS</span>
            <span>/</span>
            <span>DATA PELANGGAN</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#2B180C] sm:text-[28px]">
            Kelola Pelanggan
          </h1>
          <p className="mt-1 text-sm text-[#7A6354]">
            Kelola direktori keanggotaan dan data kontak pelanggan Dawai Coffee
            untuk personalisasi layanan kasir, reward loyalti, dan promo khusus.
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
            onClick={startCreateNew}
            className="inline-flex items-center gap-2 rounded-xl bg-[#4A2E1B] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#3B2314]"
          >
            <UserPlus className="h-4 w-4" />
            <span>+ Tambah Pelanggan</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <SummaryCard
          label="TOTAL PELANGGAN TERDAFTAR"
          value={stats.activeCount}
          unit="Pelanggan Aktif"
          icon={<Users className="h-5 w-5" />}
          footerLeft={
            <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
              ↗ +{Math.max(1, customers.length - 8)} Member baru bulan ini
            </span>
          }
        />

        <SummaryCard
          label="PELANGGAN LOYAL (MEMBER GOLD)"
          value={stats.goldCount}
          unit="Pelanggan"
          icon={<Award className="h-5 w-5 text-[#B45309]" />}
          iconBgClass="bg-[#FEF3C7] text-[#B45309]"
          footerLeft={
            <span className="inline-flex items-center gap-1.5 text-xs text-[#7A6354]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#D99B66]" />
              Kontribusi 42% transaksi berulang di outlet
            </span>
          }
        />

        <SummaryCard
          label="RIWAYAT TRANSAKSI TERAKHIR"
          value={stats.totalTransactions}
          unit="Pesanan Terhubung"
          icon={<Receipt className="h-5 w-5" />}
          footerLeft={
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Sinkronisasi POS Real-time aktif
            </span>
          }
        />
      </div>

      {/* Two-Column Workspace: Directory Table (left) + Customer Form (right) */}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_370px]">
        {/* Left: Table Panel */}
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
                placeholder="Cari nama atau nomor HP..."
                className="w-full rounded-xl border border-[#EAE0D5] bg-[#FAF6F0] py-2.5 pr-14 pl-10 text-sm text-[#2B180C] placeholder:text-[#9A8575] focus:border-[#6B4226] focus:bg-white focus:outline-none"
              />
              <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded-md border border-[#E2D6C8] bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#8C7565] sm:inline-block">
                ⌘ K
              </kbd>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={tierFilter}
                onChange={(e) => {
                  setTierFilter(e.target.value as "Semua" | MembershipTier);
                  setCurrentPage(1);
                }}
                aria-label="Filter tier membership"
                className="rounded-xl border border-[#EAE0D5] bg-[#FAF6F0] px-3 py-2.5 text-xs font-medium text-[#3B2314] focus:border-[#6B4226] focus:outline-none"
              >
                <option value="Semua">Semua Tier Membership</option>
                <option value="Gold VIP">Gold VIP</option>
                <option value="Silver">Silver</option>
                <option value="Regular">Regular</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as "Semua" | CustomerStatus);
                  setCurrentPage(1);
                }}
                aria-label="Filter status pelanggan"
                className="rounded-xl border border-[#EAE0D5] bg-[#FAF6F0] px-3 py-2.5 text-xs font-medium text-[#3B2314] focus:border-[#6B4226] focus:outline-none"
              >
                <option value="Aktif">Status: Aktif</option>
                <option value="Nonaktif">Status: Nonaktif</option>
                <option value="Semua">Semua Status</option>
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

          {/* Customers Table */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#EFE6DC] bg-[#FBF8F4] text-[11px] font-semibold tracking-wider text-[#8C7565] uppercase">
                  <th className="px-4 py-3.5">NO</th>
                  <th className="px-4 py-3.5">NAMA PELANGGAN & LOYALTY</th>
                  <th className="px-4 py-3.5">NOMOR WHATSAPP / HP</th>
                  <th className="px-4 py-3.5">ALAMAT PENGANTARAN / DOMISILI</th>
                  <th className="px-4 py-3.5 text-right">AKSI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EAE0] text-sm">
                {paginatedCustomers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-6 py-12 text-center text-sm text-[#8C7565]"
                    >
                      Tidak ada pelanggan yang sesuai dengan pencarian Anda.
                    </td>
                  </tr>
                ) : (
                  paginatedCustomers.map((customer, idx) => {
                    const rowNumber = (safePage - 1) * ITEMS_PER_PAGE + idx + 1;
                    const isEditingRow = editingCustomerId === customer.id;

                    return (
                      <tr
                        key={customer.id}
                        className={`transition-colors ${
                          isEditingRow
                            ? "bg-[#FDF6EE]"
                            : "hover:bg-[#FAF6F0]/70"
                        }`}
                      >
                        <td className="px-4 py-4 text-xs font-medium text-[#8C7565]">
                          {rowNumber}
                        </td>

                        <td className="px-4 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E5D8CA] bg-[#FAF4EC] text-xs font-bold text-[#4A2E1B]">
                              {getInitials(customer.name)}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="font-semibold text-[#2B180C]">
                                  {customer.name}
                                </p>
                                {customer.status === "Nonaktif" ? (
                                  <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-600">
                                    Nonaktif
                                  </span>
                                ) : null}
                              </div>
                              <div className="mt-1 flex flex-wrap items-center gap-2">
                                <TierBadge tier={customer.tier} />
                                <span className="text-[11px] text-[#8C7565]">
                                  • {customer.transactionCount} Transaksi
                                </span>
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3B2314]">
                            <Phone className="h-3.5 w-3.5 text-[#9A8575]" />
                            {customer.phone}
                          </span>
                        </td>

                        <td className="px-4 py-4">
                          <p className="max-w-xs text-xs leading-relaxed text-[#6D5647]">
                            {customer.address}
                          </p>
                          {customer.coffeePreference ? (
                            <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#9A6840]">
                              <Sparkles className="h-3 w-3" />
                              {customer.coffeePreference}
                            </p>
                          ) : null}
                        </td>

                        <td className="px-4 py-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => startEditing(customer)}
                              title="Edit data pelanggan"
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-[#6D5647] transition-colors hover:border-[#E2D6C8] hover:bg-white hover:text-[#2B180C]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDelete(customer)}
                              title="Hapus pelanggan"
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-[#8C7565] transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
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

          {/* Pagination */}
          <div className="flex flex-col justify-between gap-3 border-t border-[#EFE6DC] px-5 py-3.5 sm:flex-row sm:items-center">
            <span className="text-xs text-[#7A6354]">
              Menampilkan{" "}
              <strong className="text-[#2B180C]">
                {filteredCustomers.length === 0
                  ? 0
                  : (safePage - 1) * ITEMS_PER_PAGE + 1}
                –{Math.min(safePage * ITEMS_PER_PAGE, filteredCustomers.length)}
              </strong>{" "}
              dari{" "}
              <strong className="text-[#2B180C]">
                {filteredCustomers.length}
              </strong>{" "}
              pelanggan terdaftar
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E2D6C8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#5C3A21] disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Sebelumnya</span>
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
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                className="inline-flex items-center gap-1 rounded-lg border border-[#E2D6C8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#5C3A21] disabled:opacity-40"
              >
                <span>Berikutnya</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Prototype Note */}
          <div className="border-t border-[#EFE6DC] bg-[#FBF8F4] px-5 py-3.5">
            <p className="flex items-start gap-2 text-xs leading-relaxed text-[#7A6354]">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8C7565]" />
              <span>
                <strong>Catatan Prototipe:</strong> Data pelanggan di atas
                merupakan data sampel prototipe untuk simulasi sistem SKPL POS
                Dawai Coffee, dirancang untuk pengujian alur program kasir dan
                keanggotaan loyalitas.
              </span>
            </p>
          </div>
        </div>

        {/* Right: Formulir Pelanggan */}
        <aside className="rounded-2xl border border-[#EAE0D5] bg-white p-5 shadow-[0_1px_3px_rgba(59,35,20,0.04)]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-[#9A6840] uppercase">
                <PlusCircle className="h-3.5 w-3.5" />
                <span>FORMULIR PELANGGAN</span>
              </p>
              <h2 className="mt-1 text-lg font-bold text-[#2B180C]">
                {editingCustomerId
                  ? "Edit Data Pelanggan"
                  : "Tambah Pelanggan Baru"}
              </h2>
            </div>
            {editingCustomerId ? (
              <button
                type="button"
                onClick={handleCancelForm}
                title="Batalkan edit"
                className="rounded-lg p-1 text-[#8C7565] hover:bg-[#FAF6F0]"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>

          <p className="mt-1 text-xs leading-relaxed text-[#7A6354]">
            Masukkan informasi data pelanggan baru untuk pencatatan poin dan
            diskon kasir POS Dawai Coffee.
          </p>

          <form onSubmit={handleSubmitForm} className="mt-5 space-y-4">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <label
                  htmlFor="customer-name"
                  className="font-semibold text-[#3B2314]"
                >
                  Nama Pelanggan <span className="text-red-600">*</span>
                </label>
                <span className="text-[11px] text-[#9A8575]">Wajib diisi</span>
              </div>
              <input
                id="customer-name"
                ref={nameInputRef}
                type="text"
                required
                value={formValues.name}
                onChange={(e) =>
                  setFormValues((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="misal: Bagas Adiputra"
                className="w-full rounded-xl border border-[#EAE0D5] bg-[#FAF6F0] px-3.5 py-2.5 text-sm text-[#2B180C] placeholder:text-[#A38E7E] focus:border-[#6B4226] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <label
                  htmlFor="customer-phone"
                  className="font-semibold text-[#3B2314]"
                >
                  Nomor HP (WhatsApp) <span className="text-red-600">*</span>
                </label>
                <span className="text-[11px] text-[#9A8575]">
                  Untuk struk digital
                </span>
              </div>
              <input
                id="customer-phone"
                type="tel"
                required
                value={formValues.phone}
                onChange={(e) =>
                  setFormValues((prev) => ({ ...prev, phone: e.target.value }))
                }
                placeholder="misal: 0812-3456-7890"
                className="w-full rounded-xl border border-[#EAE0D5] bg-[#FAF6F0] px-3.5 py-2.5 text-sm text-[#2B180C] placeholder:text-[#A38E7E] focus:border-[#6B4226] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-[#3B2314]">
                Tingkat Membership (Loyalty)
              </p>
              <div className="grid grid-cols-3 gap-2">
                {TIER_OPTIONS.map((option) => {
                  const selected = formValues.tier === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() =>
                        setFormValues((prev) => ({
                          ...prev,
                          tier: option.value,
                        }))
                      }
                      className={`rounded-xl border px-2.5 py-2.5 text-center transition-all ${
                        selected
                          ? "border-[#4A2E1B] bg-[#F7EFE6] text-[#2B180C] ring-1 ring-[#4A2E1B]"
                          : "border-[#EAE0D5] bg-white text-[#6D5647] hover:bg-[#FAF6F0]"
                      }`}
                    >
                      <p className="text-xs font-bold">{option.title}</p>
                      <p className="mt-0.5 text-[10px] text-[#8C7565]">
                        {option.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {editingCustomerId ? (
              <div>
                <p className="mb-1.5 text-xs font-semibold text-[#3B2314]">
                  Status Akun Member
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(["Aktif", "Nonaktif"] as CustomerStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() =>
                        setFormValues((prev) => ({ ...prev, status: st }))
                      }
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                        formValues.status === st
                          ? "border-[#4A2E1B] bg-[#4A2E1B] text-white"
                          : "border-[#EAE0D5] bg-[#FAF6F0] text-[#5C3A21]"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div>
              <label
                htmlFor="customer-address"
                className="mb-1.5 block text-xs font-semibold text-[#3B2314]"
              >
                Alamat Lengkap (Opsional)
              </label>
              <textarea
                id="customer-address"
                rows={3}
                value={formValues.address}
                onChange={(e) =>
                  setFormValues((prev) => ({
                    ...prev,
                    address: e.target.value,
                  }))
                }
                placeholder="Masukkan alamat lengkap tempat tinggal pelanggan..."
                className="w-full resize-none rounded-xl border border-[#EAE0D5] bg-[#FAF6F0] px-3.5 py-2.5 text-sm text-[#2B180C] placeholder:text-[#A38E7E] focus:border-[#6B4226] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="customer-pref"
                className="mb-1.5 block text-xs font-semibold text-[#3B2314]"
              >
                Catatan Selera / Preferensi Kopi
              </label>
              <input
                id="customer-pref"
                type="text"
                value={formValues.coffeePreference}
                onChange={(e) =>
                  setFormValues((prev) => ({
                    ...prev,
                    coffeePreference: e.target.value,
                  }))
                }
                placeholder="misal: Oat milk, less ice, arabica lover"
                className="w-full rounded-xl border border-[#EAE0D5] bg-[#FAF6F0] px-3.5 py-2.5 text-sm text-[#2B180C] placeholder:text-[#A38E7E] focus:border-[#6B4226] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleCancelForm}
                className="rounded-xl border border-[#DFD2C3] bg-white px-4 py-2.5 text-xs font-semibold text-[#5C3A21] transition-colors hover:bg-[#FAF6F0]"
              >
                Batal
              </button>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#4A2E1B] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#3B2314]"
              >
                <Check className="h-3.5 w-3.5" />
                <span>
                  {editingCustomerId ? "Simpan Perubahan" : "Simpan Pelanggan"}
                </span>
              </button>
            </div>
          </form>
        </aside>
      </div>

      {/* Bottom link back to Kelola Stok */}
      <div className="flex items-center justify-between rounded-2xl border border-[#EAE0D5] bg-white px-5 py-3.5">
        <Link
          href="/stok"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#F7EFE6] px-3.5 py-2 text-xs font-semibold text-[#4A2E1B] transition-colors hover:bg-[#EFE2D3]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali ke Kelola Stok</span>
        </Link>
        <span className="text-xs text-[#8C7565]">
          Alur Operasional: Kelola Stok → Kelola Pelanggan
        </span>
      </div>

      {/* Delete Confirmation Modal */}
      {confirmDelete ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-sm rounded-2xl border border-[#EAE0D5] bg-white p-6 shadow-2xl">
            <h3 className="text-base font-bold text-[#2B180C]">
              Hapus Data Pelanggan?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#6D5647]">
              Apakah Anda yakin ingin menghapus{" "}
              <strong className="text-[#2B180C]">{confirmDelete.name}</strong> (
              {confirmDelete.tier}) dari direktori pelanggan?
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="rounded-xl border border-[#DFD2C3] px-4 py-2 text-xs font-semibold text-[#5C3A21] hover:bg-[#FAF6F0]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="rounded-xl bg-[#C93B2B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A62E20]"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
