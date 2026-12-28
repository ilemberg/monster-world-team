-- Families with a name and a password (ilya, 2026-12-28). Anybody may see the names and make a new family (20 at
-- most); only the password opens or deletes one. Each family has a random secret, made when the family is made. The
-- browser works everything else out from it (src/net/family.ts): the key its games are locked with, `fam`, and the
-- name of the place where its browsers meet. The secret leaves this database only for the right password, so knowing
-- the game's code opens nothing. The password itself never gets here: only a proof the browser makes from it.

-- The one world from before the families: its name could be worked out from the game's code. Out of reach, not lost.
create table private.saves_before (like public.saves);
alter table private.saves_before enable row level security;
insert into private.saves_before select * from public.saves;
delete from public.saves;

create table private.families (
  id uuid primary key,
  name text not null check (name ~ '^[^<>&"\\[:cntrl:]]{1,20}$' and name = btrim(name)),
  proof text not null,
  secret text not null check (secret ~ '^[0-9a-f]{64}$'),
  fam text not null unique check (fam ~ '^[0-9a-f]{64}$'),
  at timestamptz not null default now()
);
create unique index families_name on private.families (lower(name));
alter table private.families enable row level security;

-- wrong passwords and new families, to slow down whoever only guesses or fills the list (kept for a day)
create table private.tries (what text not null, who text not null, family uuid, at timestamptz not null default now());
create index tries_at on private.tries (at);
alter table private.tries enable row level security;
revoke all on all tables in schema private from public, anon, authenticated;

create function private.caller() returns text language sql stable set search_path = '' as $$
  select encode(sha256(convert_to(coalesce(h ->> 'cf-connecting-ip', split_part(h ->> 'x-forwarded-for', ',', 1), ''), 'UTF8')), 'hex')
  from (select nullif(current_setting('request.headers', true), '')::json as h) q $$;
create function private.scramble(proof text) returns text language sql immutable set search_path = '' as $$ select encode(sha256(convert_to(proof, 'UTF8')), 'hex') $$;

-- the family whose secret the caller knows (null: none)
create function private.mine() returns text language sql stable security definer set search_path = '' as $$
  select fam from private.families where fam = nullif(current_setting('request.headers', true), '')::json ->> 'x-family' $$;

-- Is this the family's password? 'ok', 'wrong', 'gone' or 'wait' (too many wrong ones). One at a time, so that many
-- guesses at once are counted too.
create function private.check_family(f uuid, p text) returns text language plpgsql set search_path = '' as $$
declare right_one text;
begin
  perform pg_advisory_xact_lock(20261228);
  delete from private.tries where at < now() - interval '1 day';
  select proof into right_one from private.families where id = f;
  if right_one is null then return 'gone'; end if;
  if (select count(*) from private.tries where what = 'wrong' and who = private.caller() and at > now() - interval '15 minutes') >= 10
    or (select count(*) from private.tries where what = 'wrong' and family = f and at > now() - interval '1 hour') >= 60 then return 'wait'; end if;
  if right_one = private.scramble(coalesce(p, '')) then return 'ok'; end if;
  insert into private.tries (what, who, family) values ('wrong', private.caller(), f);
  return 'wrong';
end $$;

create function private.family_list() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name) order by at), '[]'::jsonb) from private.families $$;

create function private.family_new(id uuid, name text, proof text, secret text, fam text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(20261228);
  delete from private.tries where tries.at < now() - interval '1 day';
  if (select count(*) from private.families) >= 20 then return '{"why":"full"}'; end if;
  if exists (select 1 from private.families f where lower(f.name) = lower(family_new.name)) then return '{"why":"taken"}'; end if;
  if (select count(*) from private.tries where what = 'new' and who = private.caller()) >= 6 then return '{"why":"wait"}'; end if;
  if family_new.proof !~ '^[0-9a-f]{64}$' then return '{"why":"wrong"}'; end if;
  insert into private.families (id, name, proof, secret, fam) values (family_new.id, family_new.name, private.scramble(family_new.proof), family_new.secret, family_new.fam);
  insert into private.tries (what, who, family) values ('new', private.caller(), family_new.id);
  return '{"why":"ok"}';
end $$;

create function private.family_open(id uuid, proof text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare w text := private.check_family(family_open.id, family_open.proof);
begin
  if w <> 'ok' then return jsonb_build_object('why', w); end if;
  return (select jsonb_build_object('why', 'ok', 'name', f.name, 'secret', f.secret) from private.families f where f.id = family_open.id);
end $$;

create function private.family_delete(id uuid, proof text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare w text := private.check_family(family_delete.id, family_delete.proof);
begin
  if w = 'ok' then
    delete from public.saves s using private.families f where f.id = family_delete.id and s.fam = f.fam;
    delete from private.families f where f.id = family_delete.id;
  end if;
  return jsonb_build_object('why', w);
end $$;

-- what a browser may call: thin doors in front of the functions above
create function public.family_list() returns jsonb language sql stable security invoker set search_path = '' as $$ select private.family_list() $$;
create function public.family_new(id uuid, name text, proof text, secret text, fam text) returns jsonb language sql security invoker set search_path = '' as $$ select private.family_new(id, name, proof, secret, fam) $$;
create function public.family_open(id uuid, proof text) returns jsonb language sql security invoker set search_path = '' as $$ select private.family_open(id, proof) $$;
create function public.family_delete(id uuid, proof text) returns jsonb language sql security invoker set search_path = '' as $$ select private.family_delete(id, proof) $$;
-- is the family of this browser still there?
create function public.family_here() returns boolean language sql stable security invoker set search_path = '' as $$ select private.mine() is not null $$;

revoke all on all functions in schema private from public, anon, authenticated;
revoke all on function public.family_list(), public.family_new(uuid, text, text, text, text), public.family_open(uuid, text), public.family_delete(uuid, text), public.family_here() from public, anon, authenticated;
grant usage on schema private to anon;
grant execute on function private.mine(), private.family_list(), private.family_new(uuid, text, text, text, text), private.family_open(uuid, text), private.family_delete(uuid, text) to anon;
grant execute on function public.family_list(), public.family_new(uuid, text, text, text, text), public.family_open(uuid, text), public.family_delete(uuid, text), public.family_here() to anon;

-- saved games: only for a family that is there, and only for whoever has its secret
drop policy "own family reads" on public.saves;
drop policy "own family adds" on public.saves;
drop policy "own family changes" on public.saves;
create policy "own family reads" on public.saves for select to anon using (fam = (select private.mine()));
create policy "own family adds" on public.saves for insert to anon with check (fam = (select private.mine()));
create policy "own family changes" on public.saves for update to anon using (fam = (select private.mine())) with check (fam = (select private.mine()));

-- 20 families with 40 files each: the old limit of 400 in all would be too small
create or replace function private.save_rules() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if (select count(*) from public.saves where fam = new.fam) >= 40 then raise exception 'full' using errcode = 'P0001'; end if;
    new.v := 1;
  else
    new.fam := old.fam; new.id := old.id; new.v := old.v + 1;
  end if;
  new.at := now();
  return new;
end $$;
