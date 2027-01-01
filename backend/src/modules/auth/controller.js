import { env } from '../../config/env.js';
import { AppError } from '../../lib/errors.js';
import { authenticateUser, createToken, getCurrentUser, registerUser } from './service.js';

const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: env.NODE_ENV === 'production',
  path: '/',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

function setSession(res, user) {
  res.cookie('foodview_token', createToken(user), cookieOptions);
}

export async function register(req, res) {
  const user = await registerUser(req.body);
  setSession(res, user);
  res.status(201).json({ user });
}

export async function login(req, res) {
  const user = await authenticateUser(req.body);
  setSession(res, user);
  res.json({ user });
}

export function logout(_req, res) {
  res.clearCookie('foodview_token', { ...cookieOptions, maxAge: undefined });
  res.status(204).end();
}

export async function currentUser(req, res) {
  const user = await getCurrentUser(req.user.id);
  if (!user) throw new AppError(401, 'UNAUTHENTICATED', 'Sign in to continue.');
  res.json({ user });
}
