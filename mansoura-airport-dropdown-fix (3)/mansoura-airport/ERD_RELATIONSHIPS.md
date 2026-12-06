# Mansoura Airport Management System — ERD Mapping

The original assignment is implemented as 15 core entities. An optional `travel_restrictions` compliance extension is added separately and does not alter the original relationships.

## Core ERD entities

| ERD entity | Supabase table | Application section | Relationship fields |
|---|---|---|---|
| Airport | `airports` | Airports | `id` primary key; unique `iata_code` |
| Terminal | `terminals` | Terminals | `airport_id` → `airports.id` |
| Gate | `gates` | Gates | `terminal_id` → `terminals.id` |
| Airline | `airlines` | Airlines | `id` primary key; unique `iata_code` |
| Aircraft Model | `aircraft_models` | Aircraft Models | Manufacturer, model name, capacity |
| Aircraft | `aircraft` | Aircraft | `airline_id` → `airlines.id`; `aircraft_model_id` → `aircraft_models.id` |
| Route | `routes` | Routes | `origin_airport_id` and `destination_airport_id` → `airports.id` |
| Flight | `flights` | Flight Operations | `route_id` → `routes.id`; `aircraft_id` → `aircraft.id`; `gate_id` → `gates.id` |
| Passenger | `passengers` | Passengers | Unique `passport_number` |
| Booking | `bookings` | Bookings | `passenger_id` → `passengers.id` |
| Ticket | `tickets` | Tickets | `booking_id` → `bookings.id`; `flight_id` → `flights.id` |
| Baggage Item | `baggage_items` | Baggage | `ticket_id` → `tickets.id` |
| Payment | `payments` | Payments | `booking_id` → `bookings.id` |
| Employee | `employees` | Employees | `airport_id` → `airports.id` |
| Flight Crew Assignment | `flight_crew` | Crew Assignments | `flight_id` → `flights.id`; `employee_id` → `employees.id` |

## Cardinalities

- Airport 1 — many Terminals.
- Terminal 1 — many Gates.
- Airline 1 — many Aircraft.
- Aircraft Model 1 — many Aircraft.
- Airport 1 — many Routes as origin and 1 — many Routes as destination.
- Route 1 — many Flights.
- Aircraft 1 — many Flights over time.
- Gate 1 — many Flights over time.
- Passenger 1 — many Bookings.
- Booking 1 — many Tickets.
- Flight 1 — many Tickets.
- Ticket 1 — many Baggage Items.
- Booking 1 — many Payments.
- Airport 1 — many Employees.
- Flight many — many Employees through `flight_crew`; each assignment stores `crew_role`.

## Optional compliance extension

`travel_restrictions` links to `passengers` through `passenger_id` (one passenger may have multiple restriction records). It stores an identity/document reference, legal basis classification, issuing authority, official case/order reference, effective dates, verification status and administrative notes. It is not one of the original 15 assignment entities.

The application includes only clearly synthetic preview examples such as `DEMO-ID-0001`; the SQL script does not insert real or fictional people, identity numbers, criminal-history claims, court orders or travel-ban data. Only users manually added to `public.airport_admins` can read or change the compliance table. All other operational tables are also admin-only. The public homepage can read the flight schedule only.

## Admin authorization

After creating the administrator in Supabase Authentication > Users, run this in SQL Editor with the same email:

```sql
INSERT INTO public.airport_admins (user_id)
SELECT id FROM auth.users WHERE email = 'admin@example.com'
ON CONFLICT (user_id) DO NOTHING;
```

## Relationship and workflow notes

- Relationship selectors in management forms load the referenced table after an authorized administrator signs in.
- Add parent records before child records (airport → terminal → gate; airline/model → aircraft; route/aircraft/gate → flight; passenger → booking → ticket).
- A booking can have multiple tickets and payments. Every ticket belongs to one booking and one flight.
- A flight seat is unique per flight.
- This is an educational airport-management starter project, not a verified government watchlist or an operational system for issuing travel bans.
