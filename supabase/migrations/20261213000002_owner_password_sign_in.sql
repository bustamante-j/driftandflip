begin;

-- Keep the same owner restriction for catalog and Storage policies.
create or replace function driftflip_private.is_catalog_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select public.is_catalog_owner();
$$;

commit;
