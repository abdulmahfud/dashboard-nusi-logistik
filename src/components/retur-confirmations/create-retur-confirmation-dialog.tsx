"use client";

import { useState } from "react";
import { AxiosError } from "axios";
import { toast } from "sonner";
import { Loader2, Search } from "lucide-react";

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
import { createReturConfirmation, getOrdersPage } from "@/lib/apiClient";
import { getAxiosErrorMessage } from "@/lib/apiError";
import { getVendorLabel } from "@/lib/vendorList";
import { cn } from "@/lib/utils";
import type { Order } from "@/types/laporanPengiriman";
import type { ReturConfirmation } from "@/types/returConfirmation";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (created: ReturConfirmation) => void;
};

/** Dialog staff untuk membuka tiket konfirmasi retur manual (kasus berat tidak sesuai). */
export function CreateReturConfirmationDialog({ open, onOpenChange, onCreated }: Props) {
  const [search, setSearch] = useState("");
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const resetState = () => {
    setSearch("");
    setResults([]);
    setSelectedOrder(null);
    setNotes("");
  };

  const handleSearch = async () => {
    const term = search.trim();
    if (!term) {
      toast.error("Masukkan nomor resi/AWB untuk mencari order.");
      return;
    }
    setSearching(true);
    try {
      const res = await getOrdersPage({ search: term, per_page: 10 });
      setResults(res.data ?? []);
      if ((res.data ?? []).length === 0) {
        toast.info("Order tidak ditemukan.");
      }
    } catch (err) {
      toast.error(
        err instanceof AxiosError
          ? getAxiosErrorMessage(err, "Gagal mencari order.")
          : "Gagal mencari order."
      );
    } finally {
      setSearching(false);
    }
  };

  const handleSubmit = async () => {
    if (!selectedOrder) {
      toast.error("Pilih order terlebih dahulu.");
      return;
    }
    const trimmedNotes = notes.trim();
    if (!trimmedNotes) {
      toast.error("Alasan/catatan wajib diisi.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await createReturConfirmation({
        order_id: selectedOrder.id,
        notes: trimmedNotes,
      });
      toast.success("Tiket konfirmasi retur berhasil dibuka.");
      onOpenChange(false);
      resetState();
      if (res.data) onCreated(res.data);
    } catch (err) {
      toast.error(
        err instanceof AxiosError
          ? getAxiosErrorMessage(err, "Gagal membuka tiket.")
          : "Gagal membuka tiket."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v);
        if (!v) resetState();
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Buka Tiket Konfirmasi Retur</DialogTitle>
          <DialogDescription>
            Untuk kasus berat paket tidak sesuai saat sampai di ekspedisi. Cari order, lalu
            jelaskan alasannya.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="crc-search">Cari Order (resi/AWB)</Label>
            <div className="flex gap-2">
              <Input
                id="crc-search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void handleSearch();
                  }
                }}
                placeholder="Masukkan nomor resi atau AWB"
              />
              <Button
                type="button"
                variant="outline"
                className="shrink-0 gap-2"
                onClick={() => void handleSearch()}
                disabled={searching}
              >
                {searching ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
                Cari
              </Button>
            </div>
          </div>

          {results.length > 0 && (
            <ul className="flex max-h-48 flex-col gap-2 overflow-y-auto">
              {results.map((o) => (
                <li key={o.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedOrder(o)}
                    className={cn(
                      "w-full rounded-lg border p-3 text-left text-sm transition-colors",
                      selectedOrder?.id === o.id
                        ? "border-blue-400 bg-blue-50"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    )}
                  >
                    <p className="font-semibold text-slate-900">
                      {o.awb_no || o.reference_no}
                    </p>
                    <p className="text-xs text-slate-500">
                      {getVendorLabel(o.vendor)} · {o.user?.name ?? "—"} · {o.status}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {selectedOrder && (
            <div className="space-y-2">
              <Label htmlFor="crc-notes">Alasan / Catatan</Label>
              <Textarea
                id="crc-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Mis. berat aktual 5kg, input pengguna 2kg…"
                rows={3}
              />
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={submitting || !selectedOrder}
            className="bg-blue-600 text-white hover:bg-blue-700"
          >
            {submitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Membuka…
              </>
            ) : (
              "Buka Tiket"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
