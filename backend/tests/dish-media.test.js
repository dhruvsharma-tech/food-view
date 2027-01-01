import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const imageKitMocks = vi.hoisted(() => ({ upload: vi.fn(), toFile: vi.fn() }));

vi.mock('@imagekit/nodejs', () => ({
  default: vi.fn(function ImageKitMock() {
    this.files = { upload: imageKitMocks.upload };
  }),
  toFile: imageKitMocks.toFile,
}));

import { env } from '../src/config/env.js';
import { uploadMedia } from '../src/modules/dishes/controller.js';
import { MAX_IMAGE_SIZE_BYTES, MAX_VIDEO_SIZE_BYTES, validateDishMediaFile } from '../src/modules/dishes/media.js';

const originalPrivateKey = env.IMAGEKIT_PRIVATE_KEY;

function responseMock() {
  return { status: vi.fn().mockReturnThis(), json: vi.fn() };
}

describe('dish media validation and ImageKit adapter', () => {
  beforeEach(() => {
    env.IMAGEKIT_PRIVATE_KEY = 'test-imagekit-private-key';
    vi.clearAllMocks();
    imageKitMocks.toFile.mockResolvedValue({ name: 'dish.jpg', type: 'image/jpeg' });
    imageKitMocks.upload.mockResolvedValue({
      url: 'https://ik.imagekit.io/test/foodview/dishes/dish.jpg',
      thumbnailUrl: 'https://ik.imagekit.io/test/tr:n-thumb/foodview/dishes/dish.jpg',
      fileId: 'test-file-id',
    });
  });

  afterAll(() => {
    env.IMAGEKIT_PRIVATE_KEY = originalPrivateKey;
  });

  it('accepts valid image and video files within separate size limits', () => {
    expect(validateDishMediaFile({ mimetype: 'image/webp', size: MAX_IMAGE_SIZE_BYTES })).toBe('IMAGE');
    expect(validateDishMediaFile({ mimetype: 'video/mp4', size: MAX_VIDEO_SIZE_BYTES })).toBe('VIDEO');
  });

  it('rejects unsupported, empty and oversized files with clear errors', () => {
    expect(() => validateDishMediaFile({ mimetype: 'text/plain', size: 100 })).toThrow('Choose a JPEG, PNG, WebP, MP4 or WebM file.');
    expect(() => validateDishMediaFile({ mimetype: 'image/jpeg', size: 0 })).toThrow('The selected file is empty.');
    expect(() => validateDishMediaFile({ mimetype: 'image/jpeg', size: MAX_IMAGE_SIZE_BYTES + 1 })).toThrow('Photos must be 10 MB or smaller.');
    expect(() => validateDishMediaFile({ mimetype: 'video/mp4', size: MAX_VIDEO_SIZE_BYTES + 1 })).toThrow('Videos must be 80 MB or smaller.');
  });

  it('uploads a validated image using the installed ImageKit SDK and returns its preview URL', async () => {
    const req = { file: { buffer: Buffer.from('fake image bytes'), originalname: 'masala dosa.jpg', mimetype: 'image/jpeg', size: 16 } };
    const res = responseMock();

    await uploadMedia(req, res);

    expect(imageKitMocks.toFile).toHaveBeenCalledWith(req.file.buffer, 'masala-dosa.jpg');
    expect(imageKitMocks.upload).toHaveBeenCalledWith(expect.objectContaining({
      fileName: expect.stringMatching(/masala-dosa\.jpg$/),
      folder: '/foodview/dishes',
      useUniqueFileName: true,
    }));
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({ media: expect.objectContaining({ type: 'IMAGE', url: expect.stringContaining('imagekit.io'), thumbnail: expect.any(String) }) });
  });

  it('returns a retryable error when ImageKit rejects the upload', async () => {
    imageKitMocks.upload.mockRejectedValueOnce(new Error('provider details must stay private'));
    const req = { file: { buffer: Buffer.from('fake video bytes'), originalname: 'dish.mp4', mimetype: 'video/mp4', size: 16 } };

    await expect(uploadMedia(req, responseMock())).rejects.toMatchObject({ status: 502, code: 'MEDIA_UPLOAD_FAILED' });
  });
});
