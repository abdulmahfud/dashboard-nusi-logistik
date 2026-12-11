"use client";

import { useState, useEffect, useCallback } from "react";
import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import TopNav from "@/components/top-nav";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { NumberedPagination } from "@/components/redesign/numbered-pagination";
import { PageHeader } from "@/components/redesign/page-header";
import { SectionCard } from "@/components/redesign/section-card";
import { StatCard } from "@/components/redesign/stat-card";
import { StatusBadge } from "@/components/redesign/status-badge";
import {
  DateRangeField,
  toApiDate,
} from "@/components/redesign/date-range-field";
import { AxiosError } from "axios";
import {
  ArrowDownCircle,
  ArrowUp,
  ArrowUpCircle,
  ArrowUpDown,
  Copy,
  CreditCard,
  Download,
  DollarSign,
  AlertTriangle,
  Banknote,
  ExternalLink,
  Filter,
  Loader2,
  Package,
  PackageCheck,
  Pencil,
  ReceiptText,
  RefreshCw,
  RotateCcw,
  Send,
  Trash2,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import {
  getOrdersPage,
  createPayment,
  bulkProcessOrders,
  cancelPendingOrder,
  getWalletBalance,
} from "@/lib/apiClient";
import { useAuth } from "@/context/AuthContext";
import { formatRupiah } from "@/lib/currency";
import { formatDateTimeId } from "@/lib/date";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import type { DateRange } from "react-day-picker";
import type { Order, OrderStatusFilter } from "@/types/laporanPengiriman";
import EditOrderDialog from "@/components/PembayaranPaket/EditOrderDialog";
import ExportPendingOrdersDialog from "@/components/PembayaranPaket/ExportPendingOrdersDialog";
import {
  fetchAllVendors,
  getVendorLogo,
  type VendorOption,
} from "@/lib/vendorList";
import { getDetail } from "@/components/PembayaranPaket/orderDetail";

/** Filter tanggal yang sedang diterapkan (YYYY-MM-DD). */
type AppliedRange = { start?: string; end?: string };

type PageTab = "belum_diproses" | "sudah_dibayar";
type PendingSubTab = "reguler" | "cod" | "cod_ongkir";
type SortDir = "asc" | "desc";

function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof AxiosError) {
    const data = err.response?.data as { message?: string } | undefined;
    return data?.message || fallback;
  }
  return fallback;
}

async function copyAwb(awbNo: string) {
  try {
    await navigator.clipboard.writeText(awbNo);
    toast.success("Nomor resi disalin");
  } catch {
    toast.error("Gagal menyalin nomor resi");
  }
}

const headCls = "h-11 text-xs font-semibold text-slate-500";

/** Baris alamat pengirim/penerima dipakai di kolom ALAMAT. */
function PartyLine({
  icon: Icon,
  iconClassName,
  name,
  phone,
  address,
}: {
  icon: typeof ArrowUpCircle;
  iconClassName: string;
  name?: string | null;
  phone?: string | null;
  address?: string | null;
}) {
  return (
    <div className="flex items-start gap-1.5">
      <Icon className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${iconClassName}`} aria-hidden />
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-slate-900">
          {name || "—"}
          {phone ? ` / ${phone}` : ""}
        </p>
        <p className="line-clamp-2 text-xs text-slate-500">{address || "—"}</p>
      </div>
    </div>
  );
}

/** Satu baris tabel order. `variant="paid"` menyembunyikan checkbox/AKSI. */
function OrderRow({
  order,
  variant,
  isCorporate,
  payable,
  selected,
  onSelect,
  deleting,
  onEdit,
  onDelete,
}: {
  order: Order;
  variant: "pending" | "paid";
  isCorporate: boolean;
  payable: boolean;
  selected: boolean;
  onSelect: (checked: boolean) => void;
  deleting: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const dt = formatDateTimeId(order.created_at);
  // OrderResource/service_code is always stored uppercase ("COD"/"REGULER",
  // confirmed live against the BE) - compare case-insensitively rather than
  // assuming lowercase, which never matched and made every COD row here
  // fall through to the non-COD branches (the "COD: Rp X" line below never
  // rendered either).
  // COD Ongkir is a COD variant (cod_value > 0, payment_amount selalu null,
  // sama persis seperti COD biasa) - treat it the same wherever "is this a
  // no-upfront-payment order" matters, but show a distinct label below.
  const serviceTypeCode = order.service_type_code?.toUpperCase();
  const isCodOngkir = serviceTypeCode === "COD_ONGKIR";
  const isCod = serviceTypeCode === "COD" || isCodOngkir;
  const codLabel = isCodOngkir ? "COD Ongkir" : "COD";
  const detail = getDetail(order);
  const itemValue = Number(order.item_value) || 0;
  const codValue = Number(order.cod_value) || 0;
  const paymentAmount =
    order.payment_amount === null || order.payment_amount === undefined
      ? null
      : Number(order.payment_amount);

  return (
    <TableRow className="border-slate-100 align-top hover:bg-slate-50/60">
      {variant === "pending" && (
        <TableCell className="py-4">
          <Checkbox
            className="mt-1 h-5 w-5 rounded-md border-slate-300 data-[state=checked]:border-blue-600 data-[state=checked]:bg-blue-600"
            aria-label={`Pilih order ${order.id}`}
            disabled={!payable}
            checked={selected}
            onCheckedChange={(checked) => onSelect(checked === true)}
          />
        </TableCell>
      )}

      <TableCell className="py-4">
        <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
          <span
            className={`rounded-md px-2 py-0.5 text-xs font-medium ${
              isCod ? "bg-blue-50 text-blue-700" : "bg-slate-100 text-slate-700"
            }`}
          >
            {order.service_type_code?.toUpperCase() || "—"}
          </span>
          {variant === "pending" ? (
            <StatusBadge
              status="pending"
              label={
                isCod || isCorporate ? "Belum Diproses" : "Menunggu Pembayaran"
              }
            />
          ) : (
            <StatusBadge status="success" label="Sudah Dibayar" />
          )}
        </div>
        <p className="text-sm font-semibold text-slate-900">
          Order #{order.id}
        </p>
        <p className="break-all text-xs text-slate-500">
          Ref: {order.reference_no || "—"}
        </p>
        <p className="mt-1 text-xs text-slate-400">
          {dt ? `${dt.date} ${dt.time.slice(0, 5)}` : "—"}
        </p>
      </TableCell>

      <TableCell className="min-w-[220px] max-w-[280px] py-4">
        <div className="space-y-2">
          <PartyLine
            icon={ArrowUpCircle}
            iconClassName="text-slate-400"
            name={order.shipper?.name}
            phone={order.shipper?.phone}
            address={order.shipper?.address}
          />
          <PartyLine
            icon={ArrowDownCircle}
            iconClassName="text-blue-500"
            name={order.receiver?.name}
            phone={order.receiver?.phone}
            address={order.receiver?.address}
          />
        </div>
      </TableCell>

      <TableCell className="py-4">
        {(() => {
          const logo = getVendorLogo(order.vendor);
          return logo ? (
            <Image
              src={logo}
              alt={order.vendor ?? "Ekspedisi"}
              width={72}
              height={28}
              className="h-7 w-auto max-w-[90px] object-contain"
            />
          ) : (
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
              {order.vendor?.toUpperCase() || "—"}
            </span>
          );
        })()}
        <div className="mt-1.5 space-y-0.5 text-xs text-slate-600">
          {isCod && variant === "pending" ? (
            // Belum Diproses -> tab COD: no payment amount (never charged
            // upfront) and no resi yet (not processed to the vendor yet
            // either) - just the one number that actually matters here.
            <p className="text-sm font-bold tabular-nums text-blue-600">
              {codLabel}: {formatRupiah(codValue)}
            </p>
          ) : (
            <>
              {paymentAmount === null ? (
                // COD never has an upfront payment_amount at all (nothing is
                // charged in advance - see BE's resolvePaymentPlan()/
                // calculatePaymentAmount() COD branches) - null here is the
                // correct, expected state for every COD row, not a data
                // problem, so the amber "data missing" warning below is
                // reserved for non-COD rows only. The real total still shows
                // via the "COD:" line right underneath.
                isCorporate || isCod ? (
                  <p className="text-slate-400">—</p>
                ) : (
                  <p className="inline-flex items-center gap-1 font-medium text-amber-600">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
                    Nominal tidak tersedia
                  </p>
                )
              ) : (
                <p className="text-sm font-bold tabular-nums text-blue-600">
                  {formatRupiah(paymentAmount)}
                </p>
              )}
              {isCod && <p>{codLabel}: {formatRupiah(codValue)}</p>}
              {variant !== "pending" && (
                // Belum Diproses -> tab Reguler: resi doesn't exist yet
                // either way - it's only created once payment succeeds and
                // the order is sent to the vendor, which hasn't happened for
                // anything still sitting in this tab.
                <p className="inline-flex items-center gap-1">
                  Resi: {order.awb_no || "—"}
                  {order.awb_no && (
                    <button
                      type="button"
                      onClick={() => void copyAwb(order.awb_no!)}
                      className="text-slate-400 hover:text-blue-600"
                      title="Salin nomor resi"
                    >
                      <Copy className="h-3 w-3" aria-hidden />
                    </button>
                  )}
                </p>
              )}
            </>
          )}
        </div>
      </TableCell>

      <TableCell className="min-w-[160px] py-4">
        <p className="text-sm text-slate-800">{detail.goods_desc || "—"}</p>
        <p className="text-xs tabular-nums text-slate-500">
          {formatRupiah(itemValue)}
        </p>
      </TableCell>

      <TableCell className="py-4 text-xs text-slate-600">
        <p>Berat: {detail.weight ?? "—"} kg</p>
        <p>
          Dimensi:{" "}
          {detail.panjang || detail.lebar || detail.tinggi
            ? `${detail.panjang ?? 0}x${detail.lebar ?? 0}x${detail.tinggi ?? 0} cm`
            : "—"}
        </p>
      </TableCell>

      {variant === "pending" && (
        <TableCell className="py-4 text-right">
          <div className="flex items-center justify-end gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-9 gap-1.5 rounded-lg border-slate-200"
              onClick={onEdit}
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden />
              Edit
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-9 gap-1.5 rounded-lg border-rose-200 text-rose-700 hover:bg-rose-50"
              disabled={deleting}
              onClick={onDelete}
            >
              {deleting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" aria-hidden />
              )}
              Hapus
            </Button>
          </div>
        </TableCell>
      )}
    </TableRow>
  );
}

export default function PembayaranPaketPage() {
  const { user, hasPermission, loading: authLoading } = useAuth();
  const router = useRouter();
  const isCorporate = user?.account_type === "corporate";

  // Halaman ini memuat GET /admin/list-orders (permission orders.index) lalu
  // membuka aksi bayar/proses/hapus (orders.create di BE) - gate di sini
  // supaya akun tanpa orders.index tidak melihat shell halaman ini sama
  // sekali, meski aksinya sendiri sudah independen digate BE.
  useEffect(() => {
    if (!authLoading && !hasPermission("orders.index")) {
      router.replace("/dashboard");
    }
  }, [authLoading, hasPermission, router]);

  // Status order yang dipakai tiap tab berbeda per tipe akun — lihat
  // docs/be-fe/review-sebelum-proses-corporate.md §0. Personal tidak pernah
  // transit di `belum_proses` (langsung ke `proses_pengiriman` setelah
  // dibayar); Corporate justru berhenti di `belum_proses` sampai di-commit.
  const pendingStatus: OrderStatusFilter = isCorporate
    ? "belum_proses"
    : "menunggu_pembayaran";
  const paidStatus: OrderStatusFilter = "proses_pengiriman";

  const [activeTab, setActiveTab] = useState<PageTab>("belum_diproses");

  // Sub-tab di dalam "Belum Diproses": COD tidak pernah butuh pembayaran
  // (ongkir+barang ditagih tunai ke penerima) - dipisah dari Reguler supaya
  // user tidak bisa memilih order reguler dan COD sekaligus dalam satu
  // seleksi (keduanya butuh aksi & endpoint yang berbeda).
  const [pendingSubTab, setPendingSubTab] = useState<PendingSubTab>("reguler");

  // Tab "Belum Diproses"
  const [pendingOrders, setPendingOrders] = useState<Order[]>([]);
  /** Pilihan lintas halaman, disimpan lengkap agar total tetap benar saat ganti halaman. */
  const [selected, setSelected] = useState<Record<number, Order>>({});
  const selectedOrders = Object.values(selected);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(20);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [exportOpen, setExportOpen] = useState(false);

  // Metode pembayaran bulk — hanya relevan untuk personal (corporate selalu
  // lewat limit kredit via handleBulkProcess).
  const [paymentMethod, setPaymentMethod] = useState<"wallet" | "online">(
    "online"
  );
  const [walletBalance, setWalletBalance] = useState(0);
  const [walletLoading, setWalletLoading] = useState(false);

  // Tab "Sudah Dibayar" — status proses_pengiriman, daftar baca-saja.
  const [paidOrders, setPaidOrders] = useState<Order[]>([]);
  const [paidPage, setPaidPage] = useState(1);
  const [paidPerPage, setPaidPerPage] = useState(20);
  const [paidLastPage, setPaidLastPage] = useState(1);
  const [paidTotal, setPaidTotal] = useState(0);
  const [paidLoading, setPaidLoading] = useState(true);

  const [rangeInput, setRangeInput] = useState<DateRange | undefined>();
  const [appliedRange, setAppliedRange] = useState<AppliedRange>({});
  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [vendorInput, setVendorInput] = useState("all");
  const [appliedVendor, setAppliedVendor] = useState("all");
  const [vendorOptions, setVendorOptions] = useState<VendorOption[]>([]);
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const hasFilter = Boolean(
    appliedRange.start ||
      appliedRange.end ||
      appliedSearch ||
      appliedVendor !== "all"
  );

  // COD Ongkir adalah varian COD (cod_value selalu > 0 juga) - sama-sama
  // perlu diperlakukan seperti sub-tab COD di semua tempat yang membedakan
  // "butuh pembayaran" vs "tidak".
  const isCodSubTab = pendingSubTab === "cod" || pendingSubTab === "cod_ongkir";

  // Order COD/COD Ongkir (personal maupun corporate) selalu berstatus
  // belum_proses (lihat resolvePaymentPlan() di BE - COD selalu menang atas
  // isPostpaid()), jadi query tab COD/COD Ongkir beda dari tab Reguler
  // khusus untuk personal.
  const effectivePendingStatus: OrderStatusFilter = isCodSubTab
    ? "belum_proses"
    : pendingStatus;

  const fetchPendingOrders = useCallback(async () => {
    try {
      setLoading(true);
      // Filter status/cod dilakukan BE; tanggal hanya dikirim jika dipilih eksplisit.
      const response = await getOrdersPage({
        status: effectivePendingStatus,
        cod: isCodSubTab,
        cod_ongkir: pendingSubTab === "cod_ongkir",
        start_date: appliedRange.start,
        end_date: appliedRange.end,
        search: appliedSearch || undefined,
        vendor: appliedVendor !== "all" ? appliedVendor : undefined,
        sort: sortDir,
        page,
        per_page: perPage,
      });

      const list = response.data ?? [];

      // Halaman terakhir bisa kosong setelah order diproses: mundur satu halaman.
      if (list.length === 0 && page > 1) {
        setPage((p) => Math.max(1, p - 1));
        return;
      }

      setPendingOrders(list);
      setLastPage(response.meta?.last_page ?? 1);
      setTotal(response.meta?.total ?? list.length);
    } catch (error) {
      console.error("Failed to fetch pending orders:", error);
      toast.error("Gagal memuat data order");
    } finally {
      setLoading(false);
    }
  }, [
    effectivePendingStatus,
    pendingSubTab,
    isCodSubTab,
    appliedRange,
    appliedSearch,
    appliedVendor,
    sortDir,
    page,
    perPage,
  ]);

  const fetchPaidOrders = useCallback(async () => {
    try {
      setPaidLoading(true);
      const response = await getOrdersPage({
        status: paidStatus,
        start_date: appliedRange.start,
        end_date: appliedRange.end,
        search: appliedSearch || undefined,
        vendor: appliedVendor !== "all" ? appliedVendor : undefined,
        sort: sortDir,
        page: paidPage,
        per_page: paidPerPage,
      });

      const list = response.data ?? [];

      if (list.length === 0 && paidPage > 1) {
        setPaidPage((p) => Math.max(1, p - 1));
        return;
      }

      setPaidOrders(list);
      setPaidLastPage(response.meta?.last_page ?? 1);
      setPaidTotal(response.meta?.total ?? list.length);
    } catch (error) {
      console.error("Failed to fetch paid orders:", error);
      toast.error("Gagal memuat data order yang sudah diproses");
    } finally {
      setPaidLoading(false);
    }
  }, [
    paidStatus,
    appliedRange,
    appliedSearch,
    appliedVendor,
    sortDir,
    paidPage,
    paidPerPage,
  ]);

  useEffect(() => {
    (async () => {
      try {
        setVendorOptions(await fetchAllVendors());
      } catch (error) {
        console.error("Failed to fetch vendor options:", error);
      }
    })();
  }, []);

  useEffect(() => {
    if (activeTab === "belum_diproses") void fetchPendingOrders();
  }, [activeTab, fetchPendingOrders]);

  useEffect(() => {
    if (activeTab === "sudah_dibayar") void fetchPaidOrders();
  }, [activeTab, fetchPaidOrders]);

  // Ganti tipe akun (jarang, tapi jaga-jaga) atau pindah sub-tab Reguler/COD:
  // reset pilihan & halaman supaya tidak menyimpan order dari kombinasi
  // status/cod yang berbeda (corporate: kedua sub-tab sama-sama belum_proses,
  // jadi harus di-key juga dari pendingSubTab, bukan cuma pendingStatus).
  useEffect(() => {
    setSelected({});
    setPage(1);
  }, [pendingStatus, pendingSubTab]);

  // Saldo wallet — hanya untuk personal (dipakai saat memilih metode bayar
  // "wallet" di sticky action bar).
  useEffect(() => {
    if (isCorporate || activeTab !== "belum_diproses") return;
    let cancelled = false;
    setWalletLoading(true);
    getWalletBalance()
      .then((res) => {
        if (cancelled) return;
        const raw = res.data?.balance ?? 0;
        const balance =
          typeof raw === "string" ? Number(raw.replace(/,/g, "")) : Number(raw);
        setWalletBalance(Number.isFinite(balance) ? balance : 0);
      })
      .catch(() => {
        if (!cancelled) setWalletBalance(0);
      })
      .finally(() => {
        if (!cancelled) setWalletLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isCorporate, activeTab]);

  const applyFilter = () => {
    const from = rangeInput?.from;
    const to = rangeInput?.to ?? rangeInput?.from;
    setAppliedRange({
      start: from ? toApiDate(from) : undefined,
      end: to ? toApiDate(to) : undefined,
    });
    setAppliedSearch(searchInput.trim());
    setAppliedVendor(vendorInput);
    setPage(1);
    setPaidPage(1);
  };

  const resetFilter = () => {
    setRangeInput(undefined);
    setAppliedRange({});
    setSearchInput("");
    setAppliedSearch("");
    setVendorInput("all");
    setAppliedVendor("all");
    setPage(1);
    setPaidPage(1);
  };

  /**
   * Personal non-COD: perlu payment_amount untuk ditagih (payment_amount
   * selalu null untuk order COD - bukan data yang hilang, lihat komentar di
   * OrderRow). Corporate & sub-tab COD: selalu boleh dipilih - tidak pernah
   * ada tagihan di muka sama sekali, jadi payment_amount bukan syarat.
   * Tanpa cabang COD ini, checkbox order COD/COD Ongkir akun personal selalu
   * disabled sehingga "Proses COD" tidak pernah bisa diklik.
   */
  const isPayable = (order: Order) =>
    isCorporate || isCodSubTab || order.payment_amount !== null;
  const payableOnPage = pendingOrders.filter(isPayable);

  const handleSelectOrder = (order: Order, checked: boolean) => {
    setSelected((prev) => {
      const next = { ...prev };
      if (checked && isPayable(order)) next[order.id] = order;
      else delete next[order.id];
      return next;
    });
  };

  /** "Pilih Semua" berlaku untuk order yang bisa diproses di halaman ini. */
  const handleSelectAll = (checked: boolean) => {
    setSelected((prev) => {
      const next = { ...prev };
      for (const order of payableOnPage) {
        if (checked) next[order.id] = order;
        else delete next[order.id];
      }
      return next;
    });
  };

  const getTotalAmount = () =>
    selectedOrders.reduce((sum, order) => sum + (order.payment_amount ?? 0), 0);

  /** Total nilai COD yang akan ditagih tunai ke PENERIMA, bukan ke pengirim. */
  const getTotalCodValue = () =>
    selectedOrders.reduce((sum, order) => sum + (Number(order.cod_value) || 0), 0);

  const handleBulkPayment = async () => {
    if (selectedOrders.length === 0) {
      toast.error("Pilih minimal 1 order untuk pembayaran");
      return;
    }
    if (paymentMethod === "wallet" && walletBalance < getTotalAmount()) {
      toast.error("Saldo wallet tidak cukup, silakan topup atau pilih pembayaran online.");
      return;
    }

    try {
      setActionLoading(true);

      const selectedOrdersData = selectedOrders;

      const bulkShippingData = {
        vendor: "bulk_payment",
        orders: selectedOrdersData.map((order) => ({
          order_id: order.id,
          reference_no: order.reference_no,
          amount: order.payment_amount,
        })),
        detail: {
          total_orders: selectedOrdersData.length,
          total_amount: getTotalAmount(),
        },
      };

      const paymentResponse = await createPayment({
        shipping_data: bulkShippingData,
        amount: getTotalAmount(),
        payment_method: paymentMethod,
      });

      if (paymentResponse.success && paymentResponse.data) {
        if (paymentResponse.data.invoice_url) {
          // Pembayaran online: buka halaman invoice/Snap gateway aktif
          window.open(paymentResponse.data.invoice_url, "_blank");
          toast.success("Invoice pembayaran berhasil dibuat");
        } else if (paymentResponse.data.payment_method === "wallet") {
          // Wallet: langsung lunas, tidak ada invoice eksternal
          toast.success("Pembayaran via saldo wallet berhasil.");
          setSelected({});
          void fetchPendingOrders();
        }
      } else {
        toast.error(
          paymentResponse.message || "Gagal membuat invoice pembayaran"
        );
      }
    } catch (error) {
      console.error("Bulk payment error:", error);
      toast.error("Terjadi kesalahan saat membuat pembayaran");
    } finally {
      setActionLoading(false);
    }
  };

  /** Corporate: commit batch ke ekspedisi, ongkir dibebankan ke limit kredit. */
  const handleBulkProcess = async () => {
    if (selectedOrders.length === 0) {
      toast.error("Pilih minimal 1 order untuk diproses");
      return;
    }

    try {
      setActionLoading(true);
      // Urutan order_ids menentukan prioritas kalau limit pas-pasan — kirim
      // sesuai urutan tampil (paling lama dibuat duluan).
      const orderIds = [...selectedOrders]
        .sort(
          (a, b) =>
            new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        )
        .map((o) => o.id);

      const res = await bulkProcessOrders(orderIds);
      const results = res.data?.results ?? [];
      const queued = results.filter((r) => r.status === "queued").length;
      const insufficient = results.filter(
        (r) => r.status === "insufficient_credit"
      ).length;
      const notEligible = results.filter(
        (r) => r.status === "not_eligible" || r.status === "not_found"
      ).length;

      if (queued > 0) {
        toast.success(
          `${queued} order dikirim ke ekspedisi. Status akan berubah jadi "Sudah Dibayar" setelah selesai diproses (beberapa saat).`
        );
      }
      if (insufficient > 0) {
        toast.error(
          `${insufficient} order belum diproses — limit kredit tidak cukup saat ini.`
        );
      }
      if (notEligible > 0) {
        toast.error(`${notEligible} order tidak valid untuk diproses.`);
      }
      if (results.length === 0) {
        toast.error(res.message || "Gagal memproses order.");
      }

      setSelected({});
      void fetchPendingOrders();
    } catch (error) {
      toast.error(getErrorMessage(error, "Terjadi kesalahan saat memproses order."));
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (order: Order) => {
    setDeletingId(order.id);
    try {
      await cancelPendingOrder(order.id);
      toast.success(`Order #${order.id} dihapus.`);
      setSelected((prev) => {
        const next = { ...prev };
        delete next[order.id];
        return next;
      });
      void fetchPendingOrders();
    } catch (error) {
      toast.error(getErrorMessage(error, "Gagal menghapus order."));
    } finally {
      setDeletingId(null);
    }
  };

  const allSelected =
    payableOnPage.length > 0 &&
    payableOnPage.every((order) => selected[order.id]);

  const isPendingTab = activeTab === "belum_diproses";
  const currentLoading = isPendingTab ? loading : paidLoading;

  if (authLoading) {
    return (
      <SidebarProvider>
        <AppSidebar variant="inset" />
        <SidebarInset>
          <div className="flex min-h-[40vh] items-center justify-center gap-2">
            <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
            <span>Memuat…</span>
          </div>
        </SidebarInset>
      </SidebarProvider>
    );
  }

  if (!hasPermission("orders.index")) {
    return null;
  }

  return (
    <SidebarProvider>
      <AppSidebar variant="inset" />
      <SidebarInset>
        <div className="flex items-center justify-between w-full">
          <div className="flex-1">
            <SiteHeader />
          </div>
          <TopNav />
        </div>

        <div className="flex flex-1 flex-col gap-6 bg-blue-50/80 p-4 pb-10 md:p-6">
          <PageHeader
            breadcrumb={[
              { label: "Beranda", href: "/dashboard" },
              { label: "Pembayaran Paket" },
            ]}
            title="Pembayaran Paket"
            description={
              isCorporate
                ? "Periksa ulang paket sebelum diproses ke ekspedisi — ongkir dibebankan ke limit kredit customer corporate Anda."
                : "Periksa ulang paket yang sudah dibuat sebelum diproses ke ekspedisi."
            }
            action={
              <Button
                onClick={() =>
                  isPendingTab ? fetchPendingOrders() : fetchPaidOrders()
                }
                variant="outline"
                disabled={currentLoading}
                className="h-10 gap-2 rounded-lg border-slate-200 bg-white"
              >
                <RefreshCw
                  className={`h-4 w-4 ${currentLoading ? "animate-spin" : ""}`}
                  aria-hidden
                />
                Refresh
              </Button>
            }
          />

          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as PageTab)}
          >
            <TabsList className="grid h-auto w-full grid-cols-1 gap-3 bg-transparent p-0 sm:grid-cols-2">
              <TabsTrigger
                value="belum_diproses"
                className="group h-auto items-center justify-start gap-3 whitespace-normal rounded-2xl border border-slate-100 bg-white p-4 text-left shadow-sm transition-colors data-[state=active]:border-blue-600 data-[state=active]:bg-blue-600 data-[state=active]:shadow-md"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600 group-data-[state=active]:bg-white/20 group-data-[state=active]:text-white">
                  <ReceiptText className="h-5 w-5" aria-hidden />
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-900 group-data-[state=active]:text-white">
                    Belum Diproses
                  </p>
                  <p className="text-xs text-slate-500 group-data-[state=active]:text-blue-100">
                    {total} order{" "}
                    {isCorporate ? "menunggu diproses" : "menunggu pembayaran"}
                  </p>
                </div>
              </TabsTrigger>
              <TabsTrigger
                value="sudah_dibayar"
                className="group h-auto items-center justify-start gap-3 whitespace-normal rounded-2xl border border-slate-100 bg-white p-4 text-left shadow-sm transition-colors data-[state=active]:border-blue-600 data-[state=active]:bg-blue-600 data-[state=active]:shadow-md"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 group-data-[state=active]:bg-white/20 group-data-[state=active]:text-white">
                  <PackageCheck className="h-5 w-5" aria-hidden />
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-900 group-data-[state=active]:text-white">
                    Sudah Dibayar
                  </p>
                  <p className="text-xs text-slate-500 group-data-[state=active]:text-blue-100">
                    {paidTotal} order sedang dikirim
                  </p>
                </div>
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {/* Ringkasan — selalu 1 baris 2 kolom penuh lebar, kedua tab konsisten. */}
          {isPendingTab ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <StatCard
                icon={ReceiptText}
                tone="orange"
                title={isCorporate ? "Belum Diproses" : "Menunggu Pembayaran"}
                value={String(total)}
                hint={
                  isCorporate
                    ? "Order menunggu diproses ke ekspedisi"
                    : "Order menunggu pembayaran"
                }
              />
              <StatCard
                icon={CreditCard}
                tone="blue"
                title={isCorporate ? "Total Nilai" : "Total Pembayaran"}
                value={formatRupiah(getTotalAmount())}
                hint={
                  isCorporate
                    ? `${selectedOrders.length} order dipilih — akan dibebankan ke limit kredit`
                    : `${selectedOrders.length} order dipilih untuk dibayar`
                }
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <StatCard
                icon={PackageCheck}
                tone="green"
                title="Sudah Dibayar"
                value={String(paidTotal)}
                hint="Sedang dikirim ke ekspedisi"
              />
              <StatCard
                icon={CreditCard}
                tone="blue"
                title="Total Nilai"
                value={formatRupiah(
                  paidOrders.reduce(
                    (sum, o) => sum + (o.payment_amount ?? 0),
                    0
                  )
                )}
                hint="Jumlah nominal di halaman ini"
              />
            </div>
          )}

          {/* Filter bar: search, ekspedisi, tanggal, sort, export — satu baris */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              applyFilter();
            }}
            className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm"
          >
            <div className="flex flex-wrap items-center gap-3">
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari: Order ID, AWB, Nama, No HP"
                className="h-11 min-w-0 flex-1 basis-full rounded-lg sm:basis-0"
              />
              <Select value={vendorInput} onValueChange={setVendorInput}>
                <SelectTrigger className="h-11 w-full shrink-0 rounded-lg sm:w-[170px]">
                  <SelectValue placeholder="Semua Ekspedisi" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Ekspedisi</SelectItem>
                  {vendorOptions.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <DateRangeField
                value={rangeInput}
                onChange={setRangeInput}
                placeholder="Pilih rentang tanggal"
                className="w-full shrink-0 sm:w-[220px]"
              />

              <div className="flex w-full shrink-0 items-center gap-2 sm:w-auto">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  title={
                    sortDir === "desc"
                      ? "Terbaru lebih dulu"
                      : "Terlama lebih dulu"
                  }
                  onClick={() => {
                    setSortDir((d) => (d === "desc" ? "asc" : "desc"));
                    setPage(1);
                    setPaidPage(1);
                  }}
                  className="h-11 w-11 rounded-lg border-blue-200 text-blue-600 hover:bg-blue-50"
                >
                  {sortDir === "desc" ? (
                    <ArrowUpDown className="h-4 w-4" aria-hidden />
                  ) : (
                    <ArrowUp className="h-4 w-4" aria-hidden />
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  title="Export"
                  onClick={() => setExportOpen(true)}
                  className="h-11 w-11 rounded-lg border-blue-200 text-blue-600 hover:bg-blue-50"
                >
                  <Download className="h-4 w-4" aria-hidden />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  title="Reset filter"
                  onClick={resetFilter}
                  disabled={
                    currentLoading ||
                    (!hasFilter &&
                      !rangeInput &&
                      !searchInput &&
                      vendorInput === "all")
                  }
                  className="h-11 w-11 rounded-lg border-blue-200 text-blue-600 hover:bg-blue-50"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden />
                </Button>
                <Button
                  type="submit"
                  size="icon"
                  title="Terapkan filter"
                  disabled={currentLoading}
                  className="h-11 w-11 rounded-lg bg-blue-600 hover:bg-blue-700"
                >
                  <Filter className="h-4 w-4" aria-hidden />
                </Button>
              </div>
            </div>
          </form>

          {isPendingTab ? (
            <>
              <SectionCard icon={ReceiptText} title="Belum Diproses">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-slate-500">
                    {pendingSubTab === "cod"
                      ? "Order COD yang belum terkirim ke ekspedisi — tidak ada pembayaran, langsung diproses ke vendor."
                      : pendingSubTab === "cod_ongkir"
                        ? "Order COD Ongkir yang belum terkirim ke ekspedisi — penerima hanya bayar ongkir + fee, tidak ada pembayaran di muka."
                        : isCorporate
                          ? "Order yang belum dikirim ke ekspedisi — pilih beberapa lalu proses sekaligus."
                          : "Order yang belum dibayar — pilih beberapa lalu bayar sekaligus."}
                  </p>
                  {payableOnPage.length > 0 && (
                    <div className="flex items-center gap-2">
                      <Checkbox
                        id="select-all"
                        className="h-5 w-5 rounded-md border-slate-300 data-[state=checked]:border-blue-600 data-[state=checked]:bg-blue-600"
                        checked={allSelected}
                        onCheckedChange={handleSelectAll}
                      />
                      <label
                        htmlFor="select-all"
                        className="cursor-pointer text-sm font-medium text-slate-700"
                      >
                        Pilih Semua
                      </label>
                    </div>
                  )}
                </div>

                {/* Reguler tidak pernah butuh pembayaran COD dicampur jadi satu
                    seleksi (beda endpoint/aksi) - dipisah di sini, tepat di
                    atas tabel, bukan tombol yang berubah-ubah. */}
                <Tabs
                  value={pendingSubTab}
                  onValueChange={(v) => setPendingSubTab(v as PendingSubTab)}
                  className="mb-4"
                >
                  <TabsList className="grid h-11 w-full grid-cols-3 gap-2 bg-slate-100 p-1">
                    <TabsTrigger
                      value="reguler"
                      className="gap-1.5 rounded-lg text-sm data-[state=active]:bg-white data-[state=active]:shadow-sm"
                    >
                      <Package className="h-4 w-4" aria-hidden />
                      Reguler
                    </TabsTrigger>
                    <TabsTrigger
                      value="cod"
                      className="gap-1.5 rounded-lg text-sm data-[state=active]:bg-white data-[state=active]:shadow-sm"
                    >
                      <Banknote className="h-4 w-4" aria-hidden />
                      COD
                    </TabsTrigger>
                    <TabsTrigger
                      value="cod_ongkir"
                      className="gap-1.5 rounded-lg text-sm data-[state=active]:bg-white data-[state=active]:shadow-sm"
                    >
                      <Banknote className="h-4 w-4" aria-hidden />
                      COD Ongkir
                    </TabsTrigger>
                  </TabsList>
                </Tabs>

                {loading ? (
                  <div className="flex items-center justify-center py-16 text-slate-500">
                    <Loader2 className="mr-2 h-6 w-6 animate-spin text-blue-600" />
                    <span>Memuat data order...</span>
                  </div>
                ) : pendingOrders.length === 0 ? (
                  <div className="flex flex-col items-center px-4 py-12 text-center">
                    <div className="relative mb-6">
                      <span className="flex h-28 w-28 items-center justify-center rounded-full bg-blue-50">
                        <ReceiptText
                          className="h-12 w-12 text-blue-300"
                          aria-hidden
                        />
                      </span>
                      <span className="absolute -bottom-1 -right-1 flex h-10 w-10 items-center justify-center rounded-full bg-blue-200 text-blue-700 ring-4 ring-white">
                        <DollarSign className="h-5 w-5" aria-hidden />
                      </span>
                    </div>
                    <p className="text-lg font-semibold text-slate-900">
                      {hasFilter
                        ? "Tidak ada order yang cocok dengan filter"
                        : pendingSubTab === "cod"
                          ? "Tidak ada order COD yang menunggu diproses"
                          : pendingSubTab === "cod_ongkir"
                            ? "Tidak ada order COD Ongkir yang menunggu diproses"
                            : isCorporate
                              ? "Tidak ada order yang menunggu diproses"
                              : "Tidak ada order yang menunggu pembayaran"}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {hasFilter
                        ? "Coba ubah atau reset filter."
                        : pendingSubTab === "cod"
                          ? "Order COD yang sedang menunggu diproses ke ekspedisi akan muncul di sini."
                          : pendingSubTab === "cod_ongkir"
                            ? "Order COD Ongkir yang sedang menunggu diproses ke ekspedisi akan muncul di sini."
                            : isCorporate
                              ? "Order non-COD yang baru dibuat akan muncul di sini."
                              : "Order yang menunggu pembayaran akan muncul di sini."}
                    </p>
                    {hasFilter ? (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={resetFilter}
                        className="mt-6 gap-2 border-blue-200 text-blue-600 hover:bg-blue-50 hover:text-blue-700"
                      >
                        <RotateCcw className="h-4 w-4" aria-hidden />
                        Reset Filter
                      </Button>
                    ) : (
                      <Button
                        asChild
                        variant="outline"
                        className="mt-6 border-blue-200 text-blue-600 hover:bg-blue-50 hover:text-blue-700"
                      >
                        <Link href="/dashboard">Kembali ke Beranda</Link>
                      </Button>
                    )}
                  </div>
                ) : (
                  <div>
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow className="border-slate-100 hover:bg-transparent">
                            <TableHead className={`${headCls} w-10`}>
                              <span className="sr-only">Pilih</span>
                            </TableHead>
                            <TableHead className={headCls}>Transaksi</TableHead>
                            <TableHead className={headCls}>Alamat</TableHead>
                            <TableHead className={headCls}>
                              Ekspedisi &amp; Ongkir
                            </TableHead>
                            <TableHead className={headCls}>Isi Paket</TableHead>
                            <TableHead className={headCls}>
                              Info Paket
                            </TableHead>
                            <TableHead className={`${headCls} text-right`}>
                              Aksi
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {pendingOrders.map((order) => (
                            <OrderRow
                              key={order.id}
                              order={order}
                              variant="pending"
                              isCorporate={isCorporate}
                              payable={isPayable(order)}
                              selected={Boolean(selected[order.id])}
                              onSelect={(checked) =>
                                handleSelectOrder(order, checked)
                              }
                              deleting={deletingId === order.id}
                              onEdit={() => setEditingOrder(order)}
                              onDelete={() => void handleDelete(order)}
                            />
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                    <NumberedPagination
                      className="mt-2"
                      page={page}
                      lastPage={lastPage}
                      total={total}
                      perPage={perPage}
                      disabled={loading}
                      onPageChange={setPage}
                      onPerPageChange={(n) => {
                        setPerPage(n);
                        setPage(1);
                      }}
                    />
                  </div>
                )}
              </SectionCard>

              {/* Payment / Process Action */}
              {selectedOrders.length > 0 && (
                <div className="sticky bottom-4 z-20 flex flex-col gap-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-lg shadow-blue-900/5 md:px-6">
                  {!isCorporate && !isCodSubTab && (
                    <div className="flex flex-col gap-2 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:gap-3">
                      <span className="shrink-0 text-sm font-medium text-slate-700">
                        Metode Pembayaran:
                      </span>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setPaymentMethod("wallet")}
                          disabled={
                            walletLoading || walletBalance < getTotalAmount()
                          }
                          className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                            paymentMethod === "wallet"
                              ? "border-blue-500 bg-blue-50 text-blue-700"
                              : "border-slate-200 text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          <Wallet className="h-4 w-4" aria-hidden />
                          Saldo Wallet
                          <span className="text-xs text-slate-400">
                            (
                            {walletLoading
                              ? "memuat..."
                              : formatRupiah(walletBalance)}
                            )
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPaymentMethod("online")}
                          className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${
                            paymentMethod === "online"
                              ? "border-blue-500 bg-blue-50 text-blue-700"
                              : "border-slate-200 text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          <ExternalLink className="h-4 w-4" aria-hidden />
                          Pembayaran Online
                        </button>
                      </div>
                      {!walletLoading && walletBalance < getTotalAmount() && (
                        <span className="text-xs text-amber-600">
                          Saldo wallet tidak cukup untuk total ini.
                        </span>
                      )}
                    </div>
                  )}

                  {isCodSubTab && (
                    <p className="border-b border-slate-100 pb-4 text-xs text-slate-500">
                      {pendingSubTab === "cod_ongkir"
                        ? "Tidak ada pembayaran di muka untuk COD Ongkir — penerima hanya membayar ongkir + fee saat pengiriman, nilai barang tidak ditagihkan."
                        : "Tidak ada pembayaran di muka untuk COD — ongkir & nilai barang ditagih tunai ke penerima saat pengiriman."}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900">
                        {pendingSubTab === "cod"
                          ? "Konfirmasi Proses COD"
                          : pendingSubTab === "cod_ongkir"
                            ? "Konfirmasi Proses COD Ongkir"
                            : isCorporate
                              ? "Konfirmasi Proses ke Ekspedisi"
                              : "Konfirmasi Pembayaran"}
                      </h3>
                      <p className="text-sm text-slate-600">
                        {selectedOrders.length} order dipilih
                        {isCodSubTab ? (
                          <>
                            {" "}
                            - Total COD ke penerima:{" "}
                            <span className="font-semibold text-slate-900">
                              {formatRupiah(getTotalCodValue())}
                            </span>
                          </>
                        ) : (
                          <>
                            {" "}
                            - Total:{" "}
                            <span className="font-semibold text-slate-900">
                              {formatRupiah(getTotalAmount())}
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                    <Button
                      onClick={() =>
                        void (isCodSubTab || isCorporate
                          ? handleBulkProcess()
                          : handleBulkPayment())
                      }
                      disabled={actionLoading}
                      className="h-11 gap-2 rounded-lg bg-blue-600 px-6 text-white hover:bg-blue-700"
                    >
                      {actionLoading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          {isCodSubTab || isCorporate
                            ? "Memproses..."
                            : "Memproses Pembayaran..."}
                        </>
                      ) : pendingSubTab === "cod" ? (
                        <>
                          <Send className="h-4 w-4" />
                          Proses COD
                        </>
                      ) : pendingSubTab === "cod_ongkir" ? (
                        <>
                          <Send className="h-4 w-4" />
                          Proses COD Ongkir
                        </>
                      ) : isCorporate ? (
                        <>
                          <Send className="h-4 w-4" />
                          Proses ke Ekspedisi
                        </>
                      ) : (
                        <>
                          <CreditCard className="h-4 w-4" />
                          {paymentMethod === "wallet"
                            ? "Bayar dengan Saldo"
                            : "Bayar Sekarang"}
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <SectionCard icon={PackageCheck} title="Sudah Dibayar">
              <p className="mb-4 text-sm text-slate-500">
                Order yang sudah lolos tahap pembayaran/limit kredit dan
                sedang diproses ke ekspedisi. Order yang sudah lebih lanjut
                (mis. sampai tujuan) ada di halaman Laporan Pengiriman.
              </p>

              {paidLoading ? (
                <div className="flex items-center justify-center py-16 text-slate-500">
                  <Loader2 className="mr-2 h-6 w-6 animate-spin text-blue-600" />
                  <span>Memuat data order...</span>
                </div>
              ) : paidOrders.length === 0 ? (
                <div className="flex flex-col items-center px-4 py-12 text-center">
                  <span className="mb-6 flex h-28 w-28 items-center justify-center rounded-full bg-emerald-50">
                    <PackageCheck
                      className="h-12 w-12 text-emerald-300"
                      aria-hidden
                    />
                  </span>
                  <p className="text-lg font-semibold text-slate-900">
                    {hasFilter
                      ? "Tidak ada order yang cocok dengan filter"
                      : "Belum ada order yang sudah dibayar"}
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    {hasFilter
                      ? "Coba ubah atau reset filter."
                      : "Order yang sudah dibayar akan muncul di sini."}
                  </p>
                  {hasFilter && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={resetFilter}
                      className="mt-6 gap-2 border-blue-200 text-blue-600 hover:bg-blue-50 hover:text-blue-700"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden />
                      Reset Filter
                    </Button>
                  )}
                </div>
              ) : (
                <div>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="border-slate-100 hover:bg-transparent">
                          <TableHead className={headCls}>Transaksi</TableHead>
                          <TableHead className={headCls}>Alamat</TableHead>
                          <TableHead className={headCls}>
                            Ekspedisi &amp; Ongkir
                          </TableHead>
                          <TableHead className={headCls}>Isi Paket</TableHead>
                          <TableHead className={headCls}>Info Paket</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {paidOrders.map((order) => (
                          <OrderRow
                            key={order.id}
                            order={order}
                            variant="paid"
                            isCorporate={isCorporate}
                            payable={false}
                            selected={false}
                            onSelect={() => {}}
                            deleting={false}
                            onEdit={() => {}}
                            onDelete={() => {}}
                          />
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                  <NumberedPagination
                    className="mt-2"
                    page={paidPage}
                    lastPage={paidLastPage}
                    total={paidTotal}
                    perPage={paidPerPage}
                    disabled={paidLoading}
                    onPageChange={setPaidPage}
                    onPerPageChange={(n) => {
                      setPaidPerPage(n);
                      setPaidPage(1);
                    }}
                  />
                </div>
              )}
            </SectionCard>
          )}
        </div>
      </SidebarInset>

      <EditOrderDialog
        order={editingOrder}
        onOpenChange={(open) => {
          if (!open) setEditingOrder(null);
        }}
        onSaved={() => void fetchPendingOrders()}
      />
      <ExportPendingOrdersDialog
        open={exportOpen}
        onOpenChange={setExportOpen}
        initialVendor={appliedVendor !== "all" ? appliedVendor : undefined}
        initialDateFrom={appliedRange.start}
        initialDateTo={appliedRange.end}
      />
    </SidebarProvider>
  );
}
