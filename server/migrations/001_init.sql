-- Juragan Indonesia backend: skema awal.
-- Butuh PostgreSQL 13+ (gen_random_uuid() bawaan).

CREATE TABLE users (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username          text NOT NULL,
  email             text NOT NULL,
  password_hash     text NOT NULL,
  display_name      text,
  email_verified_at timestamptz,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT users_username_format CHECK (username ~ '^[A-Za-z0-9_]{3,24}$'),
  CONSTRAINT users_email_len CHECK (char_length(email) BETWEEN 3 AND 254)
);
CREATE UNIQUE INDEX users_email_lower_key ON users (lower(email));
CREATE UNIQUE INDEX users_username_lower_key ON users (lower(username));

-- Refresh token disimpan sebagai hash SHA-256; token mentah hanya dipegang klien.
CREATE TABLE refresh_tokens (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  family_id   uuid NOT NULL,
  token_hash  bytea NOT NULL UNIQUE,
  expires_at  timestamptz NOT NULL,
  revoked_at  timestamptz,
  replaced_by uuid,
  user_agent  text,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX refresh_tokens_user_idx ON refresh_tokens (user_id);
CREATE INDEX refresh_tokens_family_idx ON refresh_tokens (family_id);

-- Token sekali pakai untuk verifikasi email dan reset password.
CREATE TABLE email_tokens (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  purpose    text NOT NULL CHECK (purpose IN ('verify', 'reset')),
  token_hash bytea NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  used_at    timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX email_tokens_user_idx ON email_tokens (user_id, purpose);

-- Save game per akun per slot, dengan versi untuk deteksi konflik.
CREATE TABLE saves (
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  slot         text NOT NULL CHECK (slot ~ '^[a-z0-9_-]{1,32}$'),
  version      integer NOT NULL CHECK (version > 0),
  game_version integer,
  data         jsonb NOT NULL,
  size_bytes   integer NOT NULL,
  updated_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, slot)
);

-- Riwayat versi lama untuk backup/pemulihan. Tidak ada endpoint yang menghapus progres.
CREATE TABLE save_history (
  id           bigserial PRIMARY KEY,
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  slot         text NOT NULL,
  version      integer NOT NULL,
  game_version integer,
  data         jsonb NOT NULL,
  size_bytes   integer NOT NULL,
  saved_at     timestamptz NOT NULL,
  UNIQUE (user_id, slot, version)
);
