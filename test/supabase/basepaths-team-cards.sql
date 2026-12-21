-- =====================================================================
-- Basepaths: team cards (Dec 20, 2026)
--
-- Anyone on a team (coach, parent, player) uploads a photo of themselves
-- (a parent can also do it for their own player). The phone cuts the person
-- out of the photo and the app turns that into a set of cards. This table
-- holds each cut-out picture and who it is.
--
--  * A player can add cards for their own player only.
--  * A parent can add cards for themselves and for players linked to them.
--  * A coach can add or remove anyone's.
--  * Only people on the team can load the pictures.
--  * 120 pictures a team, 4 per person, 700 KB each.
--
-- HOW TO RUN: Supabase > SQL Editor > paste all of this > Run.
-- Run it AFTER basepaths-orgs.sql. Safe to run again.
-- =====================================================================

create table if not exists dg_tcard (
  org_id uuid not null references dg_orgs(id) on delete cascade,
  id text not null check (id ~ '^[a-z0-9]{6,24}$'),
  who text not null,                       -- 'p:<player id>' or 'u:<account id>' (a coach or parent)
  meta jsonb not null default '{}'::jsonb, -- name, number, position and where the cut-out sits on the card
  img text not null,
  by_id uuid not null,
  at timestamptz not null default now(),
  primary key (org_id, id)
);
create index if not exists dg_tcard_who_ix on dg_tcard(org_id, who);
alter table dg_tcard enable row level security;
revoke all on dg_tcard from public, anon, authenticated;

-- may this account add or change cards for this person?
create or replace function dg_tcard_can(a dg_accounts, p_who text) returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  if a.status <> 'active' then return false; end if;
  if a.role = 'coach' then return p_who ~ '^(p|u):[0-9a-f-]{36}$'; end if;
  if p_who = 'u:' || a.id::text then return a.role in ('parent', 'coach'); end if;
  if a.role = 'player' then return exists (select 1 from dg_players pl where pl.claimed_by = a.id and p_who = 'p:' || pl.id::text); end if;
  if a.role = 'parent' then return exists (select 1 from dg_links l where l.parent_id = a.id and l.status = 'active' and p_who = 'p:' || l.player_id::text); end if;
  return false;
end $$;
revoke execute on function dg_tcard_can(dg_accounts, text) from public, anon, authenticated;

-- add a picture (p_img set) or change its details (p_img null)
create or replace function dz_tcard_put(p_tok text, p_id text, p_who text, p_meta jsonb, p_img text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a dg_accounts; old dg_tcard; m jsonb := coalesce(p_meta, '{}'::jsonb);
begin
  a := dg_me(p_tok);
  if p_id !~ '^[a-z0-9]{6,24}$' then raise exception 'bad_id'; end if;
  if length(m::text) > 600 then raise exception 'bad_meta'; end if;
  select * into old from dg_tcard where org_id = dg_org() and id = p_id;
  if old.id is not null then
    if not (dg_tcard_can(a, old.who) and dg_tcard_can(a, p_who)) then raise exception 'not_yours'; end if;
    update dg_tcard set who = p_who, meta = m, img = coalesce(p_img, img), at = now() where org_id = dg_org() and id = p_id;
    return jsonb_build_object('ok', true);
  end if;
  if not dg_tcard_can(a, p_who) then raise exception 'not_yours'; end if;
  if p_img is null or p_img !~ '^data:image/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$' then raise exception 'bad_image'; end if;
  if length(p_img) > 950000 then raise exception 'image_too_big'; end if;
  if (select count(*) from dg_tcard where org_id = dg_org() and who = p_who) >= 4 then raise exception 'too_many_for_one'; end if;
  if (select count(*) from dg_tcard where org_id = dg_org()) >= 120 then raise exception 'too_many_images'; end if;
  insert into dg_tcard(org_id, id, who, meta, img, by_id) values (dg_org(), p_id, p_who, m, p_img, a.id);
  return jsonb_build_object('ok', true);
end $$;

create or replace function dz_tcard_del(p_tok text, p_id text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a dg_accounts; old dg_tcard;
begin
  a := dg_me(p_tok);
  select * into old from dg_tcard where org_id = dg_org() and id = p_id;
  if old.id is null then return jsonb_build_object('ok', true); end if;
  if not (old.by_id = a.id or dg_tcard_can(a, old.who)) then raise exception 'not_yours'; end if;
  delete from dg_tcard where org_id = dg_org() and id = p_id;
  return jsonb_build_object('ok', true);
end $$;

-- everyone on the team: the list (no pictures), and pictures by id (12 at a time)
create or replace function dz_tcard_list(p_tok text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a dg_accounts;
begin
  a := dg_me(p_tok);
  if a.status <> 'active' then raise exception 'not_active'; end if;
  return jsonb_build_object('me', a.id, 'ph', coalesce((select jsonb_agg(t.meta || jsonb_build_object('id', t.id, 'who', t.who, 'by', t.by_id) order by t.at)
    from dg_tcard t where t.org_id = dg_org()), '[]'::jsonb));
end $$;

create or replace function dz_tcard_get(p_tok text, p_ids text[]) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a dg_accounts;
begin
  a := dg_me(p_tok);
  if a.status <> 'active' then raise exception 'not_active'; end if;
  return jsonb_build_object('imgs', coalesce((select jsonb_object_agg(i.id, i.img)
    from (select id, img from dg_tcard where org_id = dg_org() and id = any(p_ids[1:12])) i), '{}'::jsonb));
end $$;

grant execute on function dz_tcard_put(text, text, text, jsonb, text), dz_tcard_del(text, text), dz_tcard_list(text), dz_tcard_get(text, text[]) to anon, authenticated;
