"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  BarChart3,
  Boxes,
  Calendar,
  CheckCircle2,
  Clock,
  Coffee,
  FolderKanban,
  Home,
  LayoutGrid,
  LogOut,
  Menu,
  Receipt,
  ShoppingBag,
  UserCog,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { usePosStore } from "@/context/PosStoreContext";

interface NavItem {
  label: string;
  href?: string;
  icon: ReactNode;
  badge?: string;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: "UTAMA",
    items: [
      { label: "Dashboard", icon: <LayoutGrid className="h-4 w-4" /> },
    ],
  },
  {
    title: "KASIR",
    items: [
      { label: "Transaksi POS", icon: <ShoppingBag className="h-4 w-4" /> },
      { label: "Riwayat Pembayaran", icon: <Receipt className="h-4 w-4" /> },
    ],
  },
  {
    title: "MANAJEMEN MENU",
    items: [
      { label: "Daftar Menu", icon: <UtensilsCrossed className="h-4 w-4" /> },
      { label: "Kategori Menu", icon: <FolderKanban className="h-4 w-4" /> },
    ],
  },
  {
    title: "OPERASIONAL",
    items: [
      {
        label: "Manajemen Stok",
        href: "/stok",
        icon: <Boxes className="h-4 w-4" />,
      },
      {
        label: "Data Pelanggan",
        href: "/pelanggan",
        icon: <Users className="h-4 w-4" />,
      },
    ],
  },
  {
    title: "PENGGUNA",
    items: [
      { label: "Kelola Pengguna", icon: <UserCog className="h-4 w-4" /> },
    ],
  },
  {
    title: "ANALISIS",
    items: [
      { label: "Laporan Penjualan", icon: <BarChart3 className="h-4 w-4" /> },
    ],
  },
];

export function PosShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { criticalStats, toast, showToast, dismissToast } = usePosStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-[#3B2314] text-[#F5EDE4]">
      {/* Brand header */}
      <div className="border-b border-white/10 px-5 py-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#3B2314] shadow-sm">
              <Coffee className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold leading-tight text-white">
                Dawai Coffee
              </p>
              <p className="text-[11px] text-[#CBB7A6]">
                Sistem Point of Sale
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1 text-[#CBB7A6] hover:bg-white/10 lg:hidden"
            aria-label="Tutup menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3.5 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-[#E8D8C8]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#D99B66]" />
          Admin Kasir
        </div>
      </div>

      {/* Navigation groups */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <p className="mb-1.5 px-3 text-[10px] font-semibold tracking-wider text-[#A98F7D] uppercase">
              {group.title}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const isActive = item.href
                  ? pathname === item.href ||
                    (pathname === "/" && item.href === "/stok")
                  : false;

                if (item.href) {
                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center justify-between rounded-xl px-3 py-2 text-[13px] font-medium transition-colors ${
                        isActive
                          ? "bg-[#563621] text-white shadow-inner"
                          : "text-[#DFCFC1] hover:bg-white/8 hover:text-white"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        {item.icon}
                        <span>{item.label}</span>
                      </span>
                      {item.href === "/stok" && criticalStats.criticalCount > 0 ? (
                        <span className="rounded-full bg-[#D97745] px-1.5 py-0.5 text-[10px] font-bold text-white">
                          {criticalStats.criticalCount}
                        </span>
                      ) : null}
                    </Link>
                  );
                }

                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      showToast(
                        `Modul "${item.label}" belum diaktifkan`,
                        "Fokus aktif saat ini: Kelola Stok & Kelola Pelanggan."
                      );
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] font-medium text-[#C5B09E] transition-colors hover:bg-white/8 hover:text-white"
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer status & active operator */}
      <div className="border-t border-white/10 p-4">
        <div className="mb-3 flex items-center justify-between text-[11px] text-[#CBB7A6]">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Online - Mesin POS 01
          </span>
          <LogOut className="h-3.5 w-3.5 opacity-75" />
        </div>
        <div className="flex items-center gap-2.5 rounded-xl bg-white/8 p-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#D9B89C] text-xs font-bold text-[#3B2314]">
            SR
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-white">
              Siti Rahma
            </p>
            <p className="truncate text-[11px] text-[#CBB7A6]">
              Admin / Kasir Senior
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#FAF6F0] text-[#2B180C]">
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 lg:block">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 h-full w-64">
            {renderSidebarContent()}
          </aside>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-[#EAE0D5] bg-[#FAF6F0]/95 px-4 py-3 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-[#E5D8CA] bg-white p-1.5 text-[#4A2E1B] lg:hidden"
              aria-label="Buka menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2 text-xs text-[#7A6354]">
              <Home className="h-3.5 w-3.5 text-[#8C7565]" />
              <span className="font-medium text-[#5C3A21]">Dawai Coffee</span>
              <span>/</span>
              <span>Sistem Kasir</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            {/* Quick switcher pill for Kelola Stok <-> Kelola Pelanggan */}
            <div className="hidden items-center rounded-full border border-[#E5D8CA] bg-white p-0.5 text-xs sm:inline-flex">
              <Link
                href="/stok"
                className={`rounded-full px-3 py-1 font-medium transition-colors ${
                  pathname === "/stok" || pathname === "/"
                    ? "bg-[#4A2E1B] text-white"
                    : "text-[#6D5647] hover:text-[#2B180C]"
                }`}
              >
                Kelola Stok
              </Link>
              <Link
                href="/pelanggan"
                className={`rounded-full px-3 py-1 font-medium transition-colors ${
                  pathname === "/pelanggan"
                    ? "bg-[#4A2E1B] text-white"
                    : "text-[#6D5647] hover:text-[#2B180C]"
                }`}
              >
                Kelola Pelanggan
              </Link>
            </div>

            <Link
              href="/stok?status=kritis"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#F0D3B8] bg-[#FFF5EB] px-3 py-1 text-xs font-medium text-[#9A4D1A] transition-colors hover:bg-[#FCE8D5]"
            >
              <Coffee className="h-3.5 w-3.5" />
              <span>Stok Kopi Menipis ({criticalStats.criticalCount})</span>
            </Link>

            <div className="hidden items-center gap-3 text-xs text-[#6D5647] md:flex">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-[#8C7565]" />
                Kamis, 24 Oktober 2026
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-[#2B180C]">
                <Clock className="h-3.5 w-3.5 text-[#8C7565]" />
                14:32
              </span>
            </div>

            <div
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DFD2C3] bg-[#563621] text-xs font-bold text-white"
              title="Siti Rahma (Admin / Kasir Senior)"
            >
              SR
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>

      {/* Bottom-right Toast Notification */}
      {toast ? (
        <div className="fixed right-5 bottom-5 z-50 flex max-w-sm items-start gap-3 rounded-2xl bg-[#3B2314] px-4 py-3 text-white shadow-xl">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold">{toast.title}</p>
            {toast.description ? (
              <p className="mt-0.5 text-[11px] text-[#DFCFC1]">
                {toast.description}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={dismissToast}
            className="rounded p-0.5 text-[#CBB7A6] hover:text-white"
            aria-label="Tutup notifikasi"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
