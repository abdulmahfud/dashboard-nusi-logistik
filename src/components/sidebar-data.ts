import {
  ClipboardListIcon,
  FileDown,
  FileSearch,
  FileSymlink,
  FileText,
  History,
  Globe,
  House,
  PackageSearch,
  Truck,
  User,
  Wallet,
  PackageX,
  UserRoundSearch,
  UserRoundPlus,
  UserCheck,
  UserCog,
  ShieldUser,
  Banknote,
  BadgePercent,
  ArrowDownToLine,
  Ticket,
  MessageCircle,
  Handshake,
  ReceiptText,
  Boxes,
  Tag,
  Activity,
  CreditCard,
  Undo2,
  Download,
  Layers,
  Newspaper,
  ShieldAlert,
  Building2,
  Users,
  ImageIcon,
  GalleryHorizontal,
} from "lucide-react";

/**
 * Sumber tunggal item menu sidebar (urutan & nama = tampilan sidebar).
 * Dipakai oleh AppSidebar dan pencarian global di top bar.
 */
export const sidebarData = {
  navMain: [
    {
      title: "Beranda",
      url: "/dashboard",
      icon: House,
      permission: "orders.index",
    },    
    {
      title: "Cek Ongkir",
      url: "/dashboard/cek-ongkir",
      icon: PackageSearch,
      permission: "expedition.shipment_cost.calculate",
    },
    {
      title: "Lacak Paket",
      url: "/dashboard/tracking",
      icon: Truck,
      permission: "expedition.tracking.view",
    },
    {
      title: "Cek Kode Pos",
      url: "/dashboard/cek-kode-pos",
      icon: FileSearch,
      permission: "expedition.shipment_cost.calculate",
    },
  ],
  supportTickets: [
    {
      title: "Tiket Masuk",
      url: "/dashboard/support/tickets",
      icon: Ticket,
      matchPrefix: true,
      permission: "support.tickets.manage",
    },
    {
      title: "Klaim Masuk",
      url: "/dashboard/paket/klaim-masuk",
      icon: ShieldAlert,
      matchPrefix: true,
      permission: "claims.manage",
    },
    {
      title: "Klaim Paket",
      url: "/dashboard/paket/klaim-paket",
      icon: ShieldAlert,
      matchPrefix: true,
      permission: "claims.view",
      // Disembunyikan untuk staff (claims.manage) - staff pakai "Klaim Masuk".
      excludeIfPermission: "claims.manage",
    },
    {
      title: "Konfirmasi Retur Masuk",
      url: "/dashboard/paket/konfirmasi-retur-masuk",
      icon: Undo2,
      matchPrefix: true,
      permission: "retur-confirmations.manage",
    },
    {
      title: "Konfirmasi Retur",
      url: "/dashboard/paket/konfirmasi-retur",
      icon: Undo2,
      matchPrefix: true,
      permission: "retur-confirmations.view",
      // Disembunyikan untuk staff (retur-confirmations.manage) - staff pakai "Konfirmasi Retur Masuk".
      excludeIfPermission: "retur-confirmations.manage",
    },
    {
      title: "Tiket Bantuan",
      url: "/dashboard/support/tiket-bantuan",
      icon: Ticket,
      exact: true,
      permission: "support.tickets.create",
      // Disembunyikan untuk staff (support.tickets.manage) - staff pakai "Tiket Masuk".
      excludeIfPermission: "support.tickets.manage",
    },
  ],
  wallet: [
    {
      title: "Dompet",
      url: "/dashboard/wallet",
      icon: Wallet,
      matchPrefix: true,
      permissionAny: ["wallet.topup", "wallet.withdraw"],
    },
    {
      title: "Riwayat Dompet",
      url: "/dashboard/wallet/riwayat",
      icon: History,
      exact: true,
      permission: "wallet.view",
    },
    {
      title: "Semua Transaksi",
      url: "/dashboard/wallet/transactions/all",
      icon: Globe,
      exact: true,
      permission: "wallet.transactions.view_all",
    },
    {
      title: "Wallet User",
      url: "/dashboard/wallet/users",
      icon: Users,
      exact: true,
      permission: "wallet.users.view",
    },
    {
      title: "Permintaan withdraw",
      url: "/dashboard/withdraws",
      icon: ArrowDownToLine,
      permission: "withdraws.update",
    },
    {
      title: "Riwayat Kredit",
      url: "/dashboard/akun/riwayat-kredit",
      icon: CreditCard,
      // Match BE: GET /kerja-sama/accounts/{user}/ledger
      // membutuhkan permission:kerja-sama.accounts.view|view-own, bukan users.index.
      permissionAny: ["kerja-sama.accounts.view", "kerja-sama.accounts.view-own"],
      // Riwayat kredit kerja sama cuma relevan untuk akun corporate.
      requiresAccountType: "corporate" as const,
    },
  ],
  sendPackage: [
    {
      title: "Kirim Paket Reguler",
      url: "/dashboard/paket/paket-reguler",
      icon: Truck,
      permission: "expedition.orders.create",
    },    
    {
      title: "Pembayaran Paket",
      url: "/dashboard/paket/pembayaran-paket",
      icon: Wallet,
      // Match BE: GET /list-orders (yang dimuat halaman ini) butuh
      // orders.index, bukan payments.view.
      permission: "orders.index",
    },
    {
      title: "Katalog Produk",
      url: "/dashboard/paket/katalog-produk",
      icon: Boxes,
      permission: "products.index",
    },
    {
      title: "Cancel Order",
      url: "/dashboard/paket/cancel-order",
      icon: PackageX,
      permission: "expedition.orders.cancel",
    },
    {
      title: "Diskon Pengiriman",
      url: "/dashboard/paket/diskon-pengiriman",
      icon: BadgePercent,
      // Halaman ini khusus admin/superadmin (CRUD diskon). discounts.view
      // sengaja juga diberikan ke role user/finance/sales (lihat seeder
      // masing-masing) hanya untuk badge diskon di hasil cek ongkir, bukan
      // untuk akses halaman kelola ini - jadi gate di sini & di halamannya
      // sendiri pakai discounts.create (cuma dipunyai admin/superadmin).
      permission: "discounts.create",
    },
    {
      title: "Flat Ongkir",
      url: "/dashboard/paket/flat-ongkir",
      icon: Tag,
      permission: "flat-shipping-rates.view",
    },
  ],
  navSecondary: [
    // {
    //   title: "Dapatkan Bantuan",
    //   url: "/dashboard/bantuan",
    //   icon: HelpCircleIcon,
    //   permission: "orders.index",
    // },
    {
      title: "Syarat & Ketentuan",
      url: "/dashboard/syarat-dan-ketentuan",
      icon: FileText,
      permission: "orders.index",
    },
    {
      title: "Kritik & Saran",
      url: "/dashboard/kritik-dan-saran",
      icon: MessageCircle,
      permissionAny: ["feedbacks.create", "feedbacks.index"],
    },
  ],
  report: [
    {
      title: "Laporan Pembayaran Paket",
      url: "/dashboard/laporan/laporan-pembayaran-paket",
      icon: ClipboardListIcon,
      permission: "wallet.view",
    },
    {
      title: "Laporan Semua Pembayaran",
      url: "/dashboard/laporan/laporan-semua-pembayaran",
      icon: History,
      permission: "payments.view_all",
    },
    {
      title: "Laporan Pengiriman",
      url: "/dashboard/laporan/laporan-pengiriman",
      icon: FileText,
      permission: "expedition.orders.list",
    },
    {
      title: "Aktivitas Pengiriman",
      url: "/dashboard/laporan/aktivitas-pengiriman",
      icon: Activity,
      permission: "reports.shipping.view",
    },
    {
      title: "Ringkasan Pengiriman",
      url: "/dashboard/laporan/ringkasan-pengiriman",
      icon: Activity,
      permission: "users.index",
      // Section Kredit Kerja Sama di halaman ini cuma relevan untuk akun corporate.
      requiresAccountType: "corporate" as const,
    },
  ],
  downloadReport: [
    {
      title: "Daftar Download",
      url: "/dashboard/download-report",
      icon: Download,
      matchPrefix: true,
      permission: "orders.index",
    },
  ],
  kerjaSama: [
    {
      title: "Customer Corporate",
      url: "/dashboard/kerja-sama/akun",
      icon: Handshake,
      matchPrefix: true,
      permission: "kerja-sama.accounts.view",
    },
    {
      title: "Invoice Customer Corporate",
      url: "/dashboard/kerja-sama/invoices",
      icon: ReceiptText,
      matchPrefix: true,
      permission: "kerja-sama.invoices.view",
    },
  ],
  account: [
    {
      title: "Profil",
      url: "/dashboard/akun/profil",
      icon: User,
      permission: "users.index",
    },
    {
      title: "Rekening",
      url: "/dashboard/akun/rekening",
      icon: Wallet,
      permission: "bank-accounts.index",
    },
  ],
  data: [
    {
      title: "Data Pengirim",
      url: "/dashboard/data/data-pengirim",
      icon: FileSymlink,
      permission: "shipper.index",
    },
    {
      title: "Data Penerima",
      url: "/dashboard/data/data-penerima",
      icon: FileDown,
      permission: "receiver.index",
    },
  ],
  managementUser: [
    {
      title: "Pengaturan ekspedisi",
      url: "/dashboard/expedition/vendor-settings",
      icon: Truck,
      permission: "expedition.settings.update",
    },
    {
      title: "Gateway Pembayaran",
      url: "/dashboard/payment-gateway-settings",
      icon: CreditCard,
      permission: "payments.gateway_settings.update",
    },
    {
      title: "Popup Dashboard",
      url: "/dashboard/dashboard-popup",
      icon: ImageIcon,
      permission: "dashboard-popups.index",
    },
    {
      title: "Banner Slider",
      url: "/dashboard/banner-slider",
      icon: GalleryHorizontal,
      permission: "banners.index",
    },
    {
      title: "Grup Ekspedisi",
      url: "/dashboard/expedition/groups",
      icon: Layers,
      permission: "expedition-groups.view",
    },
    {
      title: "Semua Rekening Bank",
      url: "/dashboard/list-bank-accounts",
      icon: Banknote,
      permission: "bank-accounts.view_all",
    },
    {
      title: "List User",
      url: "/dashboard/users",
      icon: UserRoundSearch,
      permission: "users.store",
    },
    {
      title: "Tambah User",
      url: "/dashboard/users/create",
      icon: UserRoundPlus,
      permission: "users.store",
    },
    {
      title: "Pendaftar Perusahaan",
      url: "/dashboard/users/pendaftar-perusahaan",
      icon: Building2,
      permission: "users.update",
    },
    {
      title: "List Role",
      url: "/dashboard/roles",
      icon: UserCheck,
      permission: "roles.index",
    },
    {
      title: "Tambah Role",
      url: "/dashboard/roles/create",
      icon: UserCog,
      permission: "roles.store",
    },
    {
      title: "List Permission",
      url: "/dashboard/permissions",
      icon: ShieldUser,
      permission: "permissions.index",
    },
    {
      title: "Artikel Blog",
      url: "/dashboard/blog/artikel",
      icon: Newspaper,
      permission: "posts.index",
    },
    {
      title: "Kategori Blog",
      url: "/dashboard/blog/kategori",
      icon: Tag,
      permission: "categories.index",
    },
  ],
};

export type SidebarNavGroupKey = keyof typeof sidebarData;

/** Urutan grup seperti dirender di sidebar, beserta labelnya. */
export const sidebarGroupOrder: { key: SidebarNavGroupKey; label: string }[] = [
  { key: "navMain", label: "Menu Utama" },
  { key: "supportTickets", label: "Bantuan" },
  { key: "sendPackage", label: "Paket" },
  { key: "wallet", label: "Saldo" },
  { key: "report", label: "Laporan" },
  { key: "downloadReport", label: "Download Report" },
  { key: "data", label: "Data Alamat" },
  { key: "kerjaSama", label: "Kerja Sama" },
  { key: "account", label: "Data Akun" },
  { key: "managementUser", label: "Management" },
  { key: "navSecondary", label: "Lainnya" },
];
