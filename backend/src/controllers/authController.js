const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../utils/prisma');

function generateToken(user, activeRole) {
  const roles = user.roles.map((r) => r.role);
  return jwt.sign(
    {
      userId: user.id,
      username: user.username,
      email: user.email,
      roles,
      activeRole,
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
  );
}

// POST /api/auth/register
async function register(req, res) {
  try {
    const { username, email, password, roles } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ error: 'Username, email, dan password wajib diisi.' });
    }
    if (!Array.isArray(roles) || roles.length === 0) {
      return res.status(400).json({ error: 'Pilih minimal satu role.' });
    }

    const validRoles = ['SELLER', 'BUYER', 'DRIVER'];
    const invalidRoles = roles.filter((r) => !validRoles.includes(r));
    if (invalidRoles.length > 0) {
      return res.status(400).json({ error: `Role tidak valid: ${invalidRoles.join(', ')}` });
    }

    const existingUsername = await prisma.user.findUnique({ where: { username } });
    if (existingUsername) {
      return res.status(400).json({ error: 'Username sudah digunakan.' });
    }

    const existingEmail = await prisma.user.findUnique({ where: { email } });
    if (existingEmail) {
      return res.status(400).json({ error: 'Email sudah terdaftar.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password minimal 6 karakter.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        username,
        email,
        password: hashedPassword,
        roles: { create: roles.map((role) => ({ role })) },
      },
      include: { roles: true },
    });

    // Provision Buyer resources
    if (roles.includes('BUYER')) {
      await prisma.wallet.create({ data: { userId: user.id, balance: 0 } });
      await prisma.cart.create({ data: { userId: user.id } });
    }

    return res.status(201).json({
      message: 'Registrasi berhasil!',
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        roles: user.roles.map((r) => r.role),
      },
    });
  } catch (err) {
    console.error('register error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// POST /api/auth/login
async function login(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email dan password wajib diisi.' });
    }

    const user = await prisma.user.findUnique({
      where: { email },
      include: { roles: true },
    });

    if (!user) {
      return res.status(401).json({ error: 'Email atau password salah.' });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Email atau password salah.' });
    }

    const userRoles = user.roles.map((r) => r.role);

    // Admin doesn't need role selection
    if (userRoles.includes('ADMIN')) {
      const token = generateToken(user, 'ADMIN');
      return res.json({
        token,
        user: { id: user.id, username: user.username, email: user.email, roles: userRoles, activeRole: 'ADMIN' },
        requireRoleSelection: false,
      });
    }

    // Single non-admin role → auto-select
    if (userRoles.length === 1) {
      const activeRole = userRoles[0];
      const token = generateToken(user, activeRole);
      return res.json({
        token,
        user: { id: user.id, username: user.username, email: user.email, roles: userRoles, activeRole },
        requireRoleSelection: false,
      });
    }

    // Multiple non-admin roles → user must choose
    return res.json({
      token: null,
      user: { id: user.id, username: user.username, email: user.email, roles: userRoles, activeRole: null },
      requireRoleSelection: true,
      tempToken: jwt.sign(
        { userId: user.id, roles: userRoles, temp: true },
        process.env.JWT_SECRET,
        { expiresIn: '5m' }
      ),
    });
  } catch (err) {
    console.error('login error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// POST /api/auth/switch-role
async function switchRole(req, res) {
  try {
    const { tempToken, role } = req.body;
    if (!tempToken || !role) {
      return res.status(400).json({ error: 'tempToken dan role wajib diisi.' });
    }

    let decoded;
    try {
      decoded = jwt.verify(tempToken, process.env.JWT_SECRET);
    } catch (_) {
      return res.status(401).json({ error: 'Token tidak valid atau sudah kadaluarsa.' });
    }

    if (!decoded.temp) {
      return res.status(400).json({ error: 'Token bukan tempToken yang valid.' });
    }

    if (!decoded.roles.includes(role)) {
      return res.status(403).json({ error: 'Role tidak tersedia untuk akun ini.' });
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      include: { roles: true },
    });

    if (!user) return res.status(404).json({ error: 'User tidak ditemukan.' });

    // Provision BUYER resources on first switch to BUYER
    if (role === 'BUYER') {
      const existingWallet = await prisma.wallet.findUnique({ where: { userId: user.id } });
      if (!existingWallet) await prisma.wallet.create({ data: { userId: user.id, balance: 0 } });
      const existingCart = await prisma.cart.findUnique({ where: { userId: user.id } });
      if (!existingCart) await prisma.cart.create({ data: { userId: user.id } });
    }

    const token = generateToken(user, role);
    return res.json({
      token,
      user: { id: user.id, username: user.username, email: user.email, roles: decoded.roles, activeRole: role },
    });
  } catch (err) {
    console.error('switchRole error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// POST /api/auth/active-role
// Lets an ALREADY-AUTHENTICATED user switch their active role mid-session
// (the requirement explicitly allows choosing the role "after login or
// during the session"), without needing to log in again.
async function setActiveRole(req, res) {
  try {
    const { role } = req.body;
    if (!role) return res.status(400).json({ error: 'role wajib diisi.' });

    if (!req.user.roles.includes(role)) {
      return res.status(403).json({ error: 'Role tidak tersedia untuk akun ini.' });
    }

    const user = await prisma.user.findUnique({ where: { id: req.user.userId } });
    if (!user) return res.status(404).json({ error: 'User tidak ditemukan.' });

    if (role === 'BUYER') {
      const existingWallet = await prisma.wallet.findUnique({ where: { userId: user.id } });
      if (!existingWallet) await prisma.wallet.create({ data: { userId: user.id, balance: 0 } });
      const existingCart = await prisma.cart.findUnique({ where: { userId: user.id } });
      if (!existingCart) await prisma.cart.create({ data: { userId: user.id } });
    }

    const token = jwt.sign(
      {
        userId: user.id,
        username: user.username,
        email: user.email,
        roles: req.user.roles,
        activeRole: role,
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );

    return res.json({
      token,
      user: { id: user.id, username: user.username, email: user.email, roles: req.user.roles, activeRole: role },
    });
  } catch (err) {
    console.error('setActiveRole error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// GET /api/auth/me
async function me(req, res) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      include: {
        roles: true,
        store: { select: { id: true, name: true } },
        wallet: { select: { balance: true } },
      },
    });

    if (!user) return res.status(404).json({ error: 'User tidak ditemukan.' });

    return res.json({
      id: user.id,
      username: user.username,
      email: user.email,
      roles: user.roles.map((r) => r.role),
      activeRole: req.user.activeRole,
      store: user.store ?? null,
      walletBalance: user.wallet?.balance ?? 0,
    });
  } catch (err) {
    console.error('me error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

// POST /api/auth/logout
function logout(req, res) {
  // JWT is stateless; client must clear the token.
  // For production, a token blacklist / short-lived refresh token approach is recommended.
  return res.json({ message: 'Logout berhasil.' });
}

module.exports = { register, login, switchRole, setActiveRole, me, logout };
