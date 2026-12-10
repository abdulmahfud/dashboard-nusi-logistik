"use client";

import { useEffect, useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/pagination";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useAuth } from "@/context/AuthContext";
import { getActiveDashboardPopups } from "@/lib/apiClient";
import type { DashboardPopupItem } from "@/types/dashboardPopup";

/**
 * Popup/banner yang tampil ke semua user (termasuk admin) setiap kali
 * dashboard dibuka (tiap mount layout - login baru/refresh browser, bukan
 * tiap pindah halaman di dalam dashboard karena layout-nya persist). Dikelola
 * admin lewat /dashboard/dashboard-popup (placement "dashboard" - AD pakai
 * placement "android", lihat dashboard_popup_dialog.dart). 1 item aktif =
 * gambar tunggal, 2+ item aktif = slider (Swiper, sudah dipakai di
 * auth-hero-carousel.tsx).
 *
 * Frame gambar dikunci rasio 7:5 (`aspect-[7/5]` + `object-cover`) supaya
 * slide konsisten dan Swiper punya tinggi pasti (tanpa ini kontainernya bisa
 * collapse ke 0px) - sama di AD (lihat dashboard_popup_dialog.dart).
 */
export function DashboardPopup() {
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState<DashboardPopupItem[]>([]);
  const [open, setOpen] = useState(false);
  const [fetched, setFetched] = useState(false);

  useEffect(() => {
    if (authLoading || !user || fetched) return;

    let cancelled = false;
    getActiveDashboardPopups("dashboard")
      .then((data) => {
        if (cancelled) return;
        setItems(data);
        setOpen(data.length > 0);
      })
      .catch(() => {
        // Diam-diam gagal - popup bukan fitur kritikal, jangan ganggu dashboard.
      })
      .finally(() => {
        if (!cancelled) setFetched(true);
      });

    return () => {
      cancelled = true;
    };
  }, [authLoading, user, fetched]);

  if (items.length === 0) return null;

  const handleImageClick = (item: DashboardPopupItem) => {
    if (item.link_url) {
      window.open(item.link_url, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className="w-[92vw] max-w-lg overflow-hidden rounded-xl border-0 p-0 sm:max-w-xl"
        closeClassName="z-20 rounded-full bg-[#3C31FB] p-1 text-white opacity-100 hover:bg-[#3C31FB]/90"
        overlayClassName="bg-black/40"
      >
        {items.length === 1 ? (
          <button
            type="button"
            onClick={() => handleImageClick(items[0])}
            className={`aspect-[7/5] w-full overflow-hidden ${items[0].link_url ? "cursor-pointer" : "cursor-default"}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={items[0].image_url ?? ""}
              alt=""
              className="h-full w-full object-cover"
            />
          </button>
        ) : (
          <Swiper
            modules={[Pagination]}
            pagination={{ clickable: true }}
            className="dashboard-popup-swiper aspect-[7/5] w-full"
          >
            {items.map((item) => (
              <SwiperSlide key={item.id} className="h-full">
                <button
                  type="button"
                  onClick={() => handleImageClick(item)}
                  className={`h-full w-full ${item.link_url ? "cursor-pointer" : "cursor-default"}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.image_url ?? ""}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </button>
              </SwiperSlide>
            ))}
          </Swiper>
        )}
      </DialogContent>
    </Dialog>
  );
}
