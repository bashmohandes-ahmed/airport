-- ================================================================
-- MANSOURA AIRPORT MANAGEMENT SYSTEM
-- PostgreSQL / Supabase schema
-- Original ERD: 15 entities + one optional compliance extension
-- ================================================================

BEGIN;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. AIRPORTS, TERMINALS, GATES
CREATE TABLE IF NOT EXISTS public.airports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  iata_code VARCHAR(3) NOT NULL UNIQUE CHECK (iata_code = UPPER(iata_code) AND CHAR_LENGTH(iata_code) = 3),
  city TEXT NOT NULL,
  country TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.terminals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  airport_id UUID NOT NULL REFERENCES public.airports(id) ON DELETE CASCADE,
  terminal_name TEXT NOT NULL,
  terminal_code TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (airport_id, terminal_code)
);

CREATE TABLE IF NOT EXISTS public.gates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  terminal_id UUID NOT NULL REFERENCES public.terminals(id) ON DELETE CASCADE,
  gate_number TEXT NOT NULL,
  gate_type TEXT NOT NULL CHECK (gate_type IN ('Domestic', 'International', 'Remote')),
  status TEXT NOT NULL DEFAULT 'Available' CHECK (status IN ('Available', 'Occupied', 'Maintenance')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (terminal_id, gate_number)
);

-- 2. AIRLINES, AIRCRAFT MODELS, AIRCRAFT
CREATE TABLE IF NOT EXISTS public.airlines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  iata_code VARCHAR(2) NOT NULL UNIQUE CHECK (iata_code = UPPER(iata_code) AND CHAR_LENGTH(iata_code) = 2),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.aircraft_models (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  manufacturer TEXT NOT NULL,
  model_name TEXT NOT NULL,
  capacity INTEGER NOT NULL CHECK (capacity > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (manufacturer, model_name)
);

CREATE TABLE IF NOT EXISTS public.aircraft (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  airline_id UUID NOT NULL REFERENCES public.airlines(id) ON DELETE RESTRICT,
  aircraft_model_id UUID NOT NULL REFERENCES public.aircraft_models(id) ON DELETE RESTRICT,
  registration_number TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'Available' CHECK (status IN ('Available', 'In Service', 'Maintenance', 'Retired')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. ROUTES AND FLIGHTS
CREATE TABLE IF NOT EXISTS public.routes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  route_code TEXT NOT NULL UNIQUE,
  origin_airport_id UUID NOT NULL REFERENCES public.airports(id) ON DELETE RESTRICT,
  destination_airport_id UUID NOT NULL REFERENCES public.airports(id) ON DELETE RESTRICT,
  distance_km NUMERIC(10,2) CHECK (distance_km IS NULL OR distance_km > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (origin_airport_id <> destination_airport_id)
);

CREATE TABLE IF NOT EXISTS public.flights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  flight_number TEXT NOT NULL,
  route_id UUID NOT NULL REFERENCES public.routes(id) ON DELETE RESTRICT,
  aircraft_id UUID NOT NULL REFERENCES public.aircraft(id) ON DELETE RESTRICT,
  gate_id UUID NOT NULL REFERENCES public.gates(id) ON DELETE RESTRICT,
  departure_time TIMESTAMPTZ NOT NULL,
  arrival_time TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'Scheduled' CHECK (status IN ('Scheduled', 'Boarding', 'Departed', 'Arrived', 'Delayed', 'Cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (arrival_time > departure_time)
);

-- 4. PASSENGERS, BOOKINGS, TICKETS
CREATE TABLE IF NOT EXISTS public.passengers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  passport_number TEXT NOT NULL UNIQUE,
  nationality TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_reference TEXT NOT NULL UNIQUE,
  passenger_id UUID NOT NULL REFERENCES public.passengers(id) ON DELETE RESTRICT,
  booking_date DATE NOT NULL DEFAULT CURRENT_DATE,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Confirmed', 'Cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  flight_id UUID NOT NULL REFERENCES public.flights(id) ON DELETE RESTRICT,
  seat_number TEXT NOT NULL,
  travel_class TEXT NOT NULL CHECK (travel_class IN ('Economy', 'Premium Economy', 'Business', 'First')),
  price NUMERIC(12,2) NOT NULL CHECK (price >= 0),
  currency VARCHAR(3) NOT NULL DEFAULT 'USD' CHECK (CHAR_LENGTH(currency) = 3),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (flight_id, seat_number)
);

-- 5. BAGGAGE AND PAYMENTS
CREATE TABLE IF NOT EXISTS public.baggage_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID NOT NULL REFERENCES public.tickets(id) ON DELETE CASCADE,
  weight_kg NUMERIC(7,2) NOT NULL CHECK (weight_kg >= 0),
  status TEXT NOT NULL DEFAULT 'Checked In' CHECK (status IN ('Checked In', 'Loaded', 'In Transit', 'Delivered', 'Delayed', 'Lost')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('Cash', 'Credit Card', 'Debit Card', 'Bank Transfer', 'Digital Wallet')),
  payment_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  payment_status TEXT NOT NULL DEFAULT 'Pending' CHECK (payment_status IN ('Pending', 'Paid', 'Failed', 'Refunded')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. EMPLOYEES AND FLIGHT CREW
CREATE TABLE IF NOT EXISTS public.employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  airport_id UUID NOT NULL REFERENCES public.airports(id) ON DELETE RESTRICT,
  full_name TEXT NOT NULL,
  job_title TEXT NOT NULL,
  hire_date DATE NOT NULL,
  salary NUMERIC(12,2) NOT NULL CHECK (salary >= 0),
  email TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.flight_crew (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  flight_id UUID NOT NULL REFERENCES public.flights(id) ON DELETE CASCADE,
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE RESTRICT,
  crew_role TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (flight_id, employee_id)
);

-- 7. OPTIONAL ERD EXTENSION: TRAVEL RESTRICTIONS
-- Use only verified official legal orders. Identity references are sensitive.
-- No real identities or legal restriction records are seeded by this script.
CREATE TABLE IF NOT EXISTS public.travel_restrictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  passenger_id UUID NOT NULL REFERENCES public.passengers(id) ON DELETE RESTRICT,
  identity_reference TEXT NOT NULL,
  restriction_type TEXT NOT NULL CHECK (restriction_type IN ('Court Order', 'Conviction-Related Order', 'Immigration Decision', 'Official Security Directive', 'Other Legal Order')),
  issuing_authority TEXT NOT NULL,
  case_reference TEXT NOT NULL,
  effective_from DATE NOT NULL,
  effective_until DATE,
  status TEXT NOT NULL DEFAULT 'Pending Verification' CHECK (status IN ('Pending Verification', 'Active', 'Expired', 'Lifted')),
  verification_checked_at TIMESTAMPTZ,
  notes TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (effective_until IS NULL OR effective_until >= effective_from),
  UNIQUE (identity_reference, case_reference)
);

-- 8. ADMIN MEMBERSHIP: only manually approved users can access private records.
CREATE TABLE IF NOT EXISTS public.airport_admins (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION public.is_airport_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.airport_admins WHERE user_id = auth.uid());
$$;

REVOKE ALL ON FUNCTION public.is_airport_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_airport_admin() TO authenticated;

-- 9. INDEXES
CREATE INDEX IF NOT EXISTS idx_terminals_airport_id ON public.terminals(airport_id);
CREATE INDEX IF NOT EXISTS idx_gates_terminal_id ON public.gates(terminal_id);
CREATE INDEX IF NOT EXISTS idx_aircraft_airline_id ON public.aircraft(airline_id);
CREATE INDEX IF NOT EXISTS idx_flights_departure_time ON public.flights(departure_time);
CREATE INDEX IF NOT EXISTS idx_flights_status ON public.flights(status);
CREATE INDEX IF NOT EXISTS idx_flights_route_id ON public.flights(route_id);
CREATE INDEX IF NOT EXISTS idx_bookings_passenger_id ON public.bookings(passenger_id);
CREATE INDEX IF NOT EXISTS idx_tickets_booking_id ON public.tickets(booking_id);
CREATE INDEX IF NOT EXISTS idx_tickets_flight_id ON public.tickets(flight_id);
CREATE INDEX IF NOT EXISTS idx_baggage_ticket_id ON public.baggage_items(ticket_id);
CREATE INDEX IF NOT EXISTS idx_payments_booking_id ON public.payments(booking_id);
CREATE INDEX IF NOT EXISTS idx_employees_airport_id ON public.employees(airport_id);
CREATE INDEX IF NOT EXISTS idx_flight_crew_employee_id ON public.flight_crew(employee_id);
CREATE INDEX IF NOT EXISTS idx_travel_restrictions_passenger_id ON public.travel_restrictions(passenger_id);
CREATE INDEX IF NOT EXISTS idx_travel_restrictions_status ON public.travel_restrictions(status);

-- 10. UPDATED_AT TRIGGER
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DO $$
DECLARE table_name TEXT;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'airports', 'terminals', 'gates', 'airlines', 'aircraft_models', 'aircraft',
    'routes', 'flights', 'passengers', 'bookings', 'tickets', 'baggage_items',
    'payments', 'employees', 'flight_crew', 'travel_restrictions'
  ] LOOP
    EXECUTE FORMAT('DROP TRIGGER IF EXISTS set_updated_at ON public.%I', table_name);
    EXECUTE FORMAT('CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()', table_name);
  END LOOP;
END;
$$;

-- 11. ROW LEVEL SECURITY: admin-only management, public flight schedule only.
ALTER TABLE public.airport_admins ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can read their own admin membership" ON public.airport_admins;
CREATE POLICY "Users can read their own admin membership"
  ON public.airport_admins FOR SELECT TO authenticated
  USING (user_id = auth.uid());
GRANT SELECT ON public.airport_admins TO authenticated;

DO $$
DECLARE table_name TEXT;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'airports', 'terminals', 'gates', 'airlines', 'aircraft_models', 'aircraft',
    'routes', 'flights', 'passengers', 'bookings', 'tickets', 'baggage_items',
    'payments', 'employees', 'flight_crew', 'travel_restrictions'
  ] LOOP
    EXECUTE FORMAT('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', table_name);
    EXECUTE FORMAT('DROP POLICY IF EXISTS "Authenticated users can manage records" ON public.%I', table_name);
    EXECUTE FORMAT('DROP POLICY IF EXISTS "Airport admins can manage records" ON public.%I', table_name);
    EXECUTE FORMAT(
      'CREATE POLICY "Airport admins can manage records" ON public.%I FOR ALL TO authenticated USING (public.is_airport_admin()) WITH CHECK (public.is_airport_admin())',
      table_name
    );
  END LOOP;
END;
$$;

-- The public homepage may read only the non-personal flight schedule.
DROP POLICY IF EXISTS "Public can read flight schedule" ON public.flights;
CREATE POLICY "Public can read flight schedule"
  ON public.flights FOR SELECT TO anon, authenticated USING (true);

COMMIT;

-- ================================================================
-- ADMIN SETUP (run after creating the user in Supabase Auth):
-- Replace the email with the email used in Authentication > Users.
-- INSERT INTO public.airport_admins (user_id)
-- SELECT id FROM auth.users WHERE email = 'admin@example.com'
-- ON CONFLICT (user_id) DO NOTHING;
-- ================================================================

-- ERD note: the original 15 entities are unchanged. travel_restrictions
-- is an optional 16th compliance extension linked many-to-one to passengers.
-- This schema inserts no sample people, identity references, criminal history,
-- court orders or travel restriction records.
