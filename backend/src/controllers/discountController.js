const prisma = require('../utils/prisma');

// ── ADMIN: Voucher management ──────────────────────────────

// POST /api/admin/vouchers
async function createVoucher(req, res) {
  try {
    const { code, discount, type, expiresAt, usageLimit } = req.body;
    if (!code || discount === undefined || !expiresAt || usageLimit === undefined) {
      return res.status(400).json({ error: 'code, discount, expiresAt, dan usageLimit wajib diisi.' });
    }
    const discountNum = Number(discount);
    const usageLimitNum = Number(usageLimit);
    if (isNaN(discountNum) || discountNum <= 0) return res.status(400).json({ error: 'discount harus lebih dari 0.' });
    if (isNaN(usageLimitNum) || usageLimitNum < 1) return res.status(400).json({ error: 'usageLimit minimal 1.' });

    const voucher = await prisma.voucher.create({
      data: {
        code: code.trim().toUpperCase(),
        discount: discountNum,
        type: type === 'FIXED' ? 'FIXED' : 'PERCENTAGE',
        expiresAt: new Date(expiresAt),
        usageLimit: usageLimitNum,
      },
    });
    return res.status(201).json(voucher);
  } catch (err) {
    if (err.code === 'P2002') return res.status(400).json({ error: 'Kode voucher sudah digunakan.' });
    console.error('createVoucher error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// GET /api/admin/vouchers (also usable for public listing in UI)
async function getVouchers(req, res) {
  try {
    const vouchers = await prisma.voucher.findMany({ orderBy: { createdAt: 'desc' } });
    return res.json(vouchers);
  } catch (err) {
    console.error('getVouchers error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// GET /api/admin/vouchers/:id
async function getVoucherById(req, res) {
  try {
    const voucher = await prisma.voucher.findUnique({ where: { id: req.params.id } });
    if (!voucher) return res.status(404).json({ error: 'Voucher tidak ditemukan.' });
    return res.json(voucher);
  } catch (err) {
    console.error('getVoucherById error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// ── ADMIN: Promo management ────────────────────────────────

// POST /api/admin/promos
async function createPromo(req, res) {
  try {
    const { code, discount, type, expiresAt } = req.body;
    if (!code || discount === undefined || !expiresAt) {
      return res.status(400).json({ error: 'code, discount, dan expiresAt wajib diisi.' });
    }
    const discountNum = Number(discount);
    if (isNaN(discountNum) || discountNum <= 0) return res.status(400).json({ error: 'discount harus lebih dari 0.' });

    const promo = await prisma.promo.create({
      data: {
        code: code.trim().toUpperCase(),
        discount: discountNum,
        type: type === 'FIXED' ? 'FIXED' : 'PERCENTAGE',
        expiresAt: new Date(expiresAt),
      },
    });
    return res.status(201).json(promo);
  } catch (err) {
    if (err.code === 'P2002') return res.status(400).json({ error: 'Kode promo sudah digunakan.' });
    console.error('createPromo error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// GET /api/admin/promos
async function getPromos(req, res) {
  try {
    const promos = await prisma.promo.findMany({ orderBy: { createdAt: 'desc' } });
    return res.json(promos);
  } catch (err) {
    console.error('getPromos error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// GET /api/admin/promos/:id
async function getPromoById(req, res) {
  try {
    const promo = await prisma.promo.findUnique({ where: { id: req.params.id } });
    if (!promo) return res.status(404).json({ error: 'Promo tidak ditemukan.' });
    return res.json(promo);
  } catch (err) {
    console.error('getPromoById error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// POST /api/discounts/validate  { voucherCode?, promoCode?, subtotal }
// Used by the checkout page to preview the discount effect before confirming.
//
// Business rule: Vouchers AND Promos MAY be combined in SEAPEDIA. The Voucher
// is applied first against the subtotal, then the Promo is applied against
// the post-voucher amount. This order is fixed and documented in README.md.
async function validateDiscount(req, res) {
  try {
    const { voucherCode, promoCode, subtotal } = req.body;
    const subtotalNum = Number(subtotal) || 0;
    const result = { voucher: null, promo: null, voucherDiscount: 0, promoDiscount: 0, errors: [] };

    if (voucherCode) {
      const voucher = await prisma.voucher.findUnique({ where: { code: voucherCode.trim().toUpperCase() } });
      if (!voucher) {
        result.errors.push('Kode voucher tidak ditemukan.');
      } else if (voucher.expiresAt < new Date()) {
        result.errors.push('Voucher sudah kedaluwarsa.');
      } else if (voucher.usedCount >= voucher.usageLimit) {
        result.errors.push('Voucher sudah mencapai batas penggunaan.');
      } else {
        result.voucher = voucher;
        result.voucherDiscount =
          voucher.type === 'PERCENTAGE' ? (subtotalNum * voucher.discount) / 100 : voucher.discount;
      }
    }

    if (promoCode) {
      const promo = await prisma.promo.findUnique({ where: { code: promoCode.trim().toUpperCase() } });
      if (!promo) {
        result.errors.push('Kode promo tidak ditemukan.');
      } else if (promo.expiresAt < new Date()) {
        result.errors.push('Promo sudah kedaluwarsa.');
      } else {
        result.promo = promo;
        const base = subtotalNum - result.voucherDiscount;
        result.promoDiscount = promo.type === 'PERCENTAGE' ? (base * promo.discount) / 100 : promo.discount;
      }
    }

    result.totalDiscount = Math.round(result.voucherDiscount + result.promoDiscount);
    return res.json(result);
  } catch (err) {
    console.error('validateDiscount error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

module.exports = {
  createVoucher,
  getVouchers,
  getVoucherById,
  createPromo,
  getPromos,
  getPromoById,
  validateDiscount,
};
