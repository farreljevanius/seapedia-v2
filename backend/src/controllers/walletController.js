const prisma = require('../utils/prisma');

// GET /api/buyer/wallet
async function getWallet(req, res) {
  try {
    const wallet = await prisma.wallet.findUnique({
      where: { userId: req.user.userId },
      include: { transactions: { orderBy: { createdAt: 'desc' }, take: 50 } },
    });
    if (!wallet) return res.status(404).json({ error: 'Wallet tidak ditemukan.' });
    return res.json(wallet);
  } catch (err) {
    console.error('getWallet error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// POST /api/buyer/wallet/topup (dummy simulation)
async function topUp(req, res) {
  try {
    const { amount } = req.body;
    const amountNum = Number(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      return res.status(400).json({ error: 'Jumlah top up harus lebih dari 0.' });
    }
    if (amountNum > 100000000) {
      return res.status(400).json({ error: 'Jumlah top up maksimal Rp100.000.000 per transaksi.' });
    }

    const wallet = await prisma.wallet.update({
      where: { userId: req.user.userId },
      data: {
        balance: { increment: amountNum },
        transactions: {
          create: {
            amount: amountNum,
            type: 'TOPUP',
            description: 'Top up saldo (simulasi)',
          },
        },
      },
      include: { transactions: { orderBy: { createdAt: 'desc' }, take: 10 } },
    });

    return res.json(wallet);
  } catch (err) {
    console.error('topUp error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

module.exports = { getWallet, topUp };
