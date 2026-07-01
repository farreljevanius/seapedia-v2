const prisma = require('../utils/prisma');

async function getOrCreateCart(userId) {
  let cart = await prisma.cart.findUnique({ where: { userId } });
  if (!cart) cart = await prisma.cart.create({ data: { userId } });
  return cart;
}

// GET /api/buyer/cart
async function getCart(req, res) {
  try {
    const cart = await prisma.cart.findUnique({
      where: { userId: req.user.userId },
      include: {
        store: { select: { id: true, name: true } },
        items: { include: { product: true }, orderBy: { id: 'asc' } },
      },
    });
    if (!cart) return res.json({ items: [], store: null, summary: { subtotal: 0, itemCount: 0 } });

    const subtotal = cart.items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
    const itemCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);

    return res.json({ ...cart, summary: { subtotal, itemCount } });
  } catch (err) {
    console.error('getCart error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// POST /api/buyer/cart/items  { productId, quantity }
async function addItem(req, res) {
  try {
    const { productId, quantity = 1 } = req.body;
    const qty = Number(quantity);
    if (!productId || isNaN(qty) || qty < 1) {
      return res.status(400).json({ error: 'productId dan quantity (>=1) wajib diisi.' });
    }

    const product = await prisma.product.findFirst({ where: { id: productId, isActive: true } });
    if (!product) return res.status(404).json({ error: 'Produk tidak ditemukan.' });

    const cart = await getOrCreateCart(req.user.userId);

    // ── SINGLE-STORE CHECKOUT RULE ──
    // One cart may only contain products from one store. If the cart already
    // has a store assigned and the new product is from a different store,
    // reject the request and ask the buyer to clear the cart first.
    if (cart.storeId && cart.storeId !== product.storeId) {
      const currentStore = await prisma.store.findUnique({ where: { id: cart.storeId } });
      return res.status(409).json({
        error: `Keranjang Anda berisi produk dari toko "${currentStore?.name}". SEAPEDIA menerapkan checkout satu toko per keranjang — kosongkan keranjang terlebih dahulu untuk berbelanja dari toko lain.`,
        code: 'DIFFERENT_STORE',
        currentStoreName: currentStore?.name,
      });
    }

    if (product.stock < qty) {
      return res.status(400).json({ error: `Stok tidak mencukupi. Sisa stok: ${product.stock}.` });
    }

    // Assign store to cart if empty
    if (!cart.storeId) {
      await prisma.cart.update({ where: { id: cart.id }, data: { storeId: product.storeId } });
    }

    const existingItem = await prisma.cartItem.findUnique({
      where: { cartId_productId: { cartId: cart.id, productId } },
    });

    if (existingItem) {
      const newQty = existingItem.quantity + qty;
      if (newQty > product.stock) {
        return res.status(400).json({ error: `Stok tidak mencukupi. Sisa stok: ${product.stock}.` });
      }
      await prisma.cartItem.update({ where: { id: existingItem.id }, data: { quantity: newQty } });
    } else {
      await prisma.cartItem.create({ data: { cartId: cart.id, productId, quantity: qty } });
    }

    const updatedCart = await prisma.cart.findUnique({
      where: { id: cart.id },
      include: { store: { select: { id: true, name: true } }, items: { include: { product: true } } },
    });
    return res.status(201).json(updatedCart);
  } catch (err) {
    console.error('addItem error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// PUT /api/buyer/cart/items/:itemId  { quantity }
async function updateItem(req, res) {
  try {
    const { quantity } = req.body;
    const qty = Number(quantity);
    if (isNaN(qty) || qty < 1) return res.status(400).json({ error: 'Quantity minimal 1.' });

    const item = await prisma.cartItem.findUnique({
      where: { id: req.params.itemId },
      include: { cart: true, product: true },
    });
    if (!item || item.cart.userId !== req.user.userId) {
      return res.status(404).json({ error: 'Item keranjang tidak ditemukan.' });
    }
    if (qty > item.product.stock) {
      return res.status(400).json({ error: `Stok tidak mencukupi. Sisa stok: ${item.product.stock}.` });
    }

    const updated = await prisma.cartItem.update({ where: { id: item.id }, data: { quantity: qty } });
    return res.json(updated);
  } catch (err) {
    console.error('updateItem error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// DELETE /api/buyer/cart/items/:itemId
async function removeItem(req, res) {
  try {
    const item = await prisma.cartItem.findUnique({
      where: { id: req.params.itemId },
      include: { cart: true },
    });
    if (!item || item.cart.userId !== req.user.userId) {
      return res.status(404).json({ error: 'Item keranjang tidak ditemukan.' });
    }

    await prisma.cartItem.delete({ where: { id: item.id } });

    // If cart is now empty, release the store lock
    const remaining = await prisma.cartItem.count({ where: { cartId: item.cartId } });
    if (remaining === 0) {
      await prisma.cart.update({ where: { id: item.cartId }, data: { storeId: null } });
    }

    return res.json({ message: 'Item dihapus dari keranjang.' });
  } catch (err) {
    console.error('removeItem error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// DELETE /api/buyer/cart  (clear entire cart - used to switch stores)
async function clearCart(req, res) {
  try {
    const cart = await getOrCreateCart(req.user.userId);
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    await prisma.cart.update({ where: { id: cart.id }, data: { storeId: null } });
    return res.json({ message: 'Keranjang dikosongkan.' });
  } catch (err) {
    console.error('clearCart error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

module.exports = { getCart, addItem, updateItem, removeItem, clearCart, getOrCreateCart };
