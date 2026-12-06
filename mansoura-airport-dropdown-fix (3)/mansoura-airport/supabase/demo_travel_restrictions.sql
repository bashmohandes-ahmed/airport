-- OPTIONAL DEMO FIXTURES ONLY.
-- Run only in a development/test Supabase project, never production.
-- These are fictional placeholders, not real identities, criminal records,
-- court orders, official travel bans, or a basis for denying travel.
-- The records are marked Pending Verification and use invalid example domains.

BEGIN;

WITH demo_passengers AS (
  INSERT INTO public.passengers (full_name, passport_number, nationality, email, phone)
  VALUES
    ('DEMO SUBJECT ONE — NOT A REAL PERSON', 'NOT-A-REAL-PASSPORT-001', 'Training Data', 'demo-subject-001@example.invalid', NULL),
    ('DEMO SUBJECT TWO — NOT A REAL PERSON', 'NOT-A-REAL-PASSPORT-002', 'Training Data', 'demo-subject-002@example.invalid', NULL)
  ON CONFLICT (passport_number) DO UPDATE SET full_name = EXCLUDED.full_name
  RETURNING id, passport_number
)
INSERT INTO public.travel_restrictions (
  passenger_id, identity_reference, restriction_type, issuing_authority,
  case_reference, effective_from, effective_until, status, notes
)
SELECT
  id,
  CASE WHEN passport_number LIKE '%001' THEN 'DEMO-ID-0001' ELSE 'DEMO-ID-0002' END,
  'Other Legal Order',
  'TRAINING ONLY — NOT AN AUTHORITY',
  CASE WHEN passport_number LIKE '%001' THEN 'DEMO-CASE-0001' ELSE 'DEMO-CASE-0002' END,
  DATE '2026-01-01',
  DATE '2026-12-31',
  'Pending Verification',
  'Synthetic training fixture only. Not a real person, legal case, court order, criminal record, or travel restriction.'
FROM demo_passengers
ON CONFLICT (identity_reference, case_reference) DO NOTHING;

COMMIT;
