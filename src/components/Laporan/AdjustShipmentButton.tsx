"use client";

import { useState } from "react";
import { AxiosError } from "axios";
import { toast } from "sonner";
import { Loader2, Ruler } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { adjustOrderShipment } from "@/lib/apiClient";
import { getAxiosErrorMessage } from "@/lib/apiError";
import { useAuth } from "@/context/AuthContext";

interface AdjustShipmentButtonProps {
  orderId: number;
  weight: number | null;
  length: number | null;
  width: number | null;
  height: number | null;
  isShipmentAdjusted: boolean;
  className?: string;
}

/**
 * Tombol + dialog koreksi berat/dimensi manual (orders.adjust-shipment,
 * superadmin/admin saja) - mandiri seperti PrintLabelButton, tidak perlu
 * state tabel diangkat ke page: nilai terbaru disimpan lokal di sini saja,
 * cukup untuk pre-fill dialog berikutnya & badge "Disesuaikan".
 */
export function AdjustShipmentButton({
  orderId,
  weight,
  length,
  width,
  height,
  isShipmentAdjusted,
  className,
}: AdjustShipmentButtonProps) {
  const { hasPermission } = useAuth();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [current, setCurrent] = useState({
    weight,
    length,
    width,
    height,
    adjusted: isShipmentAdjusted,
  });

  const [form, setForm] = useState({
    weight: current.weight !== null ? String(current.weight) : "",
    length: current.length !== null ? String(current.length) : "",
    width: current.width !== null ? String(current.width) : "",
    height: current.height !== null ? String(current.height) : "",
    reason: "",
  });

  if (!hasPermission("orders.adjust-shipment")) {
    return null;
  }

  const handleOpenChange = (next: boolean) => {
    if (next) {
      setForm({
        weight: current.weight !== null ? String(current.weight) : "",
        length: current.length !== null ? String(current.length) : "",
        width: current.width !== null ? String(current.width) : "",
        height: current.height !== null ? String(current.height) : "",
        reason: "",
      });
    }
    setOpen(next);
  };

  const handleSubmit = async () => {
    const trimmedReason = form.reason.trim();
    if (!trimmedReason) {
      toast.error("Alasan koreksi wajib diisi.");
      return;
    }

    const fields: Array<["weight" | "length" | "width" | "height", string]> = [
      ["weight", form.weight],
      ["length", form.length],
      ["width", form.width],
      ["height", form.height],
    ];

    const body: {
      weight?: number;
      length?: number;
      width?: number;
      height?: number;
      reason: string;
    } = { reason: trimmedReason };

    for (const [field, raw] of fields) {
      const trimmed = raw.trim();
      if (!trimmed) continue;
      const num = Number(trimmed);
      if (!Number.isFinite(num) || num <= 0) {
        toast.error("Berat/panjang/lebar/tinggi harus angka lebih besar dari 0.");
        return;
      }
      // Hanya kirim field yang nilainya benar-benar berubah dari saat ini -
      // supaya audit log (OrderAdjustment) tidak mencatat "koreksi" semu utk
      // field yang sebenarnya tidak disentuh admin.
      if (current[field] !== null && num === current[field]) continue;
      body[field] = num;
    }

    if (
      body.weight === undefined &&
      body.length === undefined &&
      body.width === undefined &&
      body.height === undefined
    ) {
      toast.error("Isi minimal salah satu dari berat/panjang/lebar/tinggi.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await adjustOrderShipment(orderId, body);
      toast.success(res.message ?? "Data pengiriman berhasil disesuaikan.");
      if (res.data) {
        setCurrent({
          weight: res.data.order.weight,
          length: res.data.order.length,
          width: res.data.order.width,
          height: res.data.order.height,
          adjusted: true,
        });
      }
      setOpen(false);
    } catch (err) {
      toast.error(
        err instanceof AxiosError
          ? getAxiosErrorMessage(err, "Gagal menyesuaikan data pengiriman.")
          : "Gagal menyesuaikan data pengiriman."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className={className}
        onClick={() => handleOpenChange(true)}
      >
        <Ruler className="h-3.5 w-3.5" />
        Adjust Pengiriman
        {current.adjusted && (
          <Badge variant="secondary" className="ml-1 px-1.5 py-0 text-[10px]">
            Disesuaikan
          </Badge>
        )}
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Adjust Pengiriman</DialogTitle>
            <DialogDescription>
              Koreksi berat/dimensi order #{orderId}. Tidak menghitung ulang
              ongkir - selisih biaya (kalau ada) diurus manual lewat Adjust
              Saldo/Wallet.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="as-weight">Berat (kg)</Label>
                <Input
                  id="as-weight"
                  type="number"
                  min="0"
                  step="any"
                  value={form.weight}
                  onChange={(e) => setForm({ ...form, weight: e.target.value })}
                  placeholder="Contoh: 2.5"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="as-length">Panjang (cm)</Label>
                <Input
                  id="as-length"
                  type="number"
                  min="0"
                  step="any"
                  value={form.length}
                  onChange={(e) => setForm({ ...form, length: e.target.value })}
                  placeholder="Contoh: 20"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="as-width">Lebar (cm)</Label>
                <Input
                  id="as-width"
                  type="number"
                  min="0"
                  step="any"
                  value={form.width}
                  onChange={(e) => setForm({ ...form, width: e.target.value })}
                  placeholder="Contoh: 15"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="as-height">Tinggi (cm)</Label>
                <Input
                  id="as-height"
                  type="number"
                  min="0"
                  step="any"
                  value={form.height}
                  onChange={(e) => setForm({ ...form, height: e.target.value })}
                  placeholder="Contoh: 10"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="as-reason">Alasan Koreksi</Label>
              <Textarea
                id="as-reason"
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
                placeholder="Contoh: berat aktual timbangan gudang vendor beda dari input awal…"
                rows={3}
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
            >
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
    </>
  );
}
