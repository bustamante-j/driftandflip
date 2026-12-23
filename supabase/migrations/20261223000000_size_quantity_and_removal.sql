begin;

-- How many pieces of a size are on hand. Existing sizes count as one piece.
alter table public.products
    add column quantity integer not null default 1 check (quantity between 1 and 999);

-- Same save as before, plus:
--   * each size carries its quantity;
--   * p_removed lists saved sizes the owner removed in the editor ({id, revision});
--     they are deleted in the same transaction, and only if nobody changed them meanwhile.
drop function public.save_product_sizes(uuid, jsonb, jsonb, boolean);

create function public.save_product_sizes(
    p_style_id uuid,
    p_details jsonb,
    p_sizes jsonb,
    p_publish boolean,
    p_removed jsonb default '[]'::jsonb
)
returns setof public.products
language plpgsql
security invoker
set search_path = ''
as $$
declare
    details record;
    variant record;
    gone record;
    saved public.products;
    position integer := 0;
    valid_existing integer := 0;
    removed_count integer := 0;
    existing_count integer;
begin
    if not public.is_catalog_owner() then
        raise exception 'Only the store owner can edit products.' using errcode = '42501';
    end if;
    if p_style_id is null or p_publish is null or jsonb_typeof(p_sizes) is distinct from 'array'
        or jsonb_array_length(p_sizes) = 0 then
        raise exception 'Add at least one size.' using errcode = '22023';
    end if;
    if jsonb_typeof(coalesce(p_removed, '[]'::jsonb)) is distinct from 'array' then
        raise exception 'Removed sizes must be a list.' using errcode = '22023';
    end if;
    if exists (
        select 1 from jsonb_to_recordset(p_sizes) as s(id uuid)
        group by s.id having s.id is null or count(*) > 1
    ) then
        raise exception 'Each size needs a separate ID.' using errcode = '22023';
    end if;
    if exists (
        select 1 from jsonb_to_recordset(p_sizes) as s(id uuid)
        join jsonb_to_recordset(coalesce(p_removed, '[]'::jsonb)) as r(id uuid) using (id)
    ) then
        raise exception 'A size can''t be kept and removed at once.' using errcode = '22023';
    end if;
    if jsonb_array_length(p_sizes) > 1 and exists (
        select 1 from jsonb_to_recordset(p_sizes) as s(size text)
        where nullif(btrim(s.size), '') is null
    ) then
        raise exception 'Enter a label for each size.' using errcode = '22023';
    end if;

    perform pg_advisory_xact_lock(hashtextextended(p_style_id::text, 0));
    perform 1 from public.products where coalesce(style_id, id) = p_style_id for update;
    select count(*) into existing_count from public.products where coalesce(style_id, id) = p_style_id;
    select * into details from jsonb_to_record(p_details)
        as d(name text, brand text, category text, description text, photo_paths text[]);
    set constraints public.products_style_size_unique deferred;

    for gone in
        select * from jsonb_to_recordset(coalesce(p_removed, '[]'::jsonb)) as r(id uuid, revision bigint)
    loop
        delete from public.products as p
        where p.id = gone.id and p.revision = gone.revision and coalesce(p.style_id, p.id) = p_style_id;
        if not found then
            raise exception 'This product changed in another window.' using errcode = '40001';
        end if;
        removed_count := removed_count + 1;
    end loop;

    for variant in
        select * from jsonb_to_recordset(p_sizes) as s(
            id uuid, revision bigint, size text, status text, price numeric, condition text, quantity integer
        )
    loop
        if variant.revision is null then
            insert into public.products (
                id, style_id, size_position, name, brand, category, description, photo_paths,
                size, status, price, condition, quantity, published_at
            ) values (
                variant.id, p_style_id, position, details.name, details.brand, details.category,
                details.description, details.photo_paths, nullif(btrim(variant.size), ''), variant.status,
                variant.price, variant.condition, coalesce(variant.quantity, 1),
                case when p_publish then now() end
            ) returning * into saved;
        else
            update public.products as p set
                style_id = p_style_id, size_position = position, name = details.name,
                brand = details.brand, category = details.category, description = details.description,
                photo_paths = details.photo_paths, size = nullif(btrim(variant.size), ''), status = variant.status,
                price = variant.price, condition = variant.condition, quantity = coalesce(variant.quantity, 1),
                published_at = case when p_publish then coalesce(p.published_at, now()) end
            where p.id = variant.id and p.revision = variant.revision and coalesce(p.style_id, p.id) = p_style_id
            returning p.* into saved;
            if not found then
                raise exception 'This product changed in another window.' using errcode = '40001';
            end if;
            valid_existing := valid_existing + 1;
        end if;
        position := position + 1;
        return next saved;
    end loop;

    if valid_existing + removed_count <> existing_count then
        raise exception 'This product changed in another window.' using errcode = '40001';
    end if;
    set constraints public.products_style_size_unique immediate;
end;
$$;

revoke all on function public.save_product_sizes(uuid, jsonb, jsonb, boolean, jsonb) from public, anon, authenticated;
grant execute on function public.save_product_sizes(uuid, jsonb, jsonb, boolean, jsonb) to authenticated;

commit;
