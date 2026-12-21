-- Auto Apply credit packs: a per-user balance, a ledger, and one atomic function that moves credits.

alter table users
  add column if not exists auto_apply_credits integer not null default 0;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'users_auto_apply_credits_nonnegative'
  ) then
    alter table users
      add constraint users_auto_apply_credits_nonnegative check (auto_apply_credits >= 0);
  end if;
end $$;

-- ref: the Stripe checkout session id for a purchase, the apply attempt id for a spend or refund.
create table if not exists auto_apply_credit_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  delta integer not null,
  reason text not null check (reason in ('purchase', 'spend', 'refund', 'grant')),
  ref text not null,
  created_at timestamptz not null default now(),
  unique (reason, ref)
);

create index if not exists idx_auto_apply_credit_ledger_user
  on auto_apply_credit_ledger(user_id, created_at desc);

alter table auto_apply_credit_ledger enable row level security;

-- Each apply attempt has its own id; screening questions wait here for the student.
alter table tsenta_applications add column if not exists attempt_id uuid;
alter table tsenta_applications add column if not exists questions jsonb;

-- Returns the new balance, or:
--   -1  not enough credits
--   -2  already recorded (same reason and ref), or a refund with no matching spend
--   -3  no such user
create or replace function auto_apply_adjust_credits(
  p_user_id uuid,
  p_delta integer,
  p_reason text,
  p_ref text
) returns integer
language plpgsql
as $$
declare
  v_balance integer;
begin
  select auto_apply_credits into v_balance
  from users
  where id = p_user_id
  for update;

  if not found then
    return -3;
  end if;

  if exists (
    select 1 from auto_apply_credit_ledger where reason = p_reason and ref = p_ref
  ) then
    return -2;
  end if;

  if p_reason = 'refund' and not exists (
    select 1 from auto_apply_credit_ledger
    where reason = 'spend' and ref = p_ref and user_id = p_user_id
  ) then
    return -2;
  end if;

  if v_balance + p_delta < 0 then
    return -1;
  end if;

  insert into auto_apply_credit_ledger (user_id, delta, reason, ref)
  values (p_user_id, p_delta, p_reason, p_ref);

  update users
  set auto_apply_credits = v_balance + p_delta
  where id = p_user_id
  returning auto_apply_credits into v_balance;

  return v_balance;
end;
$$;

-- Server only: the service role calls this, browsers never can.
revoke all on function auto_apply_adjust_credits(uuid, integer, text, text) from public;
revoke all on function auto_apply_adjust_credits(uuid, integer, text, text) from anon, authenticated;
grant execute on function auto_apply_adjust_credits(uuid, integer, text, text) to service_role;
