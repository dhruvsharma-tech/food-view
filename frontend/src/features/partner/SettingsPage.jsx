import { useCallback, useEffect, useState } from 'react';
import { Clock3, MapPin, Save, Store } from 'lucide-react';
import { api, apiMessage } from '../../api/client.js';
import { Button, ErrorState, LoadingState, PageHeading, Toast } from '../../components/DesignSystem.jsx';
import './restaurant-settings.css';

const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const defaultHours = () => weekdays.map((_day, weekday) => ({ weekday, openTime: '09:00', closeTime: '21:00', isClosed: false }));
const emptyProfile = () => ({
  name: '', description: '', address: '', city: 'Vidisha', latitude: '', longitude: '',
  logoUrl: '', defaultPrepMinutes: 20, isOpen: false, acceptingOrders: false, hours: defaultHours(),
});

function profileForForm(restaurant) {
  if (!restaurant) return emptyProfile();
  const savedHours = new Map((restaurant.hours ?? []).map((hours) => [hours.weekday, hours]));
  return {
    ...emptyProfile(),
    ...restaurant,
    latitude: String(restaurant.latitude ?? ''),
    longitude: String(restaurant.longitude ?? ''),
    hours: weekdays.map((_day, weekday) => savedHours.get(weekday) ?? defaultHours()[weekday]),
  };
}

export default function SettingsPage() {
  const [profile, setProfile] = useState(emptyProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [locationNotice, setLocationNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/restaurants/me');
      setProfile(profileForForm(data.restaurant));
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

  function setHour(weekday, field, value) {
    setProfile((current) => ({
      ...current,
      hours: current.hours.map((hours) => hours.weekday === weekday ? { ...hours, [field]: value } : hours),
    }));
  }

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setLocationNotice('Location is unavailable in this browser. Enter coordinates manually.');
      return;
    }
    setLocationNotice('Getting your location…');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setProfile((current) => ({
          ...current,
          latitude: coords.latitude.toFixed(6),
          longitude: coords.longitude.toFixed(6),
        }));
        setLocationNotice('Pickup coordinates updated.');
      },
      () => setLocationNotice('Could not get your location. Enter coordinates manually.'),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }

  async function saveRestaurant(event) {
    event.preventDefault();
    setSaving(true);
    setNotice('');
    try {
      const { data } = await api.put('/restaurants/me', {
        ...profile,
        latitude: Number(profile.latitude),
        longitude: Number(profile.longitude),
        defaultPrepMinutes: Number(profile.defaultPrepMinutes),
      });
      setProfile(profileForForm(data.restaurant));
      setNotice(data.restaurant.acceptingOrders ? 'Restaurant settings saved. Orders are currently open.' : 'Restaurant settings saved. Orders are currently closed.');
    } catch (requestError) {
      setNotice(apiMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingState label="Loading restaurant settings" />;
  if (error) return <ErrorState error={error} onRetry={load} />;

  return (
    <section className="restaurant-settings">
      <PageHeading title="Restaurant settings" description="Manage your pickup details, location and opening hours." />
      <form className="restaurant-settings__form" onSubmit={saveRestaurant}>
        <section className="restaurant-settings__card">
          <h2><Store size={20} /> Restaurant profile</h2>
          <div className="restaurant-settings__grid">
            <div className="field">
              <label htmlFor="restaurant-name">Restaurant name</label>
              <input id="restaurant-name" className="input" value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} minLength="2" maxLength="160" required />
            </div>
            <div className="field">
              <label htmlFor="restaurant-city">City</label>
              <input id="restaurant-city" className="input" value={profile.city} onChange={(event) => setProfile({ ...profile, city: event.target.value })} maxLength="100" required />
            </div>
            <div className="field restaurant-settings__full">
              <label htmlFor="restaurant-description">Description</label>
              <textarea id="restaurant-description" className="input" rows="3" maxLength="1200" value={profile.description} onChange={(event) => setProfile({ ...profile, description: event.target.value })} />
            </div>
            <div className="field restaurant-settings__full">
              <label htmlFor="restaurant-address">Pickup address</label>
              <input id="restaurant-address" className="input" value={profile.address} onChange={(event) => setProfile({ ...profile, address: event.target.value })} maxLength="300" required />
            </div>
            <div className="field restaurant-settings__full">
              <label htmlFor="restaurant-logo">Logo URL</label>
              <input id="restaurant-logo" className="input" type="url" value={profile.logoUrl ?? ''} onChange={(event) => setProfile({ ...profile, logoUrl: event.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="restaurant-lat">Latitude</label>
              <input id="restaurant-lat" className="input" type="number" step="0.000001" min="-90" max="90" value={profile.latitude} onChange={(event) => setProfile({ ...profile, latitude: event.target.value })} required />
            </div>
            <div className="field">
              <label htmlFor="restaurant-lng">Longitude</label>
              <input id="restaurant-lng" className="input" type="number" step="0.000001" min="-180" max="180" value={profile.longitude} onChange={(event) => setProfile({ ...profile, longitude: event.target.value })} required />
            </div>
            <div className="field">
              <label htmlFor="prep-default">Default preparation time (minutes)</label>
              <input id="prep-default" className="input" type="number" min="1" max="240" value={profile.defaultPrepMinutes} onChange={(event) => setProfile({ ...profile, defaultPrepMinutes: event.target.value })} required />
            </div>
          </div>
          <div className="restaurant-settings__location">
            <MapPin size={17} aria-hidden="true" />
            <span>Use your device location or enter pickup coordinates manually.</span>
            <Button type="button" kind="secondary" className="btn-small" onClick={useCurrentLocation}>Use current location</Button>
          </div>
          {locationNotice && <p className="restaurant-settings__hint" role="status">{locationNotice}</p>}
        </section>

        <section className="restaurant-settings__card">
          <h2><Clock3 size={20} /> Operating hours</h2>
          <p className="restaurant-settings__hint">Times use Asia/Kolkata. Overnight hours such as 18:00–02:00 are supported.</p>
          <div className="restaurant-settings__hours">
            {weekdays.map((day, weekday) => (
              <div className="restaurant-settings__hour-row" key={day}>
                <strong>{day}</strong>
                <label className="restaurant-settings__check"><input type="checkbox" checked={!profile.hours[weekday]?.isClosed} onChange={(event) => setHour(weekday, 'isClosed', !event.target.checked)} /> Open</label>
                <input aria-label={`${day} opening time`} className="input" type="time" value={profile.hours[weekday]?.openTime ?? '09:00'} disabled={profile.hours[weekday]?.isClosed} onChange={(event) => setHour(weekday, 'openTime', event.target.value)} />
                <span>to</span>
                <input aria-label={`${day} closing time`} className="input" type="time" value={profile.hours[weekday]?.closeTime ?? '21:00'} disabled={profile.hours[weekday]?.isClosed} onChange={(event) => setHour(weekday, 'closeTime', event.target.value)} />
              </div>
            ))}
          </div>
          <label className="restaurant-settings__check restaurant-settings__open-toggle">
            <input type="checkbox" checked={profile.isOpen} onChange={(event) => setProfile({ ...profile, isOpen: event.target.checked })} />
            Allow orders when the restaurant is within its listed hours
          </label>
          <p className="restaurant-settings__status">Current order status: <strong>{profile.acceptingOrders ? 'Accepting pickup orders' : 'Not accepting orders'}</strong></p>
        </section>

        <div className="restaurant-settings__actions">
          <Button type="submit" disabled={saving}><Save size={17} /> {saving ? 'Saving…' : 'Save restaurant settings'}</Button>
        </div>
      </form>
      <Toast message={notice} onDismiss={() => setNotice('')} />
    </section>
  );
}
