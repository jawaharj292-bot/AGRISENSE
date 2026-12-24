-- =============================================================================
-- AGRISENSE - Initial Supabase PostgreSQL Schema & Security Migration
-- Target: PostgreSQL 15+ (Supabase Postgres 17)
--
-- Tables (13):
--   1.  profiles
--   2.  farms
--   3.  crops
--   4.  crop_cycles
--   5.  diseases
--   6.  disease_scans
--   7.  recommendations
--   8.  weather_records
--   9.  sensor_devices
--   10. sensor_readings
--   11. market_prices
--   12. notifications
--   13. expert_reviews
--
-- Security:
--   - RLS enabled on ALL 13 tables
--   - Helper functions kept in non-exposed `private` schema
--   - Never trusts user-editable `raw_user_meta_data` for role authorization
--   - Prevents users from escalating their own `profiles.role`
--   - Private Storage bucket `disease-scans` scoped per user folder
-- =============================================================================

-- Ensure pgcrypto is available for gen_random_uuid()
create extension if not exists pgcrypto;

-- Non-exposed helper schema for triggers and internal authorization lookups
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Shared trigger function: auto-update `updated_at`
-- -----------------------------------------------------------------------------
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- =============================================================================
-- 1. PROFILES
-- Linked 1:1 with auth.users. Stores farmer / expert / admin metadata.
-- =============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text not null default '',
  phone text,
  role text not null default 'farmer'
    check (role in ('farmer', 'expert', 'admin')),
  preferred_language text not null default 'en'
    check (preferred_language in ('en', 'ta')),
  state text,
  district text,
  village text,
  avatar_url text,
  specialization text,            -- For agricultural experts
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_role on public.profiles (role);
create index if not exists idx_profiles_district on public.profiles (district);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

-- Internal helper: fetch calling user's role safely from public.profiles
-- Lives in non-exposed `private` schema so it cannot be called via PostgREST RPC.
create or replace function private.current_user_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select p.role from public.profiles p where p.id = (select auth.uid()) and p.is_active = true),
    ''
  );
$$;

revoke execute on function private.current_user_role() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.current_user_role() to authenticated;

-- Prevent self-escalation of role or is_active by non-admin clients
create or replace function private.protect_profile_privileged_columns()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Allow privileged SQL/server contexts (no JWT role / service_role)
  if current_user in ('postgres', 'supabase_admin')
     or coalesce((select auth.jwt()->>'role'), '') = 'service_role' then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.role := 'farmer';
    new.is_active := true;
    return new;
  end if;

  if tg_op = 'UPDATE' then
    if private.current_user_role() <> 'admin' then
      new.role := old.role;
      new.is_active := old.is_active;
    end if;
    return new;
  end if;

  return new;
end;
$$;

revoke execute on function private.protect_profile_privileged_columns() from public, anon, authenticated;

drop trigger if exists trg_profiles_protect_columns on public.profiles;
create trigger trg_profiles_protect_columns
  before insert or update on public.profiles
  for each row execute function private.protect_profile_privileged_columns();

-- Auto-create profile row on Supabase Auth signup (always defaults to 'farmer')
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, preferred_language, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    case
      when new.raw_user_meta_data->>'preferred_language' in ('en', 'ta')
        then new.raw_user_meta_data->>'preferred_language'
      else 'en'
    end,
    'farmer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke execute on function private.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- =============================================================================
-- 2. FARMS
-- =============================================================================
create table if not exists public.farms (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  location text not null,
  district text,
  state text default 'Tamil Nadu',
  area_acres numeric(10, 2) not null check (area_acres > 0),
  soil_type text,
  irrigation_source text,
  latitude numeric(9, 6) check (latitude between -90 and 90),
  longitude numeric(9, 6) check (longitude between -180 and 180),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_farms_farmer_id on public.farms (farmer_id);
create index if not exists idx_farms_district on public.farms (district);

drop trigger if exists trg_farms_updated_at on public.farms;
create trigger trg_farms_updated_at
  before update on public.farms
  for each row execute function private.set_updated_at();

-- =============================================================================
-- 3. CROPS (Reference catalog)
-- =============================================================================
create table if not exists public.crops (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  name_ta text,
  scientific_name text,
  category text not null default 'other'
    check (category in ('cereal', 'vegetable', 'fruit', 'pulse', 'oilseed', 'cash_crop', 'spice', 'other')),
  season text,
  typical_duration_days integer check (typical_duration_days > 0),
  optimal_moisture_min numeric(5, 2) check (optimal_moisture_min between 0 and 100),
  optimal_moisture_max numeric(5, 2) check (optimal_moisture_max between 0 and 100),
  optimal_temp_min numeric(5, 2),
  optimal_temp_max numeric(5, 2),
  description text,
  image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (optimal_moisture_min is null or optimal_moisture_max is null or optimal_moisture_min <= optimal_moisture_max),
  check (optimal_temp_min is null or optimal_temp_max is null or optimal_temp_min <= optimal_temp_max)
);

drop trigger if exists trg_crops_updated_at on public.crops;
create trigger trg_crops_updated_at
  before update on public.crops
  for each row execute function private.set_updated_at();

-- =============================================================================
-- 4. CROP_CYCLES (Farmer's active & historical plantings per farm)
-- =============================================================================
create table if not exists public.crop_cycles (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  farmer_id uuid not null references public.profiles(id) on delete cascade,
  crop_id uuid not null references public.crops(id) on delete restrict,
  variety text,
  planted_area_acres numeric(10, 2) check (planted_area_acres is null or planted_area_acres > 0),
  planting_date date not null,
  expected_harvest_date date,
  actual_harvest_date date,
  growth_stage text not null default 'planning'
    check (growth_stage in ('planning', 'germination', 'seedling', 'vegetative', 'flowering', 'fruiting', 'maturity', 'harvested', 'failed')),
  status text not null default 'active'
    check (status in ('active', 'harvested', 'cancelled')),
  expected_yield_kg numeric(12, 2) check (expected_yield_kg is null or expected_yield_kg >= 0),
  actual_yield_kg numeric(12, 2) check (actual_yield_kg is null or actual_yield_kg >= 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (expected_harvest_date is null or expected_harvest_date >= planting_date),
  check (actual_harvest_date is null or actual_harvest_date >= planting_date)
);

create index if not exists idx_crop_cycles_farm_id on public.crop_cycles (farm_id);
create index if not exists idx_crop_cycles_farmer_id on public.crop_cycles (farmer_id);
create index if not exists idx_crop_cycles_crop_id on public.crop_cycles (crop_id);
create index if not exists idx_crop_cycles_status on public.crop_cycles (status);

drop trigger if exists trg_crop_cycles_updated_at on public.crop_cycles;
create trigger trg_crop_cycles_updated_at
  before update on public.crop_cycles
  for each row execute function private.set_updated_at();

-- =============================================================================
-- 5. DISEASES (Reference catalog)
-- =============================================================================
create table if not exists public.diseases (
  id uuid primary key default gen_random_uuid(),
  crop_id uuid references public.crops(id) on delete set null,
  name text not null unique,
  name_ta text,
  pathogen_type text not null default 'unknown'
    check (pathogen_type in ('fungal', 'bacterial', 'viral', 'pest', 'nutrient_deficiency', 'abiotic', 'healthy', 'unknown')),
  severity_level text not null default 'moderate'
    check (severity_level in ('low', 'moderate', 'high', 'critical')),
  symptoms text,
  symptoms_ta text,
  organic_treatment text,
  chemical_treatment text,
  prevention_tips text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_diseases_crop_id on public.diseases (crop_id);

drop trigger if exists trg_diseases_updated_at on public.diseases;
create trigger trg_diseases_updated_at
  before update on public.diseases
  for each row execute function private.set_updated_at();

-- =============================================================================
-- 6. DISEASE_SCANS
-- `disease_id` is nullable when scan has no confirmed disease / awaiting AI model.
-- =============================================================================
create table if not exists public.disease_scans (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.profiles(id) on delete cascade,
  farm_id uuid references public.farms(id) on delete set null,
  crop_cycle_id uuid references public.crop_cycles(id) on delete set null,
  crop_id uuid references public.crops(id) on delete set null,
  disease_id uuid references public.diseases(id) on delete set null, -- nullable by requirement
  image_path text not null,          -- Storage object path in private bucket `disease-scans`
  predicted_label text,              -- Raw label returned by real inference API (null if unconfigured)
  confidence_score numeric(5, 4) check (confidence_score is null or confidence_score between 0 and 1),
  model_name text,
  status text not null default 'pending_analysis'
    check (status in ('pending_analysis', 'awaiting_model_integration', 'analyzed', 'uncertain', 'needs_expert_review', 'reviewed', 'failed')),
  symptoms_noted text,
  raw_inference_response jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_disease_scans_farmer_id on public.disease_scans (farmer_id);
create index if not exists idx_disease_scans_farm_id on public.disease_scans (farm_id);
create index if not exists idx_disease_scans_crop_cycle_id on public.disease_scans (crop_cycle_id);
create index if not exists idx_disease_scans_crop_id on public.disease_scans (crop_id);
create index if not exists idx_disease_scans_disease_id on public.disease_scans (disease_id);
create index if not exists idx_disease_scans_status on public.disease_scans (status);

drop trigger if exists trg_disease_scans_updated_at on public.disease_scans;
create trigger trg_disease_scans_updated_at
  before update on public.disease_scans
  for each row execute function private.set_updated_at();

-- =============================================================================
-- 7. RECOMMENDATIONS
-- =============================================================================
create table if not exists public.recommendations (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.profiles(id) on delete cascade,
  farm_id uuid references public.farms(id) on delete set null,
  crop_cycle_id uuid references public.crop_cycles(id) on delete set null,
  disease_scan_id uuid references public.disease_scans(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  source_type text not null
    check (source_type in ('weather', 'irrigation', 'disease_model', 'ai_assistant', 'expert', 'system')),
  category text not null default 'general'
    check (category in ('irrigation', 'disease', 'fertilizer', 'weather', 'harvest', 'market', 'general')),
  priority text not null default 'medium'
    check (priority in ('low', 'medium', 'high', 'urgent')),
  title text not null,
  content text not null,
  content_ta text,
  is_read boolean not null default false,
  is_dismissed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_recommendations_farmer_id on public.recommendations (farmer_id);
create index if not exists idx_recommendations_farm_id on public.recommendations (farm_id);
create index if not exists idx_recommendations_crop_cycle_id on public.recommendations (crop_cycle_id);
create index if not exists idx_recommendations_disease_scan_id on public.recommendations (disease_scan_id);
create index if not exists idx_recommendations_created_by on public.recommendations (created_by);

drop trigger if exists trg_recommendations_updated_at on public.recommendations;
create trigger trg_recommendations_updated_at
  before update on public.recommendations
  for each row execute function private.set_updated_at();

-- =============================================================================
-- 8. WEATHER_RECORDS
-- Cached real weather records fetched via server-side Edge Function.
-- =============================================================================
create table if not exists public.weather_records (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid references public.farms(id) on delete cascade,
  farmer_id uuid references public.profiles(id) on delete cascade,
  location_name text not null,
  latitude numeric(9, 6),
  longitude numeric(9, 6),
  temperature_c numeric(5, 2),
  feels_like_c numeric(5, 2),
  humidity_pct numeric(5, 2) check (humidity_pct is null or humidity_pct between 0 and 100),
  rainfall_mm numeric(8, 2) check (rainfall_mm is null or rainfall_mm >= 0),
  wind_speed_kmh numeric(6, 2) check (wind_speed_kmh is null or wind_speed_kmh >= 0),
  weather_condition text,
  forecast_json jsonb,
  alerts_json jsonb,
  provider text not null default 'unconfigured',
  recorded_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_weather_records_farm_id on public.weather_records (farm_id);
create index if not exists idx_weather_records_farmer_id on public.weather_records (farmer_id);
create index if not exists idx_weather_records_recorded_at on public.weather_records (recorded_at desc);

-- =============================================================================
-- 9. SENSOR_DEVICES (Simulated now; ESP32 hardware-ready)
-- =============================================================================
create table if not exists public.sensor_devices (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  farmer_id uuid not null references public.profiles(id) on delete cascade,
  device_uid text not null unique,   -- e.g., ESP32 MAC / provisioned device ID
  name text not null,
  device_type text not null default 'soil_moisture'
    check (device_type in ('soil_moisture', 'temperature_humidity', 'multi_sensor', 'weather_station')),
  is_simulated boolean not null default true,
  status text not null default 'active'
    check (status in ('active', 'inactive', 'maintenance', 'offline')),
  firmware_version text,
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_sensor_devices_farm_id on public.sensor_devices (farm_id);
create index if not exists idx_sensor_devices_farmer_id on public.sensor_devices (farmer_id);

drop trigger if exists trg_sensor_devices_updated_at on public.sensor_devices;
create trigger trg_sensor_devices_updated_at
  before update on public.sensor_devices
  for each row execute function private.set_updated_at();

-- =============================================================================
-- 10. SENSOR_READINGS
-- Clearly distinguishes simulated vs physical ESP32 sensor readings.
-- =============================================================================
create table if not exists public.sensor_readings (
  id uuid primary key default gen_random_uuid(),
  device_id uuid not null references public.sensor_devices(id) on delete cascade,
  farm_id uuid not null references public.farms(id) on delete cascade,
  farmer_id uuid not null references public.profiles(id) on delete cascade,
  soil_moisture_pct numeric(5, 2) check (soil_moisture_pct is null or soil_moisture_pct between 0 and 100),
  soil_temperature_c numeric(5, 2),
  ambient_temperature_c numeric(5, 2),
  ambient_humidity_pct numeric(5, 2) check (ambient_humidity_pct is null or ambient_humidity_pct between 0 and 100),
  soil_ph numeric(4, 2) check (soil_ph is null or soil_ph between 0 and 14),
  battery_pct numeric(5, 2) check (battery_pct is null or battery_pct between 0 and 100),
  is_simulated boolean not null default true,
  recorded_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_sensor_readings_device_id on public.sensor_readings (device_id);
create index if not exists idx_sensor_readings_farm_id on public.sensor_readings (farm_id);
create index if not exists idx_sensor_readings_farmer_id on public.sensor_readings (farmer_id);
create index if not exists idx_sensor_readings_recorded_at on public.sensor_readings (recorded_at desc);

-- =============================================================================
-- 11. MARKET_PRICES
-- Tracks `is_sample_data` and `data_source` to prevent inventing live prices.
-- =============================================================================
create table if not exists public.market_prices (
  id uuid primary key default gen_random_uuid(),
  crop_id uuid references public.crops(id) on delete set null,
  commodity_name text not null,
  variety text,
  state text not null,
  district text,
  market_name text not null,
  min_price numeric(12, 2) check (min_price is null or min_price >= 0),
  max_price numeric(12, 2) check (max_price is null or max_price >= 0),
  modal_price numeric(12, 2) not null check (modal_price >= 0),
  unit text not null default 'quintal',
  currency text not null default 'INR',
  price_date date not null,
  data_source text not null default 'manual',
  is_sample_data boolean not null default false,
  created_at timestamptz not null default now(),
  unique (commodity_name, market_name, price_date, data_source)
);

create index if not exists idx_market_prices_crop_id on public.market_prices (crop_id);
create index if not exists idx_market_prices_date on public.market_prices (price_date desc);
create index if not exists idx_market_prices_location on public.market_prices (state, district, market_name);

-- =============================================================================
-- 12. NOTIFICATIONS
-- =============================================================================
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null default 'info'
    check (type in ('info', 'weather_alert', 'irrigation_alert', 'disease_alert', 'expert_review', 'market_alert', 'system')),
  severity text not null default 'normal'
    check (severity in ('low', 'normal', 'warning', 'critical')),
  title text not null,
  message text not null,
  link_path text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_id on public.notifications (user_id);
create index if not exists idx_notifications_unread on public.notifications (user_id, is_read) where is_read = false;

-- =============================================================================
-- 13. EXPERT_REVIEWS
-- =============================================================================
create table if not exists public.expert_reviews (
  id uuid primary key default gen_random_uuid(),
  disease_scan_id uuid not null references public.disease_scans(id) on delete cascade,
  expert_id uuid not null references public.profiles(id) on delete cascade,
  confirmed_disease_id uuid references public.diseases(id) on delete set null,
  verdict text not null default 'confirmed'
    check (verdict in ('confirmed', 'reclassified', 'healthy', 'inconclusive', 'retake_image')),
  notes text not null,
  treatment_advice text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (disease_scan_id, expert_id)
);

create index if not exists idx_expert_reviews_scan_id on public.expert_reviews (disease_scan_id);
create index if not exists idx_expert_reviews_expert_id on public.expert_reviews (expert_id);
create index if not exists idx_expert_reviews_confirmed_disease on public.expert_reviews (confirmed_disease_id);

drop trigger if exists trg_expert_reviews_updated_at on public.expert_reviews;
create trigger trg_expert_reviews_updated_at
  before update on public.expert_reviews
  for each row execute function private.set_updated_at();

-- =============================================================================
-- EXPLICIT TABLE GRANTS (PostgREST Data API access; RLS controls row visibility)
-- =============================================================================
grant usage on schema public to anon, authenticated;

-- Public reference catalogs (read-only for anon; write restricted via RLS to admin)
grant select on public.crops, public.diseases, public.market_prices to anon;

-- Authenticated app access (RLS restricts every row)
grant select, insert, update, delete on
  public.profiles,
  public.farms,
  public.crops,
  public.crop_cycles,
  public.diseases,
  public.disease_scans,
  public.recommendations,
  public.weather_records,
  public.sensor_devices,
  public.sensor_readings,
  public.market_prices,
  public.notifications,
  public.expert_reviews
to authenticated;

-- =============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES - ALL 13 TABLES
-- =============================================================================
alter table public.profiles enable row level security;
alter table public.farms enable row level security;
alter table public.crops enable row level security;
alter table public.crop_cycles enable row level security;
alter table public.diseases enable row level security;
alter table public.disease_scans enable row level security;
alter table public.recommendations enable row level security;
alter table public.weather_records enable row level security;
alter table public.sensor_devices enable row level security;
alter table public.sensor_readings enable row level security;
alter table public.market_prices enable row level security;
alter table public.notifications enable row level security;
alter table public.expert_reviews enable row level security;

-- 1. profiles
create policy "profiles_select_own_or_staff" on public.profiles
  for select to authenticated
  using (
    id = (select auth.uid())
    or (select private.current_user_role()) in ('expert', 'admin')
  );

create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check (id = (select auth.uid()));

create policy "profiles_update_own_or_admin" on public.profiles
  for update to authenticated
  using (
    id = (select auth.uid())
    or (select private.current_user_role()) = 'admin'
  )
  with check (
    id = (select auth.uid())
    or (select private.current_user_role()) = 'admin'
  );

create policy "profiles_delete_admin" on public.profiles
  for delete to authenticated
  using ((select private.current_user_role()) = 'admin');

-- 2. farms
create policy "farms_select_owner_or_staff" on public.farms
  for select to authenticated
  using (
    farmer_id = (select auth.uid())
    or (select private.current_user_role()) in ('expert', 'admin')
  );

create policy "farms_insert_owner" on public.farms
  for insert to authenticated
  with check (farmer_id = (select auth.uid()));

create policy "farms_update_owner_or_admin" on public.farms
  for update to authenticated
  using (
    farmer_id = (select auth.uid())
    or (select private.current_user_role()) = 'admin'
  )
  with check (
    farmer_id = (select auth.uid())
    or (select private.current_user_role()) = 'admin'
  );

create policy "farms_delete_owner_or_admin" on public.farms
  for delete to authenticated
  using (
    farmer_id = (select auth.uid())
    or (select private.current_user_role()) = 'admin'
  );

-- 3. crops (reference catalog)
create policy "crops_select_public" on public.crops
  for select to anon, authenticated
  using (true);

create policy "crops_insert_admin" on public.crops
  for insert to authenticated
  with check ((select private.current_user_role()) = 'admin');

create policy "crops_update_admin" on public.crops
  for update to authenticated
  using ((select private.current_user_role()) = 'admin')
  with check ((select private.current_user_role()) = 'admin');

create policy "crops_delete_admin" on public.crops
  for delete to authenticated
  using ((select private.current_user_role()) = 'admin');

-- 4. crop_cycles
create policy "crop_cycles_select_owner_or_staff" on public.crop_cycles
  for select to authenticated
  using (
    farmer_id = (select auth.uid())
    or (select private.current_user_role()) in ('expert', 'admin')
  );

create policy "crop_cycles_insert_owner" on public.crop_cycles
  for insert to authenticated
  with check (
    farmer_id = (select auth.uid())
    and exists (
      select 1 from public.farms f
      where f.id = farm_id and f.farmer_id = (select auth.uid())
    )
  );

create policy "crop_cycles_update_owner_or_admin" on public.crop_cycles
  for update to authenticated
  using (
    farmer_id = (select auth.uid())
    or (select private.current_user_role()) = 'admin'
  )
  with check (
    farmer_id = (select auth.uid())
    or (select private.current_user_role()) = 'admin'
  );

create policy "crop_cycles_delete_owner_or_admin" on public.crop_cycles
  for delete to authenticated
  using (
    farmer_id = (select auth.uid())
    or (select private.current_user_role()) = 'admin'
  );

-- 5. diseases (reference catalog)
create policy "diseases_select_public" on public.diseases
  for select to anon, authenticated
  using (true);

create policy "diseases_insert_admin" on public.diseases
  for insert to authenticated
  with check ((select private.current_user_role()) = 'admin');

create policy "diseases_update_admin" on public.diseases
  for update to authenticated
  using ((select private.current_user_role()) = 'admin')
  with check ((select private.current_user_role()) = 'admin');

create policy "diseases_delete_admin" on public.diseases
  for delete to authenticated
  using ((select private.current_user_role()) = 'admin');

-- 6. disease_scans
create policy "disease_scans_select_owner_or_staff" on public.disease_scans
  for select to authenticated
  using (
    farmer_id = (select auth.uid())
    or (select private.current_user_role()) in ('expert', 'admin')
  );

create policy "disease_scans_insert_owner" on public.disease_scans
  for insert to authenticated
  with check (farmer_id = (select auth.uid()));

create policy "disease_scans_update_owner_or_staff" on public.disease_scans
  for update to authenticated
  using (
    farmer_id = (select auth.uid())
    or (select private.current_user_role()) in ('expert', 'admin')
  )
  with check (
    farmer_id = (select auth.uid())
    or (select private.current_user_role()) in ('expert', 'admin')
  );

create policy "disease_scans_delete_owner_or_admin" on public.disease_scans
  for delete to authenticated
  using (
    farmer_id = (select auth.uid())
    or (select private.current_user_role()) = 'admin'
  );

-- 7. recommendations
create policy "recommendations_select_owner_or_staff" on public.recommendations
  for select to authenticated
  using (
    farmer_id = (select auth.uid())
    or (select private.current_user_role()) in ('expert', 'admin')
  );

create policy "recommendations_insert_owner_or_staff" on public.recommendations
  for insert to authenticated
  with check (
    farmer_id = (select auth.uid())
    or (select private.current_user_role()) in ('expert', 'admin')
  );

create policy "recommendations_update_owner_or_staff" on public.recommendations
  for update to authenticated
  using (
    farmer_id = (select auth.uid())
    or (select private.current_user_role()) in ('expert', 'admin')
  )
  with check (
    farmer_id = (select auth.uid())
    or (select private.current_user_role()) in ('expert', 'admin')
  );

create policy "recommendations_delete_owner_or_admin" on public.recommendations
  for delete to authenticated
  using (
    farmer_id = (select auth.uid())
    or (select private.current_user_role()) = 'admin'
  );

-- 8. weather_records
create policy "weather_records_select_owner_or_staff" on public.weather_records
  for select to authenticated
  using (
    farmer_id = (select auth.uid())
    or (select private.current_user_role()) in ('expert', 'admin')
  );

create policy "weather_records_insert_owner_or_admin" on public.weather_records
  for insert to authenticated
  with check (
    farmer_id = (select auth.uid())
    or (select private.current_user_role()) = 'admin'
  );

create policy "weather_records_delete_owner_or_admin" on public.weather_records
  for delete to authenticated
  using (
    farmer_id = (select auth.uid())
    or (select private.current_user_role()) = 'admin'
  );

-- 9. sensor_devices
create policy "sensor_devices_select_owner_or_staff" on public.sensor_devices
  for select to authenticated
  using (
    farmer_id = (select auth.uid())
    or (select private.current_user_role()) in ('expert', 'admin')
  );

create policy "sensor_devices_insert_owner" on public.sensor_devices
  for insert to authenticated
  with check (
    farmer_id = (select auth.uid())
    and exists (
      select 1 from public.farms f
      where f.id = farm_id and f.farmer_id = (select auth.uid())
    )
  );

create policy "sensor_devices_update_owner_or_admin" on public.sensor_devices
  for update to authenticated
  using (
    farmer_id = (select auth.uid())
    or (select private.current_user_role()) = 'admin'
  )
  with check (
    farmer_id = (select auth.uid())
    or (select private.current_user_role()) = 'admin'
  );

create policy "sensor_devices_delete_owner_or_admin" on public.sensor_devices
  for delete to authenticated
  using (
    farmer_id = (select auth.uid())
    or (select private.current_user_role()) = 'admin'
  );

-- 10. sensor_readings
create policy "sensor_readings_select_owner_or_staff" on public.sensor_readings
  for select to authenticated
  using (
    farmer_id = (select auth.uid())
    or (select private.current_user_role()) in ('expert', 'admin')
  );

create policy "sensor_readings_insert_owner" on public.sensor_readings
  for insert to authenticated
  with check (
    farmer_id = (select auth.uid())
    and exists (
      select 1 from public.sensor_devices d
      where d.id = device_id and d.farmer_id = (select auth.uid())
    )
  );

create policy "sensor_readings_delete_owner_or_admin" on public.sensor_readings
  for delete to authenticated
  using (
    farmer_id = (select auth.uid())
    or (select private.current_user_role()) = 'admin'
  );

-- 11. market_prices
create policy "market_prices_select_public" on public.market_prices
  for select to anon, authenticated
  using (true);

create policy "market_prices_insert_admin" on public.market_prices
  for insert to authenticated
  with check ((select private.current_user_role()) = 'admin');

create policy "market_prices_update_admin" on public.market_prices
  for update to authenticated
  using ((select private.current_user_role()) = 'admin')
  with check ((select private.current_user_role()) = 'admin');

create policy "market_prices_delete_admin" on public.market_prices
  for delete to authenticated
  using ((select private.current_user_role()) = 'admin');

-- 12. notifications
create policy "notifications_select_own_or_admin" on public.notifications
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.current_user_role()) = 'admin'
  );

create policy "notifications_insert_staff_or_own" on public.notifications
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    or (select private.current_user_role()) in ('expert', 'admin')
  );

create policy "notifications_update_own_or_admin" on public.notifications
  for update to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.current_user_role()) = 'admin'
  )
  with check (
    user_id = (select auth.uid())
    or (select private.current_user_role()) = 'admin'
  );

create policy "notifications_delete_own_or_admin" on public.notifications
  for delete to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.current_user_role()) = 'admin'
  );

-- 13. expert_reviews
create policy "expert_reviews_select_involved_or_staff" on public.expert_reviews
  for select to authenticated
  using (
    expert_id = (select auth.uid())
    or (select private.current_user_role()) in ('expert', 'admin')
    or exists (
      select 1 from public.disease_scans s
      where s.id = disease_scan_id and s.farmer_id = (select auth.uid())
    )
  );

create policy "expert_reviews_insert_staff" on public.expert_reviews
  for insert to authenticated
  with check (
    expert_id = (select auth.uid())
    and (select private.current_user_role()) in ('expert', 'admin')
  );

create policy "expert_reviews_update_owner_or_admin" on public.expert_reviews
  for update to authenticated
  using (
    (expert_id = (select auth.uid()) and (select private.current_user_role()) in ('expert', 'admin'))
    or (select private.current_user_role()) = 'admin'
  )
  with check (
    (expert_id = (select auth.uid()) and (select private.current_user_role()) in ('expert', 'admin'))
    or (select private.current_user_role()) = 'admin'
  );

create policy "expert_reviews_delete_admin" on public.expert_reviews
  for delete to authenticated
  using ((select private.current_user_role()) = 'admin');

-- =============================================================================
-- SUPABASE STORAGE: Private bucket `disease-scans`
-- Path convention: {farmer_user_uuid}/{scan_filename}
-- =============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'disease-scans',
  'disease-scans',
  false,
  5242880, -- 5 MB max per image
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

-- Farmers can upload only into their own folder: <uid>/<file>
create policy "disease_scans_storage_insert_own"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'disease-scans'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);

-- Farmers can read/sign their own images; experts/admins can read all scans
create policy "disease_scans_storage_select_own_or_staff"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'disease-scans'
  and (
    (storage.foldername(name))[1] = (select auth.uid()::text)
    or (select private.current_user_role()) in ('expert', 'admin')
  )
);

-- Farmers can update/replace their own images
create policy "disease_scans_storage_update_own"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'disease-scans'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
)
with check (
  bucket_id = 'disease-scans'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);

-- Farmers can delete their own images; admins can delete any scan image
create policy "disease_scans_storage_delete_own_or_admin"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'disease-scans'
  and (
    (storage.foldername(name))[1] = (select auth.uid()::text)
    or (select private.current_user_role()) = 'admin'
  )
);
