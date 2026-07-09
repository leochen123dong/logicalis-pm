-- Initial Postgres extensions for Logicalis PM platform.
-- pgcrypto for gen_random_uuid() (alternative to uuid-ossp)
-- uuid-ossp for additional UUID v1/v5 generation
-- citext for case-insensitive text (emails)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "citext";
