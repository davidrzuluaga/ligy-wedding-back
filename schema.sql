BEGIN;
-- 1. Crear tabla de invitados
CREATE TABLE IF NOT EXISTS public.guests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    phone TEXT,
    passes INTEGER NOT NULL DEFAULT 1,
    confirmed_passes INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'declined')),
    dietary_preference TEXT DEFAULT 'standard',
    dietary_notes TEXT,
    notes TEXT,
    sent_at TIMESTAMP WITH TIME ZONE,
    opened_at TIMESTAMP WITH TIME ZONE,
    last_opened_at TIMESTAMP WITH TIME ZONE,
    open_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.guests
  ADD COLUMN IF NOT EXISTS members jsonb NOT NULL DEFAULT '[]',
  ADD COLUMN IF NOT EXISTS invitation_token uuid NOT NULL DEFAULT gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS opened_at timestamptz,
  ADD COLUMN IF NOT EXISTS last_opened_at timestamptz,
  ADD COLUMN IF NOT EXISTS open_count integer NOT NULL DEFAULT 0;
CREATE UNIQUE INDEX IF NOT EXISTS guests_token_idx ON public.guests(invitation_token);

CREATE TABLE IF NOT EXISTS public.wedding_sessions (
  sid varchar PRIMARY KEY, sess json NOT NULL, expire timestamp NOT NULL
);
CREATE INDEX IF NOT EXISTS wedding_expiry ON public.wedding_sessions(expire);

ALTER TABLE public.guests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wedding_sessions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir lectura publica de invitados" ON public.guests;
DROP POLICY IF EXISTS "Permitir confirmacion de invitados" ON public.guests;
DROP POLICY IF EXISTS "Permitir agregar invitados (Admin)" ON public.guests;
DROP POLICY IF EXISTS "Permitir eliminar invitados (Admin)" ON public.guests;
REVOKE ALL ON public.guests, public.wedding_sessions FROM PUBLIC;
DO $$
DECLARE r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon','authenticated'] LOOP
    IF EXISTS (SELECT FROM pg_roles WHERE rolname=r) THEN
      EXECUTE format('REVOKE ALL ON public.guests, public.wedding_sessions FROM %I',r);
    END IF;
  END LOOP;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='wedding_api') THEN
    CREATE ROLE wedding_api NOLOGIN;
  END IF;
END $$;
GRANT USAGE ON SCHEMA public TO wedding_api;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.guests, public.wedding_sessions TO wedding_api;
DROP POLICY IF EXISTS wedding_server ON public.guests;
CREATE POLICY wedding_server ON public.guests TO wedding_api USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS wedding_server ON public.wedding_sessions;
CREATE POLICY wedding_server ON public.wedding_sessions TO wedding_api USING (true) WITH CHECK (true);
COMMIT;
