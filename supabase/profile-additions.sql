-- Additive GuyFax profile fields and approximate postal-code distance lookup.
-- Do not run this from the website or a deployment workflow. Review and apply
-- manually in the intended Supabase SQL editor when authorized.
-- Location coordinates from Zippopotam.us are approximate postal/place reference
-- points. Distance is straight-line great-circle miles, not driving distance.
-- Raw postal/city/region/country/coordinates are private and are never selected
-- into profiles_public or returned by profiles_within_distance.

BEGIN;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS sexuality text,
  ADD COLUMN IF NOT EXISTS interested_in text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS open_to text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS faith text,
  ADD COLUMN IF NOT EXISTS kids jsonb,
  ADD COLUMN IF NOT EXISTS education text,
  ADD COLUMN IF NOT EXISTS zodiac text,
  ADD COLUMN IF NOT EXISTS city text,
  ADD COLUMN IF NOT EXISTS region text,
  ADD COLUMN IF NOT EXISTS country text,
  ADD COLUMN IF NOT EXISTS postal_code text,
  ADD COLUMN IF NOT EXISTS location_latitude double precision,
  ADD COLUMN IF NOT EXISTS location_longitude double precision,
  ADD COLUMN IF NOT EXISTS location_sharing text NOT NULL DEFAULT 'prefer_not_to_answer';

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.profiles'::regclass AND conname = 'profiles_location_coordinates_range') THEN
    ALTER TABLE public.profiles ADD CONSTRAINT profiles_location_coordinates_range
      CHECK (
        (location_latitude IS NULL AND location_longitude IS NULL)
        OR (location_latitude BETWEEN -90 AND 90 AND location_longitude BETWEEN -180 AND 180)
      ) NOT VALID;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.profiles'::regclass AND conname = 'profiles_location_sharing_allowed') THEN
    ALTER TABLE public.profiles ADD CONSTRAINT profiles_location_sharing_allowed
      CHECK (location_sharing IN ('prefer_not_to_answer', 'shared_for_distance')) NOT VALID;
  END IF;
END
$$;

-- Keep each profile row private to its owner. The view below is the only
-- cross-member profile surface granted to authenticated users.
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
DROP POLICY IF EXISTS profiles_insert_own ON public.profiles;
DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
DROP POLICY IF EXISTS profiles_delete_own ON public.profiles;
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY profiles_insert_own ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY profiles_delete_own ON public.profiles
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Reassert least-privilege role grants. Authenticated table operations remain
-- scoped by the own-row RLS policies above; anonymous clients get no raw rows.
REVOKE ALL ON TABLE public.profiles FROM anon, authenticated;
GRANT SELECT (
  user_id, name, age, gender, email, photos, bio, looking_for, updated_at,
  sexuality, interested_in, open_to, faith, kids, education, zodiac,
  city, region, country, postal_code, location_latitude, location_longitude, location_sharing
) ON TABLE public.profiles TO authenticated;
GRANT INSERT (
  user_id, name, age, gender, email, photos, bio, looking_for, updated_at,
  sexuality, interested_in, open_to, faith, kids, education, zodiac,
  city, region, country, postal_code, location_latitude, location_longitude, location_sharing
) ON TABLE public.profiles TO authenticated;
GRANT UPDATE (
  user_id, name, age, gender, email, photos, bio, looking_for, updated_at,
  sexuality, interested_in, open_to, faith, kids, education, zodiac,
  city, region, country, postal_code, location_latitude, location_longitude, location_sharing
) ON TABLE public.profiles TO authenticated;
GRANT DELETE ON TABLE public.profiles TO authenticated;

-- Keep the original public card columns in their existing order, then append
-- only non-location fields. Email, city, region, country, postal code,
-- coordinates, and location_sharing are deliberately absent. Every
-- prefer_not_to_answer sentinel is converted to NULL before public display.
CREATE OR REPLACE VIEW public.profiles_public AS
SELECT
  p.user_id,
  p.name,
  p.age,
  p.gender,
  p.bio,
  CASE WHEN 'prefer_not_to_answer' = ANY(COALESCE(p.looking_for, ARRAY[]::text[])) THEN NULL ELSE p.looking_for END AS looking_for,
  p.photos,
  p.updated_at,
  CASE WHEN p.sexuality = 'prefer_not_to_answer' THEN NULL ELSE p.sexuality END AS sexuality,
  CASE WHEN 'prefer_not_to_answer' = ANY(COALESCE(p.interested_in, ARRAY[]::text[])) THEN NULL ELSE p.interested_in END AS interested_in,
  CASE WHEN 'prefer_not_to_answer' = ANY(COALESCE(p.open_to, ARRAY[]::text[])) THEN NULL ELSE p.open_to END AS open_to,

  CASE
    WHEN p.kids IS NULL OR jsonb_typeof(p.kids) <> 'object' THEN NULL
    ELSE NULLIF(
      jsonb_strip_nulls(jsonb_build_object(
        'have', NULLIF(p.kids->>'have', 'prefer_not_to_answer'),
        'want', NULLIF(p.kids->>'want', 'prefer_not_to_answer')
      )), '{}'::jsonb
    )
  END AS kids,
  CASE WHEN p.education = 'prefer_not_to_answer' THEN NULL ELSE p.education END AS education,
  CASE WHEN p.zodiac = 'prefer_not_to_answer' THEN NULL ELSE p.zodiac END AS zodiac
FROM public.profiles AS p;

REVOKE ALL ON TABLE public.profiles_public FROM anon, authenticated;
GRANT SELECT ON TABLE public.profiles_public TO authenticated;

-- Return public card rows within a chosen radius of the caller's own saved,
-- opted-in postal reference point. Private coordinates never leave this
-- SECURITY DEFINER function. The browser should call this only for the offered
-- 5/10/25/50/100-mile filters; Any distance uses profiles_public directly.
CREATE OR REPLACE FUNCTION public.profiles_within_distance(p_miles integer)
RETURNS SETOF public.profiles_public
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_origin_lat double precision;
  v_origin_lon double precision;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF p_miles NOT IN (5, 10, 25, 50, 100) THEN
    RAISE EXCEPTION 'Unsupported distance radius';
  END IF;

  SELECT location_latitude, location_longitude
    INTO v_origin_lat, v_origin_lon
    FROM public.profiles
   WHERE user_id = auth.uid()
     AND location_sharing = 'shared_for_distance';

  IF v_origin_lat IS NULL OR v_origin_lon IS NULL THEN
    RAISE EXCEPTION 'Save a shared postal location before using distance search';
  END IF;

  RETURN QUERY
  SELECT pp.*
    FROM public.profiles_public AS pp
    JOIN public.profiles AS candidate ON candidate.user_id = pp.user_id
   WHERE candidate.user_id <> auth.uid()
     AND candidate.location_sharing = 'shared_for_distance'
     AND candidate.location_latitude IS NOT NULL
     AND candidate.location_longitude IS NOT NULL
     AND 3958.7613 * 2 * ASIN(SQRT(LEAST(1.0::double precision, GREATEST(0.0::double precision,
           POWER(SIN(RADIANS((candidate.location_latitude - v_origin_lat) / 2)), 2)
           + COS(RADIANS(v_origin_lat)) * COS(RADIANS(candidate.location_latitude))
             * POWER(SIN(RADIANS((candidate.location_longitude - v_origin_lon) / 2)), 2)
         )))) <= p_miles
   ORDER BY 3958.7613 * 2 * ASIN(SQRT(LEAST(1.0::double precision, GREATEST(0.0::double precision,
           POWER(SIN(RADIANS((candidate.location_latitude - v_origin_lat) / 2)), 2)
           + COS(RADIANS(v_origin_lat)) * COS(RADIANS(candidate.location_latitude))
             * POWER(SIN(RADIANS((candidate.location_longitude - v_origin_lon) / 2)), 2)
         ))));
END;
$$;

REVOKE ALL ON FUNCTION public.profiles_within_distance(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.profiles_within_distance(integer) TO authenticated;

COMMIT;
