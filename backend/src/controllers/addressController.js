const prisma = require('../utils/prisma');

// GET /api/buyer/addresses
async function getAddresses(req, res) {
  try {
    const addresses = await prisma.address.findMany({
      where: { userId: req.user.userId },
      orderBy: { isDefault: 'desc' },
    });
    return res.json(addresses);
  } catch (err) {
    console.error('getAddresses error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// POST /api/buyer/addresses
async function createAddress(req, res) {
  try {
    const { label, detail, isDefault } = req.body;
    if (!label || !detail) {
      return res.status(400).json({ error: 'Label dan detail alamat wajib diisi.' });
    }

    if (isDefault) {
      await prisma.address.updateMany({
        where: { userId: req.user.userId },
        data: { isDefault: false },
      });
    }

    const address = await prisma.address.create({
      data: {
        userId: req.user.userId,
        label: label.trim(),
        detail: detail.trim(),
        isDefault: Boolean(isDefault),
      },
    });
    return res.status(201).json(address);
  } catch (err) {
    console.error('createAddress error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// PUT /api/buyer/addresses/:id
async function updateAddress(req, res) {
  try {
    const address = await prisma.address.findUnique({ where: { id: req.params.id } });
    if (!address || address.userId !== req.user.userId) {
      return res.status(404).json({ error: 'Alamat tidak ditemukan.' });
    }

    const { label, detail, isDefault } = req.body;
    if (isDefault) {
      await prisma.address.updateMany({
        where: { userId: req.user.userId },
        data: { isDefault: false },
      });
    }

    const updated = await prisma.address.update({
      where: { id: address.id },
      data: {
        ...(label !== undefined && { label: label.trim() }),
        ...(detail !== undefined && { detail: detail.trim() }),
        ...(isDefault !== undefined && { isDefault: Boolean(isDefault) }),
      },
    });
    return res.json(updated);
  } catch (err) {
    console.error('updateAddress error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// DELETE /api/buyer/addresses/:id
async function deleteAddress(req, res) {
  try {
    const address = await prisma.address.findUnique({ where: { id: req.params.id } });
    if (!address || address.userId !== req.user.userId) {
      return res.status(404).json({ error: 'Alamat tidak ditemukan.' });
    }
    await prisma.address.delete({ where: { id: address.id } });
    return res.json({ message: 'Alamat berhasil dihapus.' });
  } catch (err) {
    console.error('deleteAddress error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

module.exports = { getAddresses, createAddress, updateAddress, deleteAddress };
