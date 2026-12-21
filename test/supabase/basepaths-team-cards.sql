-- =====================================================================
-- Basepaths: team cards (Dec 20, 2026)
--
-- A coach uploads photos and the app turns them into the team's own card
-- set. The set itself (who is on which card, the framing) rides in the team
-- save like the schedule does. Only the pictures live here: the phone
-- shrinks each one to a small JPEG before sending it.
--
-- Only people on the team can load the pictures. Only a coach can add or
-- remove them. 80 pictures a team, 300 KB each.
--
-- HOW TO RUN: Supabase > SQL Editor > paste all of this > Run.
-- Run it AFTER basepaths-orgs.sql. Safe to run again.
-- =====================================================================

create table if not exists dg_tcard_img (
  org_id uuid not null references dg_orgs(id) on delete cascade,
  id text not null check (id ~ '^[a-z0-9]{6,24}$'),
  img text not null,
  by_id uuid,
  at timestamptz not null default now(),
  primary key (org_id, id)
);
alter table dg_tcard_img enable row level security;
revoke all on dg_tcard_img from public, anon, authenticated;

-- a coach saves one picture (a small JPEG as a data: URL)
create or replace function dz_tcard_put(p_tok text, p_id text, p_img text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a dg_accounts;
begin
  a := dg_coach(p_tok);
  if p_id !~ '^[a-z0-9]{6,24}$' then raise exception 'bad_id'; end if;
  if p_img is null or p_img !~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$' then raise exception 'bad_image'; end if;
  if length(p_img) > 420000 then raise exception 'image_too_big'; end if;
  if (select count(*) from dg_tcard_img where org_id = dg_org() and id <> p_id) >= 80 then raise exception 'too_many_images'; end if;
  insert into dg_tcard_img(org_id, id, img, by_id) values (dg_org(), p_id, p_img, a.id)
    on conflict (org_id, id) do update set img = excluded.img, by_id = excluded.by_id, at = now();
  return jsonb_build_object('ok', true);
end $$;

-- a coach removes one
create or replace function dz_tcard_del(p_tok text, p_id text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a dg_accounts;
begin
  a := dg_coach(p_tok);
  delete from dg_tcard_img where org_id = dg_org() and id = p_id;
  return jsonb_build_object('ok', true);
end $$;

-- anyone on the team loads pictures by id (up to 12 at a time)
create or replace function dz_tcard_get(p_tok text, p_ids text[]) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a dg_accounts;
begin
  a := dg_me(p_tok);
  if a.status <> 'active' then raise exception 'not_active'; end if;
  return jsonb_build_object('imgs', coalesce((select jsonb_object_agg(i.id, i.img)
    from (select id, img from dg_tcard_img where org_id = dg_org() and id = any(p_ids[1:12])) i), '{}'::jsonb));
end $$;

grant execute on function dz_tcard_put(text, text, text), dz_tcard_del(text, text), dz_tcard_get(text, text[]) to anon, authenticated;
