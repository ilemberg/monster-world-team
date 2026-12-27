-- The saved games of the Team World. Every row arrives already locked in the browser with the family's own code
-- (src/learn/cloud.ts): scrambled family name, scrambled file name, scrambled text. Whoever knows the
-- scrambled family name (it takes the code to work it out) may read and write that family's rows, nobody else.
create table public.saves (
  fam text not null check (fam ~ '^[0-9a-f]{64}$'),
  id text not null check (id ~ '^[0-9a-f]{64}$'),
  v integer not null default 1,
  body text not null default '' check (length(body) < 400000),
  gone boolean not null default false,
  at timestamptz not null default now(),
  primary key (fam, id)
);
alter table public.saves enable row level security;
revoke all on public.saves from anon, authenticated;
grant select, insert, update on public.saves to anon;

create policy "own family reads" on public.saves for select to anon
  using (fam = (select current_setting('request.headers', true)::json ->> 'x-family'));
create policy "own family adds" on public.saves for insert to anon
  with check (fam = (select current_setting('request.headers', true)::json ->> 'x-family'));
create policy "own family changes" on public.saves for update to anon
  using (fam = (select current_setting('request.headers', true)::json ->> 'x-family'))
  with check (fam = (select current_setting('request.headers', true)::json ->> 'x-family'));

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- every change counts the version up by one; a stranger cannot fill the store
create function private.save_rules() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if (select count(*) from public.saves where fam = new.fam) >= 40 or (select count(*) from public.saves) >= 400 then
      raise exception 'full' using errcode = 'P0001';
    end if;
    new.v := 1;
  else
    new.fam := old.fam; new.id := old.id; new.v := old.v + 1;
  end if;
  new.at := now();
  return new;
end $$;
revoke all on function private.save_rules() from public, anon, authenticated;
create trigger save_rules before insert or update on public.saves for each row execute function private.save_rules();
