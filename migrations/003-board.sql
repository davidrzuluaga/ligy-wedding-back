CREATE TABLE public.caballero_progress (
  id text PRIMARY KEY,
  stage text NOT NULL CHECK (stage IN ('verified','accepted')),
  passed_order integer UNIQUE CHECK (passed_order > 0),
  verified_at timestamptz,
  accepted_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Import progress from old reserved rows without deleting the originals.
DO $$
DECLARE
  r record;
  info jsonb;
BEGIN
  FOR r IN SELECT * FROM public.guests WHERE code ~ '^__ORDEN_[A-Z]+__$' LOOP
    BEGIN
      info := r.notes::jsonb;
    EXCEPTION WHEN invalid_text_representation THEN
      info := NULL;
    END;
    IF r.status = 'confirmed' OR info->>'stage' = 'verified' THEN
      INSERT INTO public.caballero_progress
        (id, stage, passed_order, verified_at, accepted_at, updated_at)
      VALUES (lower(substring(r.code from '^__ORDEN_([A-Z]+)__$')),
        CASE WHEN r.status = 'confirmed' THEN 'accepted' ELSE 'verified' END,
        (info->>'passedOrder')::integer, (info->>'verifiedAt')::timestamptz,
        (info->>'acceptedAt')::timestamptz, r.updated_at);
    END IF;
  END LOOP;
END $$;

ALTER TABLE public.caballero_progress ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.caballero_progress FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE ON public.caballero_progress TO wedding_api;
CREATE POLICY wedding_server ON public.caballero_progress TO wedding_api USING (true) WITH CHECK (true);
