import type { ReactNode } from "react";

interface SummaryCardProps {
  label: string;
  value: string | number;
  unit?: string;
  icon: ReactNode;
  iconBgClass?: string;
  footerLeft?: ReactNode;
  footerRight?: ReactNode;
  progressPercent?: number;
}

export function SummaryCard({
  label,
  value,
  unit,
  icon,
  iconBgClass = "bg-[#F7EFE6] text-[#5C3A21]",
  footerLeft,
  footerRight,
  progressPercent,
}: SummaryCardProps) {
  return (
    <div className="rounded-2xl border border-[#EAE0D5] bg-white p-5 shadow-[0_1px_3px_rgba(59,35,20,0.04)] transition-shadow hover:shadow-[0_4px_14px_rgba(59,35,20,0.06)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-[#8C7565] uppercase">
            {label}
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight text-[#2B180C]">
              {value}
            </span>
            {unit ? (
              <span className="text-sm font-medium text-[#7A6354]">{unit}</span>
            ) : null}
          </div>
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#EFE6DC] ${iconBgClass}`}
        >
          {icon}
        </div>
      </div>

      {typeof progressPercent === "number" ? (
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#EFE6DC]">
          <div
            className="h-full rounded-full bg-[#5C3A21] transition-all duration-300"
            style={{ width: `${Math.max(0, Math.min(100, progressPercent))}%` }}
          />
        </div>
      ) : null}

      {(footerLeft || footerRight) && (
        <div className="mt-3.5 flex items-center justify-between gap-2 text-xs">
          <div className="text-[#7A6354]">{footerLeft}</div>
          <div className="font-medium text-[#8C7565]">{footerRight}</div>
        </div>
      )}
    </div>
  );
}
