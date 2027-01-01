import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { AppError } from '../../lib/errors.js';
import { getPrisma } from '../../lib/prisma.js';

const publicUserSelect = {
  id: true,
  email: true,
  name: true,
  phone: true,
  role: true,
  createdAt: true,
  restaurant: { select: { id: true, name: true, slug: true, isOpen: true } },
};

export async function registerUser(input) {
  const prisma = getPrisma();
  const existing = await prisma.user.findUnique({ where: { email: input.email }, select: { id: true } });
  if (existing) throw new AppError(409, 'EMAIL_IN_USE', 'An account with this email already exists.');

  const passwordHash = await bcrypt.hash(input.password, 12);
  try {
    return await prisma.user.create({
      data: { name: input.name, email: input.email, passwordHash, role: input.role },
      select: publicUserSelect,
    });
  } catch (error) {
    if (error.code === 'P2002') throw new AppError(409, 'EMAIL_IN_USE', 'An account with this email already exists.');
    throw error;
  }
}

export async function authenticateUser(input) {
  const prisma = getPrisma();
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: { ...publicUserSelect, passwordHash: true },
  });
  const passwordValid = user ? await bcrypt.compare(input.password, user.passwordHash) : await bcrypt.compare(input.password, '$2b$12$C6UzMDM.H6dfI/f/IKcEe.OU6O7DJe6o0FQXh2fA1mUeAqv4r8j2S');
  if (!user || !passwordValid) throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');

  const safeUser = { ...user };
  delete safeUser.passwordHash;
  return safeUser;
}

export function createToken(user) {
  if (env.JWT_SECRET.length < 32) {
    throw new AppError(503, 'AUTH_NOT_CONFIGURED', 'Set a JWT_SECRET with at least 32 characters in backend/.env.');
  }
  return jwt.sign({ sub: user.id, role: user.role }, env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

export async function getCurrentUser(userId) {
  return getPrisma().user.findUnique({ where: { id: userId }, select: publicUserSelect });
}
