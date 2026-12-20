const fs = require('node:fs');
const path = require('node:path');
const jwt = require('jsonwebtoken');
const prisma = require('../config/db');

const publicKeyPath = process.env.JWT_PUBLIC_KEY_PATH || path.resolve(__dirname, '../../../shared/jwt-public.pem');
const publicKey = fs.readFileSync(publicKeyPath, 'utf8');

function authenticate(req, res, next) {
  return authenticateRequest(req, res, next).catch(next);
}

async function authenticateRequest(req, res, next) {
  const authorization = req.get('authorization') || '';
  const [scheme, token] = authorization.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ success: false, message: 'Bearer token diperlukan.' });
  }
  try {
    const payload = jwt.verify(token, publicKey, {
      algorithms: ['RS256'],
      issuer: 'e-portofolio-auth',
      audience: 'e-portofolio-api',
    });
    if (!payload.sub) throw new Error('Invalid token subject');
    const user = await prisma.user.findUnique({ where: { id: payload.sub }, select: { id: true, tokenVersion: true } });
    if (!user || user.tokenVersion !== (payload.tv || 0)) {
      return res.status(401).json({ success: false, message: 'Token sudah tidak berlaku.' });
    }
    req.auth = { sub: payload.sub, tv: payload.tv };
    return next();
  } catch {
    return res.status(401).json({ success: false, message: 'Token tidak valid atau kedaluwarsa.' });
  }
}

module.exports = { authenticate };
