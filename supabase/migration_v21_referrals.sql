-- Refer-a-friend: each student has a share code. When a new account signs up with it,
-- the referrer gets Auto Apply credits once per referred user.

alter table users
  add column if not exists referral_code text;

alter table users
  add column if not exists referred_by uuid references users(id);

create unique index if not exists users_referral_code_key
  on users (referral_code)
  where referral_code is not null;

create index if not exists idx_users_referred_by
  on users (referred_by)
  where referred_by is not null;

create table if not exists auto_apply_referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references users(id) on delete cascade,
  referred_user_id uuid not null unique references users(id) on delete cascade,
  credits_granted integer not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_auto_apply_referrals_referrer
  on auto_apply_referrals (referrer_id, created_at desc);

alter table auto_apply_referrals enable row level security;
