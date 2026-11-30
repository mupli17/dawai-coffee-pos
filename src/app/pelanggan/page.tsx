import { PosShell } from "@/components/pos/PosShell";
import { CustomerManager } from "@/components/pos/CustomerManager";

export default function PelangganPage() {
  return (
    <PosShell>
      <CustomerManager />
    </PosShell>
  );
}
