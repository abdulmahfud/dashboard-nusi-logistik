export type BannerPlacement = "dashboard" | "android";

export interface BannerItem {
  id: number;
  image: string;
  image_url: string | null;
  link_url: string | null;
  sort_order: number;
  placement: BannerPlacement;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface BannerListResponse {
  success: boolean;
  message?: string;
  data: BannerItem[];
}

export interface BannerMutateResponse {
  success: boolean;
  message?: string;
  data?: BannerItem;
}
