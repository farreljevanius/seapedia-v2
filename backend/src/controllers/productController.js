const prisma = require('../utils/prisma');

// GET /api/seller/products - list products owned by logged-in seller
async function getMyProducts(req, res) {
  try {
    const store = await prisma.store.findUnique({ where: { sellerId: req.user.userId } });
    if (!store) return res.status(404).json({ error: 'Anda belum memiliki toko.' });

    const products = await prisma.product.findMany({
      where: { storeId: store.id },
      orderBy: { createdAt: 'desc' },
    });
    return res.json(products);
  } catch (err) {
    console.error('getMyProducts error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// POST /api/seller/products
async function createProduct(req, res) {
  try {
    const store = await prisma.store.findUnique({ where: { sellerId: req.user.userId } });
    if (!store) return res.status(400).json({ error: 'Buat toko terlebih dahulu sebelum menambah produk.' });

    const { name, description, price, stock, imageUrl } = req.body;

    if (!name || !name.trim()) return res.status(400).json({ error: 'Nama produk wajib diisi.' });
    const priceNum = Number(price);
    const stockNum = Number(stock);
    if (isNaN(priceNum) || priceNum <= 0) return res.status(400).json({ error: 'Harga produk harus lebih dari 0.' });
    if (isNaN(stockNum) || stockNum < 0) return res.status(400).json({ error: 'Stok tidak boleh negatif.' });

    const product = await prisma.product.create({
      data: {
        storeId: store.id,
        name: name.trim(),
        description: description?.trim() ?? '',
        price: priceNum,
        stock: stockNum,
        imageUrl: imageUrl || `https://picsum.photos/seed/${Date.now()}/640/480`,
      },
    });
    return res.status(201).json(product);
  } catch (err) {
    console.error('createProduct error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// PUT /api/seller/products/:id
async function updateProduct(req, res) {
  try {
    const store = await prisma.store.findUnique({ where: { sellerId: req.user.userId } });
    if (!store) return res.status(404).json({ error: 'Anda belum memiliki toko.' });

    const product = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!product) return res.status(404).json({ error: 'Produk tidak ditemukan.' });
    if (product.storeId !== store.id) {
      return res.status(403).json({ error: 'Anda hanya dapat mengubah produk milik toko Anda sendiri.' });
    }

    const { name, description, price, stock, imageUrl, isActive } = req.body;
    const data = {};
    if (name !== undefined) data.name = name.trim();
    if (description !== undefined) data.description = description.trim();
    if (price !== undefined) {
      const priceNum = Number(price);
      if (isNaN(priceNum) || priceNum <= 0) return res.status(400).json({ error: 'Harga produk harus lebih dari 0.' });
      data.price = priceNum;
    }
    if (stock !== undefined) {
      const stockNum = Number(stock);
      if (isNaN(stockNum) || stockNum < 0) return res.status(400).json({ error: 'Stok tidak boleh negatif.' });
      data.stock = stockNum;
    }
    if (imageUrl !== undefined) data.imageUrl = imageUrl;
    if (isActive !== undefined) data.isActive = Boolean(isActive);

    const updated = await prisma.product.update({ where: { id: product.id }, data });
    return res.json(updated);
  } catch (err) {
    console.error('updateProduct error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// DELETE /api/seller/products/:id
async function deleteProduct(req, res) {
  try {
    const store = await prisma.store.findUnique({ where: { sellerId: req.user.userId } });
    if (!store) return res.status(404).json({ error: 'Anda belum memiliki toko.' });

    const product = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!product) return res.status(404).json({ error: 'Produk tidak ditemukan.' });
    if (product.storeId !== store.id) {
      return res.status(403).json({ error: 'Anda hanya dapat menghapus produk milik toko Anda sendiri.' });
    }

    // Soft-delete to preserve order history integrity
    await prisma.product.update({ where: { id: product.id }, data: { isActive: false } });
    return res.json({ message: 'Produk berhasil dihapus.' });
  } catch (err) {
    console.error('deleteProduct error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

module.exports = { getMyProducts, createProduct, updateProduct, deleteProduct };
