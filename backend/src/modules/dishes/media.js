import { AppError } from '../../lib/errors.js';

export const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;
export const MAX_VIDEO_SIZE_BYTES = 80 * 1024 * 1024;

const mediaTypes = new Map([
  ['image/jpeg', 'IMAGE'],
  ['image/png', 'IMAGE'],
  ['image/webp', 'IMAGE'],
  ['video/mp4', 'VIDEO'],
  ['video/webm', 'VIDEO'],
]);

export function mediaTypeForMime(mimetype) {
  return mediaTypes.get(mimetype) ?? null;
}

export function validateDishMediaFile(file) {
  if (!file) throw new AppError(400, 'FILE_REQUIRED', 'Choose a photo or video first.');
  const type = mediaTypeForMime(file.mimetype);
  if (!type) throw new AppError(400, 'INVALID_MEDIA_TYPE', 'Choose a JPEG, PNG, WebP, MP4 or WebM file.');

  const maxSize = type === 'IMAGE' ? MAX_IMAGE_SIZE_BYTES : MAX_VIDEO_SIZE_BYTES;
  const maxSizeLabel = type === 'IMAGE' ? '10 MB' : '80 MB';
  if (!Number.isFinite(file.size) || file.size <= 0) {
    throw new AppError(400, 'EMPTY_MEDIA_FILE', 'The selected file is empty. Choose another file.');
  }
  if (file.size > maxSize) {
    throw new AppError(400, 'FILE_TOO_LARGE', `${type === 'IMAGE' ? 'Photos' : 'Videos'} must be ${maxSizeLabel} or smaller.`);
  }
  return type;
}
