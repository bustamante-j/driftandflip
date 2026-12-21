export const SUPABASE_URL = 'https://wgaedzjusivntyzsrfpf.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_2L078xJC5-cQoyAXsM_dmA_lX2tVDEi';
export const PHOTO_BUCKET = 'product-photos';
export const PRODUCT_FIELDS = [
  'id', 'name', 'brand', 'category', 'price', 'size', 'condition', 'description',
  'chest_cm', 'length_cm', 'waist_cm', 'inseam_cm', 'status', 'photo_paths',
  'created_at', 'published_at', 'style_id', 'size_position',
].join(',');
export const PHOTO_URL_SECONDS = 60 * 60;

const PAGE_SIZE = 100;
const ORDER_FIELDS = 'id,name,brand,size,condition,price,status';

async function request(path, options) {
  const response = await fetch(SUPABASE_URL + path, {
    ...options,
    cache: 'no-store',
    headers: { apikey: SUPABASE_KEY, ...options?.headers },
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error(`Catalog request failed (HTTP ${response.status})`);
  return response.json();
}

async function getPhotoUrls(paths) {
  const urls = new Map();
  for (let i = 0; i < paths.length; i += PAGE_SIZE) {
    const signed = await request(`/storage/v1/object/sign/${PHOTO_BUCKET}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paths: paths.slice(i, i + PAGE_SIZE), expiresIn: PHOTO_URL_SECONDS }),
    });
    for (const photo of signed) {
      if (photo.signedURL) {
        const url = new URL('/storage/v1' + photo.signedURL, SUPABASE_URL);
        urls.set(photo.path, url.href);
      }
    }
  }
  return urls;
}

export async function loadPublishedProducts() {
  const products = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const query = new URLSearchParams({
      select: PRODUCT_FIELDS,
      published_at: 'not.is.null',
      order: 'published_at.desc,id.asc',
      limit: PAGE_SIZE,
      offset,
    });
    const page = await request(`/rest/v1/products?${query}`);
    products.push(...page);
    if (page.length < PAGE_SIZE) break;
  }
  const paths = [...new Set(products.flatMap(product => product.photo_paths))];
  const urls = await getPhotoUrls(paths);
  return products.map(product => ({
    id: product.id,
    style_id: product.style_id,
    size_position: product.size_position,
    name: product.name,
    brand: product.brand,
    cat: product.category,
    price: product.price,
    size: product.size,
    cond: product.condition,
    desc: product.description,
    status: product.status,
    created: product.published_at,
    m: {
      chest: product.chest_cm, length: product.length_cm,
      waist: product.waist_cm, inseam: product.inseam_cm,
    },
    imgs: product.photo_paths.flatMap(path => urls.has(path) ? [{ url: urls.get(path) }] : []),
  }));
}

export async function loadOrderProducts(ids) {
  const rows = [];
  for (let offset = 0; offset < ids.length; offset += 50) {
    const batch = ids.slice(offset, offset + 50);
    const query = new URLSearchParams({
      select: ORDER_FIELDS,
      published_at: 'not.is.null',
      id: `in.(${batch.join(',')})`,
    });
    rows.push(...await request(`/rest/v1/products?${query}`));
  }
  return rows;
}
