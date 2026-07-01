const prisma = require('../utils/prisma');
const { ORDER_STATUS } = require('../utils/orderStatus');
const { getSystemNow, getSimulatedOffset, advanceOneDay } = require('../utils/systemTime');

const ACTIVE_STATUSES = [ORDER_STATUS.SEDANG_DIKEMAS, ORDER_STATUS.MENUNGGU_PENGIRIM, ORDER_STATUS.SEDANG_DIKIRIM];

/**
 * Core overdue routine — finds every order still in an active (non-terminal)
 * status whose dueDate has passed the current simulated time, then performs
 * an auto-return/refund:
 *   1. Order status -> DIKEMBALIKAN (+ status history entry with timestamp)
 *   2. Refund order.total back into the Buyer wallet (+ wallet transaction)
 *   3. Restore product stock for every item in the order
 *   4. Mark isRefunded = true so the Seller income report excludes it and
 *      so this routine can never double-process the same order.
 */
async function processOverdueOrders() {
  const systemNow = await getSystemNow();

  const overdueOrders = await prisma.order.findMany({
    where: {
      status: { in: ACTIVE_STATUSES },
      isRefunded: false,
      dueDate: { lt: systemNow },
    },
    include: { items: true },
  });

  const results = [];

  for (const order of overdueOrders) {
    const updated = await prisma.$transaction(async (tx) => {
      // Re-check inside the transaction to prevent double refund under concurrency
      const fresh = await tx.order.findUnique({ where: { id: order.id } });
      if (!fresh || fresh.isRefunded || ACTIVE_STATUSES.indexOf(fresh.status) === -1) {
        return null;
      }

      const result = await tx.order.update({
        where: { id: order.id },
        data: {
          status: ORDER_STATUS.DIKEMBALIKAN,
          isRefunded: true,
          statusHistory: {
            create: {
              status: ORDER_STATUS.DIKEMBALIKAN,
              note: `Pesanan otomatis dikembalikan karena melewati batas waktu SLA pengiriman (${order.deliveryMethod}).`,
            },
          },
        },
      });

      await tx.wallet.update({
        where: { userId: order.buyerId },
        data: {
          balance: { increment: order.total },
          transactions: {
            create: {
              amount: order.total,
              type: 'REFUND',
              description: `Refund otomatis pesanan #${order.id.slice(-8).toUpperCase()} (overdue)`,
            },
          },
        },
      });

      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
      }

      return result;
    });

    if (updated) results.push(updated);
  }

  return results;
}

// GET /api/admin/dashboard - aggregate monitoring data
async function getDashboard(req, res) {
  try {
    const systemNow = await getSystemNow();

    const [users, stores, products, orders, vouchers, promos, deliveryJobs] = await Promise.all([
      prisma.user.findMany({
        include: { roles: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.store.findMany({
        include: { seller: { select: { username: true } }, _count: { select: { products: true, orders: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.product.findMany({
        include: { store: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.order.findMany({
        include: { buyer: { select: { username: true } }, store: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.voucher.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.promo.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.deliveryJob.findMany({
        include: {
          order: { select: { id: true, status: true, deliveryMethod: true } },
          driver: { select: { username: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
    ]);

    const overdueOrders = orders.filter(
      (o) => ACTIVE_STATUSES.includes(o.status) && o.dueDate && new Date(o.dueDate) < systemNow
    );

    const stats = {
      totalUsers: users.length,
      totalStores: stores.length,
      totalProducts: products.length,
      totalOrders: orders.length,
      totalVouchers: vouchers.length,
      totalPromos: promos.length,
      totalDeliveryJobs: deliveryJobs.length,
      overdueCount: overdueOrders.length,
      ordersByStatus: orders.reduce((acc, o) => {
        acc[o.status] = (acc[o.status] || 0) + 1;
        return acc;
      }, {}),
    };

    return res.json({
      users: users.map((u) => ({
        id: u.id,
        username: u.username,
        email: u.email,
        roles: u.roles.map((r) => r.role),
        createdAt: u.createdAt,
      })),
      stores,
      products,
      orders,
      vouchers,
      promos,
      deliveryJobs,
      overdueOrders,
      stats,
      systemTime: systemNow,
    });
  } catch (err) {
    console.error('getDashboard error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// GET /api/admin/system-time
async function getSystemTimeInfo(req, res) {
  try {
    const systemNow = await getSystemNow();
    const offset = await getSimulatedOffset();
    return res.json({ systemTime: systemNow, simulatedDaysOffset: offset, realTime: new Date() });
  } catch (err) {
    console.error('getSystemTimeInfo error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// POST /api/admin/simulate-next-day
// Advances the simulated clock by one day, then immediately runs the
// overdue routine so the effect can be demonstrated right away.
async function simulateNextDay(req, res) {
  try {
    const newOffset = await advanceOneDay();
    const refundedOrders = await processOverdueOrders();
    const systemNow = await getSystemNow();

    return res.json({
      message: `Waktu sistem dimajukan ke hari ke-${newOffset}.`,
      simulatedDaysOffset: newOffset,
      systemTime: systemNow,
      overdueProcessed: refundedOrders.length,
      refundedOrders,
    });
  } catch (err) {
    console.error('simulateNextDay error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// POST /api/admin/check-overdue
// Runs the overdue routine immediately without advancing simulated time —
// useful if real deployment wall-clock time has already passed a dueDate.
async function checkOverdueNow(req, res) {
  try {
    const refundedOrders = await processOverdueOrders();
    return res.json({
      message: `Pemeriksaan overdue selesai. ${refundedOrders.length} pesanan diproses.`,
      overdueProcessed: refundedOrders.length,
      refundedOrders,
    });
  } catch (err) {
    console.error('checkOverdueNow error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

module.exports = { getDashboard, getSystemTimeInfo, simulateNextDay, checkOverdueNow, processOverdueOrders };
