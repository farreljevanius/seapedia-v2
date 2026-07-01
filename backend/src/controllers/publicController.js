const prisma = require('../utils/prisma');

// GET /api/products
async function getProducts(req, res) {
  try {
    const { search, storeId, minPrice, maxPrice, page = 1, limit = 12 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const where = {
      isActive: true,
      ...(storeId && { storeId }),
      ...(search && {
        OR: [
          { name: { contains: search } },
          { description: { contains: search } },
        ],
      }),
      ...(minPrice && { price: { gte: Number(minPrice) } }),
      ...(maxPrice && { price: { lte: Number(maxPrice) } }),
    };

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: { store: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
        skip,
        take: Number(limit),
      }),
      prisma.product.count({ where }),
    ]);

    return res.json({ products, total, page: Number(page), limit: Number(limit) });
  } catch (err) {
    console.error('getProducts error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// GET /api/products/:id
async function getProductById(req, res) {
  try {
    const product = await prisma.product.findFirst({
      where: { id: req.params.id, isActive: true },
      include: {
        store: { select: { id: true, name: true, description: true, sellerId: true } },
      },
    });
    if (!product) return res.status(404).json({ error: 'Produk tidak ditemukan.' });
    return res.json(product);
  } catch (err) {
    console.error('getProductById error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// GET /api/stores
async function getStores(req, res) {
  try {
    const stores = await prisma.store.findMany({
      include: {
        _count: { select: { products: { where: { isActive: true } } } },
        seller: { select: { username: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return res.json(stores);
  } catch (err) {
    console.error('getStores error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// GET /api/stores/:id
async function getStoreById(req, res) {
  try {
    const store = await prisma.store.findUnique({
      where: { id: req.params.id },
      include: {
        seller: { select: { username: true } },
        products: { where: { isActive: true }, orderBy: { createdAt: 'desc' } },
      },
    });
    if (!store) return res.status(404).json({ error: 'Toko tidak ditemukan.' });
    return res.json(store);
  } catch (err) {
    console.error('getStoreById error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// GET /api/reviews
async function getReviews(req, res) {
  try {
    const reviews = await prisma.review.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return res.json(reviews);
  } catch (err) {
    console.error('getReviews error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// POST /api/reviews
async function createReview(req, res) {
  try {
    const { reviewerName, rating, comment } = req.body;

    if (!reviewerName || !rating || !comment) {
      return res.status(400).json({ error: 'Nama, rating, dan komentar wajib diisi.' });
    }
    const ratingNum = Number(rating);
    if (isNaN(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      return res.status(400).json({ error: 'Rating harus antara 1 sampai 5.' });
    }
    // Sanitize: strip any HTML tags (basic XSS prevention)
    const sanitize = (str) => String(str).replace(/<[^>]*>/g, '').trim().slice(0, 1000);

    const review = await prisma.review.create({
      data: {
        reviewerName: sanitize(reviewerName),
        rating: ratingNum,
        comment: sanitize(comment),
        userId: req.user?.userId ?? null,
      },
    });
    return res.status(201).json(review);
  } catch (err) {
    console.error('createReview error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

module.exports = { getProducts, getProductById, getStores, getStoreById, getReviews, createReview };
