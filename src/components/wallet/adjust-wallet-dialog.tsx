"use client";

import { useEffect, useState } from "react";
import { AxiosError } from "axios";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { adjustWalletBalance } from "@/lib/apiClient";
import { getAxiosErrorMessage } from "@/lib/apiError";
import { formatRupiah } from "@/lib/currency";
import type { WalletUserItem, WalletAdjustResponse } from "@/types/wallet";

type Props = {
  user: WalletUserItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdjusted: (userId: number, newBalance: number) => void;
};

/** Dialog koreksi saldo manual (wallet.adjust, superadmin/admin saja) - dipicu dari halaman Wallet User. */
export function AdjustWalletDialog({ user, open, onOpenChange, onAdjusted }: Props) {
  const [direction, setDirection] = useState<"credit" | "debit">("credit");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setDirection("credit");
      setAmount("");
      setDescription("");
    }
  }, [open]);

  const handleSubmit = async () => {
    if (!user) return;

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      toast.error("Nominal harus lebih besar dari 0.");
      return;
    }
    const trimmedDescription = description.trim();
    if (!trimmedDescription) {
      toast.error("Alasan koreksi wajib diisi.");
      return;
    }

    setSubmitting(true);
    try {
      const res: WalletAdjustResponse = await adjustWalletBalance(user.id, {
        direction,
        amount: numericAmount,
        description: trimmedDescription,
      });
      toast.success(res.message ?? "Saldo berhasil disesuaikan.");
      onOpenChange(false);
      if (res.data) onAdjusted(user.id, res.data.balance);
    } catch (err) {
      toast.error(
        err instanceof AxiosError
          ? getAxiosErrorMessage(err, "Gagal menyesuaikan saldo.")
          : "Gagal menyesuaikan saldo."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Adjust Saldo</DialogTitle>
          <DialogDescription>
            {user ? (
              <>
                Koreksi saldo manual untuk <strong>{user.name}</strong> — saldo saat ini{" "}
                {formatRupiah(user.balance)}.
              </>
            ) : (
              "Koreksi saldo manual."
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="aw-direction">Jenis Koreksi</Label>
            <Select value={direction} onValueChange={(v) => setDirection(v as "credit" | "debit")}>
              <SelectTrigger id="aw-direction">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="credit">Kredit (tambah saldo)</SelectItem>
                <SelectItem value="debit">Debit (kurangi saldo)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="aw-amount">Nominal (Rp)</Label>
            <Input
              id="aw-amount"
              type="number"
              min="0"
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Contoh: 50000"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="aw-description">Alasan Koreksi</Label>
            <Textarea
              id="aw-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan alasan koreksi saldo ini…"
              rows={3}
            />
          </div>

          {direction === "debit" && (
            <p className="text-xs text-amber-600">
              Kalau debit ini membuat saldo user jadi ≤ -Rp500.000, pengiriman user akan
              dinonaktifkan sementara secara otomatis.
            </p>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={submitting}
            className="bg-blue-600 text-white hover:bg-blue-700"
          >
            {submitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Menyimpan…
              </>
            ) : (
              "Simpan"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
