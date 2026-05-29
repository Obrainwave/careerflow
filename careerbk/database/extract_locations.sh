#!/bin/bash
# =============================================================================
# extract_locations.sh
# Extracts countries, states, cities from MySQL dump -> PostgreSQL SQL
# Usage: bash extract_locations.sh
# =============================================================================

SOURCE_FILE="/mnt/c/Users/HP/Documents/backup/databases/mockap(1).sql"
OUTPUT_FILE="/home/brainwave/projects/careerflow/careerbk/database/locations_seed.sql"

if [ ! -f "$SOURCE_FILE" ]; then
  echo "ERROR: Source SQL file not found at: $SOURCE_FILE"
  exit 1
fi

echo "Extracting location data from source SQL dump..."
echo "Source: $SOURCE_FILE"
echo "Output: $OUTPUT_FILE"
echo ""

# ── HEADER ────────────────────────────────────────────────────────────────────
{
  printf '%s\n' "-- ============================================================================="
  printf '%s\n' "-- CareerFlow Location Seed Data"
  printf '%s\n' "-- Extracted from MySQL dump and converted to PostgreSQL syntax."
  printf '%s\n' "-- Tables: countries, states, cities"
  printf '%s\n' "-- Run: psql -U postgres -d careerbk -f locations_seed.sql"
  printf '%s\n' "-- ============================================================================="
  printf '%s\n' ""
  printf '%s\n' "-- Disable FK checks for fast bulk insert"
  printf '%s\n' "SET session_replication_role = replica;"
  printf '%s\n' ""
} > "$OUTPUT_FILE"

# ── COUNTRIES ─────────────────────────────────────────────────────────────────
echo "  -> Extracting countries..."
{
  printf '%s\n' "-- ---------------------------------------------------------------------------"
  printf '%s\n' "-- COUNTRIES"
  printf '%s\n' "-- ---------------------------------------------------------------------------"
  printf '%s\n' "CREATE TABLE IF NOT EXISTS countries ("
  printf '%s\n' "    id         SERIAL PRIMARY KEY,"
  printf '%s\n' "    sortname   VARCHAR(3)   NOT NULL,"
  printf '%s\n' "    name       VARCHAR(150) NOT NULL,"
  printf '%s\n' "    phonecode  INTEGER      NOT NULL DEFAULT 0,"
  printf '%s\n' "    created_at TIMESTAMPTZ  DEFAULT NOW(),"
  printf '%s\n' "    updated_at TIMESTAMPTZ  DEFAULT NOW()"
  printf '%s\n' ");"
  printf '%s\n' ""
  printf '%s\n' ""
} >> "$OUTPUT_FILE"

# Extract countries INSERT lines (248110 to 248360) and convert MySQL backticks -> plain
sed -n '248110,248360p' "$SOURCE_FILE" \
  | grep -E '^INSERT INTO|^\(' \
  | sed 's/`countries`/countries/g' \
  | sed 's/`id`, `sortname`, `name`, `phonecode`/id, sortname, name, phonecode/g' \
  | sed 's/INSERT INTO `countries`/INSERT INTO countries/g' \
  >> "$OUTPUT_FILE"

# ── STATES ────────────────────────────────────────────────────────────────────
echo "  -> Extracting states..."
{
  printf '%s\n' ""
  printf '%s\n' "-- ---------------------------------------------------------------------------"
  printf '%s\n' "-- STATES"
  printf '%s\n' "-- ---------------------------------------------------------------------------"
  printf '%s\n' "CREATE TABLE IF NOT EXISTS states ("
  printf '%s\n' "    id         SERIAL PRIMARY KEY,"
  printf '%s\n' "    name       VARCHAR(100) NOT NULL,"
  printf '%s\n' "    country_id INTEGER      NOT NULL REFERENCES countries(id) ON DELETE CASCADE,"
  printf '%s\n' "    created_at TIMESTAMPTZ  DEFAULT NOW(),"
  printf '%s\n' "    updated_at TIMESTAMPTZ  DEFAULT NOW()"
  printf '%s\n' ");"
  printf '%s\n' ""
  printf '%s\n' ""
} >> "$OUTPUT_FILE"

sed -n '351298,355423p' "$SOURCE_FILE" \
  | grep -E '^INSERT INTO|^\(' \
  | sed 's/INSERT INTO `states`/INSERT INTO states/g' \
  | sed 's/`id`, `name`, `country_id`/id, name, country_id/g' \
  >> "$OUTPUT_FILE"

# ── CITIES ────────────────────────────────────────────────────────────────────
echo "  -> Extracting cities..."
{
  printf '%s\n' ""
  printf '%s\n' "-- ---------------------------------------------------------------------------"
  printf '%s\n' "-- CITIES"
  printf '%s\n' "-- ---------------------------------------------------------------------------"
  printf '%s\n' "CREATE TABLE IF NOT EXISTS cities ("
  printf '%s\n' "    id         SERIAL PRIMARY KEY,"
  printf '%s\n' "    name       VARCHAR(100) NOT NULL,"
  printf '%s\n' "    state_id   INTEGER      NOT NULL REFERENCES states(id) ON DELETE CASCADE,"
  printf '%s\n' "    country_id INTEGER      REFERENCES countries(id) ON DELETE SET NULL,"
  printf '%s\n' "    created_at TIMESTAMPTZ  DEFAULT NOW(),"
  printf '%s\n' "    updated_at TIMESTAMPTZ  DEFAULT NOW()"
  printf '%s\n' ");"
  printf '%s\n' ""
  printf '%s\n' ""
} >> "$OUTPUT_FILE"

sed -n '194594,242952p' "$SOURCE_FILE" \
  | grep -E '^INSERT INTO|^\(' \
  | sed 's/INSERT INTO `cities`/INSERT INTO cities/g' \
  | sed 's/`id`, `name`, `state_id`, `created_at`, `updated_at`/id, name, state_id, created_at, updated_at/g' \
  | sed 's/, NULL, NULL);/, NOW(), NOW());/g' \
  | sed 's/, NULL, NULL),/, NOW(), NOW()),/g' \
  >> "$OUTPUT_FILE"

# ── FOOTER ────────────────────────────────────────────────────────────────────
{
  printf '%s\n' ""
  printf '%s\n' "-- Re-enable FK checks"
  printf '%s\n' "SET session_replication_role = DEFAULT;"
  printf '%s\n' ""
  printf '%s\n' "-- Reset sequences to current max id"
  printf '%s\n' "SELECT setval('countries_id_seq', COALESCE((SELECT MAX(id) FROM countries), 1));"
  printf '%s\n' "SELECT setval('states_id_seq',    COALESCE((SELECT MAX(id) FROM states), 1));"
  printf '%s\n' "SELECT setval('cities_id_seq',    COALESCE((SELECT MAX(id) FROM cities), 1));"
} >> "$OUTPUT_FILE"

echo ""
echo "Done!"
echo "Output: $OUTPUT_FILE"
wc -l "$OUTPUT_FILE"
du -sh "$OUTPUT_FILE"
