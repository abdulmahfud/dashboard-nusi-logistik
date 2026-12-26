"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AxiosError } from "axios";
import { toast } from "sonner";
import {
  Eye,
  Filter,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Undo2,
} from "lucide-react";

import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import TopNav from "@/components/top-nav";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { NumberedPagination } from "@/components/redesign/numbered-pagination";
import { PageHeader } from "@/components/redesign/page-header";
import { SectionCard } from "@/components/redesign/section-card";
import { ReturConfirmationStatusBadge } from "@/components/retur-confirmations/retur-confirmation-status-badge";
import { CreateReturConfirmationDialog } from "@/components/retur-confirmations/create-retur-confirmation-dialog";
import { useAuth } from "@/context/AuthContext";
import { getReturConfirmations } from "@/lib/apiClient";
import { getAxiosErrorMessage } from "@/lib/apiError";
import { fetchAllVendors, getVendorLabel, type VendorOption } from "@/lib/vendorList";
import {
  RETUR_CONFIRMATION_STATUS_OPTIONS,
  RETUR_CONFIRMATION_TRIGGER_TYPE_OPTIONS,
  formatReturConfirmationDateTime,
  returConfirmationTriggerTypeLabel,
} from "@/lib/returConfirmationUi";
import { cn } from "@/lib/utils";
import type { ReturConfirmation, ReturConfirmationsPaginator } from "@/types/returConfirmation";

const headCls = "h-11 text-xs font-semibold text-slate-500";

function unwrapList(raw: unknown): {
  items: ReturConfirmation[];
  lastPage: number;
  total: number;
} {
  const empty = { items: [], lastPage: 1, total: 0 };
  if (!raw || typeof raw !== "object") return empty;
  const data = (raw as { data?: unknown }).data;
  if (!data || typeof data !== "object") return empty;
  const pag = data as ReturConfirmationsPaginator;
  if (!Array.isArray(pag.data)) return empty;
  return {
    items: pag.data,
    lastPage: pag.last_page ?? 1,
    total: pag.total ?? pag.data.length,
  };
}

export default function KonfirmasiReturMasukPage() {
  const router = useRouter();
  const { hasPermission, loading: authLoading } = useAuth();
  const canManage = hasPermission("retur-confirmations.manage");
  const canAccessPage = canManage;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<ReturConfirmation[]>([]);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(20);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);

  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterVendor, setFilterVendor] = useState<string>("all");
  const [filterTriggerType, setFilterTriggerType] = useState<string>("all");

  const [vendorOptions, setVendorOptions] = useState<VendorOption[]>([]);
  useEffect(() => {
    if (!canAccessPage) return;
    void fetchAllVendors()
      .then(setVendorOptions)
      .catch(() => setVendorOptions([]));
  }, [canAccessPage]);

  const [createOpen, setCreateOpen] = useState(false);

  const load = useCallback(
    async (opts?: { targetPage?: number; status?: string; vendor?: string; triggerType?: string }) => {
      if (!canAccessPage) return;
      setLoading(true);
      setError(null);
      try {
        const pageToUse = opts?.targetPage ?? page;
        const status = opts?.status !== undefined ? opts.status : filterStatus;
        const vendor = opts?.vendor !== undefined ? opts.vendor : filterVendor;
        const triggerType = opts?.triggerType !== undefined ? opts.triggerType : filterTriggerType;
        const raw = await getReturConfirmations({
          page: pageToUse,
          per_page: perPage,
          status: status !== "all" ? status : undefined,
          vendor: vendor !== "all" ? vendor : undefined,
          trigger_type: triggerType !== "all" ? triggerType : undefined,
        });
        const n = unwrapList(raw);
        setItems(n.items);
        setLastPage(n.lastPage);
        setTotal(n.total);
      } catch (e) {
        const msg =
          e instanceof AxiosError
            ? getAxiosErrorMessage(e, "Gagal memuat tiket.")
            : "Gagal memuat tiket.";
        setError(msg);
        setItems([]);
        toast.error(msg);
      } finally {
        setLoading(false);
      }
    },
    [canAccessPage, page, perPage, filterStatus, filterVendor, filterTriggerType]
  );

  useEffect(() => {
    if (!authLoading && !canAccessPage) {
      router.replace("/dashboard");
    }
  }, [authLoading, canAccessPage, router]);

  useEffect(() => {
    if (!authLoading && canAccessPage) {
      void load();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, canAccessPage, page, perPage]);

  const applyFilters = () => {
    setPage(1);
    void load({ targetPage: 1, status: filterStatus, vendor: filterVendor, triggerType: filterTriggerType });
  };

  const resetFilters = () => {
    setFilterStatus("all");
    setFilterVendor("all");
    setFilterTriggerType("all");
    setPage(1);
    void load({ targetPage: 1, status: "all", vendor: "all", triggerType: "all" });
  };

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

  if (!canAccessPage) return null;

  return (
    <SidebarProvider>
      <AppSidebar variant="inset" />
      <SidebarInset>
        <div className="flex w-full items-center justify-between">
          <div className="flex-1">
            <SiteHeader />
          </div>
          <TopNav />
        </div>

        <div className="flex flex-1 flex-col gap-6 bg-blue-50/80 p-4 pb-12 md:p-6">
          <PageHeader
            breadcrumb={[
              { label: "Beranda", href: "/dashboard" },
              { label: "Konfirmasi Retur Masuk" },
            ]}
            icon={Undo2}
            title="Konfirmasi Retur Masuk"
            description="Kelola semua tiket konfirmasi retur, atau buka tiket manual untuk kasus berat tidak sesuai."
          />

          <SectionCard
            icon={SlidersHorizontal}
            title="Filter"
            description="Saring tiket berdasarkan status, ekspedisi, atau jenis pemicu."
          >
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger aria-label="Filter status" className="h-11 rounded-lg border-slate-200 bg-white">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Semua status</SelectItem>
                    {RETUR_CONFIRMATION_STATUS_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={filterVendor} onValueChange={setFilterVendor}>
                  <SelectTrigger aria-label="Filter ekspedisi" className="h-11 rounded-lg border-slate-200 bg-white">
                    <SelectValue placeholder="Ekspedisi" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Semua ekspedisi</SelectItem>
                    {vendorOptions.map((v) => (
                      <SelectItem key={v.value} value={v.value}>
                        {v.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={filterTriggerType} onValueChange={setFilterTriggerType}>
                  <SelectTrigger aria-label="Filter jenis pemicu" className="h-11 rounded-lg border-slate-200 bg-white">
                    <SelectValue placeholder="Jenis Pemicu" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Semua jenis</SelectItem>
                    {RETUR_CONFIRMATION_TRIGGER_TYPE_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  className="h-10 gap-2 rounded-lg bg-blue-600 hover:bg-blue-700"
                  onClick={applyFilters}
                >
                  <Filter className="h-4 w-4" aria-hidden />
                  Terapkan Filter
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-10 gap-2 rounded-lg border-blue-200 text-blue-600 hover:bg-blue-50 hover:text-blue-700"
                  onClick={resetFilters}
                >
                  <RotateCcw className="h-4 w-4" aria-hidden />
                  Reset
                </Button>
              </div>
            </div>
          </SectionCard>

          <SectionCard
            icon={Undo2}
            title="Daftar Tiket"
            description={
              total > 0 ? `${total} tiket ditemukan` : loading ? "Memuat…" : "Belum ada tiket"
            }
            action={
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  className="gap-2 bg-blue-600 text-white hover:bg-blue-700"
                  size="sm"
                  onClick={() => setCreateOpen(true)}
                >
                  <Plus className="h-4 w-4" aria-hidden />
                  Buka Tiket Manual
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-2 border-blue-200 text-blue-600 hover:bg-blue-50 hover:text-blue-700"
                  onClick={() => void load()}
                  disabled={loading}
                >
                  <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} aria-hidden />
                  Muat Ulang
                </Button>
              </div>
            }
          >
            {error && !loading ? (
              <p className="text-center text-sm text-red-600" role="alert">
                {error}
              </p>
            ) : loading ? (
              <div className="flex justify-center py-16">
                <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
              </div>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-12 text-center">
                <Undo2 className="h-12 w-12 text-slate-300" />
                <p className="max-w-sm text-sm text-slate-500">Belum ada tiket konfirmasi retur.</p>
              </div>
            ) : (
              <>
                <div className="hidden overflow-x-auto md:block">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-slate-100 hover:bg-transparent">
                        <TableHead className={headCls}>Resi</TableHead>
                        <TableHead className={headCls}>Pengguna</TableHead>
                        <TableHead className={headCls}>Ekspedisi</TableHead>
                        <TableHead className={headCls}>Jenis Pemicu</TableHead>
                        <TableHead className={headCls}>Status</TableHead>
                        <TableHead className={headCls}>Dibuka</TableHead>
                        <TableHead className={`${headCls} text-right`}>Aksi</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {items.map((c) => (
                        <TableRow key={c.id} className="border-slate-100 hover:bg-slate-50/60">
                          <TableCell className="py-4">
                            <Link
                              href={`/dashboard/paket/konfirmasi-retur/${c.id}`}
                              className="text-sm font-semibold text-slate-900 hover:text-blue-600 hover:underline"
                            >
                              {c.reference_no}
                            </Link>
                            <p className="text-xs text-slate-500">#{c.id}</p>
                          </TableCell>
                          <TableCell className="max-w-[180px] py-4 text-sm">
                            <p className="font-medium text-slate-900">{c.user?.name ?? "—"}</p>
                            {c.user?.email ? (
                              <p className="truncate text-xs text-slate-500">{c.user.email}</p>
                            ) : null}
                          </TableCell>
                          <TableCell className="py-4 text-sm text-slate-700">
                            {getVendorLabel(c.vendor)}
                          </TableCell>
                          <TableCell className="py-4 text-sm text-slate-700">
                            {returConfirmationTriggerTypeLabel(c.trigger_type)}
                          </TableCell>
                          <TableCell className="py-4">
                            <ReturConfirmationStatusBadge status={String(c.status)} statusLabel={c.status_label} />
                          </TableCell>
                          <TableCell className="whitespace-nowrap py-4 text-sm text-slate-600">
                            {formatReturConfirmationDateTime(c.created_at)}
                          </TableCell>
                          <TableCell className="py-4 text-right">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-9 gap-1.5 rounded-lg border-blue-200 text-blue-600 hover:bg-blue-50 hover:text-blue-700"
                              asChild
                            >
                              <Link
                                href={`/dashboard/paket/konfirmasi-retur/${c.id}`}
                                aria-label={`Lihat detail tiket #${c.id}`}
                              >
                                <Eye className="h-4 w-4" aria-hidden />
                                Lihat Detail
                              </Link>
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                <ul className="flex flex-col gap-3 md:hidden">
                  {items.map((c) => (
                    <li key={c.id}>
                      <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={`/dashboard/paket/konfirmasi-retur/${c.id}`}
                            className="min-w-0 text-sm font-semibold text-slate-900 hover:text-blue-600 hover:underline"
                          >
                            {c.reference_no}
                          </Link>
                          <ReturConfirmationStatusBadge
                            status={String(c.status)}
                            statusLabel={c.status_label}
                            className="shrink-0"
                          />
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {c.user?.name ?? "—"} · {getVendorLabel(c.vendor)}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {formatReturConfirmationDateTime(c.created_at)}
                        </p>
                        <div className="mt-3 flex justify-end border-t border-slate-100 pt-3">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-9 w-full gap-1.5 rounded-lg border-blue-200 text-blue-600 hover:bg-blue-50 hover:text-blue-700 sm:w-auto"
                            asChild
                          >
                            <Link
                              href={`/dashboard/paket/konfirmasi-retur/${c.id}`}
                              aria-label={`Lihat detail tiket #${c.id}`}
                            >
                              <Eye className="h-4 w-4" aria-hidden />
                              Lihat Detail
                            </Link>
                          </Button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>

                <NumberedPagination
                  className="mt-4"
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
              </>
            )}
          </SectionCard>
        </div>
      </SidebarInset>

      <CreateReturConfirmationDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={() => void load()}
      />
    </SidebarProvider>
  );
}
