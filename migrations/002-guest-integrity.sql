ALTER TABLE public.guests
  ALTER COLUMN id SET DEFAULT gen_random_uuid(),
  ALTER COLUMN created_at SET DEFAULT CURRENT_TIMESTAMP,
  ALTER COLUMN updated_at SET DEFAULT CURRENT_TIMESTAMP,
  ADD CONSTRAINT wedding_passes CHECK (passes > 0 AND confirmed_passes BETWEEN 0 AND passes),
  ADD CONSTRAINT wedding_status CHECK (status IN ('pending', 'confirmed', 'declined')),
  ADD CONSTRAINT wedding_opens CHECK (open_count >= 0),
  ADD CONSTRAINT wedding_members CHECK (jsonb_typeof(members) = 'array');
CREATE INDEX guests_name_idx ON public.guests(name);
