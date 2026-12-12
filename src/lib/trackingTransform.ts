import type { StandardizedTrackingResponse } from "@/types/tracking";
import {
  transformJneTrackingResponse,
  isJneRawResponse,
  type JneTrackingResponse,
} from "./jneTrackingTransform";
import {
  transformPosIndonesiaTrackingResponse,
  isPosIndonesiaRawResponse,
  isPosIndonesiaBeTrackingWrapper,
  transformPosIndonesiaBeTrackingWrapper,
  unwrapPosIndonesiaTrackingPayload,
  type PosIndonesiaTrackingResponse,
} from "./posIndonesiaTrackingTransform";
import {
  transformAnterAjaTrackingResponse,
  isAnterAjaRawResponse,
  type AnterAjaTrackingResponse,
} from "./anterajaTrackingTransform";
import {
  transformSapTrackingResponse,
  isSapRawResponse,
  type SapTrackingResponse,
} from "./sapTrackingTransform";
import {
  transformJntTrackingResponse,
  isJntRawResponse,
  type JntTrackingResponse,
} from "./jntTrackingTransform";
import {
  transformJntCargoTrackingResponse,
  isJntCargoRawResponse,
  type JntCargoTrackingResponse,
  transformJntCargoBeTrackingResponse,
  isJntCargoBeTrackingWrapper,
  type JntCargoBeTrackingResponse,
} from "./jntCargoTrackingTransform";
import {
  transformLionTrackingResponse,
  isLionRawResponse,
  isLionBeTrackingWrapper,
  transformLionBeTrackingWrapper,
  transformAdminLionTrackingResponse,
  isLionDashboardTrackingResponse,
  transformLionDashboardTrackingResponse,
  extractTrackingOrder,
  unwrapLionTrackingPayload,
  type LionTrackingResponse,
} from "./lionTrackingTransform";
import {
  transformIdexpressTrackingResponse,
  isIdexpressRawResponse,
  type IdexpressTrackingResponse,
  transformIdexpressBeTrackingResponse,
  isIdexpressBeTrackingWrapper,
  type IdexpressBeTrackingResponse,
} from "./idexpressTrackingTransform";
import {
  transformPaxelTrackingResponse,
  isPaxelRawResponse,
  type PaxelTrackingApiResponse,
} from "./paxelTrackingTransform";

/**
 * Vendor transformer interface
 */
export interface VendorTransformer<T = unknown> {
  vendor: string;
  vendorName: string;
  detect: (data: unknown) => boolean;
  transform: (data: T, awbNo: string) => StandardizedTrackingResponse;
}

/**
 * Registry of vendor transformers
 */
const vendorTransformers: VendorTransformer[] = [
  {
    vendor: "jntexpress",
    vendorName: "J&T Express",
    detect: isJntRawResponse,
    transform: (data, awbNo) =>
      transformJntTrackingResponse(data as JntTrackingResponse, awbNo),
  },
  {
    vendor: "jne",
    vendorName: "JNE Express",
    detect: isJneRawResponse,
    transform: (data, awbNo) =>
      transformJneTrackingResponse(data as JneTrackingResponse, awbNo),
  },
  {
    vendor: "jntcargo",
    vendorName: "J&T Cargo",
    detect: isJntCargoBeTrackingWrapper,
    transform: (data, awbNo) =>
      transformJntCargoBeTrackingResponse(
        data as JntCargoBeTrackingResponse,
        awbNo
      ),
  },
  {
    vendor: "jntcargo",
    vendorName: "J&T Cargo",
    detect: isJntCargoRawResponse,
    transform: (data, awbNo) =>
      transformJntCargoTrackingResponse(data as JntCargoTrackingResponse, awbNo),
  },
  {
    vendor: "lion",
    vendorName: "Lion Parcel",
    detect: isLionRawResponse,
    transform: (data, awbNo) =>
      transformLionTrackingResponse(data as LionTrackingResponse, awbNo),
  },
  {
    vendor: "idexpress",
    vendorName: "ID Express",
    detect: isIdexpressBeTrackingWrapper,
    transform: (data, awbNo) =>
      transformIdexpressBeTrackingResponse(
        data as IdexpressBeTrackingResponse,
        awbNo
      ),
  },
  {
    vendor: "idexpress",
    vendorName: "ID Express",
    detect: isIdexpressRawResponse,
    transform: (data, awbNo) =>
      transformIdexpressTrackingResponse(data as IdexpressTrackingResponse, awbNo),
  },
  {
    vendor: "paxel",
    vendorName: "Paxel",
    detect: isPaxelRawResponse,
    transform: (data, awbNo) =>
      transformPaxelTrackingResponse(data as PaxelTrackingApiResponse, awbNo),
  },
  {
    vendor: "pos_indonesia",
    vendorName: "Pos Indonesia",
    detect: isPosIndonesiaRawResponse,
    transform: (data, awbNo) =>
      transformPosIndonesiaTrackingResponse(data as PosIndonesiaTrackingResponse, awbNo),
  },
  {
    vendor: "posindonesia",
    vendorName: "Pos Indonesia",
    detect: isPosIndonesiaRawResponse,
    transform: (data, awbNo) =>
      transformPosIndonesiaTrackingResponse(data as PosIndonesiaTrackingResponse, awbNo),
  },
  {
    vendor: "anteraja",
    vendorName: "AnterAja",
    detect: isAnterAjaRawResponse,
    transform: (data, awbNo) =>
      transformAnterAjaTrackingResponse(data as AnterAjaTrackingResponse, awbNo),
  },
  {
    vendor: "sap",
    vendorName: "SAP Express",
    detect: isSapRawResponse,
    transform: (data, awbNo) =>
      transformSapTrackingResponse(data as SapTrackingResponse, awbNo),
  },
  // Add more vendors here in the future
  // {
  //   vendor: "jnt",
  //   vendorName: "J&T Express",
  //   detect: isJntRawResponse,
  //   transform: (data, awbNo) => transformJntTrackingResponse(data as JntTrackingResponse, awbNo),
  // },
];

/** Format UI: `tracking_data.tracking_history` ada dan bukan wrapper `tracking_data.data` (Pos BE). */
function isFullyStandardizedTrackingResponse(
  response: unknown
): response is StandardizedTrackingResponse {
  if (!response || typeof response !== "object") return false;
  const r = response as Record<string, unknown>;
  if (!("success" in r) || !("tracking_data" in r)) return false;
  const td = r.tracking_data;
  if (!td || typeof td !== "object") return false;
  const t = td as Record<string, unknown>;
  if (isPosIndonesiaRawResponse(t.data)) return false;
  if (isLionRawResponse(t.data)) return false;
  if (isLionDashboardTrackingResponse(response)) return false;
  if (!Array.isArray(t.tracking_history) || t.tracking_history.length === 0) {
    return false;
  }
  if (!("sender" in t) || !("current_status" in t) || !("shipment" in t)) {
    return false;
  }
  const cs = t.current_status;
  if (cs && typeof cs === "object") {
    const c = cs as Record<string, unknown>;
    if (c.code || c.status || c.description) return true;
  }
  return t.tracking_history.length > 0;
}

/**
 * Try to transform raw vendor response to standardized format
 * @param response - The raw response from API
 * @param awbNo - AWB number for fallback
 * @returns Standardized response or null if cannot be transformed
 */
export function tryTransformVendorResponse(
  response: unknown,
  awbNo: string
): StandardizedTrackingResponse | null {
  // BE Lion dashboard: { vendor, tracking_data: { addresses, package_info, ... }, order_info }
  if (isLionDashboardTrackingResponse(response)) {
    try {
      const order = extractTrackingOrder(response);
      return transformLionDashboardTrackingResponse(response, awbNo, order, response);
    } catch (error) {
      console.error("Error transforming Lion dashboard tracking response:", error);
    }
  }

  // GET /admin/tracking: { success, data: { vendor_response, standardized_response, order } }
  const adminLion = transformAdminLionTrackingResponse(response, awbNo);
  if (adminLion) {
    return adminLion;
  }

  // BE Pos: { success, tracking_data: { status, data: connote }, order_info }
  if (isPosIndonesiaBeTrackingWrapper(response)) {
    try {
      return transformPosIndonesiaBeTrackingWrapper(response, awbNo);
    } catch (error) {
      console.error("Error transforming Pos Indonesia BE tracking wrapper:", error);
    }
  }

  // BE Lion: { success, tracking_data: { status, data: { stts } }, order_info }
  if (isLionBeTrackingWrapper(response)) {
    try {
      return transformLionBeTrackingWrapper(response, awbNo);
    } catch (error) {
      console.error("Error transforming Lion BE tracking wrapper:", error);
    }
  }

  if (isFullyStandardizedTrackingResponse(response)) {
    return response;
  }

  // Try to find matching transformer
  for (const transformer of vendorTransformers) {
    if (transformer.detect(response)) {
      try {
        return transformer.transform(response, awbNo);
      } catch (error) {
        console.error(`Error transforming ${transformer.vendor} response:`, error);
        continue;
      }
    }
  }

  // Check nested responses (e.g., response.data)
  if (response && typeof response === "object") {
    const responseData = response as Record<string, unknown>;

    const posPayload = unwrapPosIndonesiaTrackingPayload(response);
    if (posPayload) {
      try {
        return transformPosIndonesiaTrackingResponse(posPayload, awbNo);
      } catch (error) {
        console.error("Error transforming pos_indonesia response:", error);
      }
    }

    const lionPayload = unwrapLionTrackingPayload(response);
    if (lionPayload) {
      try {
        return transformLionTrackingResponse(lionPayload, awbNo);
      } catch (error) {
        console.error("Error transforming lion response:", error);
      }
    }

    if (responseData.data) {
      for (const transformer of vendorTransformers) {
        if (transformer.detect(responseData.data)) {
          try {
            return transformer.transform(responseData.data, awbNo);
          } catch (error) {
            console.error(`Error transforming ${transformer.vendor} response:`, error);
            continue;
          }
        }
      }
    }
  }

  return null;
}

/**
 * BE's standardizeTrackingResponse() (BaseExpeditionService.php) always
 * overrides tracking_data.shipment.total_amount/cod_value with the order's
 * real figures before this ever reaches the frontend - for COD shipments
 * specifically, cod_value is item_value + ongkir + 5% fee (what the
 * RECEIVER actually pays, see CalculationResults.tsx's buildShippingData()),
 * never the vendor's own reported amount. Several per-vendor "BE wrapper"
 * transforms above (Pos Indonesia, Lion, ID Express) rebuild `shipment`
 * entirely from the raw vendor payload nested in tracking_data.data and
 * silently discard that BE override in the process - reapply it here, once,
 * straight from the raw response, so every vendor path ends up with the
 * correct total regardless of which branch above produced it.
 */
function applyBhisakirimTrackingTotals(
  result: StandardizedTrackingResponse,
  rawResponse: unknown
): StandardizedTrackingResponse {
  if (!rawResponse || typeof rawResponse !== "object") return result;
  const r = rawResponse as Record<string, unknown>;

  // order_info is built the same way for every vendor regardless of what
  // shape that vendor's own transformVendorResponse() uses (some nest cost
  // fields under tracking_data.shipment, Lion under cost_details, ID Express
  // not at all) - it's the one reliable place to read the real COD total.
  const orderInfo = r.order_info as Record<string, unknown> | undefined;

  // Several vendor transforms above (JNE included) synthesize their own
  // order_info stub straight from that vendor's raw tracking payload (e.g.
  // JNE's cnote has no item_value/insurance flag at all) instead of passing
  // through the order_info BE's own trackingOrderInfo() returned alongside
  // it - merge BE's real one back in so item_value/insurance_selected/
  // cod_value (used by TrackingDisplay to compute insurance_cost) actually
  // reach the UI regardless of which vendor branch produced `result`.
  if (orderInfo) {
    result.order_info = { ...result.order_info, ...orderInfo } as StandardizedTrackingResponse["order_info"];
  }

  // Beberapa vendor FE transform (JNE, Lion, J&T Cargo, Pos Indonesia) baca
  // weight/shipping_cost langsung dari raw tracking API vendor, yang sering
  // 0/null kalau vendor belum menimbang/memproses paket - bukan berarti
  // order-nya memang tidak ada berat/biaya. order_info.weight_kg dan
  // .payment_amount (BaseExpeditionService::trackingOrderInfo(), sejak BE
  // selalu menyertakannya di envelope tingkat atas untuk SEMUA vendor,
  // termasuk yang bikin shape tracking_data sendiri) jadi fallback generik
  // satu tempat untuk semua vendor, tanpa perlu ubah tiap *TrackingTransform.ts.
  if (result.tracking_data.shipment.weight == null || result.tracking_data.shipment.weight === 0) {
    const weightKg = orderInfo?.weight_kg;
    if (typeof weightKg === "number" && weightKg > 0) {
      result.tracking_data.shipment.weight = weightKg * 1000;
      result.tracking_data.shipment.weight_unit = "grams";
    }
  }

  const orderCodValue = orderInfo?.cod_value;
  if (typeof orderCodValue === "number" && orderCodValue > 0) {
    result.tracking_data.shipment.cod_value = orderCodValue;
    result.tracking_data.shipment.total_amount = orderCodValue;
    return result;
  }

  // Non-COD fallback: tracking_data.shipment.total_amount, when present, is
  // already BE's own payment_amount-based fallback (see
  // standardizeTrackingResponse()) - only relevant for vendors whose
  // transform actually produces a `shipment` key.
  const td = r.tracking_data;
  if (td && typeof td === "object") {
    const shipment = (td as Record<string, unknown>).shipment;
    if (shipment && typeof shipment === "object") {
      const s = shipment as Record<string, unknown>;
      if (typeof s.total_amount === "number" && s.total_amount > 0) {
        result.tracking_data.shipment.total_amount = s.total_amount;
      }
    }
  }

  if (!result.tracking_data.shipment.total_amount || !result.tracking_data.shipment.shipping_cost) {
    const paymentAmount = orderInfo?.payment_amount;
    if (typeof paymentAmount === "number" && paymentAmount > 0) {
      if (!result.tracking_data.shipment.total_amount) {
        result.tracking_data.shipment.total_amount = paymentAmount;
      }
      if (!result.tracking_data.shipment.shipping_cost) {
        result.tracking_data.shipment.shipping_cost = paymentAmount;
      }
    }
  }

  return result;
}

/**
 * Normalize tracking response - handles both standardized and raw vendor responses
 */
export function normalizeTrackingResponse(
  response: unknown,
  awbNo: string
): StandardizedTrackingResponse | null {
  const transformed = tryTransformVendorResponse(response, awbNo);
  if (transformed) {
    return applyBhisakirimTrackingTotals(transformed, response);
  }

  if (response && typeof response === "object") {
    const nested = (response as Record<string, unknown>).data;
    if (nested) {
      const nestedTransformed = tryTransformVendorResponse(nested, awbNo);
      if (nestedTransformed) {
        // Pass the original `response`, not `nested` (= response.data) -
        // order_info is a sibling of `data` at the top level, so reading it
        // off `nested` here would always come back empty.
        return applyBhisakirimTrackingTotals(nestedTransformed, response);
      }
      if (isFullyStandardizedTrackingResponse(nested)) {
        return nested;
      }
    }
  }

  if (isFullyStandardizedTrackingResponse(response)) {
    return response;
  }

  return null;
}
