begin;

create schema driftflip_private;
revoke all on schema driftflip_private from public, anon, authenticated;
grant usage on schema driftflip_private to authenticated;

create table driftflip_private.catalog_owners (
    user_id uuid primary key references auth.users (id) on delete cascade
);
revoke all on table driftflip_private.catalog_owners from public, anon, authenticated;

-- The foreign key aborts setup if the owner was not created in this project.
insert into driftflip_private.catalog_owners (user_id)
values ('49024cda-ff2f-4606-82f5-9c442e0ef6d8');

create function driftflip_private.is_catalog_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select (auth.jwt() ->> 'aal') is not distinct from 'aal2'
        and exists (
            select 1
            from driftflip_private.catalog_owners as owner
            where owner.user_id = auth.uid()
        );
$$;

revoke all on function driftflip_private.is_catalog_owner() from public, anon, authenticated;
grant execute on function driftflip_private.is_catalog_owner() to authenticated;

create table public.products (
    id uuid primary key default gen_random_uuid(),
    name text not null check (btrim(name) <> ''),
    brand text not null check (btrim(brand) <> ''),
    category text not null check (category in ('shirts', 'shorts', 'hats')),
    price numeric(10, 2) check (price > 0 and price <> 'NaN'::numeric),
    size text,
    condition text check (condition in ('DS', '10/10', '9/10', '8/10', '7/10', '6/10')),
    chest_cm numeric(5, 2) check (chest_cm > 0 and chest_cm <= 200),
    length_cm numeric(5, 2) check (length_cm > 0 and length_cm <= 200),
    waist_cm numeric(5, 2) check (waist_cm > 0 and waist_cm <= 200),
    inseam_cm numeric(5, 2) check (inseam_cm > 0 and inseam_cm <= 200),
    description text,
    status text not null default 'available' check (status in ('available', 'reserved', 'sold')),
    photo_paths text[] not null default '{}' check (array_position(photo_paths, null) is null),
    created_at timestamptz not null default now(),
    published_at timestamptz,
    constraint products_published_photo_required
        check (published_at is null or cardinality(photo_paths) > 0),
    -- Older archive entries can be published even if their sale details are unavailable.
    constraint products_published_listing_details_required
        check (
            published_at is null or status = 'sold'
            or (price is not null and nullif(btrim(size), '') is not null and condition is not null)
        )
);

create index products_published_photos_idx on public.products
using gin (photo_paths)
where published_at is not null;

alter table public.products enable row level security;
revoke all on table public.products from public, anon, authenticated;
grant select on table public.products to anon, authenticated;
grant insert, update, delete on table public.products to authenticated;

create policy "Read published products"
on public.products for select to anon, authenticated
using (published_at is not null);

create policy "Manage products as catalog owner"
on public.products for all to authenticated
using ((select driftflip_private.is_catalog_owner()))
with check ((select driftflip_private.is_catalog_owner()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
    'product-photos',
    'product-photos',
    false,
    5 * 1024 * 1024,
    array['image/jpeg', 'image/png', 'image/webp']
);

create policy "Read photos attached to published products"
on storage.objects for select to anon, authenticated
using (
    bucket_id = 'product-photos'
    and exists (
        select 1
        from public.products as product
        where product.published_at is not null
            and product.photo_paths @> array[storage.objects.name]
    )
);

create policy "Manage photos as catalog owner"
on storage.objects for all to authenticated
using (
    bucket_id = 'product-photos'
    and (select driftflip_private.is_catalog_owner())
)
with check (
    bucket_id = 'product-photos'
    and (select driftflip_private.is_catalog_owner())
);

commit;
