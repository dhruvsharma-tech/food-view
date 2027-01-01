import { useEffect, useId, useRef } from 'react';
import { AlertCircle, CirclePlay, LoaderCircle, X } from 'lucide-react';

const focusableSelector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Brand({ compact = false }) {
  return <a className={`brand${compact ? ' brand-compact' : ''}`} href="/" aria-label="FoodView home"><span>FoodView</span><i className="brand-dot" aria-hidden="true" /></a>;
}

export function Button({ children, kind = 'primary', className = '', type = 'button', ...props }) {
  return <button className={`btn btn-${kind} ${className}`} type={type} {...props}>{children}</button>;
}

export function IconButton({ label, children, pressed, className = '', type = 'button', ...props }) {
  return <button className={`icon-button ${className}`} type={type} aria-label={label} aria-pressed={pressed} {...props}>{children}</button>;
}

export function TextField({ id, label, error, hint, className = '', ...props }) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;
  return <div className="field">
    <label htmlFor={id}>{label}</label>
    <input id={id} className={`input ${className}`} aria-invalid={Boolean(error)} aria-describedby={describedBy} {...props} />
    {hint && <small id={hintId} className="field-hint">{hint}</small>}
    {error && <span id={errorId} className="field-error" role="alert">{error}</span>}
  </div>;
}

export function Tabs({ id, label, items, value, onChange, className = '' }) {
  const generatedId = useId();
  const tablistId = id || generatedId;
  const buttonRefs = useRef([]);
  function handleKeyDown(event, currentIndex) {
    let nextIndex;
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % items.length;
    else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + items.length) % items.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = items.length - 1;
    else return;
    event.preventDefault();
    buttonRefs.current[nextIndex]?.focus();
    onChange(items[nextIndex].id);
  }

  return <div className={`tabs ${className}`} role="tablist" aria-label={label}>
    {items.map((item, index) => <button
      key={item.id}
      id={`${tablistId}-tab-${item.id}`}
      ref={(node) => { buttonRefs.current[index] = node; }}
      type="button"
      role="tab"
      aria-selected={value === item.id}
      aria-controls={item.panelId || `${tablistId}-panel`}
      tabIndex={value === item.id ? 0 : -1}
      disabled={item.disabled}
      onClick={() => onChange(item.id)}
      onKeyDown={(event) => handleKeyDown(event, index)}
    >{item.label}</button>)}
  </div>;
}

function ModalFrame({ open, onClose, title, children, footer, kind = 'dialog', className = '' }) {
  const titleId = useId();
  const panelRef = useRef(null);
  const closeHandler = useRef(onClose);
  useEffect(() => { closeHandler.current = onClose; }, [onClose]);

  useEffect(() => {
    if (!open) return undefined;
    const previousFocus = document.activeElement;
    const panel = panelRef.current;
    const focusable = () => [...(panel?.querySelectorAll(focusableSelector) ?? [])];
    (focusable()[0] ?? panel)?.focus();

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeHandler.current?.();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = focusable();
      if (!items.length) {
        event.preventDefault();
        panel?.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    };
  }, [open]);

  if (!open) return null;
  const panelClass = kind === 'sheet' ? 'sheet-panel' : 'dialog-panel';
  return <div
    className={`${kind}-backdrop`}
    role="presentation"
    onMouseDown={(event) => { if (event.target === event.currentTarget) closeHandler.current?.(); }}
  >
    <section ref={panelRef} className={`${panelClass} ${className}`} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
      <header className="overlay-header"><h2 id={titleId}>{title}</h2><IconButton label={`Close ${title}`} onClick={() => closeHandler.current?.()}><X /></IconButton></header>
      <div className="overlay-body">{children}</div>
      {footer && <footer className="overlay-footer">{footer}</footer>}
    </section>
  </div>;
}

export function Dialog(props) {
  return <ModalFrame {...props} kind="dialog" />;
}

export function Sheet(props) {
  return <ModalFrame {...props} kind="sheet" />;
}

export function Toast({ message, onDismiss, kind = 'status' }) {
  if (!message) return null;
  return <div className="toast" role={kind === 'error' ? 'alert' : 'status'} aria-live={kind === 'error' ? 'assertive' : 'polite'}>
    <span>{message}</span>
    {onDismiss && <IconButton label="Dismiss message" onClick={onDismiss}><X size={18} /></IconButton>}
  </div>;
}

export function PageHeading({ title, description, action }) {
  return <div className="page-heading"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>{action}</div>;
}

export function LoadingState({ label = 'Loading' }) {
  return <div className="loading-state" role="status"><LoaderCircle className="loading-icon" aria-hidden="true" /><span>{label}</span></div>;
}

export function EmptyState({ title, description, action, icon: Icon = CirclePlay }) {
  return <section className="empty-state"><Icon size={30} aria-hidden="true" /><h2>{title}</h2><p>{description}</p>{action}</section>;
}

export function ErrorState({ error, onRetry }) {
  return <section className="error-state" role="alert"><AlertCircle size={30} aria-hidden="true" /><h2>We couldn’t load this</h2><p>{error || 'Please try again.'}</p>{onRetry && <Button kind="secondary" onClick={onRetry}>Retry</Button>}</section>;
}

export function InlineError({ message }) {
  return message ? <p className="field-error" role="alert">{message}</p> : null;
}
