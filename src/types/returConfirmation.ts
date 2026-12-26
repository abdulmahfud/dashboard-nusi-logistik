export type ReturConfirmationStatus =
  | "menunggu_konfirmasi"
  | "dikonfirmasi_retur"
  | "dikonfirmasi_lanjut"
  | "retur_paksa";

export type ReturConfirmationTriggerType = "gagal_kirim" | "berat_tidak_sesuai";

export interface ReturConfirmationUserRef {
  id: number;
  name?: string;
  email?: string;
}

export interface ReturConfirmationPersonRef {
  id: number;
  name?: string;
}

export interface ReturConfirmationReplyAuthorRef {
  id: number;
  name?: string;
  is_staff?: boolean;
}

export interface ReturConfirmationReply {
  id: number;
  message: string;
  author?: ReturConfirmationReplyAuthorRef | null;
  created_at: string;
}

export interface ReturConfirmation {
  id: number;
  order_id: number;
  reference_no: string;
  vendor: string;
  trigger_type: ReturConfirmationTriggerType | string;
  status: ReturConfirmationStatus | string;
  status_label?: string;
  notes?: string | null;
  decision_deadline_at: string;
  decided_at?: string | null;
  user?: ReturConfirmationUserRef | null;
  decider?: ReturConfirmationPersonRef | null;
  creator?: ReturConfirmationPersonRef | null;
  created_at: string;
  updated_at?: string;
  replies: ReturConfirmationReply[];
}

export interface ReturConfirmationsPaginator {
  data: ReturConfirmation[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface ReturConfirmationsListResponse {
  success?: boolean;
  data?: ReturConfirmationsPaginator;
  message?: string;
}

export interface ReturConfirmationDetailResponse {
  success?: boolean;
  data?: ReturConfirmation;
  message?: string;
}
