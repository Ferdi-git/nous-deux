-- Toutes les données de l'app, dans une seule table : une ligne = une fiche.
-- col = la rubrique ("films", "notes"…), id = l'identifiant de la fiche, data = son contenu.
-- uid = l'identifiant d'origine de chacun, gardé dans app_metadata.uid du compte (seul le serveur peut l'écrire).

create table public.documents (
  col     text not null check (col in ('membres','notes','envies','personnes','idees','restos','films','jeux','repas','plats','sorties','reglages','suggestions')),
  id      text not null check (id <> ''),
  data    jsonb not null default '{}' check (jsonb_typeof(data) = 'object'),
  version bigint not null default 0,              -- change à chaque écriture : l'app sait ce qu'elle doit retélécharger
  maj     timestamptz not null default now(),
  primary key (col, id)
);

-- Comptes déjà déménagés depuis Firebase. Invisible depuis l'app.
create table public.comptes (
  uid      text primary key,
  user_id  uuid not null references auth.users on delete cascade,
  mdp      boolean not null default false,        -- le mot de passe a été repris
  importe  timestamptz                            -- moment où ses données ont été copiées
);

create sequence public.documents_version;

create function public.mon_uid() returns text language sql stable set search_path = '' as
$$ select nullif(auth.jwt() -> 'app_metadata' ->> 'uid', '') $$;

-- Une idée cadeau secrète n'existe que pour celui qui l'a écrite.
create function public.visible(col text, data jsonb) returns boolean language sql stable set search_path = '' as
$$ select public.mon_uid() is not null
     and (col <> 'idees' or data -> 'secret' = 'false'::jsonb or data ->> 'auteur' = public.mon_uid()) $$;

alter table public.documents enable row level security;
alter table public.comptes enable row level security;

create policy lire on public.documents for select to authenticated using ((select public.mon_uid()) is not null and public.visible(col, data));
create policy creer on public.documents for insert to authenticated with check (
  (select public.mon_uid()) is not null
  and (col <> 'membres' or id = (select public.mon_uid()))
  and (col <> 'idees' or data ->> 'auteur' = (select public.mon_uid())));
create policy modifier on public.documents for update to authenticated
  using (public.visible(col, data) and (col <> 'membres' or id = (select public.mon_uid())))
  with check (public.visible(col, data) and (col <> 'membres' or id = (select public.mon_uid())));
create policy supprimer on public.documents for delete to authenticated
  using (public.visible(col, data) and col <> 'repas' and (col <> 'membres' or id = (select public.mon_uid())));

-- Ce qui dépend de l'ancien contenu : chacun ne touche qu'à SA note, et l'auteur d'une idée ne change pas.
create function public.verifier_document() returns trigger language plpgsql set search_path = '' as $$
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
  if new.col in ('restos', 'films', 'plats', 'jeux')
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
create trigger verifier before insert or update on public.documents for each row execute function public.verifier_document();

-- Change UN champ, même au fond d'un objet ({"ratings": {"moi": 4}}), sans toucher aux autres. v null (SQL) = effacer.
create function public.poser(d jsonb, chemin text[], v jsonb) returns jsonb language plpgsql immutable set search_path = '' as $$
declare k text := chemin[1]; sous jsonb;
begin
  if cardinality(chemin) = 1 then
    return case when v is null then d - k else jsonb_set(d, array[k], v) end;
  end if;
  sous := d -> k;
  if sous is null or jsonb_typeof(sous) <> 'object' then
    if v is null then return d; end if;
    sous := '{}';
  end if;
  return jsonb_set(d, array[k], public.poser(sous, chemin[2:], v));
end $$;

-- La seule porte d'écriture de l'app. mode : 'remplacer', 'modifier' (la fiche doit exister), 'fusionner', 'supprimer'.
-- champs : la fiche entière pour 'remplacer', sinon une liste de { c: [chemin], v: valeur } (sans v = effacer).
-- Refaire deux fois la même écriture donne le même résultat : l'app peut réessayer sans risque.
create function public.ecrire(p_col text, p_id text, p_mode text, p_champs jsonb default null)
returns table (version bigint, data jsonb) language plpgsql set search_path = '' as $$
#variable_conflict use_column
declare d jsonb; o jsonb;
begin
  if p_mode = 'supprimer' then
    delete from public.documents t where t.col = p_col and t.id = p_id;
    return;
  end if;
  if p_mode = 'remplacer' then
    return query insert into public.documents as t (col, id, data) values (p_col, p_id, p_champs)
      on conflict (col, id) do update set data = excluded.data returning t.version, t.data;
    return;
  end if;
  if p_mode not in ('modifier', 'fusionner') then raise exception 'mode inconnu' using errcode = '22023'; end if;
  if p_mode = 'fusionner' then
    insert into public.documents (col, id, data) values (p_col, p_id, '{}') on conflict (col, id) do nothing;
  end if;
  select t.data into d from public.documents t where t.col = p_col and t.id = p_id for update;
  if not found then raise exception 'fiche introuvable' using errcode = 'P0002'; end if;
  for o in select e.value from jsonb_array_elements(p_champs) with ordinality e(value, n) order by e.n loop
    d := public.poser(d, array(select jsonb_array_elements_text(o -> 'c')), o -> 'v');
  end loop;
  return query update public.documents t set data = d where t.col = p_col and t.id = p_id returning t.version, t.data;
end $$;

-- Copie depuis Firebase (appelée par la fonction « demenagement » seulement). docs : [{ col, id, data, maj }].
-- Une fiche changée ici APRÈS sa dernière modification dans Firebase n'est pas écrasée.
create function public.importer(docs jsonb) returns integer language plpgsql set search_path = '' as $$
declare n integer;
begin
  insert into public.documents as t (col, id, data, maj)
    select x.col, x.id, x.data, x.maj from jsonb_to_recordset(docs) x(col text, id text, data jsonb, maj timestamptz)
    on conflict (col, id) do update set data = excluded.data, maj = excluded.maj where t.maj < excluded.maj;
  get diagnostics n = row_count;
  return n;
end $$;

revoke all on public.documents, public.comptes from anon, authenticated;
grant select, insert, update, delete on public.documents to authenticated;
grant usage on sequence public.documents_version to authenticated;
grant all on public.documents, public.comptes to service_role;
grant usage on sequence public.documents_version to service_role;
revoke execute on function public.mon_uid(), public.visible(text, jsonb), public.verifier_document(), public.poser(jsonb, text[], jsonb),
  public.ecrire(text, text, text, jsonb), public.importer(jsonb) from public, anon, authenticated;
grant execute on function public.mon_uid(), public.visible(text, jsonb), public.poser(jsonb, text[], jsonb), public.ecrire(text, text, text, jsonb) to authenticated;
grant execute on function public.importer(jsonb), public.mon_uid(), public.verifier_document() to service_role;

-- Prévient l'autre téléphone tout de suite (avec les mêmes droits de lecture).
alter publication supabase_realtime add table public.documents;
