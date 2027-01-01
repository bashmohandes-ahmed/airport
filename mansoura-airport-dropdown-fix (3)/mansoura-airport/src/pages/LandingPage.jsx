import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Compass,
  Globe2,
  Headset,
  Landmark,
  LogIn,
  Luggage,
  MapPin,
  Menu,
  Mountain,
  Plane,
  PlaneLanding,
  PlaneTakeoff,
  Search,
  ShieldCheck,
  Ticket,
  Users,
  Waves,
  X,
} from 'lucide-react';

import { demoFlights } from '../lib/data';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const services = [
  {
    icon: PlaneTakeoff,
    title: 'Flight Information',
    description: 'Find flight schedules, departure times and arrival updates.',
  },
  {
    icon: Ticket,
    title: 'Bookings & Tickets',
    description: 'Keep booking details and ticket information in one place.',
  },
  {
    icon: Luggage,
    title: 'Baggage Services',
    description: 'Access baggage information and handling status.',
  },
  {
    icon: Headset,
    title: 'Passenger Assistance',
    description: 'A clear starting point for passenger support and airport help.',
  },
];

const destinations = [
  {
    icon: Mountain,
    eyebrow: 'ANCIENT WONDERS',
    title: 'The Pyramids of Giza',
    description: 'Discover one of the world’s most remarkable historic landmarks.',
    className: 'destination-pyramids',
  },
  {
    icon: Landmark,
    eyebrow: 'CITY & CULTURE',
    title: 'Cairo',
    description: 'Explore museums, architecture, markets and the life of the capital.',
    className: 'destination-cairo',
  },
  {
    icon: Waves,
    eyebrow: 'RIVER EXPERIENCES',
    title: 'The Nile',
    description: 'Experience the river that has shaped the story of Egypt.',
    className: 'destination-nile',
  },
  {
    icon: Compass,
    eyebrow: 'HISTORY & HERITAGE',
    title: 'Discover Upper Egypt',
    description: 'Travel through temples, timeless cities and ancient history.',
    className: 'destination-heritage',
  },
];

function formatFlightTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function flightStatusClass(status = '') {
  return `landing-status landing-status-${status.toLowerCase().replaceAll(' ', '-')}`;
}

export default function LandingPage({ user, onLogin, onOpenPortal }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [clockNow, setClockNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setClockNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const airportDate = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Africa/Cairo', month: 'short', day: 'numeric', year: 'numeric'
  }).format(clockNow);
  const airportTime = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true
  }).format(clockNow);
  const [flightNumber, setFlightNumber] = useState('');
  const [departureDate, setDepartureDate] = useState('');
  const [flightResults, setFlightResults] = useState([]);
  const [searchMessage, setSearchMessage] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  function scrollToSection(id) {
    setMobileMenuOpen(false);
    if (id === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  }

  async function searchFlights(event) {
    event.preventDefault();
    setSearchLoading(true);
    setSearchMessage('');
    setHasSearched(true);

    if (isSupabaseConfigured) {
      let request = supabase
        .from('flights')
        .select('id, flight_number, departure_time, arrival_time, status')
        .order('departure_time', { ascending: true })
        .limit(25);

      if (flightNumber.trim()) {
        request = request.ilike('flight_number', `%${flightNumber.trim()}%`);
      }

      if (departureDate) {
        const start = new Date(`${departureDate}T00:00:00`);
        const end = new Date(start);
        end.setDate(end.getDate() + 1);
        request = request
          .gte('departure_time', start.toISOString())
          .lt('departure_time', end.toISOString());
      }

      const { data, error } = await request;
      setSearchLoading(false);

      if (error) {
        setFlightResults([]);
        setSearchMessage(`Flight search failed: ${error.message}`);
        return;
      }

      setFlightResults(data || []);
      setSearchMessage(
        data?.length
          ? `${data.length} flight record${data.length === 1 ? '' : 's'} found.`
          : 'No flights matched your search.'
      );
      return;
    }

    const normalizedNumber = flightNumber.trim().toLowerCase();
    const results = demoFlights
      .filter((flight) =>
        !normalizedNumber ||
        flight.flight_number.toLowerCase().includes(normalizedNumber)
      )
      .map((flight) => ({
        ...flight,
        departure_time: flight.departure_time,
        arrival_time: flight.arrival_time,
      }));

    setFlightResults(results);
    setSearchLoading(false);
    setSearchMessage(
      results.length
        ? 'Sample schedule shown. Sign in to search live database records.'
        : 'No sample flights matched. Try another flight number.'
    );
  }

  return (
    <div className="landing-page">
      <section className="landing-hero" id="top">
        <img
          className="landing-hero-image"
          src="/images/egypt-aerial-hero.webp"
          alt="Aerial view of the Nile and Cairo at sunset, with the Pyramids of Giza in the distance and an aircraft above the city"
          fetchPriority="high"
        />
        <div className="landing-hero-overlay" />

        <header className="landing-header">
          <button className="landing-brand" onClick={() => scrollToSection('top')} aria-label="Mansoura Airport home">
            <span className="landing-brand-mark"><PlaneTakeoff size={25} strokeWidth={1.8} /></span>
            <span className="landing-brand-copy">
              <strong>MANSOURA</strong>
              <small>INTERNATIONAL AIRPORT</small>
            </span>
          </button>

          <button
            className="landing-mobile-toggle"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-label={mobileMenuOpen ? 'Close navigation' : 'Open navigation'}
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>

          <nav className={`landing-nav ${mobileMenuOpen ? 'landing-nav-open' : ''}`} aria-label="Main navigation">
            <button className="landing-nav-link active" onClick={() => scrollToSection('top')}>Home</button>
            <button className="landing-nav-link" onClick={() => scrollToSection('flight-search')}>Flights</button>
            <button className="landing-nav-link" onClick={() => scrollToSection('services')}>Services</button>
            <button className="landing-nav-link" onClick={() => scrollToSection('about')}>About Us</button>
            <button className="landing-nav-link" onClick={() => scrollToSection('discover-egypt')}>Tourism</button>
            <button className="landing-nav-link" onClick={() => scrollToSection('contact')}>Contact</button>
          </nav>

          <div className="landing-header-actions">
            <div className="landing-clock" aria-label="Current Mansoura local date and time">
              <span>{airportDate}</span>
              <strong><Clock3 size={13} /> {airportTime} · CAIRO TIME</strong>
            </div>
            <span className="landing-language"><Globe2 size={16} /> EN <ChevronDown size={13} /></span>
            {user ? (
              <button className="landing-login-button" onClick={onOpenPortal}>
                <Users size={16} /> Management Portal
              </button>
            ) : (
              <button className="landing-login-button" onClick={onLogin}>
                <LogIn size={16} /> Login
              </button>
            )}
          </div>
        </header>

        <div className="landing-hero-content">
          <div className="landing-kicker"><span /> YOUR JOURNEY STARTS HERE</div>
          <p className="landing-welcome">Welcome to</p>
          <h1>Mansoura <span>Airport</span></h1>
          <p className="landing-hero-subtitle">Your Gateway to Egypt and the World</p>
          <p className="landing-hero-description">
            Thoughtful airport services, clear flight information and a smoother journey from the moment you arrive.
          </p>
          <div className="landing-hero-actions">
            <button className="landing-button landing-button-gold" onClick={() => scrollToSection('flight-search')}>
              <Plane size={17} /> Search Flights <ArrowRight size={17} />
            </button>
            <button className="landing-button landing-button-glass" onClick={() => scrollToSection('discover-egypt')}>
              Discover Egypt <ArrowUpRight size={17} />
            </button>
          </div>
        </div>

        <div className="landing-hero-bottom">
          <div className="landing-feature-strip">
            <div className="landing-feature-item">
              <span><ShieldCheck size={22} /></span>
              <div><strong>Travel with Confidence</strong><small>Helpful passenger information</small></div>
            </div>
            <div className="landing-feature-item">
              <span><Clock3 size={22} /></span>
              <div><strong>Flight Updates</strong><small>Schedules and status information</small></div>
            </div>
            <div className="landing-feature-item">
              <span><Luggage size={22} /></span>
              <div><strong>Baggage Information</strong><small>Keep track of your journey</small></div>
            </div>
            <div className="landing-feature-item">
              <span><Globe2 size={22} /></span>
              <div><strong>Discover Egypt</strong><small>Culture, history and places</small></div>
            </div>
          </div>
        </div>
      </section>

      <main>
        <section className="landing-search-section" id="flight-search">
          <div className="landing-section-heading compact-heading">
            <span className="landing-overline">PLAN YOUR JOURNEY</span>
            <h2>Flight Information</h2>
            <p>Search the flight schedule by flight number or departure date.</p>
          </div>

          <form className="landing-search-card" onSubmit={searchFlights}>
            <label className="landing-search-field">
              <span><Plane size={16} /> Flight Number</span>
              <input
                value={flightNumber}
                onChange={(event) => setFlightNumber(event.target.value)}
                placeholder="e.g. MS 204"
                aria-label="Flight number"
              />
            </label>
            <label className="landing-search-field">
              <span><CalendarDays size={16} /> Departure Date</span>
              <input
                type="date"
                value={departureDate}
                onChange={(event) => setDepartureDate(event.target.value)}
                aria-label="Departure date"
              />
            </label>
            <button className="landing-search-button" type="submit" disabled={searchLoading}>
              <Search size={17} /> {searchLoading ? 'Searching...' : 'Search Flights'}
            </button>
          </form>

          {hasSearched && (
            <div className="landing-flight-results" aria-live="polite">
              <div className="landing-results-heading">
                <div><span className="landing-overline">FLIGHT LOOKUP</span><h3>Search Results</h3></div>
                <p>{searchMessage}</p>
              </div>
              {flightResults.length > 0 ? (
                <div className="landing-results-grid">
                  {flightResults.map((flight) => (
                    <article className="landing-result-card" key={flight.id}>
                      <div className="landing-result-number"><PlaneTakeoff size={18} /><strong>{flight.flight_number}</strong></div>
                      <div className="landing-result-times">
                        <div><small>DEPARTURE</small><strong>{formatFlightTime(flight.departure_time)}</strong></div>
                        <ArrowRight size={16} />
                        <div><small>ARRIVAL</small><strong>{formatFlightTime(flight.arrival_time)}</strong></div>
                      </div>
                      <span className={flightStatusClass(flight.status)}>{flight.status}</span>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="landing-no-results">{searchMessage}</p>
              )}
            </div>
          )}
          {!isSupabaseConfigured && (
            <p className="landing-preview-note">Preview schedule is illustrative. Connect the Supabase project to search live flight records.</p>
          )}
        </section>

        <section className="landing-services-section" id="services">
          <div className="landing-section-heading">
            <span className="landing-overline">A BETTER AIRPORT EXPERIENCE</span>
            <h2>Everything You Need, <span>In One Place</span></h2>
            <p>Explore the information and services that support every part of your journey.</p>
          </div>
          <div className="landing-services-grid">
            {services.map((service, index) => {
              const Icon = service.icon;
              return (
                <article className="landing-service-card" key={service.title}>
                  <div className="landing-service-icon"><Icon size={23} strokeWidth={1.8} /></div>
                  <span className="landing-card-index">0{index + 1}</span>
                  <h3>{service.title}</h3>
                  <p>{service.description}</p>
                  <button onClick={() => scrollToSection('flight-search')} aria-label={`Explore ${service.title}`}>
                    Explore <ArrowUpRight size={15} />
                  </button>
                </article>
              );
            })}
          </div>
        </section>

        <section className="landing-discover-section" id="discover-egypt">
          <div className="landing-discover-intro">
            <div>
              <span className="landing-overline">BEYOND THE JOURNEY</span>
              <h2>Discover the Beauty of <span>Egypt</span></h2>
              <p>From timeless monuments to the life of the Nile, discover the places and stories that make Egypt unforgettable.</p>
            </div>
            <span className="landing-discover-stamp"><Globe2 size={25} /> EGYPT<br />TO EXPLORE</span>
          </div>

          <div className="landing-destinations-grid">
            {destinations.map((destination) => {
              const Icon = destination.icon;
              return (
                <article className={`landing-destination-card ${destination.className}`} key={destination.title}>
                  <div className="landing-destination-art"><Icon size={44} strokeWidth={1.25} /></div>
                  <div className="landing-destination-copy">
                    <span>{destination.eyebrow}</span>
                    <h3>{destination.title}</h3>
                    <p>{destination.description}</p>
                  </div>
                  <ArrowUpRight className="landing-destination-arrow" size={19} />
                </article>
              );
            })}
          </div>
        </section>

        <section className="landing-about-section" id="about">
          <div className="landing-about-image-wrap">
            <img src="/images/egypt-aerial-hero.webp" alt="The Nile, Cairo and the Pyramids at sunset" loading="lazy" />
            <div className="landing-image-caption"><MapPin size={15} /> EGYPT · A LAND OF HISTORY</div>
          </div>
          <div className="landing-about-copy">
            <span className="landing-overline">ABOUT MANSOURA AIRPORT</span>
            <h2>Every Journey Begins With <span>A Better Experience.</span></h2>
            <p>
              Mansoura Airport Management System brings airport information and operations together in one connected workspace — from airports, terminals and gates to flights, passengers, bookings and baggage.
            </p>
            <div className="landing-about-points">
              <div><CheckCircle2 size={17} /><span>Connected flight and route information</span></div>
              <div><CheckCircle2 size={17} /><span>Integrated passenger and booking records</span></div>
              <div><CheckCircle2 size={17} /><span>Organized airport resources and staff assignments</span></div>
            </div>
            <button className="landing-button landing-button-navy" onClick={onOpenPortal}>
              Explore Management Portal <ArrowRight size={17} />
            </button>
          </div>
        </section>
      </main>

      <footer className="landing-footer" id="contact">
        <div className="landing-footer-main">
          <div className="landing-footer-brand">
            <span className="landing-brand-mark"><PlaneTakeoff size={25} /></span>
            <div><strong>MANSOURA AIRPORT</strong><small>INFORMATION & OPERATIONS</small></div>
          </div>
          <p>Connecting journeys. Bringing Egypt closer.</p>
          <div className="landing-footer-links">
            <button onClick={() => scrollToSection('top')}>Home</button>
            <button onClick={() => scrollToSection('flight-search')}>Flights</button>
            <button onClick={() => scrollToSection('services')}>Services</button>
            <button onClick={() => scrollToSection('discover-egypt')}>Tourism</button>
            <button onClick={onLogin}>Administrator Login</button>
          </div>
        </div>
        <div className="landing-footer-bottom">
          <span>© {new Date().getFullYear()} Mansoura Airport Management System</span>
          <span><CheckCircle2 size={14} /> Airport information workspace</span>
        </div>
      </footer>
    </div>
  );
}
