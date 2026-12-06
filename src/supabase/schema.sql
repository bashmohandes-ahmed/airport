-- Mansoura Airport Management System
-- PostgreSQL schema for Supabase. Run this file once in Supabase SQL Editor.
-- All operational tables use UUID primary keys and timestamps.

begin;

create extension if not exists pgcrypto;

-- 1. Airports and infrastructure
create table if not exists public.airports (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  iata_code varchar(3) not null unique check (iata_code = upper(iata_code) and char_length(iata_code) = 3),
  city text not null,
  country text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.terminals (
  id uuid primary key default gen_random_uuid(),
  airport_id uuid not null references public.airports(id) on delete cascade,
  terminal_name text not null,
  terminal_code text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (airport_id, terminal_code)
);

create table if not exists public.gates (
  id uuid primary key default gen_random_uuid(),
  terminal_id uuid not null references public.terminals(id) on delete cascade,
  gate_number text not null,
  gate_type text not null check (gate_type in ('Domestic', 'International', 'Remote')),
  status text not null default 'Available' check (status in ('Available', 'Occupied', 'Maintenance')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (terminal_id, gate_number)
);

-- 2. Airlines, models and aircraft
create table if not exists public.airlines (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  iata_code varchar(2) not null unique check (iata_code = upper(iata_code) and char_length(iata_code) = 2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.aircraft_models (
  id uuid primary key default gen_random_uuid(),
  manufacturer text not null,
  model_name text not null,
  capacity integer not null check (capacity > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (manufacturer, model_name)
);

create table if not exists public.aircraft (
  id uuid primary key default gen_random_uuid(),
  airline_id uuid not null references public.airlines(id) on delete restrict,
  aircraft_model_id uuid not null references public.aircraft_models(id) on delete restrict,
  registration_number text not null unique,
  status text not null default 'Available' check (status in ('Available', 'In Service', 'Maintenance', 'Retired')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Routes and flights
create table if not exists public.routes (
  id uuid primary key default gen_random_uuid(),
  route_code text not null unique,
  origin_airport_id uuid not null references public.airports(id) on delete restrict,
  destination_airport_id uuid not null references public.airports(id) on delete restrict,
  distance_km numeric(10,2) check (distance_km is null or distance_km > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (origin_airport_id <> destination_airport_id)
);

create table if not exists public.flights (
  id uuid primary key default gen_random_uuid(),
  flight_number text not null,
  route_id uuid not null references public.routes(id) on delete restrict,
  aircraft_id uuid not null references public.aircraft(id) on delete restrict,
  gate_id uuid not null references public.gates(id) on delete restrict,
  departure_time timestamptz not null,
  arrival_time timestamptz not null,
  status text not null default 'Scheduled' check (status in ('Scheduled', 'Boarding', 'Departed', 'Arrived', 'Delayed', 'Cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (arrival_time > departure_time)
);

create index if not exists idx_flights_departure_time on public.flights(departure_time);
create index if not exists idx_flights_status on public.flights(status);
create index if not exists idx_flights_route_id on public.flights(route_id);

-- 4. Passengers, bookings and tickets
create table if not exists public.passengers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  passport_number text not null unique,
  nationality text not null,
  email text not null,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_reference text not null unique,
  passenger_id uuid not null references public.passengers(id) on delete restrict,
  booking_date date not null default current_date,
  status text not null default 'Pending' check (status in ('Pending', 'Confirmed', 'Cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  flight_id uuid not null references public.flights(id) on delete restrict,
  seat_number text not null,
  travel_class text not null check (travel_class in ('Economy', 'Premium Economy', 'Business', 'First')),
  price numeric(12,2) not null check (price >= 0),
  currency varchar(3) not null default 'USD' check (char_length(currency) = 3),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (flight_id, seat_number)
);

create index if not exists idx_bookings_passenger_id on public.bookings(passenger_id);
create index if not exists idx_tickets_booking_id on public.tickets(booking_id);
create index if not exists idx_tickets_flight_id on public.tickets(flight_id);

-- 5. Baggage and payments
create table if not exists public.baggage_items (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets(id) on delete cascade,
  weight_kg numeric(7,2) not null check (weight_kg >= 0),
  status text not null default 'Checked In' check (status in ('Checked In', 'Loaded', 'In Transit', 'Delivered', 'Delayed', 'Lost')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  payment_method text not null check (payment_method in ('Cash', 'Credit Card', 'Debit Card', 'Bank Transfer', 'Digital Wallet')),
  payment_date timestamptz not null default now(),
  payment_status text not null default 'Pending' check (payment_status in ('Pending', 'Paid', 'Failed', 'Refunded')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_payments_booking_id on public.payments(booking_id);
create index if not exists idx_baggage_ticket_id on public.baggage_items(ticket_id);

-- 6. Employees and flight crew assignments
create table if not exists public.employees (
  id uuid primary key default gen_random_uuid(),
  airport_id uuid not null references public.airports(id) on delete restrict,
  full_name text not null,
  job_title text not null,
  hire_date date not null,
  salary numeric(12,2) not null check (salary >= 0),
  email text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.flight_crew (
  id uuid primary key default gen_random_uuid(),
  flight_id uuid not null references public.flights(id) on delete cascade,
  employee_id uuid not null references public.employees(id) on delete restrict,
  crew_role text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (flight_id, employee_id)
);

create index if not exists idx_terminals_airport_id on public.terminals(airport_id);
create index if not exists idx_gates_terminal_id on public.gates(terminal_id);
create index if not exists idx_aircraft_airline_id on public.aircraft(airline_id);
create index if not exists idx_employees_airport_id on public.employees(airport_id);
create index if not exists idx_flight_crew_employee_id on public.flight_crew(employee_id);

-- Automatically maintain updated_at on updates.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'airports', 'terminals', 'gates', 'airlines', 'aircraft_models', 'aircraft',
    'routes', 'flights', 'passengers', 'bookings', 'tickets', 'baggage_items',
    'payments', 'employees', 'flight_crew'
  ] loop
    execute format('drop trigger if exists set_updated_at on public.%I', table_name);
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', table_name);
  end loop;
end;
$$;

-- Enable Row Level Security on every operational table.
-- Only authenticated Supabase users can read or modify airport records.
-- Create accounts only for people who should have access to this system.
do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'airports', 'terminals', 'gates', 'airlines', 'aircraft_models', 'aircraft',
    'routes', 'flights', 'passengers', 'bookings', 'tickets', 'baggage_items',
    'payments', 'employees', 'flight_crew'
  ] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('drop policy if exists "Authenticated users can manage records" on public.%I', table_name);
    execute format(
      'create policy "Authenticated users can manage records" on public.%I for all to authenticated using (true) with check (true)',
      table_name
    );
  end loop;
end;
$$;

commit;

-- Notes:
-- * This schema intentionally does not insert fabricated airport, airline or flight records.
-- * Add your airport records first, then terminals, gates, airlines, aircraft models and aircraft.
-- * Continue with routes, flights, passengers, bookings, tickets, baggage, payments and employees.
-- * A booking can have multiple tickets and multiple payments. Each ticket references exactly one flight.
-- * A ticket seat is unique per flight to prevent duplicate seat assignments.
