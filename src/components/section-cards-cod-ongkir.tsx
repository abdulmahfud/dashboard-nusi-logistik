"use client";

import {
  BookX,
  PackageMinus,
  PackageSearch,
  PackageX,
  Receipt,
  RefreshCcwDot,
  Truck,
  Undo2,
} from "lucide-react";
import { useMemo } from "react";

import { SectionCard } from "@/components/redesign/section-card";
import { InlineStat } from "@/components/redesign/inline-stat";
import { classifyPackageType, countByStatus } from "@/lib/dashboardShipmentStats";
import type { Order } from "@/types/laporanPengiriman";

export function SectionCardsCodOngkir({
  orders,
  loading,
}: {
  orders: Order[];
  loading: boolean;
}) {
  // Sumber & klasifikasi sama dengan dashboard/laporan/laporan-pengiriman
  // (service_type_code === "COD_ONGKIR"), bukan endpoint statistik terpisah -
  // supaya angkanya selalu sesuai dengan laporan itu.
  const stats = useMemo(() => {
    const codOngkirOrders = orders.filter(
      (o) => classifyPackageType(o) === "COD Ongkir"
    );
    return countByStatus(codOngkirOrders);
  }, [orders]);

  return (
    <SectionCard icon={Receipt} title="Ringkasan Paket COD Ongkir">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8">
        <InlineStat
          icon={BookX}
          tone="blue"
          label="Belum Proses"
          value={stats.belum}
          loading={loading}
        />
        <InlineStat
          icon={PackageSearch}
          tone="amber"
          label="Belum di Expedisi"
          value={stats.belum_ekspedisi}
          loading={loading}
        />
        <InlineStat
          icon={Truck}
          tone="blue"
          label="Proses Pengiriman"
          value={stats.proses}
          loading={loading}
        />
        <InlineStat
          icon={RefreshCcwDot}
          tone="green"
          label="Sampai Tujuan"
          value={stats.sampai}
          loading={loading}
        />
        <InlineStat
          icon={PackageX}
          tone="red"
          label="Kendala Pengiriman"
          value={stats.kendala}
          loading={loading}
        />
        <InlineStat
          icon={PackageX}
          tone="orange"
          label="Retur"
          value={stats.retur}
          loading={loading}
        />
        <InlineStat
          icon={Undo2}
          tone="teal"
          label="Total Retur Selesai"
          value={stats.retur_selesai}
          loading={loading}
        />
        <InlineStat
          icon={PackageMinus}
          tone="violet"
          label="Dibatalkan"
          value={stats.dibatalkan}
          loading={loading}
        />
      </div>
    </SectionCard>
  );
}
