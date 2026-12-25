-- =====================================================================
-- Organic Green konkurs — baza sxemasi
-- Supabase > SQL Editor ga to'liq qo'yib, Run bosiladi. Qayta ishga tushirish xavfsiz.
-- Sovg'a brauzerda emas, shu yerda (draw_prize) tanlanadi.
-- =====================================================================

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- ---------- Jadvallar ----------
create table if not exists public.admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.prizes (
  id         uuid primary key default gen_random_uuid(),
  name_uz    text not null check (char_length(btrim(name_uz)) between 1 and 80),
  name_cyr   text check (char_length(name_cyr) <= 80),
  name_ru    text check (char_length(name_ru) <= 80),
  kind       text not null default 'other' check (kind in ('discount','voucher','radiator','consult','tea','other')),
  weight     integer not null default 10 check (weight between 1 and 100000),
  stock      integer check (stock >= 0),            -- null = cheklanmagan
  is_win     boolean not null default true,         -- false = "bu safar yutuq yo'q"
  is_active  boolean not null default true,
  sort       integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.participants (
  id           uuid primary key default gen_random_uuid(),
  code         text not null unique,
  name         text not null check (char_length(name) between 2 and 60),
  name_key     text not null,                       -- solishtirish uchun (lotin/kirill, tartib farqsiz)
  phone        text not null unique check (phone ~ '^998[0-9]{9}$'),
  prize_id     uuid references public.prizes(id) on delete set null,
  prize_name   text not null,                       -- yutgan paytdagi nomi
  is_win       boolean not null default true,
  lang         text not null default 'uz' check (lang in ('uz','cyr','ru')),
  visitor_id   uuid,
  is_delivered boolean not null default false,
  created_at   timestamptz not null default now()
);
create index if not exists participants_created_idx on public.participants (created_at desc);
create index if not exists participants_name_idx    on public.participants (name_key);
create unique index if not exists participants_visitor_uq on public.participants (visitor_id) where visitor_id is not null;
create index if not exists participants_prize_idx   on public.participants (prize_id);

create table if not exists public.visits (
  id         bigint generated always as identity primary key,
  visitor_id uuid not null,
  lang       text,
  created_at timestamptz not null default now()
);
create index if not exists visits_created_idx on public.visits (created_at);
create index if not exists visits_visitor_idx on public.visits (visitor_id, created_at desc);

create table if not exists public.settings (
  id        boolean primary key default true check (id),
  is_open   boolean not null default false,
  ends_at   timestamptz,
  unique_name boolean not null default true,  -- bir xil ism-familiya qayta qatnasha olmaydi
  game      text not null default 'wheel' check (game in ('wheel','boxes','sprout'))
);
insert into public.settings (id) values (true) on conflict do nothing;

-- So'rovlarni cheklash uchun. IP ochiq saqlanmaydi, 1 kundan keyin o'chadi.
create table if not exists private.request_log (
  kind       text not null,
  ip_hash    text not null,
  created_at timestamptz not null default now()
);
create index if not exists request_log_idx on private.request_log (kind, ip_hash, created_at);
create table if not exists private.secret (
  id boolean primary key default true check (id),
  salt text not null default gen_random_uuid()::text
);
insert into private.secret (id) values (true) on conflict do nothing;

-- ---------- Yordamchi funksiyalar ----------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins a where a.user_id = (select auth.uid()));
$$;

-- "Каримов Ўткир" = "O'tkir Karimov" = "utkir..." emas: faqat yozuv va so'z tartibi farqi yo'qoladi
create or replace function private.name_key(p text) returns text
language plpgsql immutable set search_path = '' as $$
declare s text := lower(p); r text[];
begin
  foreach r slice 1 in array array[['ш','sh'],['ч','ch'],['ё','yo'],['ю','yu'],['я','ya'],['ц','ts'],['щ','sh']] loop
    s := replace(s, r[1], r[2]);
  end loop;
  s := translate(s, 'абвгғдежзийкқлмнопрстуўфхҳэыьъ''’‘ʻʼ`', 'abvggdejziykqlmnoprstuofxhei');
  s := regexp_replace(s, '[^[:alpha:]]+', ' ', 'g');
  return (select string_agg(w, ' ' order by w) from unnest(string_to_array(btrim(s), ' ')) w);
end $$;

-- Mijozga ko'rsatiladigan natija
create or replace function private.result_json(p public.participants, p_already boolean) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object('already', p_already, 'prize_id', p.prize_id, 'is_win', p.is_win, 'code', p.code,
    'kind', coalesce((select z.kind from public.prizes z where z.id = p.prize_id), 'other'),
    'name', p.name, 'phone', p.phone, 'name_uz', p.prize_name,
    'name_cyr', (select z.name_cyr from public.prizes z where z.id = p.prize_id),
    'name_ru',  (select z.name_ru  from public.prizes z where z.id = p.prize_id));
$$;

-- true = ruxsat, false = limitdan oshdi
create or replace function private.allow_request(p_kind text, p_limit integer) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  h  json := nullif(current_setting('request.headers', true), '')::json;
  ip text := coalesce(h->>'cf-connecting-ip', btrim(split_part(h->>'x-forwarded-for', ',', 1)), 'unknown');
  hsh text;
  n  integer;
begin
  select md5(s.salt || ip) into hsh from private.secret s;
  select count(*) into n from private.request_log l
   where l.kind = p_kind and l.ip_hash = hsh and l.created_at > now() - interval '1 hour';
  if n >= p_limit then return false; end if;
  insert into private.request_log (kind, ip_hash) values (p_kind, hsh);
  if random() < 0.02 then
    delete from private.request_log where created_at < now() - interval '1 day';
  end if;
  return true;
end $$;

-- Qolgan sovg'alar. chance = og'irlik x qolgan ulush: og'irlik soniga teng bo'lsa,
-- bu "xaltadan bittasini olish" bilan bir xil, ya'ni har bir qolgan sovg'aning ehtimoli teng.
create or replace view private.live_prizes as
  select p.id, p.stock - w.won as left_count,
         p.weight * coalesce((p.stock - w.won)::float8 / nullif(p.stock, 0), 1) as chance
    from public.prizes p
    cross join lateral (select count(*) as won from public.participants x where x.prize_id = p.id) w
   where p.is_active and (p.stock is null or p.stock > w.won);
revoke all on private.live_prizes from public, anon, authenticated;

-- ---------- Mijoz sahifasi uchun ----------
create or replace function public.get_contest() returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'is_open', s.is_open and (s.ends_at is null or s.ends_at > now()),
    'ended',   s.ends_at is not null and s.ends_at <= now(),
    'ends_at', s.ends_at,
    'game',    s.game,
    'prizes', coalesce((
      select json_agg(json_build_object(
               'id', p.id, 'kind', p.kind, 'name_uz', p.name_uz, 'name_cyr', p.name_cyr, 'name_ru', p.name_ru,
               'is_win', p.is_win, 'stock', p.stock, 'left', case when l.id is null then 0 else l.left_count end)
             order by p.sort, p.created_at)
      from public.prizes p left join private.live_prizes l on l.id = p.id
      where p.is_active), '[]'::json))
  from public.settings s;
$$;

-- Shu brauzer avval qatnashgan bo'lsa, natijasi (bo'lmasa null)
create or replace function public.my_result(p_visitor uuid) returns json
language sql stable security definer set search_path = '' as $$
  select private.result_json(p, true) from public.participants p where p.visitor_id = p_visitor;
$$;

create or replace function public.track_visit(p_visitor uuid, p_lang text default 'uz') returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_visitor is null then return; end if;
  -- 30 daqiqa ichida sahifani yangilash yangi tashrif emas
  if exists (select 1 from public.visits v
              where v.visitor_id = p_visitor and v.created_at > now() - interval '30 minutes') then
    return;
  end if;
  if not private.allow_request('visit', 600) then return; end if;
  insert into public.visits (visitor_id, lang) values (p_visitor, left(p_lang, 3));
end $$;

create or replace function public.draw_prize(p_name text, p_phone text, p_lang text, p_visitor uuid) returns json
language plpgsql security definer set search_path = '' as $$
declare
  v_name  text := regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g');
  v_phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_lang  text := case when p_lang in ('uz','cyr','ru') then p_lang else 'uz' end;
  v_old   public.participants;
  v_key   text;
  v_prize public.prizes;
  v_code  text;
begin
  v_key := private.name_key(v_name);
  if char_length(v_name) not between 5 and 60 or coalesce(v_key, '') !~ '[[:alpha:]]{2,} [[:alpha:]]{2,}' then return json_build_object('error', 'bad_name'); end if;
  if char_length(v_phone) = 9 then v_phone := '998' || v_phone; end if;
  if v_phone !~ '^998[0-9]{9}$' then return json_build_object('error', 'bad_phone'); end if;
  if not private.allow_request('draw', 60) then return json_build_object('error', 'too_many'); end if;

  -- Bir vaqtda bitta tanlov: oxirgi sovg'a ikki kishiga ketmaydi
  perform pg_advisory_xact_lock(hashtext('draw_prize'));

  -- 1) shu brauzer: birinchi natijasi qaytariladi
  select * into v_old from public.participants p where p.visitor_id = p_visitor;
  if found then return private.result_json(v_old, true); end if;
  -- 2) shu raqam   3) shu ism-familiya
  select * into v_old from public.participants p where p.phone = v_phone;
  if found then
    return json_build_object('error', 'already');
  end if;
  if (select s.unique_name from public.settings s)
     and exists (select 1 from public.participants p where p.name_key = v_key) then
    return json_build_object('error', 'already_name');
  end if;

  if not exists (select 1 from public.settings s
                  where s.is_open and (s.ends_at is null or s.ends_at > now())) then
    return json_build_object('error', 'closed');
  end if;

  -- Vaznli tasodifiy tanlov
  select p.* into v_prize from public.prizes p join private.live_prizes l on l.id = p.id
   order by -ln(1.0 - random()) / l.chance
   limit 1;
  if not found then return json_build_object('error', 'no_prizes'); end if;

  loop
    v_code := upper(substr(translate(md5(gen_random_uuid()::text), '01', 'xy'), 1, 6));
    exit when not exists (select 1 from public.participants p where p.code = v_code);
  end loop;

  insert into public.participants (code, name, name_key, phone, prize_id, prize_name, is_win, lang, visitor_id)
  values (v_code, v_name, v_key, v_phone, v_prize.id, v_prize.name_uz, v_prize.is_win, v_lang, p_visitor)
  returning * into v_old;

  return private.result_json(v_old, false);
end $$;

-- ---------- Admin hisoboti ----------
create or replace function public.admin_stats(p_from timestamptz default null, p_to timestamptz default null) returns json
language plpgsql stable security definer set search_path = '' as $$
declare
  tz   constant text := 'Asia/Tashkent';
  v_to timestamptz := least(coalesce(p_to, now()), now());
  v_from timestamptz;
  unit text;
  step interval;
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  v_from := coalesce(p_from, least(
      (select min(created_at) from public.visits),
      (select min(created_at) from public.participants)), v_to);
  if v_from > v_to then v_from := v_to; end if;
  unit := case when v_to - v_from <= interval '25 hours' then 'hour'
               when v_to - v_from <= interval '62 days'  then 'day' else 'month' end;
  step := ('1 ' || unit)::interval;

  return (
    with v as (select visitor_id, date_trunc(unit, created_at at time zone tz) b
                 from public.visits where created_at >= v_from and created_at <= v_to),
         p as (select prize_name, is_win, date_trunc(unit, created_at at time zone tz) b
                 from public.participants where created_at >= v_from and created_at <= v_to),
         g as (select generate_series(date_trunc(unit, v_from at time zone tz),
                                      date_trunc(unit, v_to   at time zone tz), step) b)
    select json_build_object(
      'unit', unit,
      'visitors',     (select count(distinct visitor_id) from v),
      'visits',       (select count(*) from v),
      'participants', (select count(*) from p),
      'series', (select json_agg(json_build_object('t', to_char(g.b, 'YYYY-MM-DD"T"HH24:MI'),
                    'visitors', (select count(distinct v.visitor_id) from v where v.b = g.b),
                    'participants', (select count(*) from p where p.b = g.b)) order by g.b) from g),
      'prizes', coalesce((select json_agg(x order by x.n desc, x.name) from
                  (select prize_name as name, is_win, count(*) n from p group by 1, 2) x), '[]'::json)
    ));
end $$;

create or replace function public.admin_prize_counts() returns table (prize_id uuid, won bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  return query select p.prize_id, count(*) from public.participants p where p.prize_id is not null group by 1;
end $$;

-- ---------- Xavfsizlik (RLS) ----------
alter table public.admins       enable row level security;
alter table public.prizes       enable row level security;
alter table public.participants enable row level security;
alter table public.visits       enable row level security;
alter table public.settings     enable row level security;

drop policy if exists admin_all on public.prizes;
drop policy if exists admin_read on public.participants;
drop policy if exists admin_update on public.participants;
drop policy if exists admin_delete on public.participants;
drop policy if exists admin_read on public.settings;
drop policy if exists admin_update on public.settings;

create policy admin_all    on public.prizes       for all    to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy admin_read   on public.participants for select to authenticated using ((select public.is_admin()));
create policy admin_update on public.participants for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy admin_delete on public.participants for delete to authenticated using ((select public.is_admin()));
create policy admin_read   on public.settings     for select to authenticated using ((select public.is_admin()));
create policy admin_update on public.settings     for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

revoke all on public.admins, public.prizes, public.participants, public.visits, public.settings from anon, authenticated;
grant select, insert, update, delete on public.prizes to authenticated;
grant select, delete on public.participants to authenticated;
grant update (is_delivered) on public.participants to authenticated;
grant select on public.settings to authenticated;
grant update (is_open, ends_at, unique_name, game) on public.settings to authenticated;

revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.is_admin(), public.get_contest(), public.my_result(uuid), public.track_visit(uuid, text),
  public.draw_prize(text, text, text, uuid), public.admin_stats(timestamptz, timestamptz),
  public.admin_prize_counts() from public, anon, authenticated;
grant execute on function public.get_contest(), public.my_result(uuid), public.track_visit(uuid, text),
  public.draw_prize(text, text, text, uuid) to anon, authenticated;
grant execute on function public.is_admin(), public.admin_stats(timestamptz, timestamptz),
  public.admin_prize_counts() to authenticated;
