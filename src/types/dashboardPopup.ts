export interface DashboardPopupItem {
  id: number;
  image: string;
  image_url: string | null;
  link_url: string | null;
  sort_order: number;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface DashboardPopupListResponse {
  success: boolean;
  message?: string;
  data: DashboardPopupItem[];
}

export interface DashboardPopupMutateResponse {
  success: boolean;
  message?: string;
  data?: DashboardPopupItem;
}
