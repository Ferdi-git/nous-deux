-- Nouvelle rubrique « Endroits » : son nom dans la liste des collections, et chacun n'y change que SA note.
alter table public.documents drop constraint documents_col_check;
alter table public.documents add constraint documents_col_check
  check (col in ('membres','notes','envies','personnes','idees','restos','films','jeux','repas','plats','sorties','endroits','reglages','suggestions'));

create or replace function public.verifier_document() returns trigger language plpgsql set search_path = '' as $$
declare
  moi   text  := public.mon_uid();
  avant jsonb := case when tg_op = 'UPDATE' then old.data else '{}'::jsonb end;
begin
  new.version := nextval('public.documents_version');
  if moi is null then return new; end if;          -- le serveur (copie des données)
  new.maj := clock_timestamp();
  if tg_op = 'UPDATE' and (new.col <> old.col or new.id <> old.id) then
    raise exception 'identifiant fixe' using errcode = '42501';
  end if;
  if new.col in ('restos', 'films', 'plats', 'jeux', 'endroits')
     and coalesce(new.data -> 'ratings', '{}') - moi is distinct from coalesce(avant -> 'ratings', '{}') - moi then
    raise exception 'chacun sa note' using errcode = '42501';
  end if;
  if new.col = 'repas' and new.data - moi is distinct from avant - moi then
    raise exception 'chacun son vote' using errcode = '42501';
  end if;
  if new.col = 'idees' then
    if jsonb_typeof(new.data -> 'secret') is distinct from 'boolean' then
      raise exception 'secret manquant' using errcode = '42501';
    end if;
    if tg_op = 'UPDATE' and (new.data -> 'auteur' is distinct from old.data -> 'auteur'
        or (new.data -> 'secret' <> old.data -> 'secret' and old.data ->> 'auteur' is distinct from moi)) then
      raise exception 'idée d''un autre' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
