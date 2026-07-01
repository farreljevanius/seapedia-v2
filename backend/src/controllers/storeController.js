const prisma = require('../utils/prisma');

// POST /api/seller/store (create or update store - upsert behavior)
async function upsertStore(req, res) {
  try {
    const sellerId = req.user.userId;
    const { name, description } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Nama toko wajib diisi.' });
    }

    const trimmedName = name.trim();

    // Uniqueness check (excluding own store if updating)
    const existing = await prisma.store.findUnique({ where: { name: trimmedName } });
    const myStore = await prisma.store.findUnique({ where: { sellerId } });

    if (existing && existing.sellerId !== sellerId) {
      return res.status(400).json({ error: 'Nama toko sudah digunakan oleh seller lain.' });
    }

    let store;
    if (myStore) {
      store = await prisma.store.update({
        where: { sellerId },
        data: { name: trimmedName, description },
      });
    } else {
      store = await prisma.store.create({
        data: { sellerId, name: trimmedName, description },
      });
    }

    return res.status(200).json(store);
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(400).json({ error: 'Nama toko sudah digunakan.' });
    }
    console.error('upsertStore error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// GET /api/seller/store/me
async function getMyStore(req, res) {
  try {
    const store = await prisma.store.findUnique({
      where: { sellerId: req.user.userId },
      include: { _count: { select: { products: true, orders: true } } },
    });
    if (!store) return res.status(404).json({ error: 'Anda belum memiliki toko. Silakan buat toko terlebih dahulu.' });
    return res.json(store);
  } catch (err) {
    console.error('getMyStore error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

module.exports = { upsertStore, getMyStore };
