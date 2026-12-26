"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AxiosError } from "axios";
import { toast } from "sonner";
import { ArrowLeft, Loader2, MessageCircle, User } from "lucide-react";

import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import TopNav from "@/components/top-nav";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ReturConfirmationStatusBadge } from "@/components/retur-confirmations/retur-confirmation-status-badge";
import { ReturConfirmationReplyThread } from "@/components/retur-confirmations/retur-confirmation-reply-thread";
import { ReturConfirmationDecideButtons } from "@/components/retur-confirmations/retur-confirmation-decide-buttons";
import { useAuth } from "@/context/AuthContext";
import { getReturConfirmation } from "@/lib/apiClient";
import { getAxiosErrorMessage } from "@/lib/apiError";
import { getVendorLabel } from "@/lib/vendorList";
import {
  formatReturConfirmationDateTime,
  returConfirmationCountdownLabel,
  returConfirmationTriggerTypeLabel,
} from "@/lib/returConfirmationUi";
import type { ReturConfirmation } from "@/types/returConfirmation";

export default function KonfirmasiReturDetailPage() {
  const params = useParams();
  const router = useRouter();
  const idParam = params?.id;
  const confirmationId =
    typeof idParam === "string"
      ? Number(idParam)
      : Array.isArray(idParam)
        ? Number(idParam[0])
        : NaN;

  const { loading: authLoading, hasPermission } = useAuth();
  const canView = hasPermission("retur-confirmations.view");
  const canManage = hasPermission("retur-confirmations.manage");
  const canAccess = canView || canManage;

  const [loading, setLoading] = useState(true);
  const [confirmation, setConfirmation] = useState<ReturConfirmation | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!Number.isFinite(confirmationId) || confirmationId < 1) {
      setError("Tiket tidak valid.");
      setLoading(false);
      return;
    }
    if (!canAccess) return;

    setLoading(true);
    setError(null);
    try {
      const res = await getReturConfirmation(confirmationId);
      if (!res.data) {
        setError("Data tiket tidak ditemukan.");
        setConfirmation(null);
        return;
      }
      setConfirmation(res.data);
    } catch (e) {
      const msg =
        e instanceof AxiosError
          ? getAxiosErrorMessage(e, "Gagal memuat tiket.")
          : "Gagal memuat tiket.";
      setError(msg);
      setConfirmation(null);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [confirmationId, canAccess]);

  const handleBack = useCallback(() => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push(canManage ? "/dashboard/paket/konfirmasi-retur-masuk" : "/dashboard/paket/konfirmasi-retur");
  }, [router, canManage]);

  useEffect(() => {
    if (!authLoading && !canAccess) {
      router.replace("/dashboard");
    }
  }, [authLoading, canAccess, router]);

  useEffect(() => {
    if (!authLoading && canAccess) {
      void load();
    }
  }, [authLoading, canAccess, load]);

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

  if (!canAccess) {
    return null;
  }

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
          <Button
            type="button"
            variant="blueGradientOutline"
            size="sm"
            className="w-fit gap-2"
            onClick={handleBack}
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali
          </Button>

          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="h-10 w-10 animate-spin text-blue-600" />
            </div>
          ) : error || !confirmation ? (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-red-600" role="alert">
                  {error ?? "Tiket tidak ditemukan."}
                </p>
                <Button
                  type="button"
                  className="mt-4"
                  variant="blueGradientOutline"
                  onClick={handleBack}
                >
                  Kembali
                </Button>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-xl font-bold text-slate-900 md:text-2xl">
                      {getVendorLabel(confirmation.vendor)} · {confirmation.reference_no}
                    </h1>
                    <ReturConfirmationStatusBadge
                      status={String(confirmation.status)}
                      statusLabel={confirmation.status_label}
                    />
                  </div>
                  <p className="text-muted-foreground mt-1 text-sm">
                    #{confirmation.id} · {returConfirmationTriggerTypeLabel(confirmation.trigger_type)} ·
                    Dibuka {formatReturConfirmationDateTime(confirmation.created_at)}
                  </p>
                  {confirmation.user && (
                    <p className="text-muted-foreground mt-1 flex items-center gap-1 text-sm">
                      <User className="h-3.5 w-3.5" aria-hidden />
                      {confirmation.user.name ?? "Pengguna"}
                      {confirmation.user.email ? ` · ${confirmation.user.email}` : ""}
                    </p>
                  )}
                  {confirmation.creator && (
                    <p className="text-muted-foreground mt-1 text-sm">
                      Dibuka manual oleh {confirmation.creator.name}
                    </p>
                  )}
                  {confirmation.decider && (
                    <p className="text-muted-foreground mt-1 text-sm">
                      Diputuskan oleh {confirmation.decider.name}
                    </p>
                  )}
                  {confirmation.status === "menunggu_konfirmasi" && (
                    <p className="mt-1 text-sm font-medium text-amber-600">
                      {returConfirmationCountdownLabel(confirmation.decision_deadline_at)}
                    </p>
                  )}
                </div>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Detail Tiket</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-sm">
                  {confirmation.notes && (
                    <div>
                      <p className="font-medium text-slate-700">Catatan</p>
                      <p className="whitespace-pre-wrap text-slate-600">{confirmation.notes}</p>
                    </div>
                  )}
                  <div>
                    <p className="font-medium text-slate-700">Batas Waktu Konfirmasi</p>
                    <p className="text-slate-600">
                      {formatReturConfirmationDateTime(confirmation.decision_deadline_at)}
                    </p>
                  </div>
                </CardContent>
              </Card>

              <ReturConfirmationDecideButtons
                confirmation={confirmation}
                onUpdated={setConfirmation}
              />

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <MessageCircle className="h-5 w-5 text-blue-600" aria-hidden />
                    Percakapan
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ReturConfirmationReplyThread
                    confirmation={confirmation}
                    isStaff={canManage}
                    onUpdated={setConfirmation}
                  />
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
