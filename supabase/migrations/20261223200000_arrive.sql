-- Ajoute « J'arrive » et sa réponse aux notifications (le reste de la fonction ne change pas).
create or replace function public.push_prevenir() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  r public.push_reglages;
  avant jsonb := case when tg_op = 'UPDATE' then old.data else '{}'::jsonb end;
  v_uid text := public.push_moi();   -- celui qui enregistre ; vide pendant la copie des anciennes données
  v_type text; v_nom text; v_emoji text; v_minutes int; v_texte text;
begin
  if v_uid is null then return null; end if;
  if new.col = 'reglages' and new.data ->> 'type' = 'photo'
     and new.data ->> 'image' is distinct from avant ->> 'image' then
    v_type := 'photo';
  -- « J'arrive » : une nouvelle annonce, ou la réponse de l'autre.
  elsif new.col = 'reglages' and new.data ->> 'type' = 'arrive' and new.data -> 'cree' is distinct from avant -> 'cree' then
    v_type := 'arrive'; v_texte := left(new.data ->> 'message', 80);
    v_minutes := case when new.data ->> 'minutes' ~ '^\d{1,3}$' then (new.data ->> 'minutes')::int else 0 end;
  elsif new.col = 'reglages' and new.data ->> 'type' = 'arrive' and new.data -> 'reponse' is not null
     and new.data -> 'reponse' is distinct from avant -> 'reponse' then
    v_type := 'reponse'; v_texte := left(new.data -> 'reponse' ->> 'texte', 80);
  elsif new.col = 'membres' and coalesce(new.data -> 'humeur' ->> 'emoji', '') <> ''
     and new.data -> 'humeur' is distinct from avant -> 'humeur' then
    v_type := 'humeur'; v_emoji := left(new.data -> 'humeur' ->> 'emoji', 16);
  -- Une idée secrète (ou sans indication) ne prévient jamais personne.
  elsif new.col = 'idees' and tg_op = 'INSERT' and new.data -> 'secret' = 'false'::jsonb then
    v_type := 'cadeau';
  end if;
  if v_type is null then return null; end if;

  select * into r from public.push_reglages where id = 1;
  if not coalesce(r.actif, false) then return null; end if;
  select left(data ->> 'nom', 30) into v_nom from public.documents where col = 'membres' and id = v_uid;
  perform net.http_post(url := r.adresse,
    body := jsonb_build_object('type', v_type, 'uid', v_uid, 'nom', v_nom, 'emoji', v_emoji, 'minutes', v_minutes, 'texte', v_texte),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-secret', r.secret));
  return null;
exception when others then
  raise warning 'notification non envoyée : %', sqlerrm;
  return null;
end $$;
revoke all on function public.push_prevenir() from public, anon, authenticated;
