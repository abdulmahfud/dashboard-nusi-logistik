// API Response Types
export interface OrderUser {
  id: number;
  name: string;
  email: string;
}

export interface OrderPickup {
  name: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  contact: string | null;
  district_code: string | null;
}

export interface OrderShipper {
  name: string;
  address: string;
  phone: string;
  contact: string | null;
}

export interface OrderReceiver {
  name: string;
  address: string;
  phone: string;
  contact: string;
}

export interface Order {
  id: number;
  vendor: string;
  reference_no: string;
  awb_no: string;
  status: string;
  service_type_code: string;
  shipment_type: string;
  cod_value: string;
  item_value: string;
  pickup: OrderPickup;
  shipper: OrderShipper;
  receiver: OrderReceiver;
  user: OrderUser;
  created_at: string;
  request_payload?: Record<string, unknown>;
  /** Nominal yang ditagih (sama dengan POST /admin/payments/create). Selalu ada untuk `menunggu_pembayaran`; `null` = data anomali. */
  payment_amount?: number | null;
  /** Alasan singkat perubahan status terakhir (mis. kenapa auto-"dibatalkan" setelah retry ke vendor habis). `null`/tidak ada = tidak ada catatan. */
  status_note?: string | null;
  /** Berat/dimensi efektif (override hasil Adjust Pengiriman kalau ada, fallback ke request_payload.detail - sudah di-resolve BE, lihat docs/be-fe/adjust-pengiriman.md). */
  weight?: number | null;
  length?: number | null;
  width?: number | null;
  height?: number | null;
  /** true kalau berat/dimensi order ini pernah dikoreksi manual lewat Adjust Pengiriman. */
  is_shipment_adjusted?: boolean;
}

/** Body POST /admin/orders/{order}/adjust-shipment (permission orders.adjust-shipment). Minimal salah satu dari 4 field berat/dimensi harus diisi. */
export interface AdjustShipmentBody {
  weight?: number;
  length?: number;
  width?: number;
  height?: number;
  reason: string;
}

export interface AdjustShipmentResponse {
  success?: boolean;
  message?: string;
  data?: {
    order: {
      id: number;
      weight: number | null;
      length: number | null;
      width: number | null;
      height: number | null;
    };
    adjustment: {
      id: number;
      old_weight: number | null;
      old_length: number | null;
      old_width: number | null;
      old_height: number | null;
      new_weight: number | null;
      new_length: number | null;
      new_width: number | null;
      new_height: number | null;
      reason: string;
      admin_id: number | null;
      created_at: string | null;
    };
  };
}

/** Nilai `status` yang valid untuk filter GET /admin/list-orders (selain itu 422). */
export type OrderStatusFilter =
  | "menunggu_pembayaran"
  | "belum_proses"
  | "belum_di_expedisi"
  | "proses_pengiriman"
  | "kendala_pengiriman"
  | "sampai_tujuan"
  | "retur"
  | "retur_selesai"
  | "dibatalkan";

export interface OrderListMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from?: number | null;
  to?: number | null;
}

export interface OrderListResponse {
  data: Order[];
  meta?: OrderListMeta;
}

// Table Display Types
export interface DeliveryReport {
  orderId: number; // Add order ID for label download
  createdAt: string;
  shipmentNo: string;
  packageType: "Paket Reguler" | "COD Ongkir" | "COD";
  recipient: string;
  courierService: string;
  totalShipment: number;
  shippingMethod: "COD" | "COD ONGKIR" | "REGULER";
  service: "DROPOFF" | "PICKUP";
  status: string;
  vendor: string; // Add vendor field for label URL functionality
  /** AWB sudah benar-benar terbit (order.awb_no tidak kosong) - dipakai untuk
   * menentukan aksi Lacak/Cetak Resi vs "Belum Tersedia", bukan status atau
   * shipmentNo (shipmentNo selalu ada karena fallback ke reference_no). */
  hasAwb: boolean;
  /** Alasan singkat perubahan status terakhir (mis. kenapa auto-"dibatalkan" setelah retry ke vendor habis). */
  statusNote?: string | null;
  weight: number | null;
  length: number | null;
  width: number | null;
  height: number | null;
  isShipmentAdjusted: boolean;
}

// Status mapping
export const STATUS_MAPPING: Record<string, string> = {
  menunggu_pembayaran: "Menunggu Pembayaran",
  belum_proses: "Belum Proses",
  belum_di_expedisi: "Belum di Expedisi",
  proses_pengiriman: "Proses Pengiriman",
  kendala_pengiriman: "Kendala Pengiriman",
  sampai_tujuan: "Sampai Tujuan",
  retur: "Retur",
  retur_selesai: "Retur Selesai",
  dibatalkan: "Dibatalkan",
};
