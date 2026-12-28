import axios, { AxiosInstance, AxiosError } from "axios";
import axiosRetry from "axios-retry";
import { getCookie, deleteCookie } from "cookies-next";
import type {
  ShipperListResponse,
  ReceiverListResponse,
  ProvinceListResponse,
  RegencyListResponse,
  DistrictListResponse,
} from "@/types/dataRegulerForm";
import type {
  ReceiverListResponse as ReceiverDataListResponse,
  ReceiverResponse,
  ReceiverCreateRequest,
  ReceiverUpdateRequest,
} from "@/types/dataPenerima";
import type {
  ShipperListResponse as ShipperDataListResponse,
  ShipperResponse,
  ShipperCreateRequest,
  ShipperUpdateRequest,
} from "@/types/dataPengirim";
import type {
  Order,
  OrderListResponse,
  OrderStatusFilter,
  AdjustShipmentBody,
  AdjustShipmentResponse,
} from "@/types/laporanPengiriman";
import type {
  PaymentAllQuery,
  PaymentAllResponse,
  PaymentHistoryQuery,
  PaymentHistoryResponse,
} from "@/types/payment";
import type {
  OrderRequest,
  OrderResponse,
  ExpeditionVendor,
} from "@/types/order";
import type { AddressSearchResponse } from "@/types/addressSearch";
import type {
  CreateExportPayload,
  ExportListQuery,
  ExportListResponse,
  ExportRequestItem,
} from "@/types/exportRequest";
import type {
  GetUsersQueryParams,
  UserListResponse,
  UserDetailResponse,
  UserCreateRequest,
  UserCreateResponse,
  UserUpdateRequest,
  UserUpdateResponse,
  UserDeleteResponse,
} from "@/types/users";
import type {
  RoleListResponse,
  RoleDetailResponse,
  RoleCreateRequest,
  RoleCreateResponse,
  RoleUpdateRequest,
  RoleUpdateResponse,
  RoleDeleteResponse,
  PermissionListResponse,
  SimpleRoleListResponse,
} from "@/types/roles";
import type {
  BankAccountListResponse,
  BankAccountCreateRequest,
  BankAccountCreateResponse,
  BankAccountUpdateRequest,
  BankAccount,
  BankAccountsAllQuery,
  BankAccountAllListResponse,
  BankAccountLaravelPaginator,
} from "@/types/bankAccount";
import type { StandardizedTrackingResponse } from "@/types/tracking";
import type {
  ExpeditionDiscount,
  AvailableDiscountsResponse,
} from "@/types/discount";
import type {
  WalletBalanceResponse,
  WalletMyTransactionsQuery,
  WalletSummaryResponse,
  WalletTopupResponse,
  WalletTransactionsResponse,
  WalletTransactionItem,
  WalletAllTransactionsResponse,
  WalletAllTransactionsQuery,
  LaravelPaginator,
  LaravelPaginatorMeta,
  WalletWithdrawRequest,
  WalletWithdrawResponse,
  WithdrawListResponse,
  WithdrawRecord,
  WalletUsersQuery,
  WalletUsersResponse,
  WalletUsersSummaryResponse,
  WalletAdjustBody,
  WalletAdjustResponse,
} from "@/types/wallet";
import type {
  ExpeditionVendorSettingsListResponse,
  ExpeditionVendorSettingPatchBody,
  ExpeditionVendorSettingPatchResponse,
} from "@/types/expeditionVendorSettings";
import type {
  PaymentGatewaySettingsListResponse,
  PaymentGatewaySettingPatchBody,
  PaymentGatewaySettingPatchResponse,
} from "@/types/paymentGatewaySettings";
import type {
  ExpeditionGroupListResponse,
  ExpeditionGroupDetailResponse,
  ExpeditionGroupPayload,
  UpdateExpeditionGroupPayload,
} from "@/types/expeditionGroup";
import type { SupportTicketPatchBody } from "@/types/supportTicket";
import type { PackageClaimUpdateBody } from "@/types/packageClaim";
import type { ReturConfirmationsListResponse, ReturConfirmationDetailResponse } from "@/types/returConfirmation";
import type {
  NotificationDetailResponse,
  NotificationsListResponse,
  UnreadNotificationCountResponse,
} from "@/types/notification";
import type {
  PostCategoryListResponse,
  PostCategoryAllResponse,
  PostCategoryDetailResponse,
  BlogPostListResponse,
  BlogPostDetailResponse,
  HomePostsResponse,
} from "@/types/post";
import type {
  KerjaSamaAccountListResponse,
  KerjaSamaAccountDetailResponse,
  CreateKerjaSamaAccountPayload,
  UpdateKerjaSamaAccountPayload,
  UpdateCreditLimitPayload,
  ToggleActivePayload,
  ToggleActiveResponse,
  KerjaSamaLedgerResponse,
  RecordPaymentPayload,
  RecordPaymentResponse,
  KerjaSamaInvoiceListResponse,
  KerjaSamaInvoiceDetailResponse,
  GenerateInvoicePayload,
  GenerateInvoiceResponse,
  KerjaSamaAccount,
  KerjaSamaInvoice,
} from "@/types/kerjaSama";
import type { ShippingActivityReportResponse } from "@/types/laporanAktivitasPengiriman";
import type {
  DashboardPopupItem,
  DashboardPopupListResponse,
  DashboardPopupMutateResponse,
  DashboardPopupPlacement,
} from "@/types/dashboardPopup";
import type {
  BannerItem,
  BannerListResponse,
  BannerMutateResponse,
  BannerPlacement,
} from "@/types/banner";
import type {
  ProductListResponse,
  ProductDetailResponse,
  CreateProductPayload,
  UpdateProductPayload,
  ToggleProductActiveResponse,
} from "@/types/product";
import type {
  FlatShippingRateListResponse,
  FlatShippingRateDetailResponse,
  FlatShippingRatePayload,
  UpdateFlatShippingRatePayload,
  ToggleFlatShippingRateStatusResponse,
} from "@/types/flatShippingRate";
import { isDashboardGatewayReturnPath } from "@/lib/dashboard-gateway-return-paths";
import { clearPendingVerificationEmail } from "@/lib/pending-verification-email";

// Ambil URL dari .env
const API_URL = process.env.NEXT_PUBLIC_API_URL;

const API_TIMEOUT = 30000;
const SHIPMENT_COST_TIMEOUT = 60000; // 60 seconds for shipping cost APIs (longer processing time)

// Buat instance axios
const apiClient: AxiosInstance = axios.create({
  baseURL: API_URL,
  timeout: API_TIMEOUT,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

const isDev = process.env.NODE_ENV === "development";

// Tambahkan fungsi logout terpusat
export function logout() {
  if (typeof window !== "undefined") {
    clearPendingVerificationEmail();
    void import("@/lib/admin-me")
      .then((m) => m.clearAdminMeCache())
      .catch(() => {});
  }

  // Hapus cookie token (pastikan domain cocok!)
  deleteCookie("token", {
    path: "/",
    ...(isDev ? {} : { domain: ".bhisakirim.com" }),
  });

  // Arahkan ke login
  if (typeof window !== "undefined") {
    const currentPath = window.location.pathname;
    window.location.href = `/login?callbackUrl=${encodeURIComponent(currentPath)}`;
  }
}

// ✅ Retry otomatis jika error jaringan atau 5xx
axiosRetry(apiClient, {
  retries: 3,
  retryDelay: axiosRetry.exponentialDelay,
  retryCondition: (error: AxiosError): boolean => {
    const status = error.response?.status;
    return (
      axiosRetry.isNetworkOrIdempotentRequestError(error) ||
      status === 429 ||
      (typeof status === "number" && status >= 500)
    );
  },
});

// ✅ Inject Authorization header dari cookie
apiClient.interceptors.request.use(
  (config) => {
    if (config.data instanceof FormData && config.headers) {
      // Default instance pakai application/json; untuk multipart wajib biarkan
      // browser set Content-Type + boundary agar file ter-parse di Laravel.
      if (typeof config.headers.delete === "function") {
        config.headers.delete("Content-Type");
      } else {
        delete (config.headers as Record<string, unknown>)["Content-Type"];
      }
    }
    const token = getCookie("token");
    if (token && config.headers) {
      config.headers["Authorization"] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ✅ Tangani error 401 + hindari infinite redirect
let isRedirecting = false;

apiClient.interceptors.response.use(
  (res) => res,
  (error: AxiosError) => {
    const path =
      typeof window !== "undefined" ? window.location.pathname : "";
    if (
      error.response?.status === 401 &&
      typeof window !== "undefined" &&
      !path.includes("/login") &&
      !isDashboardGatewayReturnPath(path) &&
      !isRedirecting
    ) {
      isRedirecting = true;
      logout();
    }

    return Promise.reject(error);
  }
);

// ✅ Get shippers
export const getShippers = async (): Promise<ShipperListResponse> => {
  const res = await apiClient.get("/admin/shipper");
  return res.data;
};

// ✅ Get receivers
export const getReceivers = async (): Promise<ReceiverListResponse> => {
  const res = await apiClient.get("/admin/receiver");
  return res.data;
};

// ✅ Get provinces
export const getProvinces = async (): Promise<ProvinceListResponse> => {
  const res = await apiClient.get("/public/provinces");
  return res.data;
};

// ✅ Get regencies by province
export const getRegencies = async (
  provinceId: number
): Promise<RegencyListResponse> => {
  const res = await apiClient.get(`/public/provinces/${provinceId}/regencies`);
  return res.data;
};

// ✅ Get districts by regency
export const getDistricts = async (
  regencyId: number
): Promise<DistrictListResponse> => {
  const res = await apiClient.get(`/public/regencies/${regencyId}/districts`);
  return res.data;
};

// ✅ Get JNT Express shipment cost
export const getJntExpressShipmentCost = async ({
  origin_province,
  origin_regencie,
  origin_district,
  destination_province,
  destination_regencie,
  destination_district,
  weight,
  is_cod,
  serviceType,
}: {
  origin_province: string;
  origin_regencie: string;
  origin_district: string;
  destination_province: string;
  destination_regencie: string;
  destination_district: string;
  weight: string | number;
  /** Lihat docs/be-fe/filter-ekspedisi-cod-cek-ongkir.md §2 — opsional, kirim `true` untuk cek ongkir kiriman COD. */
  is_cod?: boolean;
  /** `"COD_ONGKIR"` — lihat docs/be-fe/cod-ongkir.md. Wajib diteruskan apa adanya ke BE, jangan hilang di sini. */
  serviceType?: string;
}) => {
  // Weight sudah dalam kilogram (dikonversi dari gram di frontend)
  const requestPayload = {
    origin_province,
    origin_regencie,
    origin_district,
    destination_province,
    destination_regencie,
    destination_district,
    weight: weight.toString(),
    ...(is_cod ? { is_cod: true } : {}),
    ...(serviceType ? { serviceType } : {}),
  };

  const res = await apiClient.post(
    "/admin/expedition/jntexpress/shipment_cost",
    requestPayload,
    {
      timeout: SHIPMENT_COST_TIMEOUT,
    }
  );
  return res.data;
};

// ✅ Get Paxel shipment cost
export const getPaxelShipmentCost = async ({
  origin_province,
  origin_regencie,
  origin_district,
  destination_province,
  destination_regencie,
  destination_district,
  weight,
  is_cod,
  length,
  width,
  height,
  serviceType,
}: {
  origin_province: string;
  origin_regencie: string;
  origin_district: string;
  destination_province: string;
  destination_regencie: string;
  destination_district: string;
  weight: string | number;
  /** Lihat docs/be-fe/filter-ekspedisi-cod-cek-ongkir.md §2 — opsional, kirim `true` untuk cek ongkir kiriman COD. */
  is_cod?: boolean;
  /** Paxel menghitung harga berdasarkan dimensi paket (cm), bukan berat - lihat docs/be-fe/dimensi-paket-cek-ongkir-multi-vendor.md */
  length?: number;
  width?: number;
  height?: number;
  /** `"COD_ONGKIR"` — lihat docs/be-fe/cod-ongkir.md. Wajib diteruskan apa adanya ke BE, jangan hilang di sini. */
  serviceType?: string;
}) => {
  const requestPayload = {
    origin_province,
    origin_regencie,
    origin_district,
    destination_province,
    destination_regencie,
    destination_district,
    weight: weight.toString(),
    ...(is_cod ? { is_cod: true } : {}),
    ...(length ? { length } : {}),
    ...(width ? { width } : {}),
    ...(height ? { height } : {}),
    ...(serviceType ? { serviceType } : {}),
  };

  const res = await apiClient.post(
    "/admin/expedition/paxel/shipment_cost",
    requestPayload,
    {
      timeout: SHIPMENT_COST_TIMEOUT,
    }
  );
  return res.data;
};

// ✅ Get Lion Parcel shipment cost
export const getLionShipmentCost = async ({
  origin_province,
  origin_regencie,
  origin_district,
  destination_province,
  destination_regencie,
  destination_district,
  weight,
  is_cod,
  length,
  width,
  height,
  serviceType,
}: {
  origin_province: string;
  origin_regencie: string;
  origin_district: string;
  destination_province: string;
  destination_regencie: string;
  destination_district: string;
  weight: string | number;
  /** Lihat docs/be-fe/filter-ekspedisi-cod-cek-ongkir.md §2 — opsional, kirim `true` untuk cek ongkir kiriman COD. */
  is_cod?: boolean;
  /** Lion menghitung berat volumetrik dari dimensi (cm) - tanpa ini harga bisa jauh di bawah tarif asli untuk paket besar tapi ringan. */
  length?: number;
  width?: number;
  height?: number;
  /** `"COD_ONGKIR"` — lihat docs/be-fe/cod-ongkir.md. Wajib diteruskan apa adanya ke BE, jangan hilang di sini. */
  serviceType?: string;
}) => {
  // Weight sudah dalam kilogram (dikonversi dari gram di frontend)
  const requestPayload = {
    origin_province,
    origin_regencie,
    origin_district,
    destination_province,
    destination_regencie,
    destination_district,
    weight: weight.toString(),
    ...(is_cod ? { is_cod: true } : {}),
    ...(length ? { length } : {}),
    ...(width ? { width } : {}),
    ...(height ? { height } : {}),
    ...(serviceType ? { serviceType } : {}),
  };

  const res = await apiClient.post(
    "/admin/expedition/lion/shipment_cost",
    requestPayload,
    {
      timeout: SHIPMENT_COST_TIMEOUT,
    }
  );
  return res.data;
};

// ✅ Get SAP shipment cost
export const getSapShipmentCost = async ({
  origin_province,
  origin_regencie,
  origin_district,
  destination_province,
  destination_regencie,
  destination_district,
  weight,
  is_cod,
  length,
  width,
  height,
  serviceType,
}: {
  origin_province: string;
  origin_regencie: string;
  origin_district: string;
  destination_province: string;
  destination_regencie: string;
  destination_district: string;
  weight: string | number;
  /** Lihat docs/be-fe/filter-ekspedisi-cod-cek-ongkir.md §2 — opsional, kirim `true` untuk cek ongkir kiriman COD. */
  is_cod?: boolean;
  /** SAP menghitung berat volumetrik dari dimensi (cm) kalau diisi - default BE "1x1x1" (volumetrik diabaikan) kalau tidak dikirim. */
  length?: number;
  width?: number;
  height?: number;
  /** `"COD_ONGKIR"` — lihat docs/be-fe/cod-ongkir.md. Wajib diteruskan apa adanya ke BE, jangan hilang di sini. */
  serviceType?: string;
}) => {
  // Weight sudah dalam kilogram (dikonversi dari gram di frontend)
  // Pastikan format string (hilangkan trailing zero jika ada, misalnya "2.0" -> "2")
  const weightValue = typeof weight === "string"
    ? weight
    : weight.toString();

  // Hapus trailing zero dan titik desimal jika tidak perlu (misalnya "2.0" -> "2", "1.5" -> "1.5")
  const cleanWeight = weightValue.includes(".")
    ? weightValue.replace(/\.?0+$/, "")
    : weightValue;

  const requestPayload = {
    origin_province,
    origin_regencie,
    origin_district,
    destination_province,
    destination_regencie,
    destination_district,
    weight: cleanWeight,
    ...(is_cod ? { is_cod: true } : {}),
    ...(length && width && height
      ? { volumetric: `${length}x${width}x${height}` }
      : {}),
    ...(serviceType ? { serviceType } : {}),
  };

  const res = await apiClient.post(
    "/admin/expedition/sap/shipment_cost",
    requestPayload,
    {
      timeout: SHIPMENT_COST_TIMEOUT,
    }
  );
  return res.data;
};

// ✅ Get Pos Indonesia shipment cost
export const getPosIndonesiaShipmentCost = async ({
  origin_province,
  origin_regencie,
  origin_district,
  destination_province,
  destination_regencie,
  destination_district,
  weight,
  is_cod,
  length,
  width,
  height,
  serviceType,
}: {
  origin_province: string;
  origin_regencie: string;
  origin_district: string;
  destination_province: string;
  destination_regencie: string;
  destination_district: string;
  weight: string | number;
  /** Lihat docs/be-fe/filter-ekspedisi-cod-cek-ongkir.md §2 — opsional, kirim `true` untuk cek ongkir kiriman COD. */
  is_cod?: boolean;
  /** POS Indonesia default dimensi 1x1x1cm kalau tidak dikirim - kirim dimensi asli biar lebih akurat. */
  length?: number;
  width?: number;
  height?: number;
  /** `"COD_ONGKIR"` — lihat docs/be-fe/cod-ongkir.md. Wajib diteruskan apa adanya ke BE, jangan hilang di sini. */
  serviceType?: string;
}) => {
  // Weight sudah dalam kilogram (dikonversi dari gram di frontend)
  const requestPayload = {
    origin_province,
    origin_regencie,
    origin_district,
    destination_province,
    destination_regencie,
    destination_district,
    weight: weight.toString(),
    ...(is_cod ? { is_cod: true } : {}),
    ...(length ? { length } : {}),
    ...(width ? { width } : {}),
    ...(height ? { height } : {}),
    ...(serviceType ? { serviceType } : {}),
  };

  const res = await apiClient.post(
    "/admin/expedition/posindonesia/shipment_cost",
    requestPayload,
    {
      timeout: SHIPMENT_COST_TIMEOUT,
    }
  );
  return res.data;
};

// ✅ Get JNE shipment cost
export const getJneShipmentCost = async ({
  origin_province,
  origin_regencie,
  origin_district,
  destination_province,
  destination_regencie,
  destination_district,
  weight,
  is_cod,
  serviceType,
}: {
  origin_province: string;
  origin_regencie: string;
  origin_district: string;
  destination_province: string;
  destination_regencie: string;
  destination_district: string;
  weight: string | number;
  /** Lihat docs/be-fe/filter-ekspedisi-cod-cek-ongkir.md §2 — opsional, kirim `true` untuk cek ongkir kiriman COD. */
  is_cod?: boolean;
  /** `"COD_ONGKIR"` — lihat docs/be-fe/cod-ongkir.md. Wajib diteruskan apa adanya ke BE, jangan hilang di sini. */
  serviceType?: string;
}) => {
  // Weight sudah dalam kilogram (dikonversi dari gram di frontend)
  const requestPayload = {
    origin_province,
    origin_regencie,
    origin_district,
    destination_province,
    destination_regencie,
    destination_district,
    weight: weight.toString(),
    ...(is_cod ? { is_cod: true } : {}),
    ...(serviceType ? { serviceType } : {}),
  };

  const res = await apiClient.post(
    "/admin/expedition/jne/shipment_cost",
    requestPayload,
    {
      timeout: SHIPMENT_COST_TIMEOUT,
    }
  );
  return res.data;
};

// ✅ Get ID Express shipment cost
export const getIdexpressShipmentCost = async ({
  origin_province,
  origin_regencie,
  origin_district,
  destination_province,
  destination_regencie,
  destination_district,
  weight,
  is_cod,
  serviceType,
}: {
  origin_province: string;
  origin_regencie: string;
  origin_district: string;
  destination_province: string;
  destination_regencie: string;
  destination_district: string;
  weight: string | number;
  /** Lihat docs/be-fe/filter-ekspedisi-cod-cek-ongkir.md §2 — opsional, kirim `true` untuk cek ongkir kiriman COD. */
  is_cod?: boolean;
  /** `"COD_ONGKIR"` — lihat docs/be-fe/cod-ongkir.md. Wajib diteruskan apa adanya ke BE, jangan hilang di sini. */
  serviceType?: string;
}) => {
  // Weight sudah dalam kilogram (dikonversi dari gram di frontend)
  const requestPayload = {
    origin_province,
    origin_regencie,
    origin_district,
    destination_province,
    destination_regencie,
    destination_district,
    weight: weight.toString(),
    ...(is_cod ? { is_cod: true } : {}),
    ...(serviceType ? { serviceType } : {}),
  };

  const res = await apiClient.post(
    "/admin/expedition/idexpress/shipment_cost",
    requestPayload,
    {
      timeout: SHIPMENT_COST_TIMEOUT,
    }
  );
  return res.data;
};

// ✅ Get Anteraja shipment cost
export const getAnterajaShipmentCost = async ({
  origin_province,
  origin_regencie,
  origin_district,
  destination_province,
  destination_regencie,
  destination_district,
  weight,
  is_cod,
  serviceType,
}: {
  origin_province: string;
  origin_regencie: string;
  origin_district: string;
  destination_province: string;
  destination_regencie: string;
  destination_district: string;
  weight: string | number;
  /** Lihat docs/be-fe/filter-ekspedisi-cod-cek-ongkir.md §2 — opsional, kirim `true` untuk cek ongkir kiriman COD. */
  is_cod?: boolean;
  /** `"COD_ONGKIR"` — lihat docs/be-fe/cod-ongkir.md. Wajib diteruskan apa adanya ke BE, jangan hilang di sini. */
  serviceType?: string;
}) => {
  // Weight sudah dalam kilogram (dikonversi dari gram di frontend)
  const requestPayload = {
    origin_province,
    origin_regencie,
    origin_district,
    destination_province,
    destination_regencie,
    destination_district,
    weight: weight.toString(),
    ...(is_cod ? { is_cod: true } : {}),
    ...(serviceType ? { serviceType } : {}),
  };

  const res = await apiClient.post(
    "/admin/expedition/anteraja/shipment_cost",
    requestPayload,
    {
      timeout: SHIPMENT_COST_TIMEOUT,
    }
  );
  return res.data;
};

// ✅ Get Ninja shipment cost
export const getNinjaShipmentCost = async ({
  origin_province,
  origin_regencie,
  origin_district,
  destination_province,
  destination_regencie,
  destination_district,
  weight,
  is_cod,
  serviceType,
}: {
  origin_province: string;
  origin_regencie: string;
  origin_district: string;
  destination_province: string;
  destination_regencie: string;
  destination_district: string;
  weight: string | number;
  /** Lihat docs/be-fe/filter-ekspedisi-cod-cek-ongkir.md §2 — opsional, kirim `true` untuk cek ongkir kiriman COD. */
  is_cod?: boolean;
  /** `"COD_ONGKIR"` — lihat docs/be-fe/cod-ongkir.md. Wajib diteruskan apa adanya ke BE, jangan hilang di sini. */
  serviceType?: string;
}) => {
  // Weight sudah dalam kilogram (dikonversi dari gram di frontend)
  const requestPayload = {
    origin_province,
    origin_regencie,
    origin_district,
    destination_province,
    destination_regencie,
    destination_district,
    weight: weight.toString(),
    ...(is_cod ? { is_cod: true } : {}),
    ...(serviceType ? { serviceType } : {}),
  };

  const res = await apiClient.post(
    "/admin/expedition/ninja/shipment_cost",
    requestPayload,
    {
      timeout: SHIPMENT_COST_TIMEOUT,
    }
  );
  return res.data;
};

// ✅ Get J&T Cargo shipment cost
export const getJntCargoShipmentCost = async ({
  origin_province,
  origin_regencie,
  origin_district,
  destination_province,
  destination_regencie,
  destination_district,
  weight,
  is_cod,
  serviceType,
}: {
  origin_province: string;
  origin_regencie: string;
  origin_district: string;
  destination_province: string;
  destination_regencie: string;
  destination_district: string;
  weight: string | number;
  /** Lihat docs/be-fe/filter-ekspedisi-cod-cek-ongkir.md §2 — opsional, kirim `true` untuk cek ongkir kiriman COD. */
  is_cod?: boolean;
  /** `"COD_ONGKIR"` — lihat docs/be-fe/cod-ongkir.md. Wajib diteruskan apa adanya ke BE, jangan hilang di sini. */
  serviceType?: string;
}) => {
  // Weight sudah dalam kilogram (dikonversi dari gram di frontend)
  const requestPayload = {
    origin_province,
    origin_regencie,
    origin_district,
    destination_province,
    destination_regencie,
    destination_district,
    weight: weight.toString(),
    ...(is_cod ? { is_cod: true } : {}),
    ...(serviceType ? { serviceType } : {}),
  };

  const res = await apiClient.post(
    "/admin/expedition/jntcargo/shipment_cost",
    requestPayload,
    {
      timeout: SHIPMENT_COST_TIMEOUT,
    }
  );
  return res.data;
};

// ✅ Receiver CRUD operations
export const getReceiversData = async (
  search?: string,
  page?: number,
  perPage?: number
): Promise<ReceiverDataListResponse> => {
  const params: { search?: string; page?: number; per_page?: number } = {};
  if (search) params.search = search;
  if (page) params.page = page;
  if (perPage) params.per_page = perPage;

  const res = await apiClient.get("/admin/receiver", { params });
  return res.data;
};

export const createReceiver = async (
  data: ReceiverCreateRequest
): Promise<ReceiverResponse> => {
  const res = await apiClient.post("/admin/receiver", data);
  return res.data;
};

export const updateReceiver = async (
  id: number,
  data: ReceiverUpdateRequest
): Promise<ReceiverResponse> => {
  const res = await apiClient.put(`/admin/receiver/${id}`, data);
  return res.data;
};

export const deleteReceiver = async (id: number): Promise<ReceiverResponse> => {
  const res = await apiClient.delete(`/admin/receiver/${id}`);
  return res.data;
};

export const getReceiverById = async (
  id: number
): Promise<ReceiverResponse> => {
  const res = await apiClient.get(`/admin/receiver/${id}`);
  return res.data;
};

// ✅ Shipper CRUD operations
export const getShippersData = async (
  search?: string,
  page?: number,
  perPage?: number
): Promise<ShipperDataListResponse> => {
  const params: { search?: string; page?: number; per_page?: number } = {};
  if (search) params.search = search;
  if (page) params.page = page;
  if (perPage) params.per_page = perPage;

  const res = await apiClient.get("/admin/shipper", { params });
  return res.data;
};

export const createShipper = async (
  data: ShipperCreateRequest
): Promise<ShipperResponse> => {
  const res = await apiClient.post("/admin/shipper", data);
  return res.data;
};

export const updateShipper = async (
  id: number,
  data: ShipperUpdateRequest
): Promise<ShipperResponse> => {
  const res = await apiClient.put(`/admin/shipper/${id}`, data);
  return res.data;
};

export const deleteShipper = async (id: number): Promise<ShipperResponse> => {
  const res = await apiClient.delete(`/admin/shipper/${id}`);
  return res.data;
};

export const getShipperById = async (id: number): Promise<ShipperResponse> => {
  const res = await apiClient.get(`/admin/shipper/${id}`);
  return res.data;
};

// ✅ Orders/Laporan Pengiriman operations
/**
 * Ambil SEMUA order yang cocok (bukan cuma 15 terbaru - default per_page
 * backend) dengan mengikuti seluruh halaman paginasi. Dipakai oleh halaman
 * yang menghitung statistik/filter di sisi client atas dataset lengkap
 * (laporan-pengiriman, use-dashboard-orders) - tanpa ini, order lama di luar
 * 15 teratas hilang begitu saja dari tabel/pencarian meski ada di database.
 */
export const getOrders = async (
  startDate?: string,
  endDate?: string
): Promise<OrderListResponse> => {
  const baseParams: { start_date?: string; end_date?: string; per_page: number; page: number } =
    { per_page: 200, page: 1 };
  if (startDate) baseParams.start_date = startDate;
  if (endDate) baseParams.end_date = endDate;

  const first = await apiClient.get("/admin/list-orders", { params: baseParams });
  const allData: Order[] = first.data.data ?? [];
  const lastPage = first.data.meta?.last_page ?? 1;

  for (let page = 2; page <= lastPage; page++) {
    const res = await apiClient.get("/admin/list-orders", {
      params: { ...baseParams, page },
    });
    allData.push(...(res.data.data ?? []));
  }

  return { ...first.data, data: allData };
};

/**
 * GET /admin/list-orders dengan filter & pagination.
 * Tanpa `start_date`/`end_date` + dengan `status` = semua order berstatus itu, kapan pun dibuat.
 */
export const getOrdersPage = async (params: {
  status?: OrderStatusFilter;
  start_date?: string;
  end_date?: string;
  page?: number;
  per_page?: number;
  vendor?: string;
  search?: string;
  sort?: "asc" | "desc";
  /** "reguler" | "cod" | "cargo" — difilter di BE, lihat OrderController::index(). */
  service_type?: string;
  /**
   * Filter murni `cod_value` (independen dari `service_type`, yang juga
   * mengecualikan vendor cargo) — dipakai tab Reguler/COD di Pembayaran
   * Paket supaya order cargo non-COD tidak ikut hilang dari kedua tab.
   */
  cod?: boolean;
  /**
   * Filter `service_code === 'COD_ONGKIR'` secara eksplisit, independen dari
   * `cod` di atas — dipakai sub-tab "COD Ongkir" di Pembayaran Paket supaya
   * terpisah dari sub-tab "COD" biasa (yang keduanya sama-sama cod_value>0).
   */
  cod_ongkir?: boolean;
}): Promise<OrderListResponse> => {
  const { cod, cod_ongkir, ...rest } = params;
  const res = await apiClient.get("/admin/list-orders", {
    params: {
      ...rest,
      ...(cod !== undefined ? { cod: cod ? "1" : "0" } : {}),
      ...(cod_ongkir !== undefined ? { cod_ongkir: cod_ongkir ? "1" : "0" } : {}),
    },
  });
  return res.data;
};

/**
 * Commit batch order Corporate (status belum_proses) ke ekspedisi — motong
 * limit kredit lalu kirim ke vendor. Permission orders.create (sama dengan
 * buat order). Lihat docs/be-fe/review-sebelum-proses-corporate.md
 */
export const bulkProcessOrders = async (
  orderIds: number[]
): Promise<{
  success: boolean;
  message?: string;
  data: {
    results: Array<{
      order_id: number;
      status: "queued" | "insufficient_credit" | "not_eligible" | "not_found";
      message?: string;
    }>;
  };
}> => {
  const res = await apiClient.post("/admin/orders/bulk-process", {
    order_ids: orderIds,
  });
  return res.data;
};

/**
 * Hapus (soft delete) order yang masih menunggu_pembayaran/belum_proses &
 * belum punya AWB — tanpa panggilan ke vendor. Row tetap ada di DB, cuma
 * hilang dari semua listing/laporan/export normal.
 */
export const cancelPendingOrder = async (
  orderId: number
): Promise<{ success: boolean; message?: string }> => {
  const res = await apiClient.delete(
    `/admin/orders/${orderId}/cancel-pending`
  );
  return res.data;
};

/**
 * Edit field terbatas (penerima + catatan) pada order yang masih
 * menunggu_pembayaran/belum_proses & belum punya AWB. Sengaja TIDAK
 * mencakup berat/dimensi/nilai barang/COD — field itu menentukan
 * payment_amount yang sudah tersimpan, mengubahnya tanpa quote ulang akan
 * membuat nominal tagihan/potongan limit kredit jadi tidak sinkron.
 */
export const updateOrder = async (
  orderId: number,
  data: {
    receiver?: {
      name?: string;
      phone?: string;
      address?: string;
      province?: string;
      regency?: string;
      district?: string;
      postal_code?: string;
    };
    instruction?: string;
  }
): Promise<{
  success: boolean;
  message?: string;
  data?: Order;
}> => {
  const res = await apiClient.put(
    `/admin/orders/${orderId}/update-pending`,
    data
  );
  return res.data;
};

// ✅ Get order statistics from backend
export const getOrderStatistics = async (
  startDate?: string,
  endDate?: string
): Promise<{
  data: {
    date_range: { start_date: string; end_date: string };
    total_orders: number;
    package_types: {
      regular: number;
      cod: number;
      instant: number;
    };
    status_overview: {
      belum_proses: number;
      belum_di_expedisi: number;
      proses_pengiriman: number;
      kendala_pengiriman: number;
      sampai_tujuan: number;
      retur: number;
      retur_selesai: number;
      dibatalkan: number;
    };
    regular_package_stats: {
      total: number;
      belum_proses: number;
      // Status khusus akun personal non-COD yang belum bayar - gabungkan dengan
      // belum_proses untuk angka "belum dibayar" (lihat section-cards-reguler.tsx).
      menunggu_pembayaran: number;
      belum_di_expedisi: number;
      proses_pengiriman: number;
      kendala_pengiriman: number;
      sampai_tujuan: number;
      retur: number;
      retur_selesai: number;
      dibatalkan: number;
    };
    cod_package_stats: {
      total: number;
      belum_proses: number;
      belum_di_expedisi: number;
      proses_pengiriman: number;
      kendala_pengiriman: number;
      sampai_tujuan: number;
      retur: number;
      retur_selesai: number;
      dibatalkan: number;
    };
    trouble_stats: {
      no_update_4_to_7_days: number;
      no_update_8_to_30_days: number;
      no_update_over_30_days: number;
    };
  };
}> => {
  const params: { start_date?: string; end_date?: string } = {};
  if (startDate) params.start_date = startDate;
  if (endDate) params.end_date = endDate;

  const res = await apiClient.get("/admin/order-statistics", { params });
  return res.data;
};

// ✅ Get monthly summary
export const getMonthlySummary = async (
  year?: number,
  month?: number
): Promise<{
  data: {
    month: number;
    year: number;
    total_orders: number;
    total_revenue: number;
    period: string;
  };
}> => {
  const params: { year?: number; month?: number } = {};
  if (year) params.year = year;
  if (month) params.month = month;

  const res = await apiClient.get("/admin/monthly-summary", { params });
  return res.data;
};

// ✅ Order submission to expedition vendors
export const submitOrderToExpedition = async (
  vendor: ExpeditionVendor,
  orderData: OrderRequest
): Promise<OrderResponse> => {
  const res = await apiClient.post(
    `/admin/expedition/${vendor}/order`,
    orderData
  );
  return res.data;
};

// ✅ JNT Express order submission (specific method)
export const submitJntExpressOrder = async (
  orderData: OrderRequest
): Promise<OrderResponse> => {
  const res = await apiClient.post(
    "/admin/expedition/jntexpress/order",
    orderData
  );
  return res.data;
};

// ✅ Lion order submission (for future use)
export const submitLionOrder = async (
  orderData: OrderRequest
): Promise<OrderResponse> => {
  const res = await apiClient.post("/admin/expedition/lion/order", orderData);
  return res.data;
};

// ✅ SAP order submission (for future use)
export const submitSapOrder = async (
  orderData: OrderRequest
): Promise<OrderResponse> => {
  const res = await apiClient.post("/admin/expedition/sap/order", orderData);
  return res.data;
};

// ✅ Search address (provinces, regencies, districts, subdistricts, postal codes)
export const searchAddress = async (
  query: string
): Promise<AddressSearchResponse> => {
  const res = await apiClient.get(
    `/public/search-address?query=${encodeURIComponent(query)}`
  );
  return res.data;
};

// ✅ New search address API (returns results with full_address)
export const searchAddressNew = async (
  query: string
): Promise<{
  results: Array<{
    type: "postal_code" | "subdistrict";
    id: number;
    name: string | number;
    full_address: string;
    code?: number | null;
    province: string;
    regency: string;
    district: string;
    subdistrict: string;
    province_id: number;
    regency_id: number;
    district_id: number;
    subdistrict_id: number;
  }>;
  count: number;
}> => {
  const res = await apiClient.get(
    `/public/search-address?query=${encodeURIComponent(query)}`
  );
  return res.data;
};

// ✅ User registration
export const registerUser = async (data: {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
  whatsapp: string;
}) => {
  const res = await apiClient.post("/register", data);
  return res.data;
};

// ✅ Resend email verification
export const resendEmailVerification = async () => {
  const res = await apiClient.post("/email/resend");
  return res.data;
};

/**
 * POST /register/corporate — multipart: company_name, jenis_usaha, npwp,
 * nib, billing_address, pic_name, email, whatsapp, password,
 * password_confirmation, npwp_document, nib_document, pic_ktp_document.
 * Akun dibuat dengan account_type=corporate, corporate_approved_at=null
 * (pending) sampai admin approve - lihat approveCorporateRegistration().
 */
export const registerCorporate = async (formData: FormData): Promise<unknown> => {
  const res = await apiClient.post("/register/corporate", formData);
  return res.data;
};

/**
 * POST /auth/google — body: { credential } (ID token JWT dari
 * @react-oauth/google). Selalu login/bikin akun personal; bentuk respons
 * identik POST /login (success, user, permissions, token).
 */
export const loginWithGoogle = async (credential: string): Promise<unknown> => {
  const res = await apiClient.post("/auth/google", { credential });
  return res.data;
};

/**
 * POST /password/forgot — body: { email }. Selalu sukses (pesan generik)
 * baik email terdaftar atau tidak, supaya tidak bisa dipakai menebak email
 * terdaftar. Dipakai juga untuk "ganti password" saat sudah login, dengan
 * mengirim email akun sendiri.
 */
export const requestPasswordReset = async (email: string): Promise<unknown> => {
  const res = await apiClient.post("/password/forgot", { email });
  return res.data;
};

/**
 * POST /password/reset — body: { email, token, password, password_confirmation }.
 * Link dari email berlaku 10 menit (lihat PasswordResetController).
 */
export const resetPassword = async (data: {
  email: string;
  token: string;
  password: string;
  password_confirmation: string;
}): Promise<unknown> => {
  const res = await apiClient.post("/password/reset", data);
  return res.data;
};

// ✅ Cancel order functions for different vendors
export const cancelJntExpressOrder = async (data: {
  orderid: string;
  remark: string;
}) => {
  const res = await apiClient.post("/admin/expedition/jntexpress/cancel", data);
  return res.data;
};

export const cancelLionOrder = async (data: {
  orderid: string;
  remark: string;
}) => {
  const res = await apiClient.post("/admin/expedition/lion/cancel", data);
  return res.data;
};

export const cancelSapOrder = async (data: {
  orderid: string;
  remark: string;
}) => {
  const res = await apiClient.post("/admin/expedition/sap/cancel", data);
  return res.data;
};

// ✅ User management functions
export const getCurrentUser = async (): Promise<UserDetailResponse> => {
  try {
    const res = await apiClient.get("/admin/me");
    return res.data;
  } catch (error) {
    console.error("Failed to fetch current user:", error);
    throw error;
  }
};

export const getUsers = async (
  params: GetUsersQueryParams = {}
): Promise<UserListResponse> => {
  const q: Record<string, string | number> = {};
  if (params.search != null && params.search !== "") q.search = params.search;
  if (params.page != null) q.page = params.page;
  if (params.role != null && params.role !== "") q.role = params.role;
  if (params.role_name != null && params.role_name !== "")
    q.role_name = params.role_name;
  if (params.per_page != null) q.per_page = params.per_page;
  if (params.pending_corporate) q.pending_corporate = 1;
  if (params.account_type != null) q.account_type = params.account_type;
  if (params.status != null) q.status = params.status;

  const res = await apiClient.get("/admin/users", { params: q });
  return res.data;
};

/** POST /admin/users/:id/approve-corporate — permission users.update */
export const approveCorporateRegistration = async (
  userId: number
): Promise<unknown> => {
  const res = await apiClient.post(`/admin/users/${userId}/approve-corporate`);
  return res.data;
};

/** POST /admin/users/:id/reject-corporate — permission users.update */
export const rejectCorporateRegistration = async (
  userId: number,
  reason: string
): Promise<unknown> => {
  const res = await apiClient.post(`/admin/users/${userId}/reject-corporate`, {
    reason,
  });
  return res.data;
};

/** GET /admin/users/:id/corporate-documents/:type — permission users.update */
export const corporateDocumentUrl = (
  userId: number,
  type: "npwp" | "nib" | "pic_ktp"
): string => `/admin/users/${userId}/corporate-documents/${type}`;

/**
 * POST /admin/me/avatar — multipart, field `avatar` (image, max 2MB).
 * Self-service, ganti foto profil akun sendiri.
 */
export const uploadAvatar = async (file: File): Promise<unknown> => {
  const formData = new FormData();
  formData.append("avatar", file);
  const res = await apiClient.post("/admin/me/avatar", formData);
  return res.data;
};

/**
 * GET /admin/me/documents/:type — self-service, versi tanpa permission
 * users.update dari corporateDocumentUrl() di atas. Hanya utk dokumen
 * corporate (npwp/nib/pic_ktp) - KTP personal diambil dari BankAccount
 * lewat getBankAccountFile(), bukan dari sini (lihat
 * UserController::downloadOwnDocument()).
 */
export const ownDocumentUrl = (
  type: "npwp" | "nib" | "pic_ktp"
): string => `/admin/me/documents/${type}`;

export const getUserById = async (id: number): Promise<UserDetailResponse> => {
  const res = await apiClient.get(`/admin/users/${id}`);
  return res.data;
};

export const createUser = async (
  data: UserCreateRequest
): Promise<UserCreateResponse> => {
  const res = await apiClient.post("/admin/users", data);
  return res.data;
};

export const updateUser = async (
  id: number,
  data: UserUpdateRequest
): Promise<UserUpdateResponse> => {
  const res = await apiClient.put(`/admin/users/${id}`, data);
  return res.data;
};

export const deleteUser = async (id: number): Promise<UserDeleteResponse> => {
  const res = await apiClient.delete(`/admin/users/${id}`);
  return res.data;
};

export const getRoles = async (): Promise<RoleListResponse> => {
  const res = await apiClient.get("/admin/roles");
  return res.data;
};

// ✅ Role management functions
export const getRolesWithPagination = async (
  search?: string,
  page?: number,
  perPage?: number
): Promise<RoleListResponse> => {
  const params: { search?: string; page?: number; per_page?: number } = {};
  if (search) params.search = search;
  if (page) params.page = page;
  if (perPage) params.per_page = perPage;

  const res = await apiClient.get("/admin/roles", { params });
  return res.data;
};

export const getRoleById = async (id: number): Promise<RoleDetailResponse> => {
  const res = await apiClient.get(`/admin/roles/${id}`);
  return res.data;
};

export const createRole = async (
  data: RoleCreateRequest
): Promise<RoleCreateResponse> => {
  const res = await apiClient.post("/admin/roles", data);
  return res.data;
};

export const updateRole = async (
  id: number,
  data: RoleUpdateRequest
): Promise<RoleUpdateResponse> => {
  const res = await apiClient.put(`/admin/roles/${id}`, data);
  return res.data;
};

export const deleteRole = async (id: number): Promise<RoleDeleteResponse> => {
  const res = await apiClient.delete(`/admin/roles/${id}`);
  return res.data;
};

export const getAllRoles = async (): Promise<SimpleRoleListResponse> => {
  const res = await apiClient.get("/admin/roles/all");
  return res.data;
};

export const getPermissions = async (): Promise<PermissionListResponse> => {
  const res = await apiClient.get("/admin/permissions");
  return res.data;
};

export const getAllPermissions = async (): Promise<PermissionListResponse> => {
  const res = await apiClient.get("/admin/permissions/all");
  return res.data;
};

// ✅ Bank Account CRUD operations
export const getBankAccounts = async (): Promise<BankAccountListResponse> => {
  const res = await apiClient.get("/admin/bank-accounts");
  return res.data;
};

/** Semua rekening (semua user), paginasi & filter — GET /admin/bank-accounts/all (bank-accounts.view_all) */
export const getBankAccountsAll = async (
  params?: BankAccountsAllQuery
): Promise<BankAccountAllListResponse> => {
  const res = await apiClient.get<BankAccountAllListResponse>(
    "/admin/bank-accounts/all",
    { params }
  );
  return res.data;
};

export function normalizeBankAccountsAllPage(
  payload: BankAccountAllListResponse | undefined
): { rows: BankAccount[]; meta: BankAccountLaravelPaginator | null } {
  if (!payload?.data) return { rows: [], meta: null };
  const d = payload.data;
  if (Array.isArray(d)) {
    return { rows: d, meta: null };
  }
  if (
    typeof d === "object" &&
    "data" in d &&
    Array.isArray((d as BankAccountLaravelPaginator).data)
  ) {
    return { rows: (d as BankAccountLaravelPaginator).data, meta: d as BankAccountLaravelPaginator };
  }
  return { rows: [], meta: null };
}

export const createBankAccount = async (
  data: BankAccountCreateRequest
): Promise<BankAccountCreateResponse> => {
  const formData = new FormData();
  formData.append("bank_name", data.bank_name);
  formData.append("account_name", data.account_name);
  formData.append("account_number", data.account_number);
  formData.append("photo_rekening", data.photo_rekening);
  formData.append("photo_ktp", data.photo_ktp);
  formData.append("photo_selfie_ktp", data.photo_selfie_ktp);

  const res = await apiClient.post("/admin/bank-accounts", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return res.data;
};

/**
 * Edit rekening — selalu balik ke status `pending` (perlu diverifikasi ulang admin).
 * Foto opsional: hanya dikirim kalau user mengganti file baru.
 * Multipart lewat POST + `_method=PUT` (Laravel tidak mem-parse body multipart pada request PUT asli).
 */
export const updateBankAccount = async (
  id: number,
  data: BankAccountUpdateRequest
): Promise<BankAccountCreateResponse> => {
  const formData = new FormData();
  formData.append("bank_name", data.bank_name);
  formData.append("account_name", data.account_name);
  formData.append("account_number", data.account_number);
  if (data.photo_rekening) formData.append("photo_rekening", data.photo_rekening);
  if (data.photo_ktp) formData.append("photo_ktp", data.photo_ktp);
  if (data.photo_selfie_ktp) formData.append("photo_selfie_ktp", data.photo_selfie_ktp);
  formData.append("_method", "PUT");

  const res = await apiClient.post(`/admin/bank-accounts/${id}`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return res.data;
};

/**
 * Ajukan hapus rekening — BUKAN hapus langsung. Mengisi `deletion_requested_at`;
 * rekening baru benar-benar terhapus setelah admin approve-deletion.
 */
export const deleteBankAccount = async (
  id: number
): Promise<BankAccountCreateResponse> => {
  const res = await apiClient.delete(`/admin/bank-accounts/${id}`);
  return res.data;
};

/** Jadikan rekening ini sebagai rekening utama — harus berstatus approved dan tidak sedang mengajukan hapus. */
export const setDefaultBankAccount = async (
  id: number
): Promise<{ success: boolean; message: string; data?: BankAccount }> => {
  const res = await apiClient.patch(`/admin/bank-accounts/${id}/set-default`);
  return res.data;
};

export const getBankAccountById = async (
  id: number
): Promise<{
  success: boolean;
  data: BankAccount & {
    photo_rekening_url: string;
    photo_ktp_url: string;
    photo_selfie_ktp_url: string;
    user: {
      id: number;
      name: string;
      email: string;
      whatsapp: string | null;
      email_verified_at: string | null;
      balance: string;
      created_at: string;
      updated_at: string;
    };
  };
}> => {
  const res = await apiClient.get(`/admin/bank-accounts/${id}`);
  return res.data;
};

export const approveBankAccount = async (
  id: number
): Promise<{
  success: boolean;
  message: string;
}> => {
  const res = await apiClient.post(`/admin/bank-accounts/${id}/approve`);
  return res.data;
};

export const rejectBankAccount = async (
  id: number,
  reason: string
): Promise<{
  success: boolean;
  message: string;
}> => {
  const res = await apiClient.post(`/admin/bank-accounts/${id}/reject`, {
    reason,
  });
  return res.data;
};

/** Setujui permintaan hapus rekening — rekening BENAR-BENAR dihapus, tidak bisa dibatalkan (permission: bank-accounts.approve). */
export const approveBankAccountDeletion = async (
  id: number
): Promise<{
  success: boolean;
  message: string;
}> => {
  const res = await apiClient.patch(
    `/admin/bank-accounts/${id}/approve-deletion`
  );
  return res.data;
};

/** Tolak permintaan hapus rekening — rekening kembali normal (permission: bank-accounts.reject). */
export const rejectBankAccountDeletion = async (
  id: number
): Promise<{
  success: boolean;
  message: string;
  data?: BankAccount;
}> => {
  const res = await apiClient.patch(
    `/admin/bank-accounts/${id}/reject-deletion`
  );
  return res.data;
};

export const getBankAccountFile = async (
  id: number,
  type: "rekening" | "ktp" | "selfie_ktp"
): Promise<string> => {
  const res = await apiClient.get(`/admin/bank-accounts/${id}/file/${type}`, {
    responseType: "blob",
  });
  return URL.createObjectURL(res.data);
};

// ✅ Get label URL for JNT Express orders
export const getLabelUrl = async (
  awbNo: string
): Promise<{
  status: string;
  message: string;
  data?: {
    awb_no: string;
    label_url: string;
    billcode: string;
  };
}> => {
  const res = await apiClient.post("/admin/get-label-url", {
    awb_no: awbNo,
  });
  return res.data;
};

/**
 * Koreksi manual berat/dimensi order (fitur Adjust Pengiriman) -
 * POST /admin/orders/:id/adjust-shipment, permission: orders.adjust-shipment.
 * Retry otomatis dimatikan khusus utk panggilan ini, sama alasan dengan
 * adjustWalletBalance - mutasi data bernomor dengan audit log, bukan GET
 * yang aman di-retry berkali-kali.
 */
export const adjustOrderShipment = async (
  orderId: number | string,
  body: AdjustShipmentBody
): Promise<AdjustShipmentResponse> => {
  const res = await apiClient.post<AdjustShipmentResponse>(
    `/admin/orders/${orderId}/adjust-shipment`,
    body,
    { "axios-retry": { retries: 0 } }
  );
  return res.data;
};

// ✅ Download/View label PDF for any order (universal)
export const downloadOrderLabel = async (orderId: number): Promise<Blob> => {
  try {
    const res = await apiClient.get(`/admin/orders/${orderId}/label`, {
      responseType: "blob",
    });
    return res.data;
  } catch (error: unknown) {
    // Handle blob error response - try to parse error message from blob
    if (error instanceof AxiosError && error.response?.data instanceof Blob) {
      const text = await error.response.data.text();
      try {
        const errorData = JSON.parse(text);
        throw new Error(errorData.message || "Failed to download label");
      } catch {
        throw new Error("Failed to download label");
      }
    }
    throw error;
  }
};

// ✅ Universal tracking function using awb_no (supports all vendors)
export const trackOrderByAwb = async (
  awb_no: string
): Promise<StandardizedTrackingResponse> => {
  const res = await apiClient.get("/admin/tracking", {
    params: { awb_no },
  });
  return res.data;
};

/** Detail tracking Lion: `vendor_response.stts[].chargeable_total_tariff` + `order.request_payload` */
export const getLionExpeditionTracking = async (
  awb_no: string
): Promise<unknown> => {
  const res = await apiClient.get("/admin/expedition/lion/tracking", {
    params: { awb_no },
  });
  return res.data;
};

// ✅ Legacy function for backward compatibility (using reference_no)
export const trackOrderByReference = async (
  reference_no: string
): Promise<StandardizedTrackingResponse> => {
  const res = await apiClient.get("/admin/tracking", {
    params: { reference_no },
  });
  return res.data;
};

// ✅ JNT Express tracking function (legacy - still used for direct AWB tracking)
export const trackJntExpress = async (
  awb_no: string
): Promise<StandardizedTrackingResponse> => {
  const res = await apiClient.post("/admin/expedition/jntexpress/trackingjnt", {
    awb_no,
  });
  return res.data;
};

// ✅ Payment functions
export const createPayment = async (data: {
  shipping_data: Record<string, unknown>;
  amount: number;
  /** "online" = resolve ke gateway aktif (lihat payment-gateway-settings) - "xendit" diterima sebagai alias lama. */
  payment_method?: "online" | "wallet" | "xendit";
}): Promise<{
  success: boolean;
  message: string;
  data?: {
    payment_id: number;
    reference_no: string;
    invoice_id: string | null;
    invoice_url?: string | null;
    amount: number | string;
    expired_at?: string | null;
    status: "pending" | "paid" | string;
    payment_method: "wallet" | "online";
    requires_action: boolean;
    action_url: string | null;
    order_id?: number | null;
  };
  errors?: Record<string, unknown>;
}> => {
  const res = await apiClient.post("/admin/payments/create", data);
  return res.data;
};

export const getPaymentStatus = async (
  referenceNo: string
): Promise<{
  success: boolean;
  message?: string;
  data?: {
    reference_no: string;
    invoice_id: string;
    amount: number;
    status: "pending" | "paid" | "expired" | "failed";
    payment_method?: string;
    payment_channel?: string;
    invoice_url?: string;
    paid_at?: string;
    expired_at?: string;
    created_at: string;
  };
}> => {
  const res = await apiClient.get(`/admin/payments/status/${referenceNo}`);
  return res.data;
};

export const getPaymentHistory = async (
  params?: PaymentHistoryQuery
): Promise<PaymentHistoryResponse> => {
  const res = await apiClient.get("/admin/payments/history", { params });
  return res.data;
};

export const getAllPayments = async (
  params?: PaymentAllQuery
): Promise<PaymentAllResponse> => {
  const res = await apiClient.get("/admin/payments/all", { params });
  return res.data;
};

export function normalizeAllPayments(
  payload:
    | {
        data?: Record<string, unknown>[] | { data?: Record<string, unknown>[] };
      }
    | undefined
): Record<string, unknown>[] {
  if (!payload?.data) return [];
  if (Array.isArray(payload.data)) return payload.data;

  if (
    typeof payload.data === "object" &&
    payload.data !== null &&
    "data" in payload.data &&
    Array.isArray((payload.data as { data?: Record<string, unknown>[] }).data)
  ) {
    return (payload.data as { data?: Record<string, unknown>[] }).data ?? [];
  }

  return [];
}

export const cancelPayment = async (
  referenceNo: string
): Promise<{
  success: boolean;
  message: string;
}> => {
  const res = await apiClient.post(`/admin/payments/cancel/${referenceNo}`);
  return res.data;
};

export const checkInvoiceStatus = async (
  invoiceId: string
): Promise<{
  success: boolean;
  message?: string;
  data?: Record<string, unknown>;
}> => {
  const res = await apiClient.get(
    `/admin/payments/invoice/${invoiceId}/status`
  );
  return res.data;
};

// ✅ Create order with pending payment status
export const createOrderWithPendingPayment = async (data: {
  shipping_data: Record<string, unknown>;
  amount: number;
}): Promise<{
  success: boolean;
  message: string;
  data?: {
    order_id: number;
    reference_no: string;
    status: string;
    amount: number;
  };
  errors?: Record<string, unknown>;
}> => {
  const res = await apiClient.post("/admin/orders/create-pending", data);
  return res.data;
};

// ✅ Unified order creation - satu endpoint untuk semua kombinasi akun/metode
// bayar (COD/non-COD, personal/corporate). BE menentukan status order lewat
// resolvePaymentPlan(): order selalu disimpan dulu (awb_no kosong) untuk
// direview & diproses manual di halaman Pembayaran Paket - termasuk COD,
// yang tidak lagi langsung diproses ke vendor saat dibuat di sini.
export const createOrder = async (
  vendor: string,
  data: { shipping_data: Record<string, unknown>; amount: number }
): Promise<{
  success: boolean;
  message?: string;
  data?: {
    id: number;
    reference_no: string;
    status: string;
    awb_no: string | null;
    vendor: string;
    service_type_code: string;
    cod_value: number;
    item_value: number;
    payment_amount: number | null;
    created_at: string;
  };
  requires_payment?: boolean;
  is_cod?: boolean;
  errors?: Record<string, unknown>;
}> => {
  const res = await apiClient.post(`/admin/expedition/${vendor}/order`, data);
  return res.data;
};

/** GET /admin/expedition-vendor-settings — expedition.settings.view */
export const getExpeditionVendorSettings =
  async (): Promise<ExpeditionVendorSettingsListResponse> => {
    const res = await apiClient.get<ExpeditionVendorSettingsListResponse>(
      "/admin/expedition-vendor-settings"
    );
    return res.data;
  };

/** PATCH /admin/expedition-vendor-settings/{vendor} — expedition.settings.update */
export const patchExpeditionVendorSettings = async (
  vendor: string,
  body: ExpeditionVendorSettingPatchBody
): Promise<ExpeditionVendorSettingPatchResponse> => {
  const res = await apiClient.patch<ExpeditionVendorSettingPatchResponse>(
    `/admin/expedition-vendor-settings/${encodeURIComponent(vendor)}`,
    body
  );
  return res.data;
};

/** GET /admin/payment-gateway-settings — payments.gateway_settings.view */
export const getPaymentGatewaySettings =
  async (): Promise<PaymentGatewaySettingsListResponse> => {
    const res = await apiClient.get<PaymentGatewaySettingsListResponse>(
      "/admin/payment-gateway-settings"
    );
    return res.data;
  };

/** PATCH /admin/payment-gateway-settings/{gateway} — payments.gateway_settings.update */
export const patchPaymentGatewaySettings = async (
  gateway: string,
  body: PaymentGatewaySettingPatchBody
): Promise<PaymentGatewaySettingPatchResponse> => {
  const res = await apiClient.patch<PaymentGatewaySettingPatchResponse>(
    `/admin/payment-gateway-settings/${encodeURIComponent(gateway)}`,
    body
  );
  return res.data;
};

// ✅ Grup Ekspedisi — docs/be-fe/expedition-groups.md
/** GET /admin/expedition-groups — expedition-groups.view */
export const getExpeditionGroups =
  async (): Promise<ExpeditionGroupListResponse> => {
    const res = await apiClient.get<ExpeditionGroupListResponse>(
      "/admin/expedition-groups"
    );
    return res.data;
  };

/** POST /admin/expedition-groups — expedition-groups.create */
export const createExpeditionGroup = async (
  payload: ExpeditionGroupPayload
): Promise<ExpeditionGroupDetailResponse> => {
  const res = await apiClient.post<ExpeditionGroupDetailResponse>(
    "/admin/expedition-groups",
    payload
  );
  return res.data;
};

/** PUT /admin/expedition-groups/{id} — expedition-groups.update */
export const updateExpeditionGroup = async (
  id: number,
  payload: UpdateExpeditionGroupPayload
): Promise<ExpeditionGroupDetailResponse> => {
  const res = await apiClient.put<ExpeditionGroupDetailResponse>(
    `/admin/expedition-groups/${id}`,
    payload
  );
  return res.data;
};

/** DELETE /admin/expedition-groups/{id} — expedition-groups.delete. Permanen; vendor di grup ini jadi tanpa grup. */
export const deleteExpeditionGroup = async (
  id: number
): Promise<{ success: boolean; message?: string }> => {
  const res = await apiClient.delete(`/admin/expedition-groups/${id}`);
  return res.data;
};

/**
 * POST /admin/expedition-groups/reset-default — expedition-groups.update.
 * Paksa kembalikan grup "Reguler & COD"/"Cargo" dan penetapan vendor ke
 * default (jntcargo -> Cargo, lainnya -> Reguler & COD), menimpa perubahan
 * manual. Tidak menghapus grup custom lain, tidak mengubah is_active/
 * is_cod_active vendor.
 */
export const resetDefaultExpeditionGroups =
  async (): Promise<ExpeditionGroupListResponse> => {
    const res = await apiClient.post<ExpeditionGroupListResponse>(
      "/admin/expedition-groups/reset-default"
    );
    return res.data;
  };

// ===== Blog: Kategori Post — lihat docs/be-fe/feature-post-kategori-blog.md =====

/** GET /admin/categories — categories.index (paginasi kecil, 5/halaman di BE). */
export const getPostCategories = async (params?: {
  search?: string;
  page?: number;
  per_page?: number;
}): Promise<PostCategoryListResponse> => {
  const res = await apiClient.get<PostCategoryListResponse>(
    "/admin/categories",
    { params }
  );
  return res.data;
};

/** GET /admin/categories/all — tanpa paginasi, untuk dropdown form post. */
export const getAllPostCategories =
  async (): Promise<PostCategoryAllResponse> => {
    const res = await apiClient.get<PostCategoryAllResponse>(
      "/admin/categories/all"
    );
    return res.data;
  };

export const createPostCategory = async (
  name: string
): Promise<PostCategoryDetailResponse> => {
  const res = await apiClient.post<PostCategoryDetailResponse>(
    "/admin/categories",
    { name }
  );
  return res.data;
};

export const updatePostCategory = async (
  id: number,
  name: string
): Promise<PostCategoryDetailResponse> => {
  const res = await apiClient.put<PostCategoryDetailResponse>(
    `/admin/categories/${id}`,
    { name }
  );
  return res.data;
};

export const deletePostCategory = async (
  id: number
): Promise<{ success: boolean; message?: string }> => {
  const res = await apiClient.delete(`/admin/categories/${id}`);
  return res.data;
};

// ===== Blog: Post =====

/** GET /admin/posts — posts.index (semua post, bukan cuma milik sendiri). */
export const getBlogPosts = async (params?: {
  search?: string;
  page?: number;
  per_page?: number;
}): Promise<BlogPostListResponse> => {
  const res = await apiClient.get<BlogPostListResponse>("/admin/posts", {
    params,
  });
  return res.data;
};

export const getBlogPost = async (
  id: number
): Promise<BlogPostDetailResponse> => {
  const res = await apiClient.get<BlogPostDetailResponse>(
    `/admin/posts/${id}`
  );
  return res.data;
};

/** POST /admin/posts — multipart: title, category_id, content, image (wajib). */
export const createBlogPost = async (
  formData: FormData
): Promise<BlogPostDetailResponse> => {
  const res = await apiClient.post<BlogPostDetailResponse>(
    "/admin/posts",
    formData
  );
  return res.data;
};

/**
 * PUT /admin/posts/{id} — multipart: title, category_id, content, image
 * (opsional). Dikirim sebagai POST + field `_method=PUT` (method-spoofing
 * Laravel) karena PHP tidak mem-parse file dari request PUT multipart asli.
 */
export const updateBlogPost = async (
  id: number,
  formData: FormData
): Promise<BlogPostDetailResponse> => {
  formData.append("_method", "PUT");
  const res = await apiClient.post<BlogPostDetailResponse>(
    `/admin/posts/${id}`,
    formData
  );
  return res.data;
};

export const deleteBlogPost = async (
  id: number
): Promise<{ success: boolean; message?: string }> => {
  const res = await apiClient.delete(`/admin/posts/${id}`);
  return res.data;
};

/**
 * POST /admin/posts/upload-image — upload gambar yang disisipkan di dalam
 * isi artikel (editor TipTap RichTextEditor), terpisah dari gambar sampul
 * di createBlogPost/updateBlogPost. Dipakai saat admin menyisipkan gambar
 * ke editor; hasilnya langsung dipasang ke `src` di konten.
 */
export const uploadPostContentImage = async (
  file: File
): Promise<{ success: boolean; message?: string; url?: string }> => {
  const formData = new FormData();
  formData.append("image", file);
  const res = await apiClient.post("/admin/posts/upload-image", formData);
  return res.data;
};

/**
 * GET /public/posts_home — publik (tanpa permission posts.index), dipakai
 * widget "Update BhisaKirim" di beranda supaya semua role bisa melihat
 * daftar artikel terbaru, bukan cuma yang punya akses admin blog.
 */
export const getHomePosts = async (): Promise<HomePostsResponse> => {
  const res = await apiClient.get<HomePostsResponse>("/public/posts_home");
  return res.data;
};

// ✅ Get available discounts for expedition
export const getAvailableDiscounts = async (params: {
  vendor: string;
  order_value?: number;
}): Promise<AvailableDiscountsResponse> => {
  const res = await apiClient.get("/admin/expedition-discounts/available", {
    params,
  });
  return res.data;
};

// ✅ Expedition Discount CRUD operations
export const getExpeditionDiscounts = async (params?: {
  page?: number;
  per_page?: number;
  search?: string;
  vendor?: string;
  is_active?: 0 | 1;
  user_type?: "personal" | "corporate";
}): Promise<{
  status: string;
  success?: boolean;
  data: {
    data: ExpeditionDiscount[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}> => {
  const res = await apiClient.get("/admin/expedition-discounts", { params });
  return res.data;
};

export const createExpeditionDiscount = async (data: {
  vendor: string;
  service_type?: string | null;
  discount_type: "percentage" | "fixed_amount";
  discount_value: number;
  minimum_order_value?: number | null;
  maximum_discount_amount?: number | null;
  user_type?: string | null;
  is_active: boolean;
  valid_from?: string | null;
  valid_until?: string | null;
  description: string;
  usage_limit?: number | null;
  priority: number;
}): Promise<{
  status: string;
  success?: boolean;
  message: string;
  data: ExpeditionDiscount;
}> => {
  const res = await apiClient.post("/admin/expedition-discounts", data);
  return res.data;
};

export const updateExpeditionDiscount = async (
  id: number,
  data: {
    vendor: string;
    service_type?: string | null;
    discount_type: "percentage" | "fixed_amount";
    discount_value: number;
    minimum_order_value?: number | null;
    maximum_discount_amount?: number | null;
    user_type?: string | null;
    is_active: boolean;
    valid_from?: string | null;
    valid_until?: string | null;
    description: string;
    usage_limit?: number | null;
    priority: number;
  }
): Promise<{
  status: string;
  success?: boolean;
  message: string;
  data: ExpeditionDiscount;
}> => {
  const res = await apiClient.put(`/admin/expedition-discounts/${id}`, data);
  return res.data;
};

export const deleteExpeditionDiscount = async (
  id: number
): Promise<{
  status: string;
  success?: boolean;
  message: string;
}> => {
  const res = await apiClient.delete(`/admin/expedition-discounts/${id}`);
  return res.data;
};

export const toggleExpeditionDiscountStatus = async (
  id: number
): Promise<{
  status: string;
  success?: boolean;
  message: string;
  data: ExpeditionDiscount;
}> => {
  const res = await apiClient.patch(
    `/admin/expedition-discounts/${id}/toggle-status`
  );
  return res.data;
};

export const getExpeditionDiscountStatistics = async (): Promise<{
  success: boolean;
  data: {
    total_discounts: number;
    active_discounts: number;
    inactive_discounts: number;
    total_usage: number;
    vendors: Record<string, number>;
    discount_types: Record<string, number>;
  };
}> => {
  const res = await apiClient.get("/admin/expedition-discounts/statistics");
  return res.data;
};

export const requestWalletTopup = async (
  amount: number
): Promise<WalletTopupResponse> => {
  const res = await apiClient.post<WalletTopupResponse>(
    "/admin/wallet/topup",
    { amount }
  );
  return res.data;
};

/** Saldo wallet terbaru user login — endpoint khusus wallet */
export const getWalletBalance = async (): Promise<WalletBalanceResponse> => {
  const res = await apiClient.get<WalletBalanceResponse>("/admin/wallet/balance");
  return res.data;
};

/** Ringkasan wallet bulanan user login — permission: wallet.view. `month` = YYYY-MM (default bulan berjalan). */
export const getWalletSummary = async (
  month?: string
): Promise<WalletSummaryResponse> => {
  const res = await apiClient.get<WalletSummaryResponse>(
    "/admin/wallet/summary",
    { params: month ? { month } : undefined }
  );
  return res.data;
};

/** Riwayat transaksi user login — permission: wallet.view */
export const getMyWalletTransactions = async (
  params?: WalletMyTransactionsQuery
): Promise<WalletTransactionsResponse> => {
  const res = await apiClient.get<WalletTransactionsResponse>(
    "/admin/wallet/transactions",
    { params }
  );
  return res.data;
};

/** Semua transaksi wallet (admin) — permission: wallet.transactions.view_all */
export const getAllWalletTransactions = async (
  params?: WalletAllTransactionsQuery
): Promise<WalletAllTransactionsResponse> => {
  const res = await apiClient.get<WalletAllTransactionsResponse>(
    "/admin/wallet/transactions/all",
    { params }
  );
  return res.data;
};

/** Daftar user + saldo wallet (admin) — GET /admin/wallet/users, permission: wallet.users.view */
export const getWalletUsers = async (
  params?: WalletUsersQuery
): Promise<WalletUsersResponse> => {
  const res = await apiClient.get<WalletUsersResponse>("/admin/wallet/users", {
    params,
  });
  return res.data;
};

/**
 * Koreksi saldo manual (kredit/debit) — POST /admin/wallet/users/:id/adjust, permission: wallet.adjust.
 * Retry otomatis (axios-retry, lihat bawah file ini) dimatikan khusus utk
 * panggilan ini — request finansial non-idempoten (tiap retry menambah/
 * mengurangi saldo lagi), beda dari GET lain yang aman di-retry berkali-kali.
 */
export const adjustWalletBalance = async (
  userId: number | string,
  body: WalletAdjustBody
): Promise<WalletAdjustResponse> => {
  const res = await apiClient.post<WalletAdjustResponse>(
    `/admin/wallet/users/${userId}/adjust`,
    body,
    { "axios-retry": { retries: 0 } }
  );
  return res.data;
};

/** Ringkasan global saldo semua user — GET /admin/wallet/users/summary, permission: wallet.users.view */
export const getWalletUsersSummary =
  async (): Promise<WalletUsersSummaryResponse> => {
    const res = await apiClient.get<WalletUsersSummaryResponse>(
      "/admin/wallet/users/summary"
    );
    return res.data;
  };

/** Tarik saldo — POST /admin/wallet/withdraw */
export const requestWalletWithdraw = async (
  body: WalletWithdrawRequest
): Promise<WalletWithdrawResponse> => {
  const res = await apiClient.post<WalletWithdrawResponse>(
    "/admin/wallet/withdraw",
    body
  );
  return res.data;
};

/** Daftar permintaan withdraw (admin) — GET /admin/withdraws */
export const getWithdraws = async (params?: {
  page?: number;
  per_page?: number;
}): Promise<WithdrawListResponse> => {
  const res = await apiClient.get<WithdrawListResponse>("/admin/withdraws", {
    params,
  });
  return res.data;
};

export function getWithdrawsPaginatorMeta(
  payload: WithdrawListResponse | undefined
): LaravelPaginatorMeta | null {
  return payload?.data ?? null;
}

/** POST /admin/withdraws/:id/approve */
export const approveWithdraw = async (
  id: number | string
): Promise<{ success: boolean; message: string }> => {
  const res = await apiClient.post(`/admin/withdraws/${id}/approve`);
  return res.data;
};

/** POST /admin/withdraws/:id/reject */
export const rejectWithdraw = async (
  id: number | string
): Promise<{ success: boolean; message: string }> => {
  const res = await apiClient.post(`/admin/withdraws/${id}/reject`);
  return res.data;
};

export function normalizeWithdrawRecords(
  payload: WithdrawListResponse | undefined
): WithdrawRecord[] {
  return payload?.data?.data ?? [];
}

/** Normalisasi array transaksi dari response Laravel (array atau paginator). */
export function normalizeWalletTransactions(
  payload:
    | WalletTransactionsResponse
    | WalletAllTransactionsResponse
    | undefined
): WalletTransactionItem[] {
  if (!payload?.data) return [];
  const d = payload.data;
  if (Array.isArray(d)) return d;
  if (
    typeof d === "object" &&
    "data" in d &&
    Array.isArray((d as LaravelPaginator<WalletTransactionItem>).data)
  ) {
    return (d as LaravelPaginator<WalletTransactionItem>).data;
  }
  return [];
}

export function getWalletPaginatorMeta(
  payload:
    | WalletTransactionsResponse
    | WalletAllTransactionsResponse
    | undefined
): LaravelPaginatorMeta | null {
  const d = payload?.data;
  if (
    d &&
    typeof d === "object" &&
    !Array.isArray(d) &&
    "current_page" in d &&
    "last_page" in d
  ) {
    return d as LaravelPaginator<WalletTransactionItem>;
  }
  return null;
}

/** GET /admin/support/tickets — support.tickets.view / manage */
export const getSupportTickets = async (params?: {
  user_id?: number;
  status?: string;
  department?: string;
  /** Integer 1–5. Lihat docs/be-fe/update-prioritas-tiket-bantuan.md */
  priority?: number;
  search?: string;
  per_page?: number;
  page?: number;
}): Promise<unknown> => {
  const res = await apiClient.get("/admin/support/tickets", { params });
  return res.data;
};

/** GET /admin/support/tickets/:id */
export const getSupportTicket = async (
  id: number | string
): Promise<unknown> => {
  const res = await apiClient.get(`/admin/support/tickets/${id}`);
  return res.data;
};

/** POST /admin/support/tickets — multipart: title, department, message?, attachments[] */
export const createSupportTicket = async (
  formData: FormData
): Promise<unknown> => {
  const res = await apiClient.post("/admin/support/tickets", formData);
  return res.data;
};

/** PATCH /admin/support/tickets/:id — support.tickets.manage */
export const patchSupportTicket = async (
  id: number | string,
  body: SupportTicketPatchBody
): Promise<unknown> => {
  const res = await apiClient.patch(`/admin/support/tickets/${id}`, body);
  return res.data;
};

/** POST /admin/support/tickets/:id/messages — multipart: message?, attachments[] */
export const postSupportTicketMessage = async (
  id: number | string,
  formData: FormData
): Promise<unknown> => {
  const res = await apiClient.post(
    `/admin/support/tickets/${id}/messages`,
    formData
  );
  return res.data;
};

/** GET /admin/claims — claims.view (user: punya sendiri; claims.manage: semua + filter) */
export const getPackageClaims = async (params?: {
  status?: string;
  vendor?: string;
  user_id?: number;
  search?: string;
  per_page?: number;
  page?: number;
}): Promise<unknown> => {
  const res = await apiClient.get("/admin/claims", { params });
  return res.data;
};

/** GET /admin/claims/stats — claims.view, scope sama seperti getPackageClaims */
export const getPackageClaimStats = async (): Promise<unknown> => {
  const res = await apiClient.get("/admin/claims/stats");
  return res.data;
};

/** GET /admin/claims/:id */
export const getPackageClaim = async (id: number | string): Promise<unknown> => {
  const res = await apiClient.get(`/admin/claims/${id}`);
  return res.data;
};

/** POST /admin/claims — multipart: reference_no, vendor, issue_type, title, description, attachments[] */
export const createPackageClaim = async (formData: FormData): Promise<unknown> => {
  const res = await apiClient.post("/admin/claims", formData);
  return res.data;
};

/** PATCH /admin/claims/:id — claims.manage */
export const updatePackageClaim = async (
  id: number | string,
  body: PackageClaimUpdateBody
): Promise<unknown> => {
  const res = await apiClient.patch(`/admin/claims/${id}`, body);
  return res.data;
};

/** POST /admin/claims/:id/replies — claims.manage, multipart: message?, images[]? */
export const createPackageClaimReply = async (
  id: number | string,
  formData: FormData
): Promise<unknown> => {
  const res = await apiClient.post(`/admin/claims/${id}/replies`, formData);
  return res.data;
};

/** GET /admin/retur-confirmations — retur-confirmations.view (user: punya sendiri; .manage: semua + filter) */
export const getReturConfirmations = async (params?: {
  status?: string;
  vendor?: string;
  trigger_type?: string;
  per_page?: number;
  page?: number;
}): Promise<ReturConfirmationsListResponse> => {
  const res = await apiClient.get("/admin/retur-confirmations", { params });
  return res.data;
};

/** GET /admin/retur-confirmations/:id */
export const getReturConfirmation = async (
  id: number | string
): Promise<ReturConfirmationDetailResponse> => {
  const res = await apiClient.get(`/admin/retur-confirmations/${id}`);
  return res.data;
};

/** POST /admin/retur-confirmations — retur-confirmations.manage, buka tiket manual (berat tidak sesuai) */
export const createReturConfirmation = async (body: {
  order_id: number;
  notes: string;
}): Promise<ReturConfirmationDetailResponse> => {
  const res = await apiClient.post("/admin/retur-confirmations", body);
  return res.data;
};

/** POST /admin/retur-confirmations/:id/decide — pemilik tiket atau staff */
export const decideReturConfirmation = async (
  id: number | string,
  decision: "retur" | "lanjut"
): Promise<ReturConfirmationDetailResponse> => {
  const res = await apiClient.post(`/admin/retur-confirmations/${id}/decide`, { decision });
  return res.data;
};

/** POST /admin/retur-confirmations/:id/replies */
export const replyReturConfirmation = async (
  id: number | string,
  message: string
): Promise<ReturConfirmationDetailResponse> => {
  const res = await apiClient.post(`/admin/retur-confirmations/${id}/replies`, { message });
  return res.data;
};

/** GET /admin/notifications — scoped ke user login, tidak perlu permission */
export const getNotifications = async (params?: {
  page?: number;
  per_page?: number;
}): Promise<NotificationsListResponse> => {
  const res = await apiClient.get("/admin/notifications", { params });
  return res.data;
};

/** GET /admin/notifications/unread-count */
export const getUnreadNotificationCount = async (): Promise<UnreadNotificationCountResponse> => {
  const res = await apiClient.get("/admin/notifications/unread-count");
  return res.data;
};

/** POST /admin/notifications/:id/read */
export const markNotificationAsRead = async (
  id: string
): Promise<NotificationDetailResponse> => {
  const res = await apiClient.post(`/admin/notifications/${id}/read`);
  return res.data;
};

/** POST /admin/notifications/read-all */
export const markAllNotificationsAsRead = async (): Promise<unknown> => {
  const res = await apiClient.post("/admin/notifications/read-all");
  return res.data;
};

/** GET /admin/feedbacks — feedbacks.index */
export const getFeedbacks = async (params?: {
  user_id?: number;
  /** LIKE nama, email, atau WhatsApp pengguna */
  user_search?: string;
  rating?: number;
  /** LIKE pada kolom comment */
  search?: string;
  per_page?: number;
  page?: number;
}): Promise<unknown> => {
  const res = await apiClient.get("/admin/feedbacks", { params });
  return res.data;
};

/** POST /admin/feedbacks — feedbacks.create (body: rating, comment) */
export const createFeedback = async (body: {
  rating: number;
  comment: string;
}): Promise<unknown> => {
  const res = await apiClient.post("/admin/feedbacks", body);
  return res.data;
};

// ✅ Kerja Sama — Akun (postpaid/kredit). Lihat docs/be-fe/kerja-sama-akun-invoice.md
export const getKerjaSamaAccounts = async (params?: {
  account_type?: "personal" | "corporate";
  kerja_sama_is_active?: 0 | 1;
  search?: string;
  per_page?: number;
  page?: number;
}): Promise<KerjaSamaAccountListResponse> => {
  const res = await apiClient.get<KerjaSamaAccountListResponse>(
    "/admin/kerja-sama/accounts",
    { params }
  );
  return res.data;
};

export const createKerjaSamaAccount = async (
  payload: CreateKerjaSamaAccountPayload
): Promise<{ status?: string; data: KerjaSamaAccount }> => {
  const res = await apiClient.post("/admin/kerja-sama/accounts", payload);
  return res.data;
};

export const getKerjaSamaAccount = async (
  userId: number
): Promise<KerjaSamaAccountDetailResponse> => {
  const res = await apiClient.get<KerjaSamaAccountDetailResponse>(
    `/admin/kerja-sama/accounts/${userId}`
  );
  return res.data;
};

export const updateKerjaSamaAccount = async (
  userId: number,
  payload: UpdateKerjaSamaAccountPayload
): Promise<{ status?: string; data: KerjaSamaAccount }> => {
  const res = await apiClient.put(
    `/admin/kerja-sama/accounts/${userId}`,
    payload
  );
  return res.data;
};

export const updateKerjaSamaCreditLimit = async (
  userId: number,
  payload: UpdateCreditLimitPayload
): Promise<{ status?: string; data: KerjaSamaAccount }> => {
  const res = await apiClient.patch(
    `/admin/kerja-sama/accounts/${userId}/credit-limit`,
    payload
  );
  return res.data;
};

export const toggleKerjaSamaActive = async (
  userId: number,
  payload?: ToggleActivePayload
): Promise<ToggleActiveResponse> => {
  const res = await apiClient.patch(
    `/admin/kerja-sama/accounts/${userId}/toggle-active`,
    payload ?? {}
  );
  return res.data;
};

export const getKerjaSamaLedger = async (
  userId: number,
  params?: {
    type?: string;
    status?: string;
    per_page?: number;
    page?: number;
  }
): Promise<KerjaSamaLedgerResponse> => {
  const res = await apiClient.get<KerjaSamaLedgerResponse>(
    `/admin/kerja-sama/accounts/${userId}/ledger`,
    { params }
  );
  return res.data;
};

export const recordKerjaSamaPayment = async (
  userId: number,
  payload: RecordPaymentPayload
): Promise<RecordPaymentResponse> => {
  const res = await apiClient.post(
    `/admin/kerja-sama/accounts/${userId}/payments`,
    payload
  );
  return res.data;
};

// ✅ Kerja Sama — Invoice
export const getKerjaSamaInvoices = async (params?: {
  user_id?: number;
  status?: string;
  per_page?: number;
  page?: number;
}): Promise<KerjaSamaInvoiceListResponse> => {
  const res = await apiClient.get<KerjaSamaInvoiceListResponse>(
    "/admin/kerja-sama/invoices",
    { params }
  );
  return res.data;
};

export const generateKerjaSamaInvoice = async (
  payload: GenerateInvoicePayload
): Promise<GenerateInvoiceResponse> => {
  const res = await apiClient.post(
    "/admin/kerja-sama/invoices/generate",
    payload
  );
  return res.data;
};

export const getKerjaSamaInvoice = async (
  id: number
): Promise<KerjaSamaInvoiceDetailResponse> => {
  const res = await apiClient.get<KerjaSamaInvoiceDetailResponse>(
    `/admin/kerja-sama/invoices/${id}`
  );
  return res.data;
};

// ✅ Laporan Aktivitas Pengiriman per Akun
export const getUserShippingReport = async (
  userId: number,
  params?: { start_date?: string; end_date?: string }
): Promise<ShippingActivityReportResponse> => {
  const res = await apiClient.get<ShippingActivityReportResponse>(
    `/admin/reports/users/${userId}/shipping`,
    { params }
  );
  return res.data;
};

export const issueKerjaSamaInvoice = async (
  id: number
): Promise<{ status?: string; message?: string; data: KerjaSamaInvoice }> => {
  const res = await apiClient.patch(`/admin/kerja-sama/invoices/${id}/issue`);
  return res.data;
};

/** Download PDF invoice — response biner, bukan JSON. */
export const downloadKerjaSamaInvoice = async (id: number): Promise<Blob> => {
  const res = await apiClient.get(`/admin/kerja-sama/invoices/${id}/download`, {
    responseType: "blob",
  });
  return res.data;
};

/** Hanya bisa untuk invoice status draft (422 kalau sudah issued/paid). */
export const deleteKerjaSamaInvoice = async (
  id: number
): Promise<{ status?: string; message?: string }> => {
  const res = await apiClient.delete(`/admin/kerja-sama/invoices/${id}`);
  return res.data;
};

// ✅ Katalog Produk — CRUD produk milik user login. Lihat docs/be-fe/katalog-produk.md
export const getProducts = async (params?: {
  search?: string;
  category?: string;
  is_active?: 0 | 1;
  per_page?: number;
  page?: number;
  /** Khusus superadmin — filter ke user tertentu. */
  user_id?: number;
}): Promise<ProductListResponse> => {
  const res = await apiClient.get<ProductListResponse>("/admin/products", {
    params,
  });
  return res.data;
};

export const createProduct = async (
  payload: CreateProductPayload
): Promise<ProductDetailResponse> => {
  const res = await apiClient.post("/admin/products", payload);
  return res.data;
};

export const getProduct = async (
  id: number
): Promise<ProductDetailResponse> => {
  const res = await apiClient.get<ProductDetailResponse>(
    `/admin/products/${id}`
  );
  return res.data;
};

export const updateProduct = async (
  id: number,
  payload: UpdateProductPayload
): Promise<ProductDetailResponse> => {
  const res = await apiClient.put(`/admin/products/${id}`, payload);
  return res.data;
};

/** Tidak butuh body — otomatis membalik status is_active saat ini. */
export const toggleProductActive = async (
  id: number
): Promise<ToggleProductActiveResponse> => {
  const res = await apiClient.patch(`/admin/products/${id}/toggle-active`);
  return res.data;
};

export const deleteProduct = async (
  id: number
): Promise<{ success: boolean; message?: string }> => {
  const res = await apiClient.delete(`/admin/products/${id}`);
  return res.data;
};

// ✅ Flat Ongkir — program harga tetap per cakupan provinsi. Lihat docs/be-fe/flat-ongkir-jawa-bali.md
export const getFlatShippingRates = async (params?: {
  vendor?: string;
  is_active?: 0 | 1;
  user_type?: "personal" | "corporate";
  search?: string;
  per_page?: number;
  page?: number;
}): Promise<FlatShippingRateListResponse> => {
  const res = await apiClient.get<FlatShippingRateListResponse>(
    "/admin/flat-shipping-rates",
    { params }
  );
  return res.data;
};

export const createFlatShippingRate = async (
  payload: FlatShippingRatePayload
): Promise<FlatShippingRateDetailResponse> => {
  const res = await apiClient.post("/admin/flat-shipping-rates", payload);
  return res.data;
};

export const getFlatShippingRate = async (
  id: number
): Promise<FlatShippingRateDetailResponse> => {
  const res = await apiClient.get<FlatShippingRateDetailResponse>(
    `/admin/flat-shipping-rates/${id}`
  );
  return res.data;
};

export const updateFlatShippingRate = async (
  id: number,
  payload: UpdateFlatShippingRatePayload
): Promise<FlatShippingRateDetailResponse> => {
  const res = await apiClient.put(`/admin/flat-shipping-rates/${id}`, payload);
  return res.data;
};

/** Tidak butuh body — otomatis membalik is_active saat ini. */
export const toggleFlatShippingRateStatus = async (
  id: number
): Promise<ToggleFlatShippingRateStatusResponse> => {
  const res = await apiClient.patch(
    `/admin/flat-shipping-rates/${id}/toggle-status`
  );
  return res.data;
};

export const deleteFlatShippingRate = async (
  id: number
): Promise<{ status?: string; message?: string }> => {
  const res = await apiClient.delete(`/admin/flat-shipping-rates/${id}`);
  return res.data;
};

// ── Popup/banner dashboard ────────────────────────────────────────────────

/** GET /admin/dashboard-popups — admin, semua item (aktif & nonaktif). Permission: dashboard-popups.index */
export const getDashboardPopups =
  async (): Promise<DashboardPopupListResponse> => {
    const res = await apiClient.get<DashboardPopupListResponse>(
      "/admin/dashboard-popups"
    );
    return res.data;
  };

/** GET /admin/dashboard-popups/active?placement=... — semua role login, tanpa permission khusus. */
export const getActiveDashboardPopups = async (
  placement: DashboardPopupPlacement
): Promise<DashboardPopupItem[]> => {
  const res = await apiClient.get<DashboardPopupListResponse>(
    "/admin/dashboard-popups/active",
    { params: { placement } }
  );
  return res.data.data ?? [];
};

/** POST /admin/dashboard-popups (multipart) — permission: dashboard-popups.store */
export const createDashboardPopup = async (
  formData: FormData
): Promise<DashboardPopupMutateResponse> => {
  const res = await apiClient.post<DashboardPopupMutateResponse>(
    "/admin/dashboard-popups",
    formData
  );
  return res.data;
};

/** POST /admin/dashboard-popups/{id} + _method=PUT (multipart) — permission: dashboard-popups.update */
export const updateDashboardPopup = async (
  id: number,
  formData: FormData
): Promise<DashboardPopupMutateResponse> => {
  formData.append("_method", "PUT");
  const res = await apiClient.post<DashboardPopupMutateResponse>(
    `/admin/dashboard-popups/${id}`,
    formData
  );
  return res.data;
};

/** DELETE /admin/dashboard-popups/{id} — permission: dashboard-popups.destroy */
export const deleteDashboardPopup = async (
  id: number
): Promise<{ success: boolean; message?: string }> => {
  const res = await apiClient.delete(`/admin/dashboard-popups/${id}`);
  return res.data;
};

// ── Banner slider — docs/be-fe/banner-slider.md ──────────────────────────────

/** GET /admin/banners — admin, semua item (aktif & nonaktif, kedua placement). Permission: banners.index */
export const getBanners = async (): Promise<BannerListResponse> => {
  const res = await apiClient.get<BannerListResponse>("/admin/banners");
  return res.data;
};

/** GET /admin/banners/active?placement=... — semua role login, tanpa permission khusus. */
export const getActiveBanners = async (
  placement: BannerPlacement
): Promise<BannerItem[]> => {
  const res = await apiClient.get<BannerListResponse>("/admin/banners/active", {
    params: { placement },
  });
  return res.data.data ?? [];
};

/** POST /admin/banners (multipart) — permission: banners.store */
export const createBanner = async (
  formData: FormData
): Promise<BannerMutateResponse> => {
  const res = await apiClient.post<BannerMutateResponse>(
    "/admin/banners",
    formData
  );
  return res.data;
};

/** POST /admin/banners/{id} + _method=PUT (multipart) — permission: banners.update */
export const updateBanner = async (
  id: number,
  formData: FormData
): Promise<BannerMutateResponse> => {
  formData.append("_method", "PUT");
  const res = await apiClient.post<BannerMutateResponse>(
    `/admin/banners/${id}`,
    formData
  );
  return res.data;
};

/** DELETE /admin/banners/{id} — permission: banners.destroy */
export const deleteBanner = async (
  id: number
): Promise<{ success: boolean; message?: string }> => {
  const res = await apiClient.delete(`/admin/banners/${id}`);
  return res.data;
};

// ── Export (antrian) — docs/be-fe/export-laporan-pengiriman.md ──────────────

/** POST /admin/exports — 202, diproses di antrian. */
export const createExport = async (
  payload: CreateExportPayload
): Promise<{ success: boolean; message: string; data: ExportRequestItem }> => {
  const res = await apiClient.post("/admin/exports", payload);
  return res.data;
};

/** GET /admin/exports — daftar export milik user login. */
export const getExports = async (
  params?: ExportListQuery
): Promise<ExportListResponse> => {
  const res = await apiClient.get("/admin/exports", { params });
  return res.data;
};

/** GET /admin/exports/{id}/download — file .xlsx (butuh token, jadi lewat blob). */
export const downloadExport = async (
  id: number
): Promise<{ blob: Blob; filename: string }> => {
  try {
    const res = await apiClient.get(`/admin/exports/${id}/download`, {
      responseType: "blob",
    });
    const disposition = String(res.headers["content-disposition"] ?? "");
    const filename =
      /filename="?([^";]+)"?/.exec(disposition)?.[1] ?? "export.xlsx";
    return { blob: res.data, filename };
  } catch (error: unknown) {
    // Error dari BE berbentuk JSON tapi diterima sebagai blob.
    if (error instanceof AxiosError && error.response?.data instanceof Blob) {
      const text = await error.response.data.text();
      try {
        throw new Error(
          (JSON.parse(text) as { message?: string }).message ||
            "Gagal mengunduh file."
        );
      } catch (parseErr) {
        if (parseErr instanceof Error) throw parseErr;
      }
    }
    throw error;
  }
};

/** DELETE /admin/exports/{id} — hapus export beserta filenya. */
export const deleteExport = async (
  id: number
): Promise<{ success: boolean; message: string }> => {
  const res = await apiClient.delete(`/admin/exports/${id}`);
  return res.data;
};

export default apiClient;
