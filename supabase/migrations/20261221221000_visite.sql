-- La petite visite quotidienne (.github/workflows/visite.yml) appelle cette fonction pour que le projet gratuit ne se mette pas en pause.
create function public.visite() returns text language sql stable set search_path = '' as $$ select 'ok ' || now()::date $$;
revoke execute on function public.visite() from public;
grant execute on function public.visite() to anon, authenticated;
