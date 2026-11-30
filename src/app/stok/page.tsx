import { Suspense } from "react";
import { PosShell } from "@/components/pos/PosShell";
import { StockManager } from "@/components/pos/StockManager";

export default function StokPage() {
  return (
    <PosShell>
      <Suspense
        fallback={
          <div className="rounded-2xl border border-[#EAE0D5] bg-white p-8 text-sm text-[#7A6354]">
            Memuat data inventaris stok...
          </div>
        }
      >
        <StockManager />
      </Suspense>
    </PosShell>
  );
}
