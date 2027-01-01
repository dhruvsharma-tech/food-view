import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const apiMocks = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() }));

vi.mock('../../api/client.js', () => ({
  api: apiMocks,
  apiMessage: (error) => error?.message || 'Upload failed.',
}));

import DishesPage from './DishesPage.jsx';

function openNewDish() {
  fireEvent.click(screen.getAllByRole('button', { name: 'Add dish' })[0]);
}

describe('partner dish editor media', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiMocks.get.mockImplementation((path) => Promise.resolve({
      data: path === '/dishes/partner' ? { dishes: [] } : { categories: [] },
    }));
  });

  it('shows upload progress and a playable video preview after upload', async () => {
    let finishUpload;
    apiMocks.post.mockImplementation((_path, _body, config) => {
      config.onUploadProgress({ loaded: 37, total: 100 });
      return new Promise((resolve) => {
        finishUpload = () => resolve({ data: { media: { type: 'VIDEO', url: 'https://cdn.example.test/demo.mp4', thumbnail: 'https://cdn.example.test/demo.jpg' } } });
      });
    });

    render(<DishesPage />);
    await screen.findByRole('heading', { name: 'Dishes' });
    openNewDish();
    fireEvent.change(screen.getByLabelText('Photo or short video'), {
      target: { files: [new File(['demo video'], 'demo.mp4', { type: 'video/mp4' })] },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Upload to ImageKit' }));

    await waitFor(() => expect(screen.getByRole('progressbar', { name: 'Upload progress' })).toHaveValue(37));
    expect(screen.getByRole('button', { name: 'Uploading 37%' })).toBeInTheDocument();
    await act(async () => finishUpload());
    const preview = await screen.findByLabelText('Video preview');
    expect(preview).toHaveAttribute('src', 'https://cdn.example.test/demo.mp4');
    expect(preview).toHaveAttribute('controls');
  });

  it('keeps a failed file selected and offers a retry', async () => {
    apiMocks.post
      .mockRejectedValueOnce(new Error('ImageKit is temporarily unavailable.'))
      .mockResolvedValueOnce({ data: { media: { type: 'IMAGE', url: 'https://cdn.example.test/demo.jpg' } } });

    render(<DishesPage />);
    await screen.findByRole('heading', { name: 'Dishes' });
    openNewDish();
    fireEvent.change(screen.getByLabelText('Photo or short video'), {
      target: { files: [new File(['demo image'], 'demo.webp', { type: 'image/webp' })] },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Upload to ImageKit' }));
    const retry = await screen.findByRole('button', { name: 'Retry upload' });
    expect(screen.getByText('ImageKit is temporarily unavailable.')).toBeInTheDocument();
    fireEvent.click(retry);
    expect(await screen.findByAltText('Dish photo preview')).toHaveAttribute('src', 'https://cdn.example.test/demo.jpg');
    expect(apiMocks.post).toHaveBeenCalledTimes(2);
  });

  it('rejects an unsupported file type before upload', async () => {
    render(<DishesPage />);
    await screen.findByRole('heading', { name: 'Dishes' });
    openNewDish();
    fireEvent.change(screen.getByLabelText('Photo or short video'), {
      target: { files: [new File(['text'], 'notes.txt', { type: 'text/plain' })] },
    });
    expect(await screen.findByText('Choose a JPEG, PNG, WebP, MP4 or WebM file.')).toBeInTheDocument();
    expect(apiMocks.post).not.toHaveBeenCalled();
  });
});
