export const ORDER_STATUS_LABELS = {
  SEDANG_DIKEMAS: 'Sedang Dikemas',
  MENUNGGU_PENGIRIM: 'Menunggu Pengirim',
  SEDANG_DIKIRIM: 'Sedang Dikirim',
  PESANAN_SELESAI: 'Pesanan Selesai',
  DIKEMBALIKAN: 'Dikembalikan',
};

export const ORDER_STATUS_COLORS = {
  SEDANG_DIKEMAS: 'bg-amber-100 text-amber-800',
  MENUNGGU_PENGIRIM: 'bg-blue-100 text-blue-800',
  SEDANG_DIKIRIM: 'bg-harbor-light text-harbor-dark',
  PESANAN_SELESAI: 'bg-emerald-100 text-emerald-800',
  DIKEMBALIKAN: 'bg-rose-100 text-rose-800',
};

export const ORDER_STATUS_FLOW = [
  'SEDANG_DIKEMAS',
  'MENUNGGU_PENGIRIM',
  'SEDANG_DIKIRIM',
  'PESANAN_SELESAI',
];

export const DELIVERY_METHOD_LABELS = {
  INSTANT: 'Instant',
  NEXT_DAY: 'Next Day',
  REGULAR: 'Regular',
};

export const DELIVERY_METHOD_INFO = {
  INSTANT: { fee: 25000, sla: '1 hari', desc: 'Pengiriman tercepat untuk kebutuhan mendesak.' },
  NEXT_DAY: { fee: 15000, sla: '2 hari', desc: 'Tiba keesokan harinya dengan harga lebih hemat.' },
  REGULAR: { fee: 8000, sla: '5 hari', desc: 'Pilihan paling ekonomis untuk pengiriman santai.' },
};

export const ROLE_META = {
  ADMIN: { label: 'Admin', color: 'role-admin', bg: 'bg-role-adminLight', text: 'text-role-admin', path: '/admin' },
  SELLER: { label: 'Seller', color: 'role-seller', bg: 'bg-role-sellerLight', text: 'text-role-seller', path: '/seller' },
  BUYER: { label: 'Buyer', color: 'role-buyer', bg: 'bg-role-buyerLight', text: 'text-role-buyer', path: '/buyer' },
  DRIVER: { label: 'Driver', color: 'role-driver', bg: 'bg-role-driverLight', text: 'text-role-driver', path: '/driver' },
};
