CREATE TABLE IF NOT EXISTS projects (
  slug text PRIMARY KEY,
  title text NOT NULL,
  category text NOT NULL,
  description text NOT NULL,
  tags text[] NOT NULL DEFAULT '{}',
  image text NOT NULL,
  status text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS skills (
  name text PRIMARY KEY,
  description text NOT NULL,
  level integer NOT NULL CHECK (level BETWEEN 0 AND 100),
  label text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS journey (
  id text PRIMARY KEY,
  period text NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS faq (
  id text PRIMARY KEY,
  keywords text[] NOT NULL,
  answer text NOT NULL,
  follow text[] NOT NULL DEFAULT '{}'
);
CREATE TABLE IF NOT EXISTS contact_messages (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL,
  message text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS page_views (
  day date PRIMARY KEY,
  views bigint NOT NULL DEFAULT 0
);
ALTER TABLE contact_messages ADD COLUMN IF NOT EXISTS read_at timestamptz;
CREATE TABLE IF NOT EXISTS ai_usage (
  day date PRIMARY KEY,
  calls integer NOT NULL DEFAULT 0
);
