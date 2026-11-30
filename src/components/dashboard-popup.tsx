"use client";

import { useEffect, useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useAuth } from "@/context/AuthContext";
import { getActiveDashboardPopups } from "@/lib/apiClient";
import type { DashboardPopupItem } from "@/types/dashboardPopup";

/**
 * Popup/banner yang tampil ke semua user (termasuk admin) setiap kali
 * dashboard dibuka (tiap mount layout - login baru/refresh browser, bukan
 * tiap pindah halaman di dalam dashboard karena layout-nya persist). Dikelola
 * admin lewat /dashboard/dashboard-popup. 1 item aktif = gambar tunggal,
 * 2+ item aktif = slider (Swiper, sudah dipakai di auth-hero-carousel.tsx).
 */
export function DashboardPopup() {
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState<DashboardPopupItem[]>([]);
  const [open, setOpen] = useState(false);
  const [fetched, setFetched] = useState(false);

  useEffect(() => {
    if (authLoading || !user || fetched) return;

    let cancelled = false;
    getActiveDashboardPopups()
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
        closeClassName="rounded-full bg-white p-1 text-black opacity-100 hover:bg-white"
      >
        {items.length === 1 ? (
          <button
            type="button"
            onClick={() => handleImageClick(items[0])}
            className={items[0].link_url ? "cursor-pointer" : "cursor-default"}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={items[0].image_url ?? ""}
              alt=""
              className="max-h-[80vh] w-full object-contain"
            />
          </button>
        ) : (
          <Swiper
            modules={[Navigation, Pagination]}
            navigation
            pagination={{ clickable: true }}
            className="dashboard-popup-swiper"
          >
            {items.map((item) => (
              <SwiperSlide key={item.id}>
                <button
                  type="button"
                  onClick={() => handleImageClick(item)}
                  className={`w-full ${item.link_url ? "cursor-pointer" : "cursor-default"}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.image_url ?? ""}
                    alt=""
                    className="max-h-[80vh] w-full object-contain"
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
