"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AxiosError } from "axios";
import { Loader2, RefreshCw, Undo2 } from "lucide-react";

import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import TopNav from "@/components/top-nav";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { NumberedPagination } from "@/components/redesign/numbered-pagination";
import { PageHeader } from "@/components/redesign/page-header";
import { SectionCard } from "@/components/redesign/section-card";
import { ReturConfirmationStatusBadge } from "@/components/retur-confirmations/retur-confirmation-status-badge";
import { useAuth } from "@/context/AuthContext";
import { getReturConfirmations } from "@/lib/apiClient";
import { getAxiosErrorMessage } from "@/lib/apiError";
import { getVendorLabel } from "@/lib/vendorList";
import {
  RETUR_CONFIRMATION_STATUS_OPTIONS,
  formatReturConfirmationDateTime,
  returConfirmationCountdownLabel,
} from "@/lib/returConfirmationUi";
import { cn } from "@/lib/utils";
import type { ReturConfirmation, ReturConfirmationsPaginator } from "@/types/returConfirmation";

type StatusTabValue = "semua" | (typeof RETUR_CONFIRMATION_STATUS_OPTIONS)[number]["value"];

function unwrapList(raw: unknown): {
  items: ReturConfirmation[];
  lastPage: number;
  total: number;
  perPage: number;
} {
  const empty = { items: [], lastPage: 1, total: 0, perPage: 10 };
  if (!raw || typeof raw !== "object") return empty;
  const data = (raw as { data?: unknown }).data;
  if (!data || typeof data !== "object") return empty;
  const pag = data as ReturConfirmationsPaginator;
  if (!Array.isArray(pag.data)) return empty;
  return {
    items: pag.data,
    lastPage: pag.last_page ?? 1,
    total: pag.total ?? pag.data.length,
    perPage: pag.per_page ?? 10,
  };
}

export default function KonfirmasiReturPage() {
  const router = useRouter();
  const { hasPermission, loading: authLoading } = useAuth();
  const canView = hasPermission("retur-confirmations.view");

  const [statusTab, setStatusTab] = useState<StatusTabValue>("semua");
  const [items, setItems] = useState<ReturConfirmation[]>([]);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadList = useCallback(
    async (targetPage = page, targetStatus = statusTab, targetPerPage = perPage) => {
      if (!canView) return;
      setLoading(true);
      setError(null);
      try {
        const raw = await getReturConfirmations({
          page: targetPage,
          per_page: targetPerPage,
          status: targetStatus === "semua" ? undefined : targetStatus,
        });
        const n = unwrapList(raw);
        setItems(n.items);
        setLastPage(n.lastPage);
        setTotal(n.total);
      } catch (e) {
        const msg =
          e instanceof AxiosError
            ? getAxiosErrorMessage(e, "Gagal memuat daftar tiket.")
            : "Gagal memuat daftar tiket.";
        setError(msg);
        setItems([]);
      } finally {
        setLoading(false);
      }
    },
    [canView, page, statusTab, perPage]
  );

  useEffect(() => {
    if (!authLoading && !canView) {
      router.replace("/dashboard");
    }
  }, [authLoading, canView, router]);

  useEffect(() => {
    if (!authLoading && canView) {
      void loadList();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, canView, page, statusTab, perPage]);

  const statusTabs = useMemo(
    () => [
      { value: "semua" as StatusTabValue, label: "Semua" },
      ...RETUR_CONFIRMATION_STATUS_OPTIONS,
    ],
    []
  );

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

  if (!canView) return null;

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
              { label: "Konfirmasi Retur" },
            ]}
            icon={Undo2}
            title="Konfirmasi Retur"
            description="Tiket yang meminta keputusan Anda saat paket berpotensi diretur. Mohon konfirmasi dalam 1x24 jam."
          />

          <SectionCard
            icon={Undo2}
            title="Daftar Tiket"
            description={
              total > 0
                ? `${total} tiket ditemukan`
                : loading
                  ? "Memuat…"
                  : "Belum ada tiket"
            }
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-2 border-blue-200 text-blue-600 hover:bg-blue-50 hover:text-blue-700"
                onClick={() => void loadList()}
                disabled={loading}
              >
                <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} aria-hidden />
                Muat Ulang
              </Button>
            }
          >
            <div className="mb-4 flex flex-wrap gap-2">
              {statusTabs.map((t) => {
                const active = statusTab === t.value;
                return (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => {
                      setStatusTab(t.value);
                      setPage(1);
                    }}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                      active
                        ? "border-blue-600 bg-blue-600 text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    )}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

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
                <p className="max-w-sm text-sm text-slate-500">
                  Belum ada tiket konfirmasi retur pada status ini.
                </p>
              </div>
            ) : (
              <>
                <ul className="flex flex-col gap-3">
                  {items.map((c) => (
                    <li key={c.id}>
                      <Link
                        href={`/dashboard/paket/konfirmasi-retur/${c.id}`}
                        className="flex w-full items-start gap-3 rounded-xl border border-slate-100 bg-white p-4 text-left shadow-sm transition-colors hover:border-blue-200 hover:bg-blue-50/30"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-sm font-semibold text-slate-900">
                              {getVendorLabel(c.vendor)} · {c.reference_no}
                            </span>
                            <ReturConfirmationStatusBadge
                              status={String(c.status)}
                              statusLabel={c.status_label}
                              className="shrink-0"
                            />
                          </div>
                          <p className="mt-1.5 text-xs text-slate-500">
                            Dibuka {formatReturConfirmationDateTime(c.created_at)}
                          </p>
                          {c.status === "menunggu_konfirmasi" && (
                            <p className="mt-0.5 text-xs font-medium text-amber-600">
                              {returConfirmationCountdownLabel(c.decision_deadline_at)}
                            </p>
                          )}
                        </div>
                      </Link>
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
    </SidebarProvider>
  );
}
