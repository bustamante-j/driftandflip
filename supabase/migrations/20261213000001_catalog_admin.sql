begin;

-- This check lets the sign-in page identify the owner before MFA enrollment.
create function public.is_catalog_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1
        from driftflip_private.catalog_owners
        where user_id = auth.uid()
    );
$$;

revoke all on function public.is_catalog_owner() from public, anon, authenticated;
grant execute on function public.is_catalog_owner() to authenticated;

alter table public.products add column revision bigint not null default 1;

create function driftflip_private.bump_product_revision()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    new.revision := old.revision + 1;
    return new;
end;
$$;

create trigger bump_product_revision
before update on public.products
for each row execute function driftflip_private.bump_product_revision();

commit;
