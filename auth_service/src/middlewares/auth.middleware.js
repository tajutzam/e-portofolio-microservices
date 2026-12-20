const fs = require('node:fs');
const path = require('node:path');
const jwt = require('jsonwebtoken');
const prisma = require('../config/db');

const publicKeyPath = process.env.JWT_PUBLIC_KEY_PATH || path.resolve(__dirname, '../../../shared/jwt-public.pem');
const publicKey = fs.readFileSync(publicKeyPath, 'utf8');

async function authenticate(req, res, next) {
  const authorization = req.get('authorization') || '';
  const [scheme, token, ...extra] = authorization.split(' ');
  if (scheme !== 'Bearer' || !token || extra.length) {
    return res.status(401).json({ success: false, message: 'Bearer token diperlukan.' });
  }

  let payload;
  try {
    payload = jwt.verify(token, publicKey, {
      algorithms: ['RS256'],
      issuer: 'e-portofolio-auth',
      audience: 'e-portofolio-api',
    });
    if (!payload.sub) throw new Error('Invalid token subject');
  } catch {
    return res.status(401).json({ success: false, message: 'Token tidak valid atau kedaluwarsa.' });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, tokenVersion: true },
    });
    if (!user || user.tokenVersion !== (payload.tv || 0)) {
      return res.status(401).json({ success: false, message: 'Token sudah tidak berlaku.' });
    }
    req.auth = { sub: user.id, tv: payload.tv || 0 };
    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = { authenticate };
