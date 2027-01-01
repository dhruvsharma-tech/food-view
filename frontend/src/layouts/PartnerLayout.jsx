import { useEffect, useRef, useState } from 'react';
import { BarChart3, ClipboardList, Menu, MessageSquareText, Settings, Store, Utensils, X } from 'lucide-react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Brand, Button } from '../components/DesignSystem.jsx';
import { useAuthStore } from '../store/auth.js';

const links = [
  { to: '/partner/overview', label: 'Overview', Icon: Store },
  { to: '/partner/orders', label: 'Orders', Icon: ClipboardList },
  { to: '/partner/dishes', label: 'Dishes', Icon: Utensils },
  { to: '/partner/reviews', label: 'Reviews', Icon: MessageSquareText },
  { to: '/partner/earnings', label: 'Earnings', Icon: BarChart3 },
  { to: '/partner/settings', label: 'Settings', Icon: Settings },
];

function PartnerNavigation({ onNavigate }) {
  return <nav className="partner-nav" aria-label="Partner navigation">
    {links.map(({ to, label, Icon }) => <NavLink key={to} to={to} onClick={onNavigate} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
      <Icon size={23} strokeWidth={1.8} /><span>{label}</span>
    </NavLink>)}
  </nav>;
}

export default function PartnerLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const menuPanelRef = useRef(null);
  const wasMenuOpen = useRef(false);
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();
  useEffect(() => {
    if (!menuOpen) {
      if (wasMenuOpen.current) menuButtonRef.current?.focus();
      wasMenuOpen.current = false;
      return undefined;
    }

    wasMenuOpen.current = true;
    const panel = menuPanelRef.current;
    const focusableSelector = 'a[href], button:not([disabled])';
    const focusable = () => [...(panel?.querySelectorAll(focusableSelector) ?? [])];
    focusable()[0]?.focus();

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMenuOpen(false);
      } else if (event.key === 'Tab') {
        const items = focusable();
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [menuOpen]);

  async function signOut() {
    try { await logout(); } finally { navigate('/'); }
  }
  const restaurantName = user?.restaurant?.name || 'Set up your restaurant';
  return <div className="partner-app">
    <aside className="partner-sidebar">
      <div><Brand /><p className="partner-label">PARTNER</p></div>
      <div className="partner-restaurant"><strong>{restaurantName}</strong><br /><span className="muted">{user?.restaurant ? 'Vidisha' : 'Restaurant profile'}</span></div>
      <PartnerNavigation />
    </aside>
    <main className="partner-main">
      <header className="partner-topbar">
        <button ref={menuButtonRef} className="icon-button partner-mobile-menu" type="button" aria-label={menuOpen ? 'Close partner menu' : 'Open partner menu'} aria-expanded={menuOpen} aria-controls="partner-mobile-navigation" onClick={() => setMenuOpen((open) => !open)}>
          {menuOpen ? <X /> : <Menu />}
        </button>
        <Brand />
        <span className="partner-label">PARTNER</span>
        <span className="header-spacer" />
        <span className="partner-account">{user?.name || 'Food partner'}</span>
        <Button kind="secondary" className="btn-small" onClick={signOut}>Sign out</Button>
      </header>
      <div className="partner-content"><Outlet /></div>
    </main>
    {menuOpen && <>
      <button className="partner-mobile-backdrop" type="button" aria-label="Close partner menu" onClick={() => setMenuOpen(false)} />
      <div ref={menuPanelRef} id="partner-mobile-navigation" className="partner-mobile-nav" role="dialog" aria-modal="true" aria-label="Partner navigation"><div><Brand /><p className="partner-label">PARTNER</p></div><div className="partner-restaurant"><strong>{restaurantName}</strong><br /><span className="muted">Vidisha</span></div><PartnerNavigation onNavigate={() => setMenuOpen(false)} /></div>
    </>}
  </div>;
}
