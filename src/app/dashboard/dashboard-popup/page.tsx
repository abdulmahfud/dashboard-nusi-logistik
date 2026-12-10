"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AxiosError } from "axios";
import { toast } from "sonner";
import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import TopNav from "@/components/top-nav";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { PageHeader } from "@/components/redesign/page-header";
import { SectionCard } from "@/components/redesign/section-card";
import { AccessDeniedCard } from "@/components/wallet/access-denied-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuth } from "@/context/AuthContext";
import {
  createDashboardPopup,
  deleteDashboardPopup,
  getDashboardPopups,
  updateDashboardPopup,
} from "@/lib/apiClient";
import type {
  DashboardPopupItem,
  DashboardPopupPlacement,
} from "@/types/dashboardPopup";
import {
  AlertCircle,
  ImageIcon,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";

const headCls = "h-11 text-xs font-semibold text-slate-500";

const PLACEMENT_LABEL: Record<DashboardPopupPlacement, string> = {
  dashboard: "Dashboard",
  android: "Android",
};

type DialogMode = { kind: "create" } | { kind: "edit"; item: DashboardPopupItem };

export default function DashboardPopupSettingsPage() {
  const { user, loading: authLoading, hasPermission } = useAuth();
  const canView = hasPermission("dashboard-popups.index");
  const canCreate = hasPermission("dashboard-popups.store");
  const canUpdate = hasPermission("dashboard-popups.update");
  const canDelete = hasPermission("dashboard-popups.destroy");

  const [items, setItems] = useState<DashboardPopupItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [dialog, setDialog] = useState<DialogMode | null>(null);
  const [placement, setPlacement] =
    useState<DashboardPopupPlacement>("dashboard");
  const [linkUrl, setLinkUrl] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [isActive, setIsActive] = useState(true);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [deleteTarget, setDeleteTarget] = useState<DashboardPopupItem | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    if (!canView) return;
    setLoading(true);
    setError(null);
    try {
      const res = await getDashboardPopups();
      setItems(res.data ?? []);
    } catch (e) {
      setError(
        e instanceof AxiosError
          ? (e.response?.data as { message?: string })?.message ||
              "Gagal memuat data."
          : "Gagal memuat data."
      );
    } finally {
      setLoading(false);
    }
  }, [canView]);

  useEffect(() => {
    if (!authLoading) void load();
  }, [authLoading, load]);

  const openCreate = () => {
    setDialog({ kind: "create" });
    setPlacement("dashboard");
    setLinkUrl("");
    setSortOrder(String(items.length));
    setIsActive(true);
    setImageFile(null);
    setImagePreview(null);
  };

  const openEdit = (item: DashboardPopupItem) => {
    setDialog({ kind: "edit", item });
    setPlacement(item.placement);
    setLinkUrl(item.link_url ?? "");
    setSortOrder(String(item.sort_order));
    setIsActive(item.is_active ?? true);
    setImageFile(null);
    setImagePreview(item.image_url);
  };

  const closeDialog = () => {
    setDialog(null);
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/jpg", "image/png"].includes(file.type)) {
      toast.error("Format gambar harus JPG atau PNG.");
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      toast.error("Ukuran gambar maksimal 3MB.");
      return;
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSave = async () => {
    if (!dialog) return;
    if (dialog.kind === "create" && !imageFile) {
      toast.error("Gambar wajib diisi.");
      return;
    }

    const fd = new FormData();
    if (imageFile) fd.append("image", imageFile);
    fd.append("link_url", linkUrl.trim());
    fd.append("sort_order", sortOrder || "0");
    fd.append("is_active", isActive ? "1" : "0");
    fd.append("placement", placement);

    setSaving(true);
    try {
      if (dialog.kind === "create") {
        await createDashboardPopup(fd);
        toast.success("Item popup berhasil ditambahkan.");
      } else {
        await updateDashboardPopup(dialog.item.id, fd);
        toast.success("Item popup berhasil diperbarui.");
      }
      closeDialog();
      await load();
    } catch (e) {
      const data =
        e instanceof AxiosError
          ? (e.response?.data as { message?: string } | undefined)
          : undefined;
      toast.error(data?.message || "Gagal menyimpan item popup.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item: DashboardPopupItem) => {
    setTogglingId(item.id);
    try {
      const fd = new FormData();
      fd.append("is_active", item.is_active ? "0" : "1");
      await updateDashboardPopup(item.id, fd);
      await load();
    } catch {
      toast.error("Gagal mengubah status aktif.");
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteDashboardPopup(deleteTarget.id);
      toast.success("Item popup berhasil dihapus.");
      setDeleteTarget(null);
      await load();
    } catch {
      toast.error("Gagal menghapus item popup.");
    } finally {
      setDeleting(false);
    }
  };

  const activeCount = items.filter((i) => i.is_active).length;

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

  if (!user) return null;

  if (!canView) {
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
          <div className="flex flex-1 flex-col items-center justify-center bg-blue-50/80 p-6">
            <AccessDeniedCard
              title="Tidak dapat mengakses halaman ini"
              description="Hanya akun dengan izin mengelola popup dashboard yang dapat membuka halaman ini."
              permissionHint="dashboard-popups.index"
            />
          </div>
        </SidebarInset>
      </SidebarProvider>
    );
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

        <div className="flex flex-1 flex-col gap-6 bg-blue-50/80 p-4 pb-10 md:p-6">
          <PageHeader
            breadcrumb={[
              { label: "Beranda", href: "/dashboard" },
              { label: "Popup Dashboard" },
            ]}
            icon={ImageIcon}
            title="Popup Dashboard"
            description="Gambar yang tampil sebagai popup setiap kali user membuka dashboard atau aplikasi Android (rasio sama di kedua platform). 1 item aktif per penempatan = popup tunggal, 2+ item aktif = slider otomatis."
          />

          <SectionCard
            icon={ImageIcon}
            title="Daftar Item Popup"
            description={
              items.length > 0
                ? `${items.length} item (${activeCount} aktif)`
                : "Belum ada item"
            }
            action={
              canCreate ? (
                <Button
                  type="button"
                  className="h-10 gap-2 rounded-lg bg-blue-600 hover:bg-blue-700"
                  onClick={openCreate}
                >
                  <Plus className="h-4 w-4" aria-hidden />
                  Tambah Item
                </Button>
              ) : undefined
            }
          >
            {error && (
              <div className="mb-4 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}
            {loading ? (
              <div className="flex justify-center py-16">
                <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
              </div>
            ) : items.length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-500">
                Belum ada item popup. Klik &quot;Tambah Item&quot; untuk
                menambahkan.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-100">
                <Table>
                  <TableHeader className="bg-slate-50/60">
                    <TableRow className="border-slate-100 hover:bg-transparent">
                      <TableHead className={headCls}>Gambar</TableHead>
                      <TableHead className={headCls}>Penempatan</TableHead>
                      <TableHead className={headCls}>Link</TableHead>
                      <TableHead className={`${headCls} w-20`}>
                        Urutan
                      </TableHead>
                      <TableHead className={headCls}>Aktif</TableHead>
                      {(canUpdate || canDelete) && (
                        <TableHead className={`${headCls} text-right`}>
                          Aksi
                        </TableHead>
                      )}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((item) => (
                      <TableRow
                        key={item.id}
                        className="border-slate-100 hover:bg-slate-50/60"
                      >
                        <TableCell className="py-3">
                          {item.image_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={item.image_url}
                              alt=""
                              className="h-14 w-24 rounded-lg border border-slate-200 object-cover"
                            />
                          ) : (
                            <div className="flex h-14 w-24 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-300">
                              <ImageIcon className="h-5 w-5" aria-hidden />
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="py-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                              item.placement === "dashboard"
                                ? "bg-blue-50 text-blue-700"
                                : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {PLACEMENT_LABEL[item.placement]}
                          </span>
                        </TableCell>
                        <TableCell className="max-w-[240px] truncate py-3 text-sm text-slate-600">
                          {item.link_url || "-"}
                        </TableCell>
                        <TableCell className="py-3 text-sm tabular-nums text-slate-700">
                          {item.sort_order}
                        </TableCell>
                        <TableCell className="py-3">
                          <Switch
                            checked={item.is_active ?? false}
                            disabled={!canUpdate || togglingId === item.id}
                            onCheckedChange={() => void handleToggleActive(item)}
                            className="data-[state=checked]:bg-blue-600 data-[state=unchecked]:bg-slate-200"
                          />
                        </TableCell>
                        {(canUpdate || canDelete) && (
                          <TableCell className="py-3 text-right">
                            <div className="flex justify-end gap-2">
                              {canUpdate && (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => openEdit(item)}
                                  className="h-8 gap-1.5 rounded-lg border-slate-200 text-slate-700 hover:bg-slate-50"
                                >
                                  <Pencil className="h-3.5 w-3.5" aria-hidden />
                                  Edit
                                </Button>
                              )}
                              {canDelete && (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setDeleteTarget(item)}
                                  className="h-8 gap-1.5 rounded-lg border-rose-200 text-rose-600 hover:bg-rose-50"
                                >
                                  <Trash2 className="h-3.5 w-3.5" aria-hidden />
                                  Hapus
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </SectionCard>
        </div>

        {/* Dialog tambah/edit */}
        <Dialog
          open={dialog !== null}
          onOpenChange={(open) => {
            if (!open) closeDialog();
          }}
        >
          <DialogContent className="w-[95vw] sm:w-full sm:max-w-md">
            <DialogHeader>
              <DialogTitle>
                {dialog?.kind === "create" ? "Tambah Item Popup" : "Edit Item Popup"}
              </DialogTitle>
              <DialogDescription>
                Gambar akan tampil sebagai popup di dashboard semua user.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="popup-placement">Penempatan</Label>
                <Select
                  value={placement}
                  onValueChange={(v) =>
                    setPlacement(v as DashboardPopupPlacement)
                  }
                >
                  <SelectTrigger
                    id="popup-placement"
                    className="h-10 rounded-lg border-slate-200 bg-white"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="dashboard">Dashboard</SelectItem>
                    <SelectItem value="android">Android</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>
                  Gambar{" "}
                  {dialog?.kind === "create" && (
                    <span className="text-red-500">*</span>
                  )}
                </Label>
                {imagePreview && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={imagePreview}
                    alt=""
                    className="aspect-[7/5] w-full rounded-lg border border-slate-200 object-cover bg-slate-50"
                  />
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/jpg,image/png"
                  onChange={handleFileChange}
                  className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-blue-700 hover:file:bg-blue-100"
                />
                <p className="text-xs text-slate-400">
                  JPG/PNG, maksimal 3MB. Rasio gambar yang disarankan 7:5 (mis. 700x500px) - popup menampilkannya dengan crop mengikuti rasio ini.
                  {dialog?.kind === "edit" && " Kosongkan jika tidak ingin mengganti gambar."}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="popup-link">Link (opsional)</Label>
                <Input
                  id="popup-link"
                  type="url"
                  placeholder="https://..."
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  className="h-10 rounded-lg border-slate-200 bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="popup-order">Urutan</Label>
                  <Input
                    id="popup-order"
                    type="number"
                    min={0}
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                    className="h-10 rounded-lg border-slate-200 bg-white"
                  />
                </div>
                <div className="flex flex-col justify-end gap-2">
                  <Label>Aktif</Label>
                  <Switch
                    checked={isActive}
                    onCheckedChange={setIsActive}
                    className="data-[state=checked]:bg-blue-600 data-[state=unchecked]:bg-slate-200"
                  />
                </div>
              </div>
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={closeDialog}
                disabled={saving}
                className="h-10 rounded-lg border-slate-200"
              >
                Batal
              </Button>
              <Button
                type="button"
                onClick={() => void handleSave()}
                disabled={saving}
                className="h-10 gap-2 rounded-lg bg-blue-600 hover:bg-blue-700"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Simpan
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Konfirmasi hapus */}
        <AlertDialog
          open={deleteTarget !== null}
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null);
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Hapus item popup?</AlertDialogTitle>
              <AlertDialogDescription>
                Gambar ini akan langsung hilang dari popup dashboard dan tidak
                bisa dibatalkan.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={deleting}>Batal</AlertDialogCancel>
              <AlertDialogAction
                onClick={(e) => {
                  e.preventDefault();
                  void handleDelete();
                }}
                disabled={deleting}
                className="bg-rose-600 hover:bg-rose-700"
              >
                {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Hapus
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </SidebarInset>
    </SidebarProvider>
  );
}
