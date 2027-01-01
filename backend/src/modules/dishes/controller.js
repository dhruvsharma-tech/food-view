import ImageKit, { toFile } from '@imagekit/nodejs';
import { env } from '../../config/env.js';
import { AppError } from '../../lib/errors.js';
import { archiveDish, createDish, getCategories, listDishes, listPartnerDishes, updateDish } from './service.js';
import { validateDishMediaFile } from './media.js';

export async function list(_req, res) {
  res.json({ dishes: await listDishes() });
}

export async function categories(_req, res) {
  res.json({ categories: await getCategories() });
}

export async function partnerList(req, res) {
  res.json({ dishes: await listPartnerDishes(req.user.id) });
}

export async function create(req, res) {
  res.status(201).json({ dish: await createDish(req.user.id, req.body) });
}

export async function update(req, res) {
  res.json({ dish: await updateDish(req.user.id, req.params.id, req.body) });
}

export async function archive(req, res) {
  res.json(await archiveDish(req.user.id, req.params.id));
}

export async function uploadMedia(req, res) {
  const kind = validateDishMediaFile(req.file);
  if (!env.IMAGEKIT_PRIVATE_KEY) {
    throw new AppError(503, 'MEDIA_NOT_CONFIGURED', 'Set IMAGEKIT_PRIVATE_KEY in backend/.env before uploading.');
  }

  const safeName = req.file.originalname.replace(/[^a-zA-Z0-9._-]/g, '-').slice(-100) || 'dish-media';
  const client = new ImageKit({ privateKey: env.IMAGEKIT_PRIVATE_KEY });
  let uploaded;
  try {
    uploaded = await client.files.upload({
      file: await toFile(req.file.buffer, safeName),
      fileName: `${Date.now()}-${safeName}`,
      folder: '/foodview/dishes',
      useUniqueFileName: true,
    });
  } catch {
    throw new AppError(502, 'MEDIA_UPLOAD_FAILED', 'ImageKit could not upload this file. Check your connection and retry.');
  }

  res.status(201).json({
    media: {
      type: kind,
      url: uploaded.url,
      ...(uploaded.thumbnailUrl ? { thumbnail: uploaded.thumbnailUrl } : {}),
    },
  });
}
