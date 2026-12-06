import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Plus, RefreshCw, Search, UserPlus, X } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { demoBookings, demoEmployees, demoPassengers, demoFlights, demoTravelRestrictions } from '../lib/data';
import DataTable from '../components/DataTable';

const field = (key, label = key, type = 'text', extra = {}) => ({ key, label, type, ...extra });
const relation = (key, label, table, display, secondaryDisplay = null) =>
  field(key, label, 'relation', { table, display, secondaryDisplay });
const select = (key, label, options) => field(key, label, 'select', { options });
const amount = (key, label, min = 0) => field(key, label, 'number', { min });
const date = (key, label) => field(key, label, 'date');
const dateTime = (key, label) => field(key, label, 'datetime-local');
const optional = (item) => ({ ...item, required: false });

const relationSectionNames = {
  airports: 'Airports', terminals: 'Terminals', gates: 'Gates', routes: 'Routes',
  aircraft: 'Aircraft', aircraft_models: 'Aircraft Models', airlines: 'Airlines',
  passengers: 'Passengers', bookings: 'Bookings', flights: 'Flights',
  employees: 'Employees', tickets: 'Tickets',
};

function createBookingReference() {
  const datePart = new Date().toISOString().slice(2, 10).replaceAll('-', '');
  const randomPart = globalThis.crypto?.randomUUID
    ? globalThis.crypto.randomUUID().slice(0, 6).toUpperCase()
    : Math.random().toString(36).slice(2, 8).toUpperCase();
  return `MNS-${datePart}-${randomPart}`;
}

const configs = {
  Flights: {
    table: 'flights', title: 'Flight Operations', subtitle: 'Schedule flights and manage their route, aircraft, gate and operational status.',
    columns: [field('flight_number', 'Flight Number'), field('route_id', 'Route ID'), field('aircraft_id', 'Aircraft ID'), field('gate_id', 'Gate ID'), field('departure_time', 'Departure'), field('arrival_time', 'Arrival'), field('status', 'Status')],
    fields: [field('flight_number', 'Flight Number'), relation('route_id', 'Route', 'routes', 'route_code'), relation('aircraft_id', 'Aircraft', 'aircraft', 'registration_number'), relation('gate_id', 'Gate', 'gates', 'gate_number'), dateTime('departure_time', 'Departure Time'), dateTime('arrival_time', 'Arrival Time'), select('status', 'Flight Status', ['Scheduled', 'Boarding', 'Departed', 'Arrived', 'Delayed', 'Cancelled'])],
  },
  Bookings: {
    table: 'bookings', title: 'Booking Management', subtitle: 'Create a passenger booking and choose the passenger from your registered passenger directory.',
    columns: [field('booking_reference', 'Booking Reference'), field('passenger_id', 'Passenger ID'), field('booking_date', 'Booking Date'), field('status', 'Status')],
    fields: [field('booking_reference', 'Booking Reference'), relation('passenger_id', 'Passenger', 'passengers', 'full_name', 'passport_number'), optional(date('booking_date', 'Booking Date')), select('status', 'Booking Status', ['Pending', 'Confirmed', 'Cancelled'])],
  },
  Tickets: {
    table: 'tickets', title: 'Ticketing', subtitle: 'Issue tickets for a booking and assign each ticket to a flight, seat and travel class.',
    columns: [field('booking_id', 'Booking ID'), field('flight_id', 'Flight ID'), field('seat_number', 'Seat'), field('travel_class', 'Class'), field('price', 'Price')],
    fields: [relation('booking_id', 'Booking', 'bookings', 'booking_reference'), relation('flight_id', 'Flight', 'flights', 'flight_number'), field('seat_number', 'Seat Number'), select('travel_class', 'Travel Class', ['Economy', 'Premium Economy', 'Business', 'First']), amount('price', 'Ticket Price')],
  },
  Passengers: {
    table: 'passengers', title: 'Passenger Directory', subtitle: 'Passenger identity, passport and contact information.',
    columns: [field('full_name', 'Full Name'), field('passport_number', 'Passport Number'), field('nationality', 'Nationality'), field('email', 'Email'), field('phone', 'Phone')],
    fields: [field('full_name', 'Full Name'), field('passport_number', 'Passport Number'), field('nationality', 'Nationality'), field('email', 'Email', 'email'), optional(field('phone', 'Phone Number'))],
  },
  Airports: {
    table: 'airports', title: 'Airport Directory', subtitle: 'Maintain airport codes, names and geographic details.',
    columns: [field('name', 'Airport Name'), field('iata_code', 'IATA Code'), field('city', 'City'), field('country', 'Country')],
    fields: [field('name', 'Airport Name'), field('iata_code', 'IATA Code'), field('city', 'City'), field('country', 'Country')],
  },
  Terminals: {
    table: 'terminals', title: 'Terminal Management', subtitle: 'Manage airport terminals and their identifiers.',
    columns: [field('terminal_name', 'Terminal Name'), field('terminal_code', 'Terminal Code'), field('airport_id', 'Airport ID')],
    fields: [relation('airport_id', 'Airport', 'airports', 'name'), field('terminal_name', 'Terminal Name'), field('terminal_code', 'Terminal Code')],
  },
  Gates: {
    table: 'gates', title: 'Gate Management', subtitle: 'Track terminal gates, gate types and availability.',
    columns: [field('gate_number', 'Gate Number'), field('terminal_id', 'Terminal ID'), field('gate_type', 'Gate Type'), field('status', 'Status')],
    fields: [relation('terminal_id', 'Terminal', 'terminals', 'terminal_name'), field('gate_number', 'Gate Number'), select('gate_type', 'Gate Type', ['Domestic', 'International', 'Remote']), select('status', 'Gate Status', ['Available', 'Occupied', 'Maintenance'])],
  },
  Routes: {
    table: 'routes', title: 'Route Management', subtitle: 'Connect origin and destination airports and maintain route distances.',
    columns: [field('route_code', 'Route Code'), field('origin_airport_id', 'Origin Airport ID'), field('destination_airport_id', 'Destination Airport ID'), field('distance_km', 'Distance (km)')],
    fields: [field('route_code', 'Route Code'), relation('origin_airport_id', 'Origin Airport', 'airports', 'name'), relation('destination_airport_id', 'Destination Airport', 'airports', 'name'), optional(amount('distance_km', 'Distance (km)', 1))],
  },
  Airlines: {
    table: 'airlines', title: 'Airline Partners', subtitle: 'Manage airline operators and their IATA identifiers.',
    columns: [field('name', 'Airline Name'), field('iata_code', 'IATA Code')],
    fields: [field('name', 'Airline Name'), field('iata_code', 'IATA Code')],
  },
  'Aircraft Models': {
    table: 'aircraft_models', title: 'Aircraft Models', subtitle: 'Maintain manufacturer, model name and passenger capacity.',
    columns: [field('manufacturer', 'Manufacturer'), field('model_name', 'Model Name'), field('capacity', 'Capacity')],
    fields: [field('manufacturer', 'Manufacturer'), field('model_name', 'Model Name'), amount('capacity', 'Passenger Capacity', 1)],
  },
  Aircraft: {
    table: 'aircraft', title: 'Aircraft Fleet', subtitle: 'Track aircraft registrations, airline ownership, model and service status.',
    columns: [field('registration_number', 'Registration'), field('airline_id', 'Airline ID'), field('aircraft_model_id', 'Model ID'), field('status', 'Status')],
    fields: [field('registration_number', 'Registration Number'), relation('airline_id', 'Airline', 'airlines', 'name'), relation('aircraft_model_id', 'Aircraft Model', 'aircraft_models', 'model_name'), select('status', 'Aircraft Status', ['Available', 'In Service', 'Maintenance', 'Retired'])],
  },
  Employees: {
    table: 'employees', title: 'Employee Directory', subtitle: 'Manage airport employees, roles, hire dates and salary records.',
    columns: [field('full_name', 'Full Name'), field('job_title', 'Job Title'), field('airport_id', 'Airport ID'), field('hire_date', 'Hire Date'), field('salary', 'Salary'), field('email', 'Email')],
    fields: [relation('airport_id', 'Airport', 'airports', 'name'), field('full_name', 'Full Name'), field('job_title', 'Job Title'), date('hire_date', 'Hire Date'), amount('salary', 'Salary'), optional(field('email', 'Email', 'email'))],
  },
  'Crew Assignments': {
    table: 'flight_crew', title: 'Crew Assignments', subtitle: 'Assign airport employees to flights with a defined operational role.',
    columns: [field('flight_id', 'Flight ID'), field('employee_id', 'Employee ID'), field('crew_role', 'Crew Role')],
    fields: [relation('flight_id', 'Flight', 'flights', 'flight_number'), relation('employee_id', 'Employee', 'employees', 'full_name'), field('crew_role', 'Crew Role')],
  },
  Baggage: {
    table: 'baggage_items', title: 'Baggage Tracking', subtitle: 'Monitor baggage weight and handling status for each ticket.',
    columns: [field('ticket_id', 'Ticket ID'), field('weight_kg', 'Weight (kg)'), field('status', 'Status')],
    fields: [relation('ticket_id', 'Ticket', 'tickets', 'seat_number'), amount('weight_kg', 'Weight (kg)'), select('status', 'Baggage Status', ['Checked In', 'Loaded', 'In Transit', 'Delivered', 'Delayed', 'Lost'])],
  },
  Payments: {
    table: 'payments', title: 'Payment Records', subtitle: 'Track booking payments, payment methods and transaction statuses.',
    columns: [field('booking_id', 'Booking ID'), field('amount', 'Amount'), field('payment_method', 'Method'), field('payment_date', 'Payment Date'), field('payment_status', 'Status')],
    fields: [relation('booking_id', 'Booking', 'bookings', 'booking_reference'), amount('amount', 'Amount'), select('payment_method', 'Payment Method', ['Cash', 'Credit Card', 'Debit Card', 'Bank Transfer', 'Digital Wallet']), optional(dateTime('payment_date', 'Payment Date')), select('payment_status', 'Payment Status', ['Pending', 'Paid', 'Failed', 'Refunded'])],
  },
  'Travel Restrictions': {
    table: 'travel_restrictions', title: 'Travel Restriction Review', subtitle: 'Review legally documented restriction records. Every entry requires verification by the competent authority.',
    columns: [field('identity_reference', 'Identity Reference'), field('passenger_id', 'Passenger ID'), field('restriction_type', 'Legal Basis'), field('issuing_authority', 'Issuing Authority'), field('case_reference', 'Official Reference'), field('effective_from', 'Effective From'), field('effective_until', 'Effective Until'), field('status', 'Verification Status')],
    fields: [relation('passenger_id', 'Passenger', 'passengers', 'full_name', 'passport_number'), field('identity_reference', 'Identity Reference (masked/internal)'), select('restriction_type', 'Legal Basis', ['Court Order', 'Conviction-Related Order', 'Immigration Decision', 'Official Security Directive', 'Other Legal Order']), field('issuing_authority', 'Issuing Authority'), field('case_reference', 'Official Case / Order Reference'), date('effective_from', 'Effective From'), optional(date('effective_until', 'Effective Until')), select('status', 'Verification Status', ['Pending Verification', 'Active', 'Expired', 'Lifted']), optional(dateTime('verification_checked_at', 'Verification Checked At')), optional(field('notes', 'Administrative Notes'))],
  },
};

const demoBySection = { Flights: demoFlights, Bookings: demoBookings, Passengers: demoPassengers, Employees: demoEmployees, 'Travel Restrictions': demoTravelRestrictions };
const formatDateTimeValue = (value) => (!value || !String(value).includes('T') ? value || '' : String(value).slice(0, 16));

export default function ManagementPage({ section, user, isAdmin, onNavigate }) {
  const cfg = configs[section];
  const [rows, setRows] = useState(demoBySection[section] || []);
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({});
  const [editingId, setEditingId] = useState(null);
  const [relationOptions, setRelationOptions] = useState({});
  const [relationLoading, setRelationLoading] = useState({});
  const [relationErrors, setRelationErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const canManage = Boolean(isSupabaseConfigured && user && isAdmin);

  async function loadRelationOptions() {
    if (!cfg || !canManage) return;
    const relationFields = cfg.fields.filter((item) => item.type === 'relation');
    const relationTables = [...new Set(relationFields.map((item) => item.table))];
    if (!relationTables.length) return;

    setRelationLoading(Object.fromEntries(relationTables.map((table) => [table, true])));
    setRelationErrors({});

    const loaded = {};
    const errors = {};
    await Promise.all(relationTables.map(async (table) => {
      const { data, error } = await supabase
        .from(table)
        .select('*')
        .limit(500);
      loaded[table] = error ? [] : (data || []);
      if (error) errors[table] = error.message;
    }));

    setRelationOptions((current) => ({ ...current, ...loaded }));
    setRelationErrors(errors);
    setRelationLoading(Object.fromEntries(relationTables.map((table) => [table, false])));
  }

  useEffect(() => {
    let active = true;
    setRows(demoBySection[section] || []);
    setQuery('');
    setNotice('');
    setShowForm(false);
    setForm({});
    setEditingId(null);
    setRelationOptions({});
    setRelationErrors({});

    if (!cfg || !canManage) return () => { active = false; };

    (async () => {
      const { data, error } = await supabase
        .from(cfg.table)
        .select('*')
        .order('created_at', { ascending: false })
        .limit(300);

      if (!active) return;
      if (!error) setRows(data || []);
      else setNotice(`Unable to load records: ${error.message}`);

      const relationFields = cfg.fields.filter((item) => item.type === 'relation');
      const relationTables = [...new Set(relationFields.map((item) => item.table))];
      if (!relationTables.length) return;

      setRelationLoading(Object.fromEntries(relationTables.map((table) => [table, true])));
      const loaded = {};
      const errors = {};
      await Promise.all(relationTables.map(async (table) => {
        const { data: options, error: relationError } = await supabase
          .from(table)
          .select('*')
          .limit(500);
        loaded[table] = relationError ? [] : (options || []);
        if (relationError) errors[table] = relationError.message;
      }));

      if (active) {
        setRelationOptions(loaded);
        setRelationErrors(errors);
        setRelationLoading(Object.fromEntries(relationTables.map((table) => [table, false])));
      }
    })();

    return () => { active = false; };
  }, [section, user?.id, canManage]);

  const columns = useMemo(() => (cfg?.columns || []).map((column) => ({
    ...column,
    render: ['status', 'payment_status'].includes(column.key)
      ? (value) => <span className={`status-pill ${(value || 'pending').toLowerCase().replaceAll(' ', '-')}`}>{value || '—'}</span>
      : column.key.endsWith('_time') || column.key === 'payment_date'
        ? (value) => value ? (String(value).includes('T') ? new Date(value).toLocaleString() : value) : '—'
        : undefined,
  })), [section]);

  const filteredRows = rows.filter((row) => Object.values(row).some((value) => String(value ?? '').toLowerCase().includes(query.toLowerCase())));
  const sectionLabel = section === 'Aircraft Models' ? 'Aircraft Model' : section === 'Crew Assignments' ? 'Crew Assignment' : section === 'Baggage' ? 'Baggage Item' : section === 'Airlines' ? 'Airline' : section.replace(/s$/, '');

  function updateField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function openCreateForm() {
    const initial = {};
    if (section === 'Bookings') {
      initial.booking_reference = createBookingReference();
      initial.booking_date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date());
      initial.status = 'Pending';
    }
    if (section === 'Travel Restrictions') {
      initial.effective_from = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date());
      initial.status = 'Pending Verification';
    }
    setForm(initial);
    setEditingId(null);
    setShowForm(true);
    setNotice('');
    loadRelationOptions();
  }

  function openEditForm(row) {
    const values = {};
    cfg.fields.forEach((item) => {
      const value = row[item.key];
      values[item.key] = item.type === 'datetime-local' ? formatDateTimeValue(value) : value ?? '';
    });
    setForm(values);
    setEditingId(row.id);
    setShowForm(true);
    setNotice('');
    loadRelationOptions();
  }

  async function saveRecord(event) {
    event.preventDefault();
    if (!canManage) {
      setNotice('Sign in with an administrator account to save database records.');
      return;
    }

    const missingRelation = cfg.fields.find((item) =>
      item.type === 'relation' && item.required !== false && !form[item.key]
    );
    if (missingRelation) {
      setNotice(`Please select ${missingRelation.label.toLowerCase()} before saving.`);
      return;
    }
    const missingField = cfg.fields.find((item) =>
      item.required !== false && !String(form[item.key] ?? '').trim()
    );
    if (missingField) {
      setNotice(`Please complete the required field: ${missingField.label}.`);
      return;
    }

    setSaving(true);
    setNotice('');
    const payload = {};
    for (const item of cfg.fields) {
      const rawValue = form[item.key];
      if (rawValue === '' || rawValue === undefined || rawValue === null) continue;
      if (item.type === 'number') payload[item.key] = Number(rawValue);
      else if (item.type === 'datetime-local') payload[item.key] = new Date(rawValue).toISOString();
      else payload[item.key] = rawValue;
    }

    const request = editingId
      ? supabase.from(cfg.table).update(payload).eq('id', editingId).select().single()
      : supabase.from(cfg.table).insert(payload).select().single();
    const { data, error } = await request;
    setSaving(false);

    if (error) {
      setNotice(`Unable to save record: ${error.message}`);
      return;
    }

    setRows((current) => editingId
      ? current.map((row) => row.id === editingId ? data : row)
      : [data, ...current]);
    setForm({});
    setEditingId(null);
    setShowForm(false);
    setNotice(editingId ? 'Record updated successfully.' : section === 'Travel Restrictions' ? 'Restriction review record saved. Verify the official order with the issuing authority.' : 'Record created successfully.');
  }

  async function deleteRecord(row) {
    if (!canManage) return;
    if (!window.confirm('Delete this record? Related records may also be removed where cascading deletes are configured.')) return;
    const { error } = await supabase.from(cfg.table).delete().eq('id', row.id);
    if (error) setNotice(`Unable to delete record: ${error.message}`);
    else {
      setRows((current) => current.filter((item) => item.id !== row.id));
      setNotice('Record deleted successfully.');
    }
  }

  async function refreshRecords() {
    if (!canManage) {
      setNotice('Connect Supabase and sign in to refresh live records.');
      return;
    }
    const { data, error } = await supabase.from(cfg.table).select('*').order('created_at', { ascending: false }).limit(300);
    if (error) setNotice(`Unable to refresh records: ${error.message}`);
    else {
      setRows(data || []);
      await loadRelationOptions();
      setNotice('Records and dropdown choices refreshed successfully.');
    }
  }

  if (!cfg) return <div className="page-content"><section className="panel"><h2>Section not found</h2><p className="muted">Choose a section from the navigation menu.</p></section></div>;

  return (
    <div className="page-content management-page">
      <div className="welcome-row">
        <div>
          <p className="eyebrow">AIRPORT DATABASE</p>
          <h2>{cfg.title}</h2>
          <p className="muted">{cfg.subtitle}</p>
        </div>
        <button className="primary-button" onClick={openCreateForm} disabled={!canManage}>
          <Plus size={17} /> Add {sectionLabel}
        </button>
      </div>

      {!canManage && (
        <div className="info-banner">
          <span>Read-only preview</span>
          {user ? 'This account is not registered in airport_admins. Ask the project owner to approve it.' : 'Connect Supabase and sign in with an approved administrator account to create, edit or delete live records.'}
        </div>
      )}

      {section === 'Travel Restrictions' && (
        <div className="security-review-banner" role="note">
          <strong>Restricted compliance information</strong>
          <span>Store only the minimum details from a current, verified official order. Demo rows are fictional training placeholders, not real identities or travel bans. This register does not make or enforce travel decisions.</span>
        </div>
      )}

      {notice && <div className="notice-bar" role="status">{notice}<button onClick={() => setNotice('')}>Dismiss</button></div>}

      {showForm && (
        <form className="panel create-form" noValidate onSubmit={saveRecord}>
          <div className="panel-heading">
            <div>
              <h3>{editingId ? 'Edit' : 'Create'} {sectionLabel}</h3>
              <p>Complete the details below. Fields marked with * are required.</p>
            </div>
            <button type="button" className="icon-button" onClick={() => setShowForm(false)} aria-label="Close form"><X size={17} /></button>
          </div>

          {section === 'Bookings' && (
            <div className="booking-help-panel">
              <div className="booking-help-copy">
                <strong>Passenger selection</strong>
                <span>Choose an existing passenger. A passenger must be registered before a booking can be created.</span>
              </div>
              <button type="button" className="outline-button booking-add-passenger" onClick={() => onNavigate?.('Passengers')}>
                <UserPlus size={15} /> Add a Passenger <ArrowRight size={14} />
              </button>
            </div>
          )}

          <div className="form-grid">
            {cfg.fields.map((item) => {
              const options = item.type === 'relation' ? (relationOptions[item.table] || []) : [];
              const isRelationLoading = item.type === 'relation' && relationLoading[item.table];
              const relationError = item.type === 'relation' && relationErrors[item.table];
              const relationEmpty = item.type === 'relation' && !isRelationLoading && !relationError && options.length === 0;
              return (
                <label key={item.key} className={item.type === 'relation' ? 'relation-field' : ''}>
                  {item.label}{item.required === false ? '' : ' *'}
                  {item.type === 'relation' ? (
                    <>
                      <select
                        required={item.required !== false}
                        disabled={isRelationLoading || Boolean(relationError) || relationEmpty}
                        value={form[item.key] || ''}
                        onChange={(event) => updateField(item.key, event.target.value)}
                      >
                        <option value="">
                          {isRelationLoading ? `Loading ${item.label.toLowerCase()}...` : relationError ? 'Could not load choices' : relationEmpty ? `No ${item.label.toLowerCase()} records found` : `Select ${item.label}`}
                        </option>
                        {options.map((option) => {
                          const main = option[item.display] || option.id;
                          const secondary = item.secondaryDisplay ? option[item.secondaryDisplay] : null;
                          return (
                            <option key={option.id} value={option.id}>
                              {secondary ? `${main} · ${secondary}` : main}
                            </option>
                          );
                        })}
                      </select>
                      {relationError && <small className="field-hint field-error">Could not load {item.label.toLowerCase()} choices: {relationError}. Check your Supabase connection and Row Level Security policies, then refresh.</small>}
                      {relationEmpty && !relationError && (
                        <div className="relation-empty-help">
                          <small className="field-hint">No {item.label.toLowerCase()} records exist yet. Create the related record first; this list only shows saved database records.</small>
                          {relationSectionNames[item.table] && (
                            <button type="button" className="relation-create-link" onClick={() => onNavigate?.(relationSectionNames[item.table])}>
                              <Plus size={13} /> Add {relationSectionNames[item.table].replace(/s$/, '')}
                            </button>
                          )}
                        </div>
                      )}
                    </>
                  ) : item.type === 'select' ? (
                    <select
                      required={item.required !== false}
                      value={form[item.key] || ''}
                      onChange={(event) => updateField(item.key, event.target.value)}
                    >
                      <option value="">Select {item.label}</option>
                      {item.options.map((option) => <option key={option} value={option}>{option}</option>)}
                    </select>
                  ) : (
                    <input
                      required={item.required !== false}
                      type={item.type}
                      min={item.min}
                      step={item.type === 'number' ? 'any' : undefined}
                      value={form[item.key] ?? ''}
                      onChange={(event) => updateField(item.key, event.target.value)}
                      placeholder={item.key === 'booking_reference' ? 'e.g. MNS-261206-ABC123' : `Enter ${item.label.toLowerCase()}`}
                    />
                  )}
                </label>
              );
            })}
          </div>

          {section === 'Bookings' && (
            <div className="booking-erd-note">
              <strong>How bookings work:</strong> A booking belongs to one passenger. Add one or more flight tickets from the Tickets section; each ticket is linked to a specific flight.
            </div>
          )}

          <div className="form-actions">
            <button type="button" className="outline-button" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="primary-button" type="submit" disabled={saving || (section === 'Bookings' && (relationLoading.passengers || !(relationOptions.passengers || []).length))}>
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Record'}
            </button>
          </div>
        </form>
      )}

      <section className="panel records-panel">
        <div className="panel-heading records-heading">
          <div><h3>All {section}</h3><p>{filteredRows.length} records {canManage ? 'in database' : 'in preview'}</p></div>
          <div className="panel-actions">
            <label className="table-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${section.toLowerCase()}...`} /></label>
            <button className="icon-button refresh-button" title="Refresh records and choices" onClick={refreshRecords}><RefreshCw size={16} /></button>
          </div>
        </div>
        <DataTable columns={columns} rows={filteredRows} onEdit={canManage ? openEditForm : undefined} onDelete={canManage ? deleteRecord : undefined} />
      </section>
      <p className="table-footnote">{canManage ? 'Connected to Supabase. Changes are saved directly to your project database.' : 'Sample data is illustrative only. No records are written until Supabase is configured and an administrator signs in.'}</p>
    </div>
  );
}
