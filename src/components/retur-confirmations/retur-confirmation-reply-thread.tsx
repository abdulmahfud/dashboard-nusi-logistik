"use client";

import { useState } from "react";
import { AxiosError } from "axios";
import { toast } from "sonner";
import { Loader2, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { replyReturConfirmation } from "@/lib/apiClient";
import { getAxiosErrorMessage } from "@/lib/apiError";
import { formatReturConfirmationDateTime } from "@/lib/returConfirmationUi";
import { cn } from "@/lib/utils";
import type { ReturConfirmation } from "@/types/returConfirmation";

/** Status final (lihat ReturConfirmationStatus::final() di BE) - pemilik tiket tidak bisa membalas lagi setelahnya. */
const FINAL_STATUSES = new Set(["dikonfirmasi_retur", "dikonfirmasi_lanjut", "retur_paksa"]);

type Props = {
  confirmation: ReturConfirmation;
  /** true kalau viewer ini staff (retur-confirmations.manage) - staff selalu boleh membalas. */
  isStaff: boolean;
  onUpdated: (updated: ReturConfirmation) => void;
};

/** Thread balasan gaya chat, mirip ClaimReplyThread tapi tanpa lampiran. */
export function ReturConfirmationReplyThread({ confirmation, isStaff, onUpdated }: Props) {
  const canReply = isStaff || !FINAL_STATUSES.has(String(confirmation.status));

  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const handleSend = async () => {
    const text = message.trim();
    if (!text) {
      toast.error("Tulis pesan terlebih dahulu.");
      return;
    }
    setSending(true);
    try {
      const res = await replyReturConfirmation(confirmation.id, text);
      toast.success("Balasan terkirim.");
      setMessage("");
      if (res.data) onUpdated(res.data);
    } catch (err) {
      toast.error(
        err instanceof AxiosError
          ? getAxiosErrorMessage(err, "Gagal mengirim balasan.")
          : "Gagal mengirim balasan."
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      {confirmation.replies.length === 0 ? (
        <p className="text-muted-foreground py-8 text-center text-sm">
          Belum ada balasan di percakapan ini.
        </p>
      ) : (
        <ul
          className="flex max-h-[min(520px,60vh)] flex-col gap-4 overflow-y-auto pr-1"
          aria-label="Thread percakapan konfirmasi retur"
        >
          {confirmation.replies.map((r) => {
            const staff = Boolean(r.author?.is_staff);
            return (
              <li key={r.id} className={cn("flex", staff ? "justify-end" : "justify-start")}>
                <div
                  className={cn(
                    "max-w-[min(100%,32rem)] rounded-2xl px-4 py-3 text-sm shadow-sm",
                    staff
                      ? "bg-blue-600 text-white"
                      : "border border-slate-200 bg-white text-slate-900"
                  )}
                >
                  <div
                    className={cn(
                      "mb-1 flex flex-wrap items-center gap-2 text-xs",
                      staff ? "text-blue-100" : "text-muted-foreground"
                    )}
                  >
                    <span className="font-semibold">
                      {staff
                        ? r.author?.name
                          ? `Tim BhisaKirim · ${r.author.name}`
                          : "Tim BhisaKirim"
                        : (r.author?.name ?? "Pengguna")}
                    </span>
                    <time dateTime={r.created_at}>
                      {formatReturConfirmationDateTime(r.created_at)}
                    </time>
                  </div>
                  <p className="whitespace-pre-wrap break-words">{r.message}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {canReply ? (
        <div className="space-y-3 border-t border-slate-100 pt-4">
          <Textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Tulis balasan…"
            rows={4}
            className="resize-y"
            disabled={sending}
          />
          <Button
            type="button"
            onClick={() => void handleSend()}
            disabled={sending}
            className="gap-2 bg-blue-600 text-white hover:bg-blue-700"
          >
            {sending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Mengirim…
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                Kirim Balasan
              </>
            )}
          </Button>
        </div>
      ) : (
        <p className="text-muted-foreground border-t border-slate-100 pt-4 text-sm">
          Tiket sudah tidak lagi menunggu keputusan. Tidak dapat menambah balasan baru.
        </p>
      )}
    </div>
  );
}
