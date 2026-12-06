import { useEffect, useState } from 'react';
import { CalendarDays, Clock3, Menu } from 'lucide-react';

function formatAirportDate(value) {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'Africa/Cairo',
    weekday: 'short',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(value);
}

function formatAirportTime(value) {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'Africa/Cairo',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(value);
}

export default function Topbar({ title, onMenu, user, isAdmin, onSignIn, onSignOut }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="mobile-menu" onClick={onMenu} aria-label="Open navigation"><Menu size={20} /></button>
        <div>
          <div className="breadcrumb">MANSOURA AIRPORT <span>/</span> {title.toUpperCase()}</div>
          <h1>{title}</h1>
        </div>
      </div>
      <div className="topbar-right">
        <div className="airport-datetime" aria-label="Current local airport date and time">
          <span><CalendarDays size={14} /> {formatAirportDate(now)}</span>
          <strong><Clock3 size={14} /> {formatAirportTime(now)} · CAIRO TIME</strong>
        </div>
        <span className={`connection-chip ${isAdmin ? 'signed-in' : ''}`}><i />{isAdmin ? 'Administrator' : user ? 'Signed in · Limited access' : 'Guest mode'}</span>
        {user ? <button className="account-button" onClick={onSignOut}>Sign out</button> : <button className="account-button primary-small" onClick={onSignIn}>Administrator sign in</button>}
      </div>
    </header>
  );
}
