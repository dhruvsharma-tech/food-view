import { Bell, Bookmark, CirclePlay, Compass, MapPin, ShoppingBag, UserRound } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { Brand } from '../components/DesignSystem.jsx';
import { useAuthStore } from '../store/auth.js';

const destinations = [
  { to: '/', label: 'Bites', Icon: CirclePlay },
  { to: '/explore', label: 'Explore', Icon: Compass },
  { to: '/saved', label: 'Saved', Icon: Bookmark },
  { to: '/cart', label: 'Cart', Icon: ShoppingBag },
  { to: '/profile', label: 'Profile', Icon: UserRound },
];

function Navigation({ mobile = false }) {
  return <nav className={mobile ? 'mobile-nav' : 'customer-nav'} aria-label="Customer navigation">
    {destinations.map(({ to, label, Icon }) => <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
      <span className="nav-icon-wrap"><Icon size={22} strokeWidth={1.8} /><span className="sr-only">{label}</span></span>
      <span>{label}</span>
    </NavLink>)}
  </nav>;
}

export default function CustomerLayout() {
  const user = useAuthStore((state) => state.user);
  return <>
    <header className="customer-header">
      <Brand />
      <button className="location-link" type="button" aria-label="Selected location: Vidisha"><MapPin size={19} /> Vidisha <span aria-hidden="true">⌄</span></button>
      <Navigation />
      <span className="header-spacer" />
      <NavLink className="header-bell" to="/profile#notifications" aria-label="Notifications"><Bell size={21} /><span className="sr-only">Notifications</span></NavLink>
      {user?.role === 'FOOD_PARTNER' && <NavLink className="btn btn-secondary btn-small" to="/partner/overview">Partner dashboard</NavLink>}
    </header>
    <Outlet />
    <Navigation mobile />
  </>;
}
