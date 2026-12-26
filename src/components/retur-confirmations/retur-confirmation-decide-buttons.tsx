"use client";

import { useState } from "react";
import { AxiosError } from "axios";
import { toast } from "sonner";
import { Loader2, PackageCheck, Undo2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { decideReturConfirmation } from "@/lib/apiClient";
import { getAxiosErrorMessage } from "@/lib/apiError";
import type { ReturConfirmation } from "@/types/returConfirmation";

type Props = {
  confirmation: ReturConfirmation;
  onUpdated: (updated: ReturConfirmation) => void;
};

/** Tombol keputusan RETUR / LANJUT KIRIM - hanya muncul selagi status masih menunggu_konfirmasi. */
export function ReturConfirmationDecideButtons({ confirmation, onUpdated }: Props) {
  const [deciding, setDeciding] = useState<"retur" | "lanjut" | null>(null);

  if (confirmation.status !== "menunggu_konfirmasi") return null;

  const handleDecide = async (decision: "retur" | "lanjut") => {
    setDeciding(decision);
    try {
      const res = await decideReturConfirmation(confirmation.id, decision);
      toast.success("Keputusan tersimpan.");
      if (res.data) onUpdated(res.data);
    } catch (err) {
      toast.error(
        err instanceof AxiosError
          ? getAxiosErrorMessage(err, "Gagal menyimpan keputusan.")
          : "Gagal menyimpan keputusan."
      );
    } finally {
      setDeciding(null);
    }
  };

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm font-medium text-amber-800">
        Mohon konfirmasi: apakah paket ini akan diretur atau lanjut dikirim?
      </p>
      <div className="flex shrink-0 gap-2">
        <Button
          type="button"
          variant="outline"
          className="gap-2 border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
          disabled={deciding !== null}
          onClick={() => void handleDecide("retur")}
        >
          {deciding === "retur" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Undo2 className="h-4 w-4" />
          )}
          Retur
        </Button>
        <Button
          type="button"
          className="gap-2 bg-blue-600 text-white hover:bg-blue-700"
          disabled={deciding !== null}
          onClick={() => void handleDecide("lanjut")}
        >
          {deciding === "lanjut" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <PackageCheck className="h-4 w-4" />
          )}
          Lanjut Kirim
        </Button>
      </div>
    </div>
  );
}
