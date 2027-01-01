import { useCallback, useEffect, useMemo, useState } from 'react';
import { Archive, ImagePlus, Pencil, Plus, Video, X } from 'lucide-react';
import { api, apiMessage } from '../../api/client.js';
import { Button, EmptyState, ErrorState, LoadingState, PageHeading, Toast } from '../../components/DesignSystem.jsx';
import './dishes.css';

const IMAGE_LIMIT = 10 * 1024 * 1024;
const VIDEO_LIMIT = 80 * 1024 * 1024;
const supportedTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm']);

function blankDish() {
  return { name: '', description: '', ingredients: '', priceRupees: '', type: 'VEG', prepMinutes: 20, categoryId: '', isAvailable: true, isPublished: false, media: [] };
}

function mediaFor(dish, type) {
  const media = dish.media?.find((item) => item.type === type);
  return media?.url ?? (type === 'IMAGE' ? dish.imageUrl : dish.videoUrl) ?? null;
}

function formatRupees(pricePaise) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(pricePaise) / 100);
}

function DietLabel({ type }) {
  const vegetarian = type === 'VEG';
  return <span className={`diet-label ${vegetarian ? 'diet-veg' : 'diet-non-veg'}`}><i className="diet-shape" aria-hidden="true" />{vegetarian ? 'Veg' : 'Non-veg'}</span>;
}

function DishMediaPreview({ media, onRemove }) {
  return (
    <div className="dish-media-preview">
      {media.type === 'VIDEO'
        ? <video aria-label="Video preview" controls playsInline preload="metadata" poster={media.thumbnail || undefined} src={media.url} />
        : <img src={media.url} alt={media.altText || 'Dish photo preview'} />}
      <div className="dish-media-preview__details">
        <strong>{media.type === 'VIDEO' ? 'Video preview' : 'Photo preview'}</strong>
        <Button kind="secondary" className="btn-small" type="button" onClick={onRemove}>Remove</Button>
      </div>
    </div>
  );
}

export default function DishesPage() {
  const [dishes, setDishes] = useState([]);
  const [categories, setCategories] = useState([]);
  const [editor, setEditor] = useState(null);
  const [form, setForm] = useState(blankDish);
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadFailed, setUploadFailed] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [dishResult, categoryResult] = await Promise.all([
        api.get('/dishes/partner'),
        api.get('/dishes/categories'),
      ]);
      setDishes(dishResult.data.dishes);
      setCategories(categoryResult.data.categories);
      setError('');
    } catch (requestError) {
      setError(apiMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  function openEditor(dish = null) {
    setEditor(dish?.id || 'new');
    setForm(dish ? {
      name: dish.name,
      description: dish.description || '',
      ingredients: dish.ingredients?.join(', ') || '',
      priceRupees: (dish.pricePaise / 100).toFixed(2),
      type: dish.type,
      prepMinutes: dish.prepMinutes,
      categoryId: dish.categoryId || '',
      isAvailable: dish.isAvailable,
      isPublished: dish.isPublished,
      media: dish.media || [],
    } : blankDish());
    setFile(null);
    setProgress(0);
    setUploadFailed(false);
  }

  function selectFile(event) {
    const selected = event.target.files?.[0] ?? null;
    setProgress(0);
    setUploadFailed(false);
    if (!selected) {
      setFile(null);
      return;
    }
    if (!supportedTypes.has(selected.type)) {
      setFile(null);
      setNotice('Choose a JPEG, PNG, WebP, MP4 or WebM file.');
      event.target.value = '';
      return;
    }
    const video = selected.type.startsWith('video/');
    const maxSize = video ? VIDEO_LIMIT : IMAGE_LIMIT;
    if (selected.size > maxSize) {
      setFile(null);
      setNotice(`${video ? 'Videos' : 'Photos'} must be ${video ? '80 MB' : '10 MB'} or smaller.`);
      event.target.value = '';
      return;
    }
    setNotice('');
    setFile(selected);
  }

  async function uploadSelected() {
    if (!file) return;
    setBusy(true);
    setUploading(true);
    setUploadFailed(false);
    setProgress(0);
    setNotice('');
    try {
      const payload = new FormData();
      payload.append('file', file);
      const { data } = await api.post('/dishes/media', payload, {
        onUploadProgress: (event) => {
          if (event.total) setProgress(Math.round((event.loaded * 100) / event.total));
        },
      });
      setForm((value) => ({
        ...value,
        media: [...value.media.filter((item) => item.type !== data.media.type), { ...data.media, altText: value.name }],
      }));
      setProgress(100);
      setFile(null);
      setNotice('Media uploaded. Preview it below, then save the dish.');
    } catch (requestError) {
      setUploadFailed(true);
      setNotice(apiMessage(requestError));
    } finally {
      setUploading(false);
      setBusy(false);
    }
  }

  async function save(event) {
    event.preventDefault();
    if (file) {
      setNotice('Upload the selected media before saving the dish.');
      return;
    }
    setBusy(true);
    setNotice('');
    const data = {
      ...form,
      priceRupees: Number(form.priceRupees),
      prepMinutes: Number(form.prepMinutes),
      categoryId: form.categoryId || null,
      ingredients: form.ingredients.split(',').map((value) => value.trim()).filter(Boolean),
    };
    try {
      if (editor === 'new') await api.post('/dishes', data);
      else await api.put(`/dishes/${editor}`, data);
      setEditor(null);
      setNotice('Dish saved.');
      await load();
    } catch (requestError) {
      setNotice(apiMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function toggleAvailability(dish) {
    try {
      const { data } = await api.put(`/dishes/${dish.id}`, { isAvailable: !dish.isAvailable });
      setDishes((items) => items.map((item) => item.id === dish.id ? data.dish : item));
    } catch (requestError) {
      setNotice(apiMessage(requestError));
    }
  }

  async function archive() {
    if (!confirmArchive) return;
    try {
      await api.delete(`/dishes/${confirmArchive.id}`);
      setDishes((items) => items.filter((item) => item.id !== confirmArchive.id));
      setNotice(`${confirmArchive.name} archived.`);
    } catch (requestError) {
      setNotice(apiMessage(requestError));
    } finally {
      setConfirmArchive(null);
    }
  }

  const ordered = useMemo(() => [...dishes].sort((left, right) => Number(right.isPublished) - Number(left.isPublished)), [dishes]);
  if (loading) return <LoadingState label="Loading dishes" />;
  if (error) return <ErrorState error={error} onRetry={load} />;

  return (
    <section className="partner-dishes">
      <PageHeading
        title="Dishes"
        description="Manage menu details, availability, photos and optional Bites videos."
        action={<Button onClick={() => openEditor()}><Plus size={18} /> Add dish</Button>}
      />
      {!ordered.length
        ? <EmptyState icon={ImagePlus} title="Add your first dish" description="Keep menu details, price, availability and media together. A video is optional." action={<Button onClick={() => openEditor()}>Add dish</Button>} />
        : <div className="partner-dish-list">{ordered.map((dish) => (
          <article className="partner-dish-row" key={dish.id}>
            {mediaFor(dish, 'IMAGE') ? <img className="partner-dish-row__image" src={mediaFor(dish, 'IMAGE')} alt="" /> : <div className="partner-dish-row__placeholder"><ImagePlus size={22} /></div>}
            <div className="partner-dish-main">
              <div className="partner-dish-title"><h2>{dish.name}</h2><DietLabel type={dish.type} /></div>
              <p className="muted">{dish.category?.name || 'Uncategorised'} · {dish.prepMinutes} min</p>
              <strong className="money">{formatRupees(dish.pricePaise)}</strong>
              <div className="dish-publish-status">{dish.isPublished ? 'Published' : 'Draft'} · {mediaFor(dish, 'VIDEO') ? 'Video added' : 'No video'}</div>
            </div>
            <label className="availability-toggle"><input type="checkbox" checked={dish.isAvailable} onChange={() => toggleAvailability(dish)} /><span>{dish.isAvailable ? 'Available' : 'Sold out'}</span></label>
            <div className="dish-actions">
              <Button kind="secondary" className="btn-small" onClick={() => openEditor(dish)}><Pencil size={15} /> Edit</Button>
              <Button kind="danger" className="btn-small" onClick={() => setConfirmArchive(dish)}><Archive size={15} /> Archive</Button>
            </div>
          </article>
        ))}</div>}

      {editor && <div className="drawer-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditor(null); }}>
        <section className="drawer dish-editor" role="dialog" aria-modal="true" aria-labelledby="dish-editor-title">
          <div className="drawer-header"><h2 id="dish-editor-title">{editor === 'new' ? 'Add dish' : 'Edit dish'}</h2><Button kind="secondary" className="dish-editor__close" aria-label="Close editor" onClick={() => setEditor(null)}><X size={18} /></Button></div>
          <form className="form-grid" onSubmit={save}>
            <div className="field"><label htmlFor="dish-name">Dish name</label><input id="dish-name" className="input" required minLength={2} maxLength={160} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></div>
            <div className="field"><label htmlFor="dish-description">Description</label><textarea id="dish-description" className="input" rows="3" maxLength={1600} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></div>
            <div className="editor-two-cols">
              <div className="field"><label htmlFor="dish-price">Price (₹)</label><input id="dish-price" className="input" type="number" min="0.01" step="0.01" required value={form.priceRupees} onChange={(event) => setForm({ ...form, priceRupees: event.target.value })} /></div>
              <div className="field"><label htmlFor="dish-prep">Preparation (minutes)</label><input id="dish-prep" className="input" type="number" min="1" max="240" required value={form.prepMinutes} onChange={(event) => setForm({ ...form, prepMinutes: event.target.value })} /></div>
            </div>
            <div className="editor-two-cols">
              <div className="field"><label htmlFor="dish-type">Dietary type</label><select id="dish-type" className="input" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}><option value="VEG">Veg</option><option value="NON_VEG">Non-veg</option></select></div>
              <div className="field"><label htmlFor="dish-category">Category</label><select id="dish-category" className="input" value={form.categoryId} onChange={(event) => setForm({ ...form, categoryId: event.target.value })}><option value="">Choose category</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></div>
            </div>
            <div className="field"><label htmlFor="dish-ingredients">Ingredients, separated by commas</label><input id="dish-ingredients" className="input" value={form.ingredients} onChange={(event) => setForm({ ...form, ingredients: event.target.value })} /></div>
            <div className="upload-field">
              <label htmlFor="dish-media"><ImagePlus size={18} /> Photo or short video</label>
              <input id="dish-media" type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" onChange={selectFile} />
              {file && <span className="upload-field__filename">{file.name}</span>}
              <Button kind="secondary" type="button" disabled={!file || uploading} onClick={uploadSelected}>{uploading ? `Uploading ${progress}%` : uploadFailed ? 'Retry upload' : 'Upload to ImageKit'}</Button>
              {uploading && <div className="dish-upload-progress"><progress aria-label="Upload progress" value={progress || undefined} max="100" /><span>{progress ? `${progress}%` : 'Uploading…'}</span></div>}
              {form.media.length > 0 && <div className="dish-media-previews">{form.media.map((media) => <DishMediaPreview key={media.type} media={media} onRemove={() => setForm((current) => ({ ...current, media: current.media.filter((item) => item.type !== media.type) }))} />)}</div>}
            </div>
            <label className="checkbox-line"><input type="checkbox" checked={form.isAvailable} onChange={(event) => setForm({ ...form, isAvailable: event.target.checked })} /> Available to order</label>
            <label className="checkbox-line"><input type="checkbox" checked={form.isPublished} onChange={(event) => setForm({ ...form, isPublished: event.target.checked })} /> Publish in customer Explore</label>
            <div className="form-actions"><Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save dish'}</Button><Button kind="secondary" type="button" onClick={() => setEditor(null)}>Cancel</Button></div>
          </form>
        </section>
      </div>}

      {confirmArchive && <div className="drawer-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setConfirmArchive(null); }}>
        <section className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="archive-title">
          <h2 id="archive-title">Archive {confirmArchive.name}?</h2>
          <p>It will disappear from customer browsing, but past order records will remain.</p>
          <div className="form-actions"><Button kind="danger" onClick={archive}>Archive dish</Button><Button kind="secondary" onClick={() => setConfirmArchive(null)}>Keep dish</Button></div>
        </section>
      </div>}
      <Toast message={notice} onDismiss={() => setNotice('')} />
    </section>
  );
}
