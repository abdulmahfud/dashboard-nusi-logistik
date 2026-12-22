"use client";

import { Box } from "lucide-react";
import type { Shipment } from "@/types/tracking";
import { Field, TrackCard, chipCls, formatDateTimeLong } from "./tracking-ui";

interface ShipmentInfoCardProps {
  shipment: Shipment;
  /** REGULER/COD/COD_ONGKIR (Order.service_code) - metode pembayaran, beda
   * dari shipment.service_code (kode layanan vendor seperti REG/YES/EZ). */
  paymentMethod?: string | null;
}

const paymentMethodLabel = (code: string | null | undefined) => {
  switch (code) {
    case "REGULER":
      return "Reguler";
    case "COD":
      return "COD";
    case "COD_ONGKIR":
      return "COD Ongkir";
    default:
      return code ?? null;
  }
};

export const ShipmentInfoCard: React.FC<ShipmentInfoCardProps> = ({
  shipment,
  paymentMethod,
}) => {
  const formatCurrency = (amount: number | null) => {
    if (amount === null) return "N/A";
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
    }).format(amount);
  };

  const formatWeight = (weight: number | null, unit: string) => {
    if (weight === null) return "N/A";
    // Bulatkan ke maks 2 desimal lalu buang nol di belakang koma (1.00 -> 1,
    // 1.20 -> 1.2) supaya lebih mudah dibaca user daripada selalu toFixed(2).
    if (unit === "grams" && weight >= 1000) {
      return `${parseFloat((weight / 1000).toFixed(2))} kg`;
    }
    if (unit === "kg" || unit?.startsWith("kg")) {
      return `${parseFloat(weight.toFixed(2))} kg`;
    }
    return `${weight} ${unit}`;
  };

  return (
    <TrackCard icon={Box} title="Informasi Pengiriman">
      <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
        {paymentMethodLabel(paymentMethod) && (
          <Field label="Jenis Pengiriman">
            <span className={chipCls}>{paymentMethodLabel(paymentMethod)}</span>
          </Field>
        )}
        {shipment.service_code && (
          <Field label="Kode Layanan">
            <span className={chipCls}>{shipment.service_code}</span>
          </Field>
        )}
        {shipment.service_name && (
          <Field label="Nama Layanan">{shipment.service_name}</Field>
        )}
        {shipment.weight !== null && (
          <Field label="Berat">
            {formatWeight(shipment.weight, shipment.weight_unit)}
          </Field>
        )}
        {shipment.pieces > 0 && (
          <Field label="Jumlah Koli">{shipment.pieces} koli</Field>
        )}
        {shipment.item_name && (
          <Field label="Nama Barang">{shipment.item_name}</Field>
        )}
        <Field label="Biaya Pengiriman">
          {formatCurrency(shipment.shipping_cost)}
        </Field>
        {shipment.cod_goods_value > 0 && (
          // COD Ongkir tidak menagih nilai barang ke penerima - cod_goods_value
          // untuk varian ini sebenarnya berisi fee COD Ongkir, bukan nilai
          // barang (lihat TrackingDisplay.tsx), jadi labelnya harus beda juga
          // supaya tidak menyesatkan (seolah barangnya cuma bernilai segitu).
          <Field label={paymentMethod === "COD_ONGKIR" ? "Fee COD Ongkir" : "Nilai Barang"}>
            {formatCurrency(shipment.cod_goods_value)}
          </Field>
        )}
        {shipment.insurance_cost > 0 && (
          <Field label="Biaya Asuransi">
            {formatCurrency(shipment.insurance_cost)}
          </Field>
        )}
        {shipment.booking_id && (
          <Field label="Booking ID">
            <span className="font-mono text-xs">{shipment.booking_id}</span>
          </Field>
        )}
        {shipment.invoice_no && (
          <Field label="Nomor Invoice">
            <span className="font-mono text-xs">{shipment.invoice_no}</span>
          </Field>
        )}
        {shipment.shipped_date && (
          <Field label="Tanggal Pengiriman" className="sm:col-span-2">
            {formatDateTimeLong(shipment.shipped_date)}
          </Field>
        )}
      </dl>

      <div className="mt-5 flex items-center justify-between rounded-xl bg-blue-50 px-4 py-3">
        <span className="text-sm font-medium text-slate-700">Total Biaya</span>
        <span className="text-lg font-bold tabular-nums text-blue-700">
          {formatCurrency(shipment.total_amount)}
        </span>
      </div>
    </TrackCard>
  );
};
