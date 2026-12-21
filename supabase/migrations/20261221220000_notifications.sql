-- Notifications sur les téléphones. Le navigateur n'a accès à aucune de ces tables :
-- il passe seulement par les trois fonctions push_* ci-dessous.
create extension if not exists pg_net;

-- Un téléphone (ou navigateur) qui a accepté les notifications.
create table public.push_abonnements (
  endpoint text primary key,
  uid text not null,
  p256dh text not null,
  auth text not null,
  cree timestamptz not null default now()
);

-- Une seule ligne. actif = false : aucune notification ne part (utile pendant une copie de données).
create table public.push_reglages (
  id int primary key default 1 check (id = 1),
  actif boolean not null default false,
  adresse text not null,
  secret text not null default encode(extensions.gen_random_bytes(32), 'hex'),
  cle_publique text,
  cle_privee text
);

alter table public.push_abonnements enable row level security;
alter table public.push_reglages enable row level security;
revoke all on public.push_abonnements, public.push_reglages from public, anon, authenticated;
grant select, insert, update, delete on public.push_abonnements, public.push_reglages to service_role;

-- L'identité vient de app_metadata.uid, que seul l'administrateur peut écrire :
-- un inconnu qui se créerait un compte n'en a pas.
create function public.push_moi() returns text language sql stable set search_path = '' as $$
  select nullif(auth.jwt() -> 'app_metadata' ->> 'uid', '')
$$;

create function public.push_cle() returns text language sql stable security definer set search_path = '' as $$
  select cle_publique from public.push_reglages where public.push_moi() is not null
$$;

create function public.push_inscrire(p_endpoint text, p_p256dh text, p_auth text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid text := public.push_moi();
begin
  if v_uid is null then raise exception 'Accès refusé' using errcode = '42501'; end if;
  -- Seulement les vrais services de notifications (Chrome, iPhone, Firefox, Edge).
  if length(p_endpoint) > 1000 or length(p_p256dh) > 200 or length(p_auth) > 100 or p_endpoint !~
    '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com)/'
  then raise exception 'Adresse de notification inconnue' using errcode = '22023'; end if;
  insert into public.push_abonnements (endpoint, uid, p256dh, auth) values (p_endpoint, v_uid, p_p256dh, p_auth)
  on conflict (endpoint) do update set uid = excluded.uid, p256dh = excluded.p256dh, auth = excluded.auth;
end $$;

create function public.push_desinscrire(p_endpoint text) returns void
language sql security definer set search_path = '' as $$
  delete from public.push_abonnements where endpoint = p_endpoint and uid = public.push_moi()
$$;

revoke all on function public.push_moi(), public.push_cle(), public.push_inscrire(text, text, text), public.push_desinscrire(text) from public, anon;
grant execute on function public.push_moi(), public.push_cle(), public.push_inscrire(text, text, text), public.push_desinscrire(text) to authenticated;

-- Remplacer PROJET par l'identifiant du projet Supabase. Le secret et les clés se fabriquent tout seuls
-- (clés : au premier appel de la fonction notifier avec le secret).
-- insert into public.push_reglages (actif, adresse) values (true, 'https://PROJET.supabase.co/functions/v1/notifier');
