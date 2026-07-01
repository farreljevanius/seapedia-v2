const prisma = require('../utils/prisma');
const { calculateOrderPricing, getDueDate } = require('../utils/delivery');
const { ORDER_STATUS } = require('../utils/orderStatus');

const VALID_DELIVERY_METHODS = ['INSTANT', 'NEXT_DAY', 'REGULAR'];

// POST /api/buyer/checkout
async function checkout(req, res) {
  try {
    const buyerId = req.user.userId;
    const { addressId, deliveryMethod, voucherCode, promoCode } = req.body;

    if (!VALID_DELIVERY_METHODS.includes(deliveryMethod)) {
      return res.status(400).json({ error: 'Metode pengiriman tidak valid. Pilih INSTANT, NEXT_DAY, atau REGULAR.' });
    }

    const cart = await prisma.cart.findUnique({
      where: { userId: buyerId },
      include: { items: { include: { product: true } } },
    });

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ error: 'Keranjang Anda kosong.' });
    }
    if (!cart.storeId) {
      return res.status(400).json({ error: 'Keranjang tidak terhubung ke toko manapun.' });
    }

    let address = null;
    if (addressId) {
      address = await prisma.address.findUnique({ where: { id: addressId } });
      if (!address || address.userId !== buyerId) {
        return res.status(400).json({ error: 'Alamat pengiriman tidak valid.' });
      }
    } else {
      address = await prisma.address.findFirst({ where: { userId: buyerId, isDefault: true } });
    }
    if (!address) {
      return res.status(400).json({ error: 'Anda harus menambahkan alamat pengiriman sebelum checkout.' });
    }

    for (const item of cart.items) {
      if (item.quantity > item.product.stock) {
        return res.status(400).json({
          error: `Stok "${item.product.name}" tidak mencukupi. Sisa stok: ${item.product.stock}.`,
        });
      }
    }

    let voucher = null;
    let promo = null;
    if (voucherCode) {
      voucher = await prisma.voucher.findUnique({ where: { code: voucherCode.trim().toUpperCase() } });
      if (!voucher) return res.status(400).json({ error: 'Kode voucher tidak ditemukan.' });
      if (voucher.expiresAt < new Date()) return res.status(400).json({ error: 'Voucher sudah kedaluwarsa.' });
      if (voucher.usedCount >= voucher.usageLimit) {
        return res.status(400).json({ error: 'Voucher sudah mencapai batas penggunaan.' });
      }
    }
    if (promoCode) {
      promo = await prisma.promo.findUnique({ where: { code: promoCode.trim().toUpperCase() } });
      if (!promo) return res.status(400).json({ error: 'Kode promo tidak ditemukan.' });
      if (promo.expiresAt < new Date()) return res.status(400).json({ error: 'Promo sudah kedaluwarsa.' });
    }

    const items = cart.items.map((i) => ({ price: i.product.price, quantity: i.quantity }));
    const pricing = calculateOrderPricing(items, deliveryMethod, voucher, promo);

    const wallet = await prisma.wallet.findUnique({ where: { userId: buyerId } });
    if (!wallet || wallet.balance < pricing.total) {
      return res.status(400).json({
        error: `Saldo wallet tidak mencukupi. Total belanja: Rp${pricing.total.toLocaleString('id-ID')}, saldo Anda: Rp${(wallet?.balance ?? 0).toLocaleString('id-ID')}.`,
      });
    }

    const dueDate = getDueDate(deliveryMethod);
    const storeId = cart.storeId;

    const order = await prisma.$transaction(async (tx) => {
      // Re-check stock inside the transaction to guard against race conditions
      for (const item of cart.items) {
        const fresh = await tx.product.findUnique({ where: { id: item.productId } });
        if (!fresh || fresh.stock < item.quantity) {
          throw new Error(`STOCK_INSUFFICIENT::${item.product.name}`);
        }
      }

      const newOrder = await tx.order.create({
        data: {
          buyerId,
          storeId,
          addressId: address.id,
          deliveryMethod,
          voucherCode: voucher?.code ?? null,
          promoCode: promo?.code ?? null,
          subtotal: pricing.subtotal,
          discount: pricing.discount,
          deliveryFee: pricing.deliveryFee,
          tax: pricing.tax,
          total: pricing.total,
          status: ORDER_STATUS.SEDANG_DIKEMAS,
          sellerIncome: pricing.subtotal - pricing.discount,
          dueDate,
          items: {
            create: cart.items.map((i) => ({
              productId: i.productId,
              quantity: i.quantity,
              price: i.product.price,
            })),
          },
          statusHistory: {
            create: { status: ORDER_STATUS.SEDANG_DIKEMAS, note: 'Pesanan dibuat setelah checkout berhasil.' },
          },
        },
        include: { items: { include: { product: true } }, statusHistory: true, store: true },
      });

      for (const item of cart.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } },
        });
      }

      await tx.wallet.update({
        where: { userId: buyerId },
        data: {
          balance: { decrement: pricing.total },
          transactions: {
            create: {
              amount: -pricing.total,
              type: 'PAYMENT',
              description: `Pembayaran pesanan #${newOrder.id.slice(-8).toUpperCase()}`,
            },
          },
        },
      });

      if (voucher) {
        await tx.voucher.update({ where: { id: voucher.id }, data: { usedCount: { increment: 1 } } });
      }

      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      await tx.cart.update({ where: { id: cart.id }, data: { storeId: null } });

      return newOrder;
    });

    return res.status(201).json({ ...order, pricingBreakdown: pricing });
  } catch (err) {
    if (err.message?.startsWith('STOCK_INSUFFICIENT::')) {
      const name = err.message.split('::')[1];
      return res.status(400).json({ error: `Stok "${name}" baru saja habis. Silakan perbarui keranjang Anda.` });
    }
    console.error('checkout error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server saat checkout.' });
  }
}

// GET /api/buyer/orders
async function getBuyerOrders(req, res) {
  try {
    const orders = await prisma.order.findMany({
      where: { buyerId: req.user.userId },
      include: {
        store: { select: { name: true } },
        items: { include: { product: { select: { name: true, imageUrl: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return res.json(orders);
  } catch (err) {
    console.error('getBuyerOrders error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// GET /api/buyer/orders/:id
async function getBuyerOrderById(req, res) {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: {
        store: true,
        address: true,
        driver: { select: { username: true } },
        items: { include: { product: true } },
        statusHistory: { orderBy: { createdAt: 'asc' } },
        deliveryJob: true,
      },
    });
    if (!order || order.buyerId !== req.user.userId) {
      return res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
    }
    return res.json(order);
  } catch (err) {
    console.error('getBuyerOrderById error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// GET /api/buyer/report
async function getBuyerReport(req, res) {
  try {
    const orders = await prisma.order.findMany({ where: { buyerId: req.user.userId } });
    const completed = orders.filter((o) => o.status === ORDER_STATUS.PESANAN_SELESAI);
    const totalSpent = completed.reduce((sum, o) => sum + o.total, 0);
    const byStatus = orders.reduce((acc, o) => {
      acc[o.status] = (acc[o.status] || 0) + 1;
      return acc;
    }, {});

    return res.json({
      totalSpent,
      totalOrders: orders.length,
      completedOrders: completed.length,
      byStatus,
    });
  } catch (err) {
    console.error('getBuyerReport error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// ── SELLER ──────────────────────────────────────────────────

// GET /api/seller/orders
async function getSellerOrders(req, res) {
  try {
    const store = await prisma.store.findUnique({ where: { sellerId: req.user.userId } });
    if (!store) return res.status(404).json({ error: 'Anda belum memiliki toko.' });

    const orders = await prisma.order.findMany({
      where: { storeId: store.id },
      include: {
        buyer: { select: { username: true } },
        items: { include: { product: { select: { name: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return res.json(orders);
  } catch (err) {
    console.error('getSellerOrders error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// GET /api/seller/orders/:id
async function getSellerOrderById(req, res) {
  try {
    const store = await prisma.store.findUnique({ where: { sellerId: req.user.userId } });
    if (!store) return res.status(404).json({ error: 'Anda belum memiliki toko.' });

    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: {
        buyer: { select: { username: true } },
        address: true,
        driver: { select: { username: true } },
        items: { include: { product: true } },
        statusHistory: { orderBy: { createdAt: 'asc' } },
        deliveryJob: true,
      },
    });
    if (!order || order.storeId !== store.id) {
      return res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
    }
    return res.json(order);
  } catch (err) {
    console.error('getSellerOrderById error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// POST /api/seller/orders/:id/process
// Moves SEDANG_DIKEMAS -> MENUNGGU_PENGIRIM and exposes the order to Drivers
// by creating its DeliveryJob row.
async function processOrder(req, res) {
  try {
    const store = await prisma.store.findUnique({ where: { sellerId: req.user.userId } });
    if (!store) return res.status(404).json({ error: 'Anda belum memiliki toko.' });

    const order = await prisma.order.findUnique({ where: { id: req.params.id } });
    if (!order || order.storeId !== store.id) {
      return res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
    }
    if (order.status !== ORDER_STATUS.SEDANG_DIKEMAS) {
      return res.status(400).json({ error: `Pesanan dengan status "${order.status}" tidak dapat diproses lagi.` });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const upd = await tx.order.update({
        where: { id: order.id },
        data: {
          status: ORDER_STATUS.MENUNGGU_PENGIRIM,
          statusHistory: {
            create: {
              status: ORDER_STATUS.MENUNGGU_PENGIRIM,
              note: 'Pesanan telah diproses oleh penjual dan siap diambil kurir.',
            },
          },
        },
      });

      await tx.deliveryJob.create({ data: { orderId: order.id, status: 'AVAILABLE' } });

      return upd;
    });

    return res.json(updated);
  } catch (err) {
    console.error('processOrder error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// GET /api/seller/report
async function getSellerReport(req, res) {
  try {
    const store = await prisma.store.findUnique({ where: { sellerId: req.user.userId } });
    if (!store) return res.status(404).json({ error: 'Anda belum memiliki toko.' });

    const orders = await prisma.order.findMany({ where: { storeId: store.id } });
    // Refunded/returned orders are excluded from confirmed income (Level 6 reversal rule)
    const validIncomeOrders = orders.filter((o) => !o.isRefunded);
    const totalIncome = validIncomeOrders.reduce((sum, o) => sum + o.sellerIncome, 0);
    const byStatus = orders.reduce((acc, o) => {
      acc[o.status] = (acc[o.status] || 0) + 1;
      return acc;
    }, {});

    return res.json({
      totalIncome,
      totalOrders: orders.length,
      refundedOrders: orders.filter((o) => o.isRefunded).length,
      byStatus,
    });
  } catch (err) {
    console.error('getSellerReport error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

module.exports = {
  checkout,
  getBuyerOrders,
  getBuyerOrderById,
  getBuyerReport,
  getSellerOrders,
  getSellerOrderById,
  processOrder,
  getSellerReport,
};
