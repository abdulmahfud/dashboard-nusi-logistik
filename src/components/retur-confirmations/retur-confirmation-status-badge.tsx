import { cn } from "@/lib/utils";
import {
  returConfirmationStatusBadgeClassName,
  returConfirmationStatusIcon,
  returConfirmationStatusLabel,
} from "@/lib/returConfirmationUi";

type Props = {
  status: string;
  statusLabel?: string | null;
  className?: string;
};

/** Pill badge status tiket konfirmasi retur: ikon + label, mengikuti pola ClaimStatusBadge. */
export function ReturConfirmationStatusBadge({ status, statusLabel, className }: Props) {
  const Icon = returConfirmationStatusIcon(status);
  return (
    <span
      role="status"
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold leading-tight",
        returConfirmationStatusBadgeClassName(status),
        className
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
      {returConfirmationStatusLabel(status, statusLabel)}
    </span>
  );
}
