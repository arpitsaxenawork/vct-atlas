-- VCT Atlas (2027 Open Valorant Ecosystem) — Supabase / PostgreSQL Schema

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Territories & Sub-Regions
CREATE TABLE IF NOT EXISTS territories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS sub_regions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  territory_id TEXT NOT NULL REFERENCES territories(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  UNIQUE (territory_id, name)
);

CREATE INDEX IF NOT EXISTS idx_sub_regions_territory ON sub_regions(territory_id);

-- Seed Territories & Sub-Regions
INSERT INTO territories (id, name) VALUES
  ('americas', 'Americas'),
  ('emea', 'EMEA'),
  ('pacific', 'Pacific'),
  ('china', 'China'),
  ('global', 'Global')
ON CONFLICT (id) DO NOTHING;

INSERT INTO sub_regions (id, name, territory_id, code) VALUES
  ('na', 'North America', 'americas', 'NA'),
  ('br', 'Brazil', 'americas', 'BR'),
  ('lan', 'LATAM North', 'americas', 'LAN'),
  ('las', 'LATAM South', 'americas', 'LAS'),
  ('eu', 'Europe', 'emea', 'EU'),
  ('tr', 'Türkiye', 'emea', 'TR'),
  ('mena', 'MENA', 'emea', 'MENA'),
  ('kr', 'South Korea', 'pacific', 'KR'),
  ('jp', 'Japan', 'pacific', 'JP'),
  ('sea', 'Southeast Asia', 'pacific', 'SEA'),
  ('sa', 'South Asia', 'pacific', 'SA'),
  ('oce', 'Oceania', 'pacific', 'OCE'),
  ('cn-main', 'China National', 'china', 'CN'),
  ('cn-reg', 'China Regional', 'china', 'CN-R'),
  ('intl', 'International', 'global', 'INTL'),
  ('gc', 'Game Changers', 'global', 'GC'),
  ('premier', 'Premier', 'global', 'PRM'),
  ('collegiate', 'Collegiate', 'global', 'COL'),
  ('offseason', 'Off-Season', 'global', 'OFF')
ON CONFLICT (id) DO NOTHING;

-- 2. Tournaments
CREATE TABLE IF NOT EXISTS tournaments (
  id TEXT PRIMARY KEY,
  external_id TEXT UNIQUE,
  source TEXT NOT NULL DEFAULT 'seed',
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  tier TEXT NOT NULL,
  territory TEXT NOT NULL,
  sub_region TEXT NOT NULL,
  cycle TEXT,
  format TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('upcoming', 'live', 'completed')),
  is_lan BOOLEAN NOT NULL DEFAULT FALSE,
  venue TEXT NOT NULL DEFAULT 'Online',
  prize_pool_usd INTEGER NOT NULL DEFAULT 0,
  start_date TIMESTAMPTZ NOT NULL,
  end_date TIMESTAMPTZ NOT NULL,
  location_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  payouts_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  match_format_summary TEXT NOT NULL DEFAULT '',
  seeding_rules TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  bracket_matches_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  swiss_table_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  gsl_groups_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  dag_position_json JSONB,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tournaments_territory ON tournaments(territory, sub_region);
CREATE INDEX IF NOT EXISTS idx_tournaments_status ON tournaments(status);
CREATE INDEX IF NOT EXISTS idx_tournaments_tier ON tournaments(tier);

-- 3. Tournament Links (DAG Edges)
CREATE TABLE IF NOT EXISTS tournament_links (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  from_tournament_id TEXT NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  to_tournament_id TEXT NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('advance', 'drop', 'invite', 'points')),
  slots INTEGER NOT NULL DEFAULT 1,
  label TEXT NOT NULL,
  UNIQUE (from_tournament_id, to_tournament_id, type)
);

CREATE INDEX IF NOT EXISTS idx_tournament_links_from ON tournament_links(from_tournament_id);
CREATE INDEX IF NOT EXISTS idx_tournament_links_to ON tournament_links(to_tournament_id);

-- 4. Teams & Players
CREATE TABLE IF NOT EXISTS teams (
  id TEXT PRIMARY KEY,
  external_id TEXT UNIQUE,
  source TEXT NOT NULL DEFAULT 'seed',
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  tag TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT '#38BDF8',
  territory TEXT NOT NULL,
  sub_region TEXT NOT NULL,
  tier_status TEXT NOT NULL,
  world_rank INTEGER NOT NULL DEFAULT 99,
  territory_rank INTEGER NOT NULL DEFAULT 99,
  total_earnings_usd INTEGER NOT NULL DEFAULT 0,
  championship_points INTEGER NOT NULL DEFAULT 0,
  core_retention_count INTEGER NOT NULL DEFAULT 5,
  core_roster_retained BOOLEAN NOT NULL DEFAULT TRUE,
  coach_name TEXT NOT NULL DEFAULT 'TBD',
  recent_form_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  map_stats_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  transfers_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_teams_territory ON teams(territory, sub_region);
CREATE INDEX IF NOT EXISTS idx_teams_points ON teams(championship_points DESC);

CREATE TABLE IF NOT EXISTS players (
  id TEXT PRIMARY KEY,
  external_id TEXT UNIQUE,
  source TEXT NOT NULL DEFAULT 'seed',
  slug TEXT NOT NULL UNIQUE,
  ign TEXT NOT NULL,
  real_name TEXT NOT NULL DEFAULT '',
  nationality TEXT NOT NULL DEFAULT '',
  country_code TEXT NOT NULL DEFAULT 'XX',
  age INTEGER NOT NULL DEFAULT 20,
  current_team_id TEXT REFERENCES teams(id) ON DELETE SET NULL,
  roles_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  rating NUMERIC(4,2) NOT NULL DEFAULT 1.00,
  acs INTEGER NOT NULL DEFAULT 200,
  kd NUMERIC(4,2) NOT NULL DEFAULT 1.00,
  kast INTEGER NOT NULL DEFAULT 70,
  adr INTEGER NOT NULL DEFAULT 130,
  hs_pct INTEGER NOT NULL DEFAULT 25,
  fkpr NUMERIC(4,2) NOT NULL DEFAULT 0.10,
  fdpr NUMERIC(4,2) NOT NULL DEFAULT 0.10,
  clutch_pct INTEGER NOT NULL DEFAULT 15,
  agent_pool_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  team_history_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_players_team ON players(current_team_id);

-- 5. Tournament Teams (Join Table with Qualification Traceability)
CREATE TABLE IF NOT EXISTS tournament_teams (
  tournament_id TEXT NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  qualification_source TEXT NOT NULL,
  source_tournament_id TEXT REFERENCES tournaments(id) ON DELETE SET NULL,
  seed INTEGER NOT NULL DEFAULT 1,
  final_placement TEXT,
  PRIMARY KEY (tournament_id, team_id)
);

CREATE INDEX IF NOT EXISTS idx_tournament_teams_source ON tournament_teams(source_tournament_id);

-- 6. Matches & Map Stats
CREATE TABLE IF NOT EXISTS matches (
  id TEXT PRIMARY KEY,
  external_id TEXT UNIQUE,
  source TEXT NOT NULL DEFAULT 'seed',
  tournament_id TEXT NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  round_label TEXT NOT NULL,
  team_a_id TEXT REFERENCES teams(id) ON DELETE SET NULL,
  team_b_id TEXT REFERENCES teams(id) ON DELETE SET NULL,
  score_a INTEGER NOT NULL DEFAULT 0,
  score_b INTEGER NOT NULL DEFAULT 0,
  best_of INTEGER NOT NULL DEFAULT 3,
  status TEXT NOT NULL CHECK (status IN ('upcoming', 'live', 'completed')),
  scheduled_at TIMESTAMPTZ NOT NULL,
  stream_url TEXT,
  vod_url TEXT,
  vetoes_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_matches_tournament ON matches(tournament_id);
CREATE INDEX IF NOT EXISTS idx_matches_status_time ON matches(status, scheduled_at);

CREATE TABLE IF NOT EXISTS match_map_stats (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  match_id TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  map_number INTEGER NOT NULL,
  map_name TEXT NOT NULL,
  picked_by_team_id TEXT REFERENCES teams(id) ON DELETE SET NULL,
  score_a INTEGER NOT NULL DEFAULT 0,
  score_b INTEGER NOT NULL DEFAULT 0,
  half_scores_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  rounds_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  player_stats_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  UNIQUE (match_id, map_number)
);

CREATE INDEX IF NOT EXISTS idx_match_map_stats_match ON match_map_stats(match_id);

-- 7. Sync Logs
CREATE TABLE IF NOT EXISTS sync_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at TIMESTAMPTZ,
  mode TEXT NOT NULL CHECK (mode IN ('live', 'full', 'manual_dag')),
  source TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('running', 'success', 'partial', 'error')),
  records_updated INTEGER NOT NULL DEFAULT 0,
  errors_json JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_sync_logs_started ON sync_logs(started_at DESC);
