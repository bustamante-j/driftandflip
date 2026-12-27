import { PHOTO_BUCKET, PHOTO_URL_SECONDS, PRODUCT_FIELDS, SUPABASE_KEY, SUPABASE_URL } from '../catalog.js';
import { initOwnerAuth } from './auth.js';

const $ = selector => document.querySelector(selector);
const form = $('#product-form');
const fields = form.elements;
const list = $('#product-list');
const photoList = $('#photo-list');
const sizeList = $('#size-list');
const listPanel = $('#products-panel');
const editorPanel = $('#editor-panel');
const statuses = { available: 'Available', reserved: 'Reserved', sold: 'Sold' };
const fieldsToRead = PRODUCT_FIELDS + ',revision,condition';
const photoTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const currency = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });
const pageSize = 100;
let client, bucket;
let authenticated = false;
let editor = null;

function message(selector, text, error = false) {
  const element = $(selector);
  element.textContent = text;
  element.dataset.error = String(error);
}

function assignBusy(panel, busy) {
  panel.setAttribute('aria-busy', String(busy));
  $('#sign-out').disabled = busy;
  if (panel === listPanel) {
    for (const control of panel.querySelectorAll('button, select')) control.disabled = busy;
  } else {
    $('#editor-fields').disabled = busy;
    for (const button of panel.querySelectorAll('.editor-actions button, #back-to-products')) button.disabled = busy;
  }
}

/* ---- product list: one row per piece (all its sizes), with search, filters and sorting ---- */
const categories = { shirts: 'Shirts', shorts: 'Shorts', hats: 'Hats', earrings: 'Earrings' };
const badges = { available: 'For sale', reserved: 'Reserved', sold: 'Sold · in the Archive', draft: 'Draft · not on the website' };
const view = { status: 'all', category: 'all', sort: 'new', search: '' };
let pieces = [];

// One state per piece: a draft is never on the website; otherwise the best size wins.
function pieceState(sizes) {
  if (!sizes.some(size => size.published_at)) return 'draft';
  if (sizes.some(size => size.status === 'available')) return 'available';
  if (sizes.some(size => size.status === 'reserved')) return 'reserved';
  return 'sold';
}

function renderList(products) {
  const groups = new Map();
  for (const product of products) {
    const key = product.style_id || product.id;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(product);
  }
  pieces = [...groups.values()].map(sizes => {
    sizes.sort((a, b) => a.size_position - b.size_position);
    const prices = sizes.map(size => size.price).filter(price => price != null).map(Number);
    return {
      sizes, state: pieceState(sizes),
      text: `${sizes[0].name} ${sizes[0].brand}`.toLowerCase(),
      created: Math.min(...sizes.map(size => Date.parse(size.created_at) || 0)),
      price: prices.length ? Math.min(...prices) : null,
    };
  });
  $('#list-tools').hidden = !pieces.length;
  applyView();
}

function applyView() {
  const counts = { all: 0, available: 0, reserved: 0, draft: 0, sold: 0 };
  const words = view.search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matching = pieces.filter(piece =>
    (view.category === 'all' || piece.sizes[0].category === view.category)
    && words.every(word => piece.text.includes(word)));
  for (const piece of matching) { counts.all++; counts[piece.state]++; }
  for (const tab of document.querySelectorAll('#status-tabs button')) {
    tab.querySelector('b').textContent = counts[tab.dataset.status];
    tab.setAttribute('aria-pressed', String(tab.dataset.status === view.status));
  }
  const shown = matching.filter(piece => view.status === 'all' || piece.state === view.status);
  const order = { available: 0, reserved: 1, draft: 2, sold: 3 };
  const noPrice = view.sort === 'price-high' ? -Infinity : Infinity;
  const compare = {
    new: (a, b) => b.created - a.created,
    old: (a, b) => a.created - b.created,
    name: (a, b) => a.sizes[0].name.localeCompare(b.sizes[0].name),
    'price-low': (a, b) => (a.price ?? noPrice) - (b.price ?? noPrice),
    'price-high': (a, b) => (b.price ?? noPrice) - (a.price ?? noPrice),
  }[view.sort];
  // In "All", pieces for sale come first and sold ones last; the chosen sort applies within each.
  shown.sort((a, b) => (view.status === 'all' ? order[a.state] - order[b.state] : 0) || compare(a, b));
  list.replaceChildren(...shown.map(piece => productRow(piece)));
  const filtered = shown.length !== pieces.length;
  $('#list-count').textContent = pieces.length
    ? (filtered ? `Showing ${shown.length} of ${pieces.length} products` : `${pieces.length} product${pieces.length === 1 ? '' : 's'}`)
    : '';
  $('#list-empty').hidden = !(pieces.length && !shown.length);
  loadCovers([...list.children].filter(row => row.dataset.cover));
}

const stockLabel = size => size.quantity > 1 ? `${size.size} ×${size.quantity}` : size.size;

function productRow({ sizes, state }) {
  const product = sizes[0];
  const row = $('#product-row').content.firstElementChild.cloneNode(true);
  row.querySelector('strong').textContent = product.name;
  const badge = row.querySelector('.badge');
  badge.textContent = badges[state];
  badge.dataset.state = state;
  const sizeText = sizes.length > 1
    ? `Sizes ${sizes.map(size => size.status === 'available' ? stockLabel(size) : `${size.size} (${statuses[size.status].toLowerCase()})`).join(', ')}`
    : (product.size ? `Size ${product.status === 'sold' ? product.size : stockLabel(product)}` : '');
  row.querySelector('.product-meta').textContent = [product.brand, categories[product.category], sizeText].filter(Boolean).join(' · ');
  const prices = [...new Set(sizes.map(size => size.price).filter(price => price != null).map(Number))].sort((a, b) => a - b);
  row.querySelector('.product-price').textContent = !prices.length ? ''
    : prices.length === 1 ? currency.format(prices[0]) : `${currency.format(prices[0])} – ${currency.format(prices.at(-1))}`;
  const published = state !== 'draft';
  const sold = state === 'sold';
  row.classList.toggle('is-sold', sold);
  row.classList.toggle('is-draft', !published);
  const mark = row.querySelector('[data-action="sold"]');
  mark.hidden = !published;
  mark.textContent = sold ? 'Put back on sale' : 'Mark as sold';
  mark.setAttribute('aria-label', `${mark.textContent}: ${product.name}`);
  mark.addEventListener('click', () => {
    if (!sold) markSold(sizes);
    else if (sizes.length === 1) changeStatus(product, 'available');
    else openEditor(sizes);   // choose which sizes are back
  });
  const status = row.querySelector('select');
  status.value = product.status;
  status.hidden = sizes.length > 1 || !published;
  status.setAttribute('aria-label', `Status for ${product.name}`);
  status.addEventListener('change', () => changeStatus(product, status.value));
  const edit = row.querySelector('[data-action="edit"]');
  edit.setAttribute('aria-label', `Edit ${product.name}`);
  edit.addEventListener('click', () => openEditor(sizes));
  // Tapping the photo or the name opens the product too.
  for (const part of row.querySelectorAll('.product-thumb, .product-text')) part.addEventListener('click', () => edit.click());
  const remove = row.querySelector('[data-action="delete"]');
  remove.setAttribute('aria-label', `Delete ${product.name}`);
  remove.addEventListener('click', () => deleteProduct(sizes));
  row.dataset.cover = product.photo_paths[0] || '';
  return row;
}

// Covers arrive after the list, so slow photos never hold it up.
// Signed links are kept for a while, so changing filters doesn't fetch them again.
const coverUrls = new Map();
const coverLife = (PHOTO_URL_SECONDS - 300) * 1000;
function showCover(row, url) {
  const img = row.querySelector('.product-thumb img');
  img.addEventListener('error', () => { img.hidden = true; });
  img.src = url;
  img.hidden = false;
}
async function loadCovers(rows) {
  const now = Date.now();
  const missing = [];
  for (const row of rows) {
    const cached = coverUrls.get(row.dataset.cover);
    if (cached && cached.until > now) showCover(row, cached.url);
    else missing.push(row);
  }
  for (let i = 0; i < missing.length; i += pageSize) {
    const batch = missing.slice(i, i + pageSize);
    try {
      const { data, error } = await bucket.createSignedUrls([...new Set(batch.map(row => row.dataset.cover))], PHOTO_URL_SECONDS);
      if (error) throw error;
      for (const photo of data) if (photo.signedUrl) coverUrls.set(photo.path, { url: photo.signedUrl, until: now + coverLife });
      for (const row of batch) {
        const cached = coverUrls.get(row.dataset.cover);
        if (cached && row.isConnected) showCover(row, cached.url);
      }
    } catch { /* The placeholder stays in place. */ }
  }
}

// Filters stay as they are while the owner edits a product and comes back.
let searchTimer;
$('#list-search').addEventListener('input', event => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => { view.search = event.target.value; applyView(); }, 150);
});
$('#status-tabs').addEventListener('click', event => {
  const tab = event.target.closest('button[data-status]');
  if (!tab) return;
  view.status = tab.dataset.status;
  applyView();
});
$('#list-category').addEventListener('change', event => { view.category = event.target.value; applyView(); });
$('#list-sort').addEventListener('change', event => { view.sort = event.target.value; applyView(); });
$('#clear-filters').addEventListener('click', () => {
  Object.assign(view, { status: 'all', category: 'all', search: '' });
  $('#list-search').value = '';
  $('#list-category').value = 'all';
  applyView();
});

async function showProducts(notice = '', noticeIsError = false, focus = false) {
  if (!authenticated) return;
  editorPanel.hidden = true;
  listPanel.hidden = false;
  if (focus) $('#products-title').focus();
  assignBusy(listPanel, true);
  list.replaceChildren();
  $('#list-empty').hidden = true;
  $('#list-retry').hidden = true;
  message('#list-message', 'Loading products…');
  try {
    const products = [];
    for (let offset = 0; ; offset += pageSize) {
      const { data, error } = await client.from('products').select(fieldsToRead)
        .order('created_at', { ascending: false }).order('id').range(offset, offset + pageSize - 1);
      if (error) throw error;
      products.push(...data);
      if (data.length < pageSize) break;
    }
    if (!authenticated) return;
    renderList(products);
    message('#list-message', notice || (products.length ? '' : 'No products yet. Add your first piece.'), noticeIsError);
  } catch {
    if (!authenticated) return;
    $('#list-tools').hidden = true;
    $('#list-retry').hidden = false;
    message('#list-message', [notice, 'Couldn’t load products. Reload to try again.'].filter(Boolean).join(' '), true);
  } finally {
    assignBusy(listPanel, false);
  }
}

function releaseEditor() {
  if (!editor) return;
  for (const photo of editor.photos) {
    if (photo.file) URL.revokeObjectURL(photo.url);
  }
  editor = null;
  photoList.replaceChildren();
  sizeList.replaceChildren();
  form.reset();
}

function labelSizes() {
  [...sizeList.children].forEach((row, i) => {
    const input = row.elements.namedItem('size');
    row.querySelector('legend').textContent = input.value.trim() || `Size ${i + 1}`;
    const remove = row.querySelector('.remove-size');
    remove.hidden = sizeList.children.length === 1;   // a piece keeps at least one size; delete the product instead
    remove.setAttribute('aria-label', `Remove size ${i + 1}`);
  });
}

function addSize(product = null, id = product?.id || crypto.randomUUID()) {
  const row = $('#size-row').content.firstElementChild.cloneNode(true);
  row.dataset.id = id;
  row.dataset.revision = product?.revision ?? '';
  if (product) {
    for (const control of row.elements) {
      if (control.name) control.value = product[control.name] ?? '';
    }
  }
  row.elements.namedItem('size').addEventListener('input', labelSizes);
  row.querySelector('.remove-size').addEventListener('click', () => {
    const label = row.elements.namedItem('size').value.trim() || 'This size';
    // A saved size is deleted when the product is saved; Discard keeps it.
    if (row.dataset.revision) editor.removed.push({ id: row.dataset.id, revision: Number(row.dataset.revision) });
    row.remove();
    editor.dirty = true;
    labelSizes();
    message('#editor-message', `${label} removed. Save to confirm, or discard to keep it.`);
    $('#add-size').focus();
  });
  sizeList.append(row);
  labelSizes();
  return row;
}

function renderPhotos(focusIndex, action) {
  photoList.replaceChildren(...editor.photos.map((photo, i, photos) => {
    const row = $('#photo-row').content.firstElementChild.cloneNode(true);
    row.dataset.index = i;
    const img = row.querySelector('img');
    img.hidden = !photo.url;
    if (photo.url) img.src = photo.url;
    img.addEventListener('error', () => { img.hidden = true; });
    const label = i === 0 ? 'Cover photo' : `Photo ${i + 1}`;
    row.querySelector('.photo-info').textContent = label;
    for (const button of row.querySelectorAll('button')) {
      button.setAttribute('aria-label', `${button.textContent} · ${label}`);
    }
    row.querySelector('[data-action="earlier"]').disabled = i === 0;
    row.querySelector('[data-action="later"]').disabled = i === photos.length - 1;
    return row;
  }));
  if (focusIndex == null) return;
  const row = photoList.children[focusIndex];
  const preferred = row && row.querySelector(`[data-action="${action}"]:enabled`);
  (preferred || row?.querySelector('button:enabled') || $('#photo-input')).focus();
}

async function openEditor(sizes = []) {
  releaseEditor();
  const product = sizes[0];
  const active = {
    sizes, id: product?.style_id || product?.id || crypto.randomUUID(),
    photos: (product?.photo_paths || []).map(path => ({ path })),
    staged: new Set(), published: sizes.some(size => size.published_at),
    dirty: false, busy: false, removed: [],
  };
  editor = active;
  if (product) {
    for (const name of ['name', 'brand', 'category', 'description']) fields[name].value = product[name] ?? '';
  }
  if (product) sizes.forEach(size => addSize(size));
  else addSize(null, active.id);
  $('#editor-title').textContent = product ? 'Edit product' : 'Add product';
  $('#publish-product').textContent = active.published ? 'Save changes' : 'Publish product';
  $('#save-draft').hidden = active.published;
  $('#unpublish-product').hidden = !active.published;
  const live = $('#live-product');
  live.hidden = !active.published;
  $('#delete-product').hidden = !product;
  if (active.published) live.href = `../#item/${encodeURIComponent(active.id)}`;
  message('#editor-message', '');
  message('#photo-message', '');
  renderPhotos();
  listPanel.hidden = true;
  editorPanel.hidden = false;
  $('#editor-title').focus();

  if (!active.photos.length) return;
  try {
    const { data, error } = await bucket.createSignedUrls(product.photo_paths, PHOTO_URL_SECONDS);
    if (error) throw error;
    if (editor !== active) return;
    const urls = new Map(data.map(photo => [photo.path, photo.signedUrl]));
    for (const photo of active.photos) {
      if (!photo.file) photo.url = urls.get(photo.path);
    }
    if (photoList.contains(document.activeElement)) {
      // Keep keyboard focus stable if the owner starts reordering while previews are loading.
      const button = document.activeElement;
      renderPhotos(Number(button.closest('li').dataset.index), button.dataset.action);
    } else renderPhotos();
  } catch {
    if (editor === active) message('#editor-message', 'Some photo previews couldn’t load. Reopen the product to retry.', true);
  }
}

function addPhotos() {
  const input = $('#photo-input');
  let unsupported = false;
  for (const file of input.files) {
    if (!photoTypes.has(file.type) && (file.type || !/\.(jpe?g|png|webp)$/i.test(file.name))) {
      unsupported = true;
      continue;
    }
    editor.photos.push({ key: crypto.randomUUID(), file, url: URL.createObjectURL(file) });
    editor.dirty = true;
  }
  input.value = '';
  message('#photo-message', unsupported ? 'Some photos were skipped. Choose JPG, PNG, or WebP.' : '', unsupported);
  renderPhotos();
}

function changePhoto(event) {
  const button = event.target.closest('button[data-action]');
  if (!button || !editor || editor.busy) return;
  const { action } = button.dataset;
  const index = Number(button.closest('li').dataset.index);
  const [photo] = editor.photos.splice(index, 1);
  let next = Math.min(index, editor.photos.length - 1);
  if (action === 'remove') {
    if (photo.file) URL.revokeObjectURL(photo.url);
  } else {
    next = index + (action === 'earlier' ? -1 : 1);
    editor.photos.splice(next, 0, photo);
  }
  editor.dirty = true;
  renderPhotos(next, action);
}

async function compressPhoto(photo) {
  const source = new Image();
  source.src = photo.url;
  try {
    await source.decode();
  } catch {
    throw new Error(`Couldn’t read “${photo.file.name}”. Remove that photo or export it as a JPG and try again.`);
  }
  const scale = Math.min(1, 1600 / Math.max(source.naturalWidth, source.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(source.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(source.naturalHeight * scale));
  canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);
  const encode = type => new Promise(resolve => canvas.toBlob(resolve, type, 0.84));
  let image = await encode('image/webp');
  // iPhones can't save WebP and quietly hand back a huge PNG, so use JPG there.
  if (image?.type !== 'image/webp') image = await encode('image/jpeg');
  if (!image || image.size > 5 * 1024 * 1024) {
    throw new Error(`“${photo.file.name}” is too large after compression. Try a smaller image.`);
  }
  return image;
}

async function uploadPhotos(active) {
  for (const [i, photo] of active.photos.entries()) {
    if (!photo.file || photo.uploaded) continue;
    message('#editor-message', `Uploading photo ${i + 1} of ${active.photos.length}…`);
    const image = await compressPhoto(photo);
    photo.path ||= `${active.id}/${photo.key}.${image.type === 'image/webp' ? 'webp' : 'jpg'}`;
    active.staged.add(photo.path);
    const { error } = await bucket.upload(photo.path, image, {
      contentType: image.type, cacheControl: '3600', upsert: true,
    });
    if (error) throw new Error(`Couldn’t upload “${photo.file.name}”. Your form is still here. Try saving again.`);
    photo.uploaded = true;
  }
}

function readSizes() {
  return [...sizeList.children].map(row => {
    const inputs = row.elements;
    const number = name => inputs[name].disabled || !inputs[name].value ? null : inputs[name].valueAsNumber;
    return {
      id: row.dataset.id,
      revision: row.dataset.revision || null,
      size: inputs.size.value.trim() || null,
      status: inputs.status.value,
      price: number('price'),
      quantity: number('quantity') ?? 1,
      condition: 'DS',   // everything sold is brand new (deadstock); the database expects a value
    };
  });
}

const hasListingDetails = product => product.price != null && product.size;

const styleRows = id => client.from('products').select(fieldsToRead)
  .or(`style_id.eq.${id},and(style_id.is.null,id.eq.${id})`).order('size_position');

async function saveSizes(id, details, sizes, publish, removed = []) {
  const result = await client.rpc('save_product_sizes', {
    p_style_id: id, p_details: details, p_sizes: sizes, p_publish: publish, p_removed: removed,
  });
  if (!result.error && result.data?.length === sizes.length) return result.data;

  // If the response was lost, confirm the intended write before trying it again.
  const current = await styleRows(id);
  const matches = (row, expected) => Object.entries(expected)
    .every(([key, value]) => JSON.stringify(row[key]) === JSON.stringify(value));
  if (current.data?.length === sizes.length && sizes.every(({ revision, ...size }, position) => {
    const row = current.data[position];
    return Boolean(row.published_at) === publish && matches(row, details) && matches(row, size);
  })) return current.data;

  if (result.error?.code === '40001') {
    throw new Error('This product changed in another window. Copy any unsaved details and reopen it before saving.');
  }
  if (result.error?.code === '23505') throw new Error('Use a different label for each size, or reopen the product to see the latest sizes.');
  throw new Error('Couldn’t save the product. Try again.');
}

async function changeStatus(product, status) {
  if (product.status === status) return;
  if (status !== 'sold' && !hasListingDetails(product)) {
    openEditor([product]);
    sizeList.firstElementChild.elements.status.value = status;
    editor.dirty = true;
    message('#editor-message', 'Enter a price and size before changing this status.', true);
    return;
  }
  assignBusy(listPanel, true);
  message('#list-message', 'Updating status…');
  let notice = `Status changed to ${statuses[status]}.`;
  let failed = false;
  try {
    const { data, error } = await client.from('products').update({ status, condition: 'DS' })
      .eq('id', product.id).eq('revision', product.revision).select('id').maybeSingle();
    if (error || !data) {
      const current = await client.from('products').select('status').eq('id', product.id).maybeSingle();
      if (current.data?.status !== status) throw new Error('Couldn’t update this size. Check its current status and try again.');
    }
  } catch (error) {
    notice = error.message;
    failed = true;
  }
  await showProducts(notice, failed, true);
}

async function markSold(sizes) {
  const { name } = sizes[0];
  if (sizes.length > 1 && !confirm(`Mark every size of “${name}” as sold? To mark just one size, use Edit.`)) return;
  const id = sizes[0].style_id || sizes[0].id;
  assignBusy(listPanel, true);
  message('#list-message', 'Marking as sold…');
  let notice = `“${name}” is sold and now shows in the Archive.`;
  let failed = false;
  try {
    const { error } = await client.from('products').update({ status: 'sold' })
      .or(`style_id.eq.${id},and(style_id.is.null,id.eq.${id})`).neq('status', 'sold').select('id');
    // Confirm the result, in case the response was lost or a size was added elsewhere.
    const current = await styleRows(id);
    if (current.error || !current.data.length || current.data.some(size => size.status !== 'sold')) {
      throw error || current.error || new Error('Still for sale');
    }
  } catch {
    notice = `Couldn’t confirm that “${name}” was marked as sold. Check it below and try again.`;
    failed = true;
  }
  await showProducts(notice, failed, true);
}

async function removeUnusedPhotos(paths, kept, productId) {
  const unused = [...new Set(paths)].filter(path => path.startsWith(productId + '/') && !kept.includes(path));
  if (!unused.length) return true;
  const { error } = await bucket.remove(unused);
  return !error;
}

function confirmDelete(sizes) {
  const dialog = $('#delete-dialog');
  const extra = sizes.length > 1 ? `, all ${sizes.length} sizes` : '';
  $('#delete-text').textContent = `“${sizes[0].name}”${extra} and its photos will be removed for good. This can’t be undone.`;
  dialog.returnValue = '';
  dialog.showModal();
  $('#delete-cancel').focus();
  return new Promise(resolve => {
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'delete'), { once: true });
  });
}

async function deleteProduct(sizes) {
  const active = editor;
  if (active?.busy || !await confirmDelete(sizes) || editor !== active || !authenticated) return;
  const { name } = sizes[0];
  const id = sizes[0].style_id || sizes[0].id;
  const panel = active ? editorPanel : listPanel;
  const target = active ? '#editor-message' : '#list-message';
  if (active) active.busy = true;
  assignBusy(panel, true);
  message(target, 'Deleting product…');
  try {
    // Includes any size added from another device since this list loaded.
    const { data, error } = await client.from('products').delete()
      .or(`style_id.eq.${id},and(style_id.is.null,id.eq.${id})`).select('photo_paths');
    if (error || !data.length) {
      // The response may have been lost, so check whether the product is really still there.
      const current = await styleRows(id);
      if (current.error || current.data.length) throw new Error('Couldn’t delete the product. Try again.');
    }
    const photos = [...sizes, ...(data || [])].flatMap(size => size.photo_paths).concat([...(active?.staged || [])]);
    const cleaned = await removeUnusedPhotos(photos, [], id).catch(() => false);
    if (active && editor === active) releaseEditor();
    const notice = `“${name}” was deleted.`;
    await showProducts(cleaned ? notice : `${notice} Some of its photos couldn’t be cleaned up.`, !cleaned, true);
  } catch (failure) {
    message(target, failure.message, true);
  } finally {
    if (active) active.busy = false;
    assignBusy(panel, false);
  }
}

async function saveProduct(event) {
  event.preventDefault();
  const active = editor;
  if (!active || active.busy) return;
  const publish = event.submitter?.value !== 'draft';
  const sizes = readSizes();
  const details = {
    name: fields.name.value.trim(), brand: fields.brand.value.trim(), category: fields.category.value,
    description: fields.description.value.trim() || null,
  };
  const sizeLabels = sizes.map(size => size.size?.toLowerCase()).filter(Boolean);
  let error = '';
  if (!details.name || !details.brand) error = 'Enter a product name and brand.';
  else if (sizes.length > 1 && sizeLabels.length !== sizes.length) error = 'Enter a label for each size.';
  else if (new Set(sizeLabels).size !== sizeLabels.length) error = 'Use a different label for each size.';
  else if (sizes.some(size => !Number.isInteger(size.quantity) || size.quantity < 1 || size.quantity > 999)) error = 'Enter how many pieces of each size you have (1 to 999).';
  else if (publish && !active.photos.length) error = 'Add at least one photo before publishing.';
  else if (publish && sizes.some(size => size.status !== 'sold' && !hasListingDetails(size))) {
    error = 'Enter a price and size for each available or reserved piece.';
  }
  if (error) {
    message('#editor-message', error, true);
    $('#editor-message').focus();
    return;
  }

  active.busy = true;
  assignBusy(editorPanel, true);
  try {
    await uploadPhotos(active);
    if (editor !== active) return;
    message('#editor-message', 'Saving product…');
    details.photo_paths = active.photos.map(photo => photo.path);
    const saved = await saveSizes(active.id, details, sizes, publish, active.removed);
    if (editor !== active) return;
    const unusedCandidates = [...active.sizes.flatMap(size => size.photo_paths), ...active.staged];
    const cleaned = await removeUnusedPhotos(unusedCandidates, saved[0].photo_paths, active.id).catch(() => false);
    if (editor !== active) return;
    releaseEditor();
    const notice = publish ? (active.published ? 'Product updated.' : 'Product published.') : 'Draft saved.';
    await showProducts(cleaned ? notice : `${notice} Some unused photos couldn’t be cleaned up.`, !cleaned, true);
  } catch (failure) {
    if (editor === active) {
      message('#editor-message', failure.message, true);
      $('#editor-message').focus();
    }
  } finally {
    active.busy = false;
    assignBusy(editorPanel, false);
  }
}

async function discardEditor() {
  const active = editor;
  if (!active) return true;
  if (active.busy || (active.dirty && !confirm('Discard your unsaved changes?'))) return false;
  assignBusy(editorPanel, true);
  if (active.staged.size) {
    // A timed-out save might have committed. Keep any photos the server still references.
    try {
      const { data, error } = await styleRows(active.id);
      if (!error) await removeUnusedPhotos(active.staged, data.flatMap(size => size.photo_paths), active.id);
    } catch { /* Leave staged files in place if their use cannot be confirmed. */ }
  }
  if (editor !== active) return false;
  releaseEditor();
  assignBusy(editorPanel, false);
  return true;
}

function start() {
  if (!window.supabase?.createClient || !window.crypto?.randomUUID) {
    $('#app-status').textContent = 'The dashboard couldn’t start. Open it over HTTPS or localhost and reload.';
    return;
  }
  client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { storageKey: 'df.owner.auth', detectSessionInUrl: false },
    global: { fetch: (input, options) => fetch(input, {
      ...options, signal: options?.signal || AbortSignal.timeout(45000),
    }) },
  });
  bucket = client.storage.from(PHOTO_BUCKET);
  initOwnerAuth(client, {
    async beforeSignOut() {
      if (!await discardEditor()) return false;
      editorPanel.hidden = true;
      listPanel.hidden = false;
      return true;
    },
    onSignedIn() {
      authenticated = true;
      showProducts();
    },
    onSignedOut() {
      authenticated = false;
      releaseEditor();
      list.replaceChildren();
      pieces = [];
      listPanel.hidden = true;
      editorPanel.hidden = true;
    },
  });
}

$('#new-product').addEventListener('click', () => openEditor());
$('#list-retry').addEventListener('click', () => showProducts());
$('#back-to-products').addEventListener('click', async () => {
  if (await discardEditor()) await showProducts('', false, true);
});
$('#photo-input').addEventListener('change', addPhotos);
$('#add-size').addEventListener('click', () => {
  const row = addSize();
  editor.dirty = true;
  row.elements.namedItem('size').focus();
});
$('#delete-product').addEventListener('click', () => { if (editor?.sizes.length) deleteProduct(editor.sizes); });
$('#delete-cancel').addEventListener('click', () => $('#delete-dialog').close());
$('#delete-confirm').addEventListener('click', () => $('#delete-dialog').close('delete'));
photoList.addEventListener('click', changePhoto);
form.addEventListener('input', () => { if (editor) editor.dirty = true; });
form.addEventListener('submit', saveProduct);
window.addEventListener('beforeunload', event => {
  if (editor?.dirty) event.preventDefault();
});

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
else start();
