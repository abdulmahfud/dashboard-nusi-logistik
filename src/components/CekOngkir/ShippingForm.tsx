import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import React, { useState, useEffect, useRef } from "react";
import { Search, Loader2, MapPin, X, Box, Info, CreditCard } from "lucide-react";
import {
  getExpeditionVendorSettings,
  getJntExpressShipmentCost,
  getPaxelShipmentCost,
  getLionShipmentCost,
  getSapShipmentCost,
  getPosIndonesiaShipmentCost,
  getJneShipmentCost,
  getIdexpressShipmentCost,
  getAnterajaShipmentCost,
  getNinjaShipmentCost,
  getJntCargoShipmentCost,
  searchAddressNew,
} from "@/lib/apiClient";
import { notifyShipmentCost422Rejections } from "@/lib/shipment-cost-errors";

type PaymentMethod = "cod" | "non-cod" | "cod-ongkir";

interface ShippingFormProps {
  onResult?: (result: Record<string, unknown>) => void;
  setIsSearching?: (isSearching: boolean) => void;
  /** Dipanggil setiap metode pembayaran berganti, supaya parent bisa menghapus hasil cek ongkir lama. */
  onPaymentMethodChange?: (method: PaymentMethod) => void;
}

interface AddressResult {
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
}

export default function ShippingForm({
  onResult,
  setIsSearching,
  onPaymentMethodChange,
}: ShippingFormProps) {
  const [originQuery, setOriginQuery] = useState("");
  const [destQuery, setDestQuery] = useState("");
  const [originResults, setOriginResults] = useState<AddressResult[]>([]);
  const [destResults, setDestResults] = useState<AddressResult[]>([]);
  const [loadingOrigin, setLoadingOrigin] = useState(false);
  const [loadingDest, setLoadingDest] = useState(false);
  const [showOriginResults, setShowOriginResults] = useState(false);
  const [showDestResults, setShowDestResults] = useState(false);
  const [selectedOrigin, setSelectedOrigin] = useState<AddressResult | null>(
    null
  );
  const [selectedDest, setSelectedDest] = useState<AddressResult | null>(null);

  const [formData, setFormData] = useState({
    weight: "",
    length: "",
    width: "",
    height: "",
    useInsurance: false,
  });
  // Lihat docs/be-fe/filter-ekspedisi-cod-cek-ongkir.md — menentukan vendor
  // mana yang boleh tampil dan dikirim sebagai `is_cod`/`serviceType` ke cek ongkir.
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");

  const handlePaymentMethodChange = (value: string) => {
    const method: PaymentMethod =
      value === "non-cod" || value === "cod-ongkir" ? value : "cod";
    setPaymentMethod(method);
    onPaymentMethodChange?.(method);
  };

  const originInputRef = useRef<HTMLDivElement>(null);
  const destInputRef = useRef<HTMLDivElement>(null);
  const normalizeVendorKey = (vendor: string): string =>
    vendor.toLowerCase().replace(/[\s_-]/g, "");

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        originInputRef.current &&
        !originInputRef.current.contains(event.target as Node)
      ) {
        setShowOriginResults(false);
      }
      if (
        destInputRef.current &&
        !destInputRef.current.contains(event.target as Node)
      ) {
        setShowDestResults(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Search origin address
  useEffect(() => {
    if (originQuery.length >= 3) {
      setLoadingOrigin(true);
      const timeoutId = setTimeout(() => {
        searchAddressNew(originQuery)
          .then((response) => {
            setOriginResults(response.results);
            setShowOriginResults(true);
          })
          .catch((error) => {
            console.error("Error searching origin address:", error);
            setOriginResults([]);
          })
          .finally(() => {
            setLoadingOrigin(false);
          });
      }, 300); // Debounce 300ms

      return () => clearTimeout(timeoutId);
    } else {
      setOriginResults([]);
      setShowOriginResults(false);
    }
  }, [originQuery]);

  // Search destination address
  useEffect(() => {
    if (destQuery.length >= 3) {
      setLoadingDest(true);
      const timeoutId = setTimeout(() => {
        searchAddressNew(destQuery)
          .then((response) => {
            setDestResults(response.results);
            setShowDestResults(true);
          })
          .catch((error) => {
            console.error("Error searching destination address:", error);
            setDestResults([]);
          })
          .finally(() => {
            setLoadingDest(false);
          });
      }, 300); // Debounce 300ms

      return () => clearTimeout(timeoutId);
    } else {
      setDestResults([]);
      setShowDestResults(false);
    }
  }, [destQuery]);

  // Helper function untuk format angka dengan titik pemisah ribuan (format Indonesia)
  const formatNumber = (value: string): string => {
    // Hapus semua karakter non-digit
    const numericValue = value.replace(/\D/g, "");
    if (!numericValue) return "";
    // Format dengan titik pemisah ribuan
    return numericValue.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  };

  // Helper function untuk menghapus format (mendapatkan nilai numerik)
  const removeFormat = (value: string): string => {
    return value.replace(/\./g, "");
  };

  const handleChange = (field: string, value: string | boolean) => {
    // Jika field adalah weight, format dengan titik pemisah ribuan
    if (field === "weight" && typeof value === "string") {
      const formattedValue = formatNumber(value);
      setFormData((prev) => ({ ...prev, [field]: formattedValue }));
    } else {
      setFormData((prev) => ({ ...prev, [field]: value }));
    }
  };

  const handleSelectOrigin = (result: AddressResult) => {
    setSelectedOrigin(result);
    setOriginQuery(result.full_address);
    setShowOriginResults(false);
  };

  const handleSelectDest = (result: AddressResult) => {
    setSelectedDest(result);
    setDestQuery(result.full_address);
    setShowDestResults(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (setIsSearching) setIsSearching(true);

    // Validasi field wajib
    // Dimensi wajib diisi karena beberapa ekspedisi (mis. Paxel) menghitung
    // ongkir dari dimensi paket, bukan berat - tanpa ini quote yang muncul
    // tidak mencerminkan harga sebenarnya.
    if (
      !formData.weight ||
      !formData.length ||
      !formData.width ||
      !formData.height ||
      !selectedOrigin ||
      !selectedDest
    ) {
      const missingFields = [];
      if (!formData.weight) missingFields.push("Berat");
      if (!formData.length) missingFields.push("Panjang");
      if (!formData.width) missingFields.push("Lebar");
      if (!formData.height) missingFields.push("Tinggi");
      if (!selectedOrigin) missingFields.push("Alamat Asal");
      if (!selectedDest) missingFields.push("Alamat Tujuan");

      onResult?.({
        error: true,
        message: `Mohon lengkapi data berikut: ${missingFields.join(", ")}`,
      });
      if (setIsSearching) setIsSearching(false);
      return;
    }

    try {
      const vendorSettingsResponse = await getExpeditionVendorSettings();
      const vendorSettings = Array.isArray(vendorSettingsResponse.data)
        ? vendorSettingsResponse.data
        : [];
      const isCodOngkirOrder = paymentMethod === "cod-ongkir";
      const isCodOrder = paymentMethod === "cod" || isCodOngkirOrder;

      const allowedVendors = new Set(
        vendorSettings
          .filter(
            (item) =>
              item.is_active &&
              // COD, COD Ongkir, dan non-COD semua lewat jalur cek-ongkir yang
              // sama, jadi masing-masing digerbangi SENDIRI oleh flag-nya
              // sendiri (tidak ditumpuk) - vendor boleh punya COD biasa
              // nonaktif tapi COD Ongkir tetap aktif, atau sebaliknya. Mirror
              // persis BaseExpeditionAvailabilityService::ensureAvailable()
              // di BE (lihat komentarnya soal ini).
              (!isCodOrder ||
                (isCodOngkirOrder ? item.is_cod_ongkir_active : item.is_cod_active))
          )
          .map((item) => normalizeVendorKey(item.vendor))
      );

      if (allowedVendors.size === 0) {
        onResult?.({
          error: true,
          message: isCodOngkirOrder
            ? "Saat ini tidak ada ekspedisi yang mendukung COD Ongkir."
            : isCodOrder
              ? "Saat ini tidak ada ekspedisi yang mendukung COD."
              : "Saat ini tidak ada ekspedisi yang aktif.",
        });
        if (setIsSearching) setIsSearching(false);
        return;
      }

      // Prepare common payload for all APIs
      // Hapus format titik dari weight dan konversi dari gram ke kilogram
      const weightInGrams = removeFormat(formData.weight);
      const weightInKg = (Number(weightInGrams) / 1000).toString();
      
      const shipmentPayload = {
        origin_province: selectedOrigin.province.toUpperCase(),
        origin_regencie: selectedOrigin.regency.toUpperCase(),
        origin_district: selectedOrigin.district.toUpperCase(),
        destination_province: selectedDest.province.toUpperCase(),
        destination_regencie: selectedDest.regency.toUpperCase(),
        destination_district: selectedDest.district.toUpperCase(),
        weight: weightInKg,
        is_cod: isCodOrder,
        // Lapis pengaman kedua di BE (lihat docs/be-fe/cod-ongkir.md) -
        // ExpeditionAvailabilityService::payloadIndicatesCodOngkir() menolak
        // vendor dengan is_cod_ongkir_active false meski filter FE di atas
        // lolos karena cache vendor settings basi.
        ...(isCodOngkirOrder ? { serviceType: "COD_ONGKIR" } : {}),
        // Paxel menghitung harga berdasarkan dimensi paket (small/medium/large),
        // bukan berat - tanpa ini Paxel selalu quote pakai dimensi default
        // backend (20x15x10cm), bukan ukuran yang diisi user di form ini.
        length: Number(formData.length),
        width: Number(formData.width),
        height: Number(formData.height),
      };

      // Call all vendor APIs in parallel
      const [
        jntResult,
        paxelResult,
        lionResult,
        sapResult,
        posIndonesiaResult,
        jneResult,
        idexpressResult,
        anterajaResult,
        ninjaResult,
        jntCargoResult,
      ] = await Promise.allSettled([
        allowedVendors.has("jntexpress")
          ? getJntExpressShipmentCost(shipmentPayload)
          : Promise.resolve(null),
        allowedVendors.has("paxel")
          ? getPaxelShipmentCost(shipmentPayload)
          : Promise.resolve(null),
        allowedVendors.has("lion")
          ? getLionShipmentCost(shipmentPayload)
          : Promise.resolve(null),
        allowedVendors.has("sap")
          ? getSapShipmentCost(shipmentPayload)
          : Promise.resolve(null),
        allowedVendors.has("posindonesia")
          ? getPosIndonesiaShipmentCost(shipmentPayload)
          : Promise.resolve(null),
        allowedVendors.has("jne")
          ? getJneShipmentCost(shipmentPayload)
          : Promise.resolve(null),
        allowedVendors.has("idexpress")
          ? getIdexpressShipmentCost(shipmentPayload)
          : Promise.resolve(null),
        allowedVendors.has("anteraja")
          ? getAnterajaShipmentCost(shipmentPayload)
          : Promise.resolve(null),
        allowedVendors.has("ninja")
          ? getNinjaShipmentCost(shipmentPayload)
          : Promise.resolve(null),
        allowedVendors.has("jntcargo")
          ? getJntCargoShipmentCost(shipmentPayload)
          : Promise.resolve(null),
      ]);

      notifyShipmentCost422Rejections([
        { label: "J&T Express", settled: jntResult },
        // Paxel sengaja tidak diikutkan: 422 "no corporate cluster price"
        // untuk rute intracity sering terjadi dan bukan error yang perlu
        // ditampilkan ke user - vendor ini cukup hilang diam-diam dari daftar.
        { label: "Lion Parcel", settled: lionResult },
        { label: "SAP", settled: sapResult },
        { label: "Pos Indonesia", settled: posIndonesiaResult },
        { label: "JNE", settled: jneResult },
        { label: "ID Express", settled: idexpressResult },
        { label: "Anteraja", settled: anterajaResult },
        { label: "Ninja", settled: ninjaResult },
        { label: "J&T Cargo", settled: jntCargoResult },
      ]);

      // Combine results from all APIs
      const combinedResult = {
        status: "success",
        data: {
          jnt: jntResult.status === "fulfilled" ? jntResult.value : null,
          paxel: paxelResult.status === "fulfilled" ? paxelResult.value : null,
          lion: lionResult.status === "fulfilled" ? lionResult.value : null,
          sap: sapResult.status === "fulfilled" ? sapResult.value : null,
          posindonesia:
            posIndonesiaResult.status === "fulfilled"
              ? posIndonesiaResult.value
              : null,
          jne: jneResult.status === "fulfilled" ? jneResult.value : null,
          idexpress:
            idexpressResult.status === "fulfilled"
              ? idexpressResult.value
              : null,
          anteraja:
            anterajaResult.status === "fulfilled" ? anterajaResult.value : null,
          ninja: ninjaResult.status === "fulfilled" ? ninjaResult.value : null,
          jntcargo:
            jntCargoResult.status === "fulfilled" ? jntCargoResult.value : null,
        },
      };

      onResult?.(combinedResult);
    } catch (err) {
      const errorResult = {
        error: true,
        message:
          err && typeof err === "object" && "message" in err
            ? (err as { message?: string }).message || "Gagal cek ongkir"
            : "Gagal cek ongkir",
      };

      onResult?.(errorResult);
    } finally {
      if (setIsSearching) setIsSearching(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="animate-slide-down">
      <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm md:p-6">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_1fr_220px]">

          {/* Area Asal */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-slate-800">
              Area Asal<span className="text-red-500"> *</span>
            </Label>
            <div className="relative" ref={originInputRef}>
              <div className="relative">
                <MapPin
                  className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
                  aria-hidden
                />
                <Input
                  placeholder="Cari alamat asal (minimal 3 huruf)..."
                  value={originQuery}
                  onChange={(e) => {
                    setOriginQuery(e.target.value);
                    setSelectedOrigin(null);
                  }}
                  autoComplete="off"
                  className="h-12 rounded-lg border-slate-200 bg-white pl-10 pr-10"
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  {loadingOrigin ? (
                    <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
                  ) : originQuery ? (
                    <button
                      type="button"
                      onClick={() => {
                        setOriginQuery("");
                        setSelectedOrigin(null);
                      }}
                      className="rounded-full p-0.5 text-slate-400 hover:text-slate-600"
                      aria-label="Hapus area asal"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  ) : (
                    <Search className="h-4 w-4 text-slate-400" />
                  )}
                </div>
              </div>
              {showOriginResults && originQuery.length >= 3 && (
                <div className="absolute z-20 mt-1 max-h-60 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg">
                  {loadingOrigin ? (
                    <div className="p-3 text-center text-sm text-slate-500">
                      Mencari...
                    </div>
                  ) : originResults.length > 0 ? (
                    originResults.map((result) => (
                      <div
                        key={`${result.type}-${result.id}`}
                        className="cursor-pointer border-b border-slate-100 p-3 last:border-b-0 hover:bg-blue-50"
                        onClick={() => handleSelectOrigin(result)}
                      >
                        <div className="text-sm font-medium text-slate-900">
                          {result.full_address}
                        </div>
                        <div className="mt-1 text-xs text-slate-500">
                          {result.province} → {result.regency} → {result.district}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-3 text-center text-sm text-slate-500">
                      Tidak ada hasil
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Area Tujuan */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-slate-800">
              Area Tujuan<span className="text-red-500"> *</span>
            </Label>
            <div className="relative" ref={destInputRef}>
              <div className="relative">
                <MapPin
                  className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
                  aria-hidden
                />
                <Input
                  placeholder="Cari alamat tujuan (minimal 3 huruf)..."
                  value={destQuery}
                  onChange={(e) => {
                    setDestQuery(e.target.value);
                    setSelectedDest(null);
                  }}
                  autoComplete="off"
                  className="h-12 rounded-lg border-slate-200 bg-white pl-10 pr-10"
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  {loadingDest ? (
                    <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
                  ) : destQuery ? (
                    <button
                      type="button"
                      onClick={() => {
                        setDestQuery("");
                        setSelectedDest(null);
                      }}
                      className="rounded-full p-0.5 text-slate-400 hover:text-slate-600"
                      aria-label="Hapus area tujuan"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  ) : (
                    <Search className="h-4 w-4 text-slate-400" />
                  )}
                </div>
              </div>
              {showDestResults && destQuery.length >= 3 && (
                <div className="absolute z-20 mt-1 max-h-60 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg">
                  {loadingDest ? (
                    <div className="p-3 text-center text-sm text-slate-500">
                      Mencari...
                    </div>
                  ) : destResults.length > 0 ? (
                    destResults.map((result) => (
                      <div
                        key={`${result.type}-${result.id}`}
                        className="cursor-pointer border-b border-slate-100 p-3 last:border-b-0 hover:bg-blue-50"
                        onClick={() => handleSelectDest(result)}
                      >
                        <div className="text-sm font-medium text-slate-900">
                          {result.full_address}
                        </div>
                        <div className="mt-1 text-xs text-slate-500">
                          {result.province} → {result.regency} → {result.district}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-3 text-center text-sm text-slate-500">
                      Tidak ada hasil
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="weight" className="text-sm font-medium text-slate-800">
              Berat (gram)<span className="text-red-500"> *</span>
            </Label>
            <div className="relative">
              <Box
                className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
                aria-hidden
              />
              <Input
                id="weight"
                type="text"
                placeholder="Cth : 1.000"
                value={formData.weight}
                onChange={(e) => handleChange("weight", e.target.value)}
                className="h-12 rounded-lg border-slate-200 bg-white pl-10 pr-16"
                inputMode="numeric"
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-500">
                gram
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 space-y-2">
          <Label className="flex items-center gap-2 text-sm font-medium text-slate-800">
            <CreditCard className="h-4 w-4 text-slate-500" aria-hidden />
            Metode Pembayaran
          </Label>
          <RadioGroup
            value={paymentMethod}
            onValueChange={handlePaymentMethodChange}
            className="grid grid-cols-1 gap-3 sm:max-w-2xl sm:grid-cols-3"
          >
            <label
              htmlFor="cek-ongkir-cod"
              className={`flex items-start gap-3 rounded-xl border-2 p-3 cursor-pointer transition-colors ${
                paymentMethod === "cod"
                  ? "border-blue-500 bg-blue-50"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <RadioGroupItem value="cod" id="cek-ongkir-cod" className="mt-0.5" />
              <div>
                <div className="text-sm font-medium text-slate-900">
                  COD
                </div>
                <div className="text-xs text-slate-500">
                  Hanya ekspedisi yang mendukung COD
                </div>
              </div>
            </label>

            <label
              htmlFor="cek-ongkir-cod-ongkir"
              className={`flex items-start gap-3 rounded-xl border-2 p-3 cursor-pointer transition-colors ${
                paymentMethod === "cod-ongkir"
                  ? "border-blue-500 bg-blue-50"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <RadioGroupItem
                value="cod-ongkir"
                id="cek-ongkir-cod-ongkir"
                className="mt-0.5"
              />
              <div>
                <div className="text-sm font-medium text-slate-900">
                  COD Ongkir
                </div>
                <div className="text-xs text-slate-500">
                  Penerima hanya bayar ongkir
                </div>
              </div>
            </label>

            <label
              htmlFor="cek-ongkir-non-cod"
              className={`flex items-start gap-3 rounded-xl border-2 p-3 cursor-pointer transition-colors ${
                paymentMethod === "non-cod"
                  ? "border-blue-500 bg-blue-50"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <RadioGroupItem
                value="non-cod"
                id="cek-ongkir-non-cod"
                className="mt-0.5"
              />
              <div>
                <div className="text-sm font-medium text-slate-900">
                  Non-COD
                </div>
                <div className="text-xs text-slate-500">
                  Pembayaran diawal
                </div>
              </div>
            </label>
          </RadioGroup>
        </div>

        <div className="mt-5 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2">
            <p className="text-sm font-medium text-slate-800">
              Data dimensi<span className="text-red-500"> *</span>
            </p>
            <div className="grid grid-cols-3 gap-3 sm:max-w-lg">

              <div className="space-y-1.5">
                <Label htmlFor="length" className="text-xs font-medium text-slate-600">
                  Panjang
                </Label>
                <div className="relative">
                  <Input
                    id="length"
                    type="number"
                    min={1}
                    required
                    placeholder="Cth : 10"
                    value={formData.length}
                    onChange={(e) => handleChange("length", e.target.value)}
                    className="h-12 rounded-lg border-slate-200 bg-white pr-12 text-sm"
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">
                    cm
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="width" className="text-xs font-medium text-slate-600">
                  Lebar
                </Label>
                <div className="relative">
                  <Input
                    id="width"
                    type="number"
                    min={1}
                    required
                    placeholder="Cth : 10"
                    value={formData.width}
                    onChange={(e) => handleChange("width", e.target.value)}
                    className="h-12 rounded-lg border-slate-200 bg-white pr-12 text-sm"
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">
                    cm
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="height" className="text-xs font-medium text-slate-600">
                  Tinggi
                </Label>
                <div className="relative">
                  <Input
                    id="height"
                    type="number"
                    min={1}
                    required
                    placeholder="Cth : 10"
                    value={formData.height}
                    onChange={(e) => handleChange("height", e.target.value)}
                    className="h-12 rounded-lg border-slate-200 bg-white pr-12 text-sm"
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">
                    cm
                  </div>
                </div>
              </div>
            </div>
          </div>

          <Button
            type="submit"
            className="h-12 gap-2 rounded-lg bg-blue-600 px-8 text-white transition-all duration-300 hover:bg-blue-700 lg:min-w-[220px]"
          >
            <Search className="h-4 w-4" aria-hidden />
            Cek Ongkir
          </Button>
        </div>

      </section>
    </form>
  );
}
