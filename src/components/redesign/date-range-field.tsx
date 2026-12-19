"use client";

import { useState } from "react";
import { format, isSameDay, subDays } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import { CalendarIcon, X } from "lucide-react";
import type { DateRange } from "react-day-picker";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const DATE_RANGE_PRESETS: { label: string; range: () => DateRange }[] = [
  {
    label: "Hari Ini",
    range: () => {
      const today = new Date();
      return { from: today, to: today };
    },
  },
  {
    label: "Kemarin",
    range: () => {
      const yesterday = subDays(new Date(), 1);
      return { from: yesterday, to: yesterday };
    },
  },
  {
    label: "7 Hari Terakhir",
    range: () => ({ from: subDays(new Date(), 6), to: new Date() }),
  },
  {
    label: "30 Hari Terakhir",
    range: () => ({ from: subDays(new Date(), 29), to: new Date() }),
  },
];

type DateRangeFieldProps = {
  value: DateRange | undefined;
  onChange: (range: DateRange | undefined) => void;
  placeholder?: string;
  className?: string;
  /**
   * Set true kalau field ini dipakai di dalam Dialog (mis. dialog Export).
   * Radix Dialog men-trap fokus ke DOM subtree-nya sendiri; PopoverContent
   * yang di-Portal ke document.body dianggap "di luar" subtree itu,
   * sehingga fokusnya ditarik balik dan Popover ikut tertutup (gejala:
   * klik tanggal di kalender dalam dialog export malah menutup
   * kalendernya). Render inline (tanpa Portal) menghindari konflik itu.
   */
  inDialog?: boolean;
};

/** "YYYY-MM-DD" dari tanggal lokal (dipakai sebagai query `date_from` / `date_to`). */
export function toApiDate(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

const shortDate = (d: Date) => format(d, "d MMM yyyy", { locale: idLocale });

/** Pemilih rentang tanggal "dari A sampai B" dengan gaya field redesain. */
export function DateRangeField({
  value,
  onChange,
  placeholder = "Pilih tanggal",
  className,
  inDialog = false,
}: DateRangeFieldProps) {
  const label = value?.from
    ? value.to && value.to.getTime() !== value.from.getTime()
      ? `${shortDate(value.from)} – ${shortDate(value.to)}`
      : shortDate(value.from)
    : placeholder;

  const [open, setOpen] = useState(false);

  // Tutup otomatis begitu rentang lengkap (tanggal akhir sudah dipilih) -
  // sebelumnya harus diklik di luar kalender dulu untuk menutup, padahal
  // klik tanggal akhir seharusnya sudah cukup (pola standar date-range
  // picker). Tetap terbuka selagi baru tanggal awal yang dipilih.
  const handleSelect = (range: DateRange | undefined) => {
    onChange(range);
    if (range?.to) {
      setOpen(false);
    }
  };

  return (
    <div className={cn("relative", className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            className={cn(
              "h-11 w-full justify-start gap-2 rounded-lg border-slate-200 bg-white px-3 text-left font-normal",
              value?.from ? "pr-9 text-slate-900" : "text-slate-400"
            )}
          >
            <CalendarIcon className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
            <span className="truncate">{label}</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start" portal={!inDialog}>
          <div className="flex flex-col sm:flex-row">
            <div className="flex shrink-0 flex-row gap-1 overflow-x-auto border-b border-slate-100 p-2 sm:flex-col sm:overflow-visible sm:border-b-0 sm:border-r sm:p-3">
              {DATE_RANGE_PRESETS.map((preset) => {
                const presetRange = preset.range();
                const isActive =
                  !!value?.from &&
                  !!value?.to &&
                  isSameDay(value.from, presetRange.from as Date) &&
                  isSameDay(value.to, presetRange.to as Date);
                return (
                  <Button
                    key={preset.label}
                    type="button"
                    variant="ghost"
                    size="sm"
                    className={cn(
                      "justify-start whitespace-nowrap text-sm font-normal",
                      isActive && "bg-slate-100 font-medium text-slate-900"
                    )}
                    onClick={() => handleSelect(preset.range())}
                  >
                    {preset.label}
                  </Button>
                );
              })}
            </div>
            <Calendar
              initialFocus
              mode="range"
              locale={idLocale}
              defaultMonth={value?.from}
              selected={value}
              onSelect={handleSelect}
              numberOfMonths={2}
              disabled={{ after: new Date() }}
            />
          </div>
        </PopoverContent>
      </Popover>
      {value?.from && (
        <button
          type="button"
          onClick={() => onChange(undefined)}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          aria-label="Hapus tanggal"
        >
          <X className="h-3.5 w-3.5" aria-hidden />
        </button>
      )}
    </div>
  );
}
