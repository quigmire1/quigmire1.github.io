-- Card RAG Lab · proposed PostgreSQL schema v1
-- Review before use. Run against the dedicated PoC database using a migration role.
BEGIN;
CREATE TABLE IF NOT EXISTS categories (
  id text PRIMARY KEY, name text NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS merchants (
  id text PRIMARY KEY, name text NOT NULL UNIQUE,
  category_id text NOT NULL REFERENCES categories(id)
);
CREATE TABLE IF NOT EXISTS cards (
  id text PRIMARY KEY, name text NOT NULL UNIQUE,
  annual_fee integer CHECK (annual_fee >= 0)
);
CREATE TABLE IF NOT EXISTS benefits (
  id text PRIMARY KEY, card_id text NOT NULL REFERENCES cards(id),
  merchant_id text NOT NULL REFERENCES merchants(id),
  rate numeric CHECK (rate >= 0 AND rate <= 100),
  monthly_limit integer CHECK (monthly_limit >= 0),
  min_spend integer CHECK (min_spend >= 0)
);
CREATE TABLE IF NOT EXISTS exclusions (
  id text PRIMARY KEY, benefit_id text NOT NULL REFERENCES benefits(id),
  name text NOT NULL, UNIQUE (benefit_id, name)
);
CREATE INDEX IF NOT EXISTS idx_merchants_category ON merchants(category_id);
CREATE INDEX IF NOT EXISTS idx_benefits_card ON benefits(card_id);
CREATE INDEX IF NOT EXISTS idx_benefits_merchant ON benefits(merchant_id);
CREATE INDEX IF NOT EXISTS idx_exclusions_benefit ON exclusions(benefit_id);
COMMIT;
-- Dedicated read-only role: grant CONNECT, USAGE and SELECT, no migration privileges.
-- Create the role and password separately in the Neon console; never put credentials here.
