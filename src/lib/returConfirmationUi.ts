import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  XCircle,
  type LucideIcon,
} from "lucide-react";

export const RETUR_CONFIRMATION_STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: "menunggu_konfirmasi", label: "Menunggu Konfirmasi" },
  { value: "dikonfirmasi_retur", label: "Dikonfirmasi Retur" },
  { value: "dikonfirmasi_lanjut", label: "Dikonfirmasi Lanjut Kirim" },
  { value: "retur_paksa", label: "Retur Paksa" },
];

export const RETUR_CONFIRMATION_TRIGGER_TYPE_OPTIONS: { value: string; label: string }[] = [
  { value: "gagal_kirim", label: "Gagal Kirim (Otomatis)" },
  { value: "berat_tidak_sesuai", label: "Berat Tidak Sesuai" },
];

export function returConfirmationStatusLabel(
  status: string,
  statusLabel?: string | null
): string {
  if (statusLabel) return statusLabel;
  return (
    RETUR_CONFIRMATION_STATUS_OPTIONS.find((o) => o.value === status)?.label ?? status
  );
}

export function returConfirmationTriggerTypeLabel(triggerType: string): string {
  return (
    RETUR_CONFIRMATION_TRIGGER_TYPE_OPTIONS.find((o) => o.value === triggerType)?.label ??
    triggerType
  );
}

export function returConfirmationStatusBadgeClassName(status: string): string {
  switch (status) {
    case "menunggu_konfirmasi":
      return "border-amber-100 bg-amber-50 text-amber-600";
    case "dikonfirmasi_retur":
      return "border-rose-100 bg-rose-50 text-rose-600";
    case "dikonfirmasi_lanjut":
      return "border-emerald-100 bg-emerald-50 text-emerald-600";
    case "retur_paksa":
      return "border-slate-200 bg-slate-100 text-slate-600";
    default:
      return "border-slate-200 bg-slate-100 text-slate-600";
  }
}

export function returConfirmationStatusIcon(status: string): LucideIcon {
  switch (status) {
    case "menunggu_konfirmasi":
      return Clock;
    case "dikonfirmasi_retur":
      return XCircle;
    case "dikonfirmasi_lanjut":
      return CheckCircle2;
    case "retur_paksa":
      return AlertTriangle;
    default:
      return Clock;
  }
}

export function formatReturConfirmationDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Sisa waktu sampai decision_deadline_at, format singkat utk badge countdown. */
export function returConfirmationCountdownLabel(deadlineIso: string): string {
  const deadline = new Date(deadlineIso).getTime();
  const now = Date.now();
  const diffMs = deadline - now;

  if (diffMs <= 0) return "Batas waktu terlewati";

  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

  if (hours < 1) return `Sisa ${minutes} menit`;
  return `Sisa ${hours} jam ${minutes} menit`;
}
