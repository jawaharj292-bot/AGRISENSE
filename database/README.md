# AGRISENSE Database (Supabase PostgreSQL)

SQL migration and seed files for Supabase PostgreSQL live in this folder.

## Structure

- `migrations/` — Versioned SQL migration scripts run in order (created in **Stage 3**):
  - Core schema for all 13 required tables with UUID primary keys, foreign keys, indexes, and timestamps
  - Row Level Security (RLS) policies for `farmer`, `expert`, and `admin` roles
  - Storage bucket policies for leaf disease scan images
- `seeds/` — Optional reference data (crops, known diseases, clearly labeled sample market prices if external data is unavailable)

## Required Tables (Stage 3)

1. `profiles`
2. `farms`
3. `crops`
4. `crop_cycles`
5. `diseases`
6. `disease_scans` (nullable `disease_id` when scan has no confirmed disease)
7. `recommendations`
8. `weather_records`
9. `sensor_devices`
10. `sensor_readings`
11. `market_prices`
12. `notifications`
13. `expert_reviews`

## Security Rules

- Enable Row Level Security (RLS) on every user-facing table.
- Farmers may only access their own private farm, crop, scan, notification, and sensor records.
- Experts and admins receive scoped role-based permissions.
- Never place the Supabase `service_role` key in frontend code or commit credentials to Git.
