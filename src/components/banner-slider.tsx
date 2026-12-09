"use client";

import { useEffect, useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/pagination";
import { getActiveBanners } from "@/lib/apiClient";
import type { BannerItem } from "@/types/banner";

/**
 * Banner inline (bukan popup) yang tampil persisten di atas Beranda - beda
 * dari DashboardPopup yang muncul sebagai modal sekali per mount. Dikelola
 * admin lewat /dashboard/banner-slider (placement "dashboard"). 1 item aktif
 * = gambar tunggal, 2+ item aktif = slider (Swiper), sama polanya dengan
 * dashboard-popup.tsx.
 *
 * Frame dikunci rasio 8:1 - 1200x150px (`aspect-[8/1]` + `object-cover`)
 * sesuai desain - beda dari rasio 7:5 milik DashboardPopup dan rasio 2:1
 * milik AD (lihat banner_slider.dart).
 */
export function BannerSlider() {
  const [items, setItems] = useState<BannerItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getActiveBanners("dashboard")
      .then((data) => {
        if (!cancelled) setItems(data);
      })
      .catch(() => {
        // Diam-diam gagal - banner bukan fitur kritikal, jangan ganggu dashboard.
      })
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (!loaded || items.length === 0) return null;

  const handleClick = (item: BannerItem) => {
    if (item.link_url) {
      window.open(item.link_url, "_blank", "noopener,noreferrer");
    }
  };

  if (items.length === 1) {
    return (
      <button
        type="button"
        onClick={() => handleClick(items[0])}
        className={`aspect-[8/1] w-full min-w-0 overflow-hidden rounded-xl ${items[0].link_url ? "cursor-pointer" : "cursor-default"}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={items[0].image_url ?? ""}
          alt=""
          className="h-full w-full object-cover"
        />
      </button>
    );
  }

  return (
    <Swiper
      modules={[Pagination]}
      pagination={{ clickable: true }}
      className="banner-slider-swiper aspect-[8/1] w-full min-w-0 overflow-hidden rounded-xl"
    >
      {items.map((item) => (
        <SwiperSlide key={item.id} className="h-full">
          <button
            type="button"
            onClick={() => handleClick(item)}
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
  );
}
