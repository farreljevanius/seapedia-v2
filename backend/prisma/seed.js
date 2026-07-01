const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // System config
  await prisma.systemConfig.upsert({
    where: { id: 'main' },
    update: {},
    create: { id: 'main', simulatedDaysOffset: 0 },
  });

  // ── ADMIN ──────────────────────────────────────────────
  const adminPassword = await bcrypt.hash('admin123', 10);
  await prisma.user.upsert({
    where: { email: 'admin@seapedia.com' },
    update: {},
    create: {
      username: 'admin',
      email: 'admin@seapedia.com',
      password: adminPassword,
      roles: { create: [{ role: 'ADMIN' }] },
    },
  });

  // ── SELLER ─────────────────────────────────────────────
  const sellerPassword = await bcrypt.hash('seller123', 10);
  const seller = await prisma.user.upsert({
    where: { email: 'seller@seapedia.com' },
    update: {},
    create: {
      username: 'seller1',
      email: 'seller@seapedia.com',
      password: sellerPassword,
      roles: { create: [{ role: 'SELLER' }] },
    },
  });

  const store = await prisma.store.upsert({
    where: { sellerId: seller.id },
    update: {},
    create: {
      sellerId: seller.id,
      name: 'Elektronik Jaya Store',
      description: 'Toko elektronik terpercaya dengan produk berkualitas tinggi dan harga terjangkau.',
    },
  });

  // Products for the store
  const products = [
    {
      name: 'Laptop Gaming Pro X15',
      description: 'Laptop gaming bertenaga tinggi dengan RTX 4060, RAM 16GB, SSD 512GB. Ideal untuk gaming, editing video, dan kerja kreatif.',
      price: 15000000,
      stock: 8,
      imageUrl: 'https://picsum.photos/seed/laptop1/640/480',
    },
    {
      name: 'Smartphone Ultra 5G',
      description: 'Smartphone flagship dengan kamera 108MP, layar AMOLED 120Hz, baterai 5000mAh, dan konektivitas 5G.',
      price: 8500000,
      stock: 20,
      imageUrl: 'https://picsum.photos/seed/phone1/640/480',
    },
    {
      name: 'Earphone TWS Pro',
      description: 'Earphone true wireless dengan Active Noise Cancelling, driver 10mm, latensi rendah untuk gaming.',
      price: 850000,
      stock: 45,
      imageUrl: 'https://picsum.photos/seed/earphone1/640/480',
    },
    {
      name: 'Mechanical Keyboard RGB',
      description: 'Keyboard mekanikal dengan switch Cherry MX Red, backlight RGB per-key, anti-ghosting, cocok untuk gaming dan produktivitas.',
      price: 1200000,
      stock: 15,
      imageUrl: 'https://picsum.photos/seed/keyboard1/640/480',
    },
    {
      name: 'Monitor 27" IPS 144Hz',
      description: 'Monitor gaming 27 inci dengan panel IPS, refresh rate 144Hz, response time 1ms, koneksi HDMI dan DisplayPort.',
      price: 4200000,
      stock: 6,
      imageUrl: 'https://picsum.photos/seed/monitor1/640/480',
    },
    {
      name: 'USB-C Hub 7-in-1',
      description: 'Hub USB-C dengan port HDMI 4K, USB 3.0 x3, SD card reader, microSD, PD charging 100W.',
      price: 350000,
      stock: 30,
      imageUrl: 'https://picsum.photos/seed/hub1/640/480',
    },
  ];

  for (const p of products) {
    await prisma.product.create({ data: { storeId: store.id, ...p } });
  }

  // ── SECOND SELLER ──────────────────────────────────────
  const seller2Password = await bcrypt.hash('seller123', 10);
  const seller2 = await prisma.user.upsert({
    where: { email: 'seller2@seapedia.com' },
    update: {},
    create: {
      username: 'seller2',
      email: 'seller2@seapedia.com',
      password: seller2Password,
      roles: { create: [{ role: 'SELLER' }] },
    },
  });

  const store2 = await prisma.store.upsert({
    where: { sellerId: seller2.id },
    update: {},
    create: {
      sellerId: seller2.id,
      name: 'Fashion Nusantara',
      description: 'Koleksi pakaian dan aksesoris fashion terkini dengan bahan premium lokal.',
    },
  });

  const fashionProducts = [
    {
      name: 'Kemeja Batik Premium',
      description: 'Kemeja batik tulis motif kawung premium, bahan katun combed 30s, tersedia berbagai ukuran S-XXL.',
      price: 285000,
      stock: 50,
      imageUrl: 'https://picsum.photos/seed/batik1/640/480',
    },
    {
      name: 'Tas Kulit Genuine Leather',
      description: 'Tas kulit asli sapi full grain, jahitan rapi, desain minimalis cocok untuk pria dan wanita.',
      price: 750000,
      stock: 12,
      imageUrl: 'https://picsum.photos/seed/bag1/640/480',
    },
    {
      name: 'Sepatu Sneakers Lokal',
      description: 'Sneakers original brand lokal, sol karet anti-slip, upper canvas premium, tersedia ukuran 36-44.',
      price: 420000,
      stock: 25,
      imageUrl: 'https://picsum.photos/seed/shoes1/640/480',
    },
  ];

  for (const p of fashionProducts) {
    await prisma.product.create({ data: { storeId: store2.id, ...p } });
  }

  // ── BUYER ──────────────────────────────────────────────
  const buyerPassword = await bcrypt.hash('buyer123', 10);
  const buyer = await prisma.user.upsert({
    where: { email: 'buyer@seapedia.com' },
    update: {},
    create: {
      username: 'buyer1',
      email: 'buyer@seapedia.com',
      password: buyerPassword,
      roles: { create: [{ role: 'BUYER' }] },
    },
  });

  await prisma.wallet.upsert({
    where: { userId: buyer.id },
    update: {},
    create: {
      userId: buyer.id,
      balance: 50000000,
      transactions: {
        create: [
          { amount: 50000000, type: 'TOPUP', description: 'Top up awal demo' },
        ],
      },
    },
  });

  await prisma.cart.upsert({
    where: { userId: buyer.id },
    update: {},
    create: { userId: buyer.id },
  });

  const existingAddress = await prisma.address.findFirst({ where: { userId: buyer.id } });
  if (!existingAddress) {
    await prisma.address.create({
      data: {
        userId: buyer.id,
        label: 'Rumah',
        detail: 'Jl. Raya Darmo No. 21, Kel. Darmo, Kec. Wonokromo, Surabaya 60264',
        isDefault: true,
      },
    });
  }

  // ── DRIVER ─────────────────────────────────────────────
  const driverPassword = await bcrypt.hash('driver123', 10);
  await prisma.user.upsert({
    where: { email: 'driver@seapedia.com' },
    update: {},
    create: {
      username: 'driver1',
      email: 'driver@seapedia.com',
      password: driverPassword,
      roles: { create: [{ role: 'DRIVER' }] },
    },
  });

  // ── MULTI-ROLE USER ────────────────────────────────────
  const multiPassword = await bcrypt.hash('multi123', 10);
  const multiUser = await prisma.user.upsert({
    where: { email: 'multi@seapedia.com' },
    update: {},
    create: {
      username: 'multirole',
      email: 'multi@seapedia.com',
      password: multiPassword,
      roles: {
        create: [{ role: 'SELLER' }, { role: 'BUYER' }, { role: 'DRIVER' }],
      },
    },
  });

  await prisma.wallet.upsert({
    where: { userId: multiUser.id },
    update: {},
    create: {
      userId: multiUser.id,
      balance: 20000000,
      transactions: {
        create: [{ amount: 20000000, type: 'TOPUP', description: 'Top up awal demo' }],
      },
    },
  });

  await prisma.cart.upsert({
    where: { userId: multiUser.id },
    update: {},
    create: { userId: multiUser.id },
  });

  // ── VOUCHERS ───────────────────────────────────────────
  const voucherExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  const voucherData = [
    { code: 'SAVE10', discount: 10, type: 'PERCENTAGE', expiresAt: voucherExpiry, usageLimit: 100 },
    { code: 'DISC50K', discount: 50000, type: 'FIXED', expiresAt: voucherExpiry, usageLimit: 50 },
    { code: 'HEMAT20', discount: 20, type: 'PERCENTAGE', expiresAt: voucherExpiry, usageLimit: 30 },
  ];
  for (const v of voucherData) {
    await prisma.voucher.upsert({ where: { code: v.code }, update: {}, create: v });
  }

  // ── PROMOS ─────────────────────────────────────────────
  const promoExpiry = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000);
  const promoData = [
    { code: 'PROMO20', discount: 20, type: 'PERCENTAGE', expiresAt: promoExpiry },
    { code: 'NEWUSER', discount: 100000, type: 'FIXED', expiresAt: promoExpiry },
  ];
  for (const p of promoData) {
    await prisma.promo.upsert({ where: { code: p.code }, update: {}, create: p });
  }

  // ── PUBLIC REVIEWS ─────────────────────────────────────
  const reviewCount = await prisma.review.count();
  if (reviewCount === 0) {
    await prisma.review.createMany({
      data: [
        { reviewerName: 'Andi Pratama', rating: 5, comment: 'Platform yang sangat mudah digunakan! Pengalaman belanja online yang menyenangkan dan aman.' },
        { reviewerName: 'Dewi Rahayu', rating: 5, comment: 'SEAPEDIA luar biasa! Pilihan produknya banyak, pengiriman cepat. Sudah jadi langganan saya.' },
        { reviewerName: 'Budi Santoso', rating: 4, comment: 'Sangat memudahkan berbelanja online. Dashboard seller juga intuitif untuk mengelola toko.' },
        { reviewerName: 'Fitri Wulandari', rating: 5, comment: 'Aplikasi yang rapi dan profesional. Proses checkout mudah dan transparan soal biaya.' },
        { reviewerName: 'Rizky Maulana', rating: 4, comment: 'Fitur tracking order sangat membantu. Bisa pantau status pesanan secara real-time.' },
      ],
    });
  }

  console.log('\n✅ Seed selesai! Akun demo:\n');
  console.log('  Admin:   admin@seapedia.com    / admin123');
  console.log('  Seller:  seller@seapedia.com   / seller123');
  console.log('  Seller2: seller2@seapedia.com  / seller123');
  console.log('  Buyer:   buyer@seapedia.com    / buyer123');
  console.log('  Driver:  driver@seapedia.com   / driver123');
  console.log('  Multi:   multi@seapedia.com    / multi123  (Seller+Buyer+Driver)\n');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
