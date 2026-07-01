const prisma = require('../utils/prisma');
const { ORDER_STATUS } = require('../utils/orderStatus');
const { getDriverEarning } = require('../utils/delivery');

// GET /api/driver/jobs - jobs available to take
async function findJobs(req, res) {
  try {
    const jobs = await prisma.deliveryJob.findMany({
      where: { status: 'AVAILABLE' },
      include: {
        order: {
          include: {
            store: { select: { name: true } },
            address: true,
            items: { include: { product: { select: { name: true } } } },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
    return res.json(jobs);
  } catch (err) {
    console.error('findJobs error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// GET /api/driver/jobs/:id
async function getJobDetail(req, res) {
  try {
    const job = await prisma.deliveryJob.findUnique({
      where: { id: req.params.id },
      include: {
        order: {
          include: {
            store: true,
            address: true,
            buyer: { select: { username: true } },
            items: { include: { product: true } },
          },
        },
      },
    });
    if (!job) return res.status(404).json({ error: 'Job tidak ditemukan.' });
    return res.json(job);
  } catch (err) {
    console.error('getJobDetail error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// POST /api/driver/jobs/:id/take
// Race-safe: uses a conditional updateMany (status must still be AVAILABLE)
// so two Drivers cannot take the same order at the same time.
async function takeJob(req, res) {
  try {
    const driverId = req.user.userId;
    const jobId = req.params.id;

    const job = await prisma.deliveryJob.findUnique({ where: { id: jobId }, include: { order: true } });
    if (!job) return res.status(404).json({ error: 'Job tidak ditemukan.' });

    if (job.status !== 'AVAILABLE') {
      return res.status(409).json({ error: 'Job ini sudah diambil oleh kurir lain.' });
    }

    const result = await prisma.$transaction(async (tx) => {
      const claim = await tx.deliveryJob.updateMany({
        where: { id: jobId, status: 'AVAILABLE' }, // conditional guard
        data: { status: 'TAKEN', driverId, takenAt: new Date() },
      });

      if (claim.count === 0) {
        throw new Error('JOB_ALREADY_TAKEN');
      }

      const order = await tx.order.update({
        where: { id: job.orderId },
        data: {
          driverId,
          status: ORDER_STATUS.SEDANG_DIKIRIM,
          statusHistory: {
            create: { status: ORDER_STATUS.SEDANG_DIKIRIM, note: 'Kurir telah mengambil pesanan untuk diantar.' },
          },
        },
      });

      return order;
    });

    return res.json(result);
  } catch (err) {
    if (err.message === 'JOB_ALREADY_TAKEN') {
      return res.status(409).json({ error: 'Job ini baru saja diambil oleh kurir lain.' });
    }
    console.error('takeJob error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// POST /api/driver/jobs/:id/complete
async function completeJob(req, res) {
  try {
    const driverId = req.user.userId;
    const job = await prisma.deliveryJob.findUnique({ where: { id: req.params.id }, include: { order: true } });

    if (!job) return res.status(404).json({ error: 'Job tidak ditemukan.' });
    if (job.driverId !== driverId) {
      return res.status(403).json({ error: 'Anda hanya dapat menyelesaikan job milik Anda sendiri.' });
    }
    if (job.status !== 'TAKEN') {
      return res.status(400).json({ error: 'Job ini tidak dalam status sedang diantar.' });
    }

    const earning = getDriverEarning(job.order.deliveryFee);

    const result = await prisma.$transaction(async (tx) => {
      await tx.deliveryJob.update({
        where: { id: job.id },
        data: { status: 'COMPLETED', completedAt: new Date(), earning },
      });

      const order = await tx.order.update({
        where: { id: job.orderId },
        data: {
          status: ORDER_STATUS.PESANAN_SELESAI,
          driverEarning: earning,
          statusHistory: {
            create: { status: ORDER_STATUS.PESANAN_SELESAI, note: 'Kurir mengonfirmasi pesanan telah sampai tujuan.' },
          },
        },
      });

      return order;
    });

    return res.json({ ...result, earning });
  } catch (err) {
    console.error('completeJob error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// GET /api/driver/dashboard - active job, history, earnings
async function getDashboard(req, res) {
  try {
    const driverId = req.user.userId;

    const [activeJob, history] = await Promise.all([
      prisma.deliveryJob.findFirst({
        where: { driverId, status: 'TAKEN' },
        include: {
          order: { include: { store: { select: { name: true } }, address: true, buyer: { select: { username: true } } } },
        },
      }),
      prisma.deliveryJob.findMany({
        where: { driverId, status: 'COMPLETED' },
        include: { order: { include: { store: { select: { name: true } } } } },
        orderBy: { completedAt: 'desc' },
      }),
    ]);

    const totalEarnings = history.reduce((sum, j) => sum + j.earning, 0);

    return res.json({
      activeJob,
      history,
      totalEarnings,
      completedJobsCount: history.length,
    });
  } catch (err) {
    console.error('getDashboard error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

module.exports = { findJobs, getJobDetail, takeJob, completeJob, getDashboard };
