// منيو المطعم: الأصناف والأسعار بتتعدل من لوحة التعديل، والصفحة بتبني نفسها من البيانات.
// المصدر الأساسي هو لوحة التعديل (Cloudflare)؛ ولو مش متاحة بنقرأ ملف menu.json الموجود في الريبو،
// فالصفحة بتفتح فورًا وبعدها تتحدّث بأحدث نسخة.
// الصفحة تبدأ من فوق عند التحديث
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

const dishIcon = '<svg viewBox="0 0 64 64" fill="none" aria-hidden="true"><path d="M12 38h40a20 20 0 0 0-40 0z" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M8 45h48" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
const money = (n) => new Intl.NumberFormat('ar-EG-u-nu-latn').format(n);

const API_BASE = window.__MENU_API__ || 'https://menu-api.yallankwed.workers.dev';
const MENU_API = API_BASE + '/menu';
const ORDER_API = API_BASE + '/order';
const IMG_BASE = API_BASE + '/img/';
const PHOTO = {grill: 'grill', main: 'main', drinks: 'drinks', dessert: 'dessert'};
// صورة لكل صنف على حدة (نفس الاستايل) — ولو الصنف مش موجود بنرجع لصورة القسم
const ITEM_PHOTO = {m1:'m1', m2:'m2', m3:'m3', m4:'m4', m5:'m5', m6:'m6', m7:'m7', m8:'m8', m9:'m9'};

let data = null;
let active = 'all';
let query = '';

/* ---------- السلة ---------- */
const CART_KEY = 'cart:v1';
let cart = readCart();

function readCart() {
  try {
    const raw = JSON.parse(localStorage.getItem(CART_KEY) || '{}');
    const out = {};
    if (raw && typeof raw === 'object') {
      Object.keys(raw).forEach((k) => {
        const q = parseInt(raw[k], 10);
        if (q > 0) out[k] = Math.min(99, q);
      });
    }
    return out;
  } catch (e) { return {}; }
}
function writeCart() {
  try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) {}
}
function itemById(id) {
  return data && data.items ? data.items.find((it) => it.id === id) : null;
}
function countWord(n) {
  if (n === 1) return 'صنف';
  if (n === 2) return 'صنفين';
  if (n >= 3 && n <= 10) return 'أصناف';
  return 'صنف';
}
function cartCount() {
  return Object.keys(cart).reduce((s, id) => s + cart[id], 0);
}
function cartTotal() {
  return Object.keys(cart).reduce((s, id) => {
    const it = itemById(id);
    return s + (it ? (Number(it.price) || 0) * cart[id] : 0);
  }, 0);
}
function setQty(id, q) {
  const it = itemById(id);
  if (!it || it.available === false) return;
  if (q <= 0) delete cart[id];
  else cart[id] = Math.min(99, q);
  writeCart();
  updateCartUI();
}

function card(item) {
  const off = item.available === false;
  const own = ITEM_PHOTO[item.id];
  const photo = own ? IMG_BASE + own : (PHOTO[item.cat] ? IMG_BASE + PHOTO[item.cat] : null);
  return `<article class="card${off ? ' off' : ''}">
    <div class="thumb" style="background:${item.color}">${
      photo ? `<img src="${photo}" alt="" loading="lazy" width="80" height="80">` : dishIcon
    }</div>
    <div class="info"><h2>${item.name}</h2><p>${item.desc}</p></div>
    <div class="side">
      <div class="price">${off ? 'خلص' : money(item.price) + ' ج.م'}</div>
      <div class="act" data-for="${item.id}">${off ? '' : actHTML(item)}</div>
    </div>
  </article>`;
}

function actHTML(item) {
  const q = cart[item.id] || 0;
  if (!q) {
    return `<button class="add" data-add="${item.id}" aria-label="أضف ${item.name} للسلة">+</button>`;
  }
  return `<div class="qty">
    <button data-dec="${item.id}" aria-label="قلّل ${item.name}">−</button>
    <span>${q}</span>
    <button data-inc="${item.id}" aria-label="زوّد ${item.name}">+</button>
  </div>`;
}

function render() {
  if (!data) return;
  const q = query.trim();
  const items = data.items.filter((it) =>
    (active === 'all' || it.cat === active) &&
    (!q || it.name.includes(q) || it.desc.includes(q))
  );
  document.getElementById('list').innerHTML = items.length
    ? items.map(card).join('')
    : '<div class="empty">مفيش صنف بالاسم ده</div>';
  updateCartUI();
}

function tabs() {
  const all = [{id: 'all', name: 'الكل'}, ...data.categories];
  document.getElementById('tabs').innerHTML = all.map((c) =>
    `<button class="tab" role="tab" data-id="${c.id}" aria-selected="${c.id === active}">${c.name}</button>`
  ).join('');
}

document.getElementById('tabs').addEventListener('click', (e) => {
  const b = e.target.closest('.tab');
  if (!b) return;
  active = b.dataset.id;
  document.querySelectorAll('.tab').forEach((t) => t.setAttribute('aria-selected', t.dataset.id === active));
  render();
});

/* ---------- التحكم في الكمية من الكروت ---------- */
document.getElementById('list').addEventListener('click', (e) => {
  const add = e.target.closest('[data-add]');
  const inc = e.target.closest('[data-inc]');
  const dec = e.target.closest('[data-dec]');
  const id = add ? add.dataset.add : inc ? inc.dataset.inc : dec ? dec.dataset.dec : null;
  if (!id) return;
  if (add) setQty(id, 1);
  else if (inc) setQty(id, (cart[id] || 0) + 1);
  else setQty(id, (cart[id] || 0) - 1);
});

/* ---------- شريط السلة والشيت ---------- */
const bar = document.getElementById('cartbar');
const sheet = document.getElementById('sheet');
const sheetItems = document.getElementById('sheetitems');
const sheetTotal = document.getElementById('sheettotal');
const tableInput = document.getElementById('table');
const noteInput = document.getElementById('note');
const confirmBtn = document.getElementById('confirm');
const sheetMsg = document.getElementById('sheetmsg');
const okBtn = document.getElementById('okbtn');
let doneOrder = null;

function updateCartUI() {
  const n = cartCount();
  const total = cartTotal();
  if (n > 0) {
    bar.hidden = false;
    document.body.classList.add('has-cart');
    document.getElementById('barCount').textContent = money(n);
    const w = document.getElementById('barWord');
    if (w) w.textContent = countWord(n);
    document.getElementById('barTotal').textContent = money(total) + ' ج.م';
  } else {
    bar.hidden = true;
    document.body.classList.remove('has-cart');
  }
  document.querySelectorAll('.act').forEach((el) => {
    const it = itemById(el.dataset.for);
    if (it && it.available !== false) el.innerHTML = actHTML(it);
  });
  if (!sheet.hidden) paintSheet();
}

function paintSheet() {
  const fields = sheet.querySelectorAll('.field');
  const sum = sheet.querySelector('.sum');
  if (doneOrder) {
    fields.forEach((f) => { f.style.display = 'none'; });
    sum.style.display = 'none';
    confirmBtn.style.display = 'none';
    okBtn.style.display = '';
    document.getElementById('sheettitle').textContent = 'تم الطلب';
    sheetItems.innerHTML = `<div class="done">
      <div class="tick">✓</div>
      <h3>طلبك وصل للمطبخ</h3>
      <p>رقم الطلب <strong>${money(doneOrder.number)}</strong> — ترابيزة ${money(Number(doneOrder.table) || doneOrder.table)}</p>
      <p class="dim">هنندهلك أول ما يجهز</p>
    </div>`;
    return;
  }
  fields.forEach((f) => { f.style.display = ''; });
  sum.style.display = '';
  confirmBtn.style.display = '';
  okBtn.style.display = 'none';
  document.getElementById('sheettitle').textContent = 'طلبك';
  const ids = Object.keys(cart);
  sheetItems.innerHTML = ids.map((id) => {
    const it = itemById(id);
    if (!it) return '';
    const qty = cart[id];
    return `<div class="sitem">
      <div class="sname">${it.name}</div>
      <div class="sline">${money(it.price * qty)} ج.م</div>
      <div class="spric">${qty > 1 ? `${money(it.price)} ج.م للصنف` : ''}</div>
      <div class="qty">
        <button data-dec="${it.id}" aria-label="قلّل ${it.name}">−</button>
        <span>${qty}</span>
        <button data-inc="${it.id}" aria-label="زوّد ${it.name}">+</button>
      </div>
    </div>`;
  }).join('') || '<div class="empty">السلة فاضية</div>';
  sheetTotal.textContent = money(cartTotal()) + ' ج.م';
}

function openSheet() {
  if (!cartCount()) return;
  doneOrder = null;
  sheet.hidden = false;
  document.body.classList.add('sheet-open');
  paintSheet();
  const t = tableFromUrl();
  if (t && !tableInput.value) tableInput.value = t;
  if (!tableInput.value) setTimeout(() => tableInput.focus(), 250);
}

function closeSheet() {
  sheet.hidden = true;
  document.body.classList.remove('sheet-open');
  sheetMsg.textContent = '';
}

function tableFromUrl() {
  const p = new URLSearchParams(location.search).get('t');
  return p ? p.replace(/[^\d]/g, '').slice(0, 12) : '';
}

document.getElementById('openSheet').addEventListener('click', openSheet);
okBtn.addEventListener('click', () => { doneOrder = null; closeSheet(); paintSheet(); });
sheet.addEventListener('click', (e) => {
  if (e.target.closest('[data-close]')) { closeSheet(); return; }
  const inc = e.target.closest('[data-inc]');
  const dec = e.target.closest('[data-dec]');
  if (inc) setQty(inc.dataset.inc, (cart[inc.dataset.inc] || 0) + 1);
  else if (dec) setQty(dec.dataset.dec, (cart[dec.dataset.dec] || 0) - 1);
});

confirmBtn.addEventListener('click', async () => {
  const table = tableInput.value.replace(/[^\d]/g, '').slice(0, 12);
  if (!table) {
    sheetMsg.textContent = 'اكتب رقم الترابيزة الأول';
    tableInput.focus();
    return;
  }
  const items = Object.keys(cart).map((id) => ({id, qty: cart[id]}));
  if (!items.length) return;
  confirmBtn.disabled = true;
  confirmBtn.textContent = 'بيتبعت…';
  sheetMsg.textContent = '';
  try {
    const r = await fetch(ORDER_API, {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({table, note: noteInput.value.trim(), items}),
    });
    const out = await r.json().catch(() => ({}));
    if (!r.ok || !out.ok) throw new Error(out.error || 'fail');
    cart = {};
    writeCart();
    noteInput.value = '';
    updateCartUI();
    doneOrder = {number: out.number, table};
    paintSheet();
  } catch (e) {
    sheetMsg.textContent = 'مش عارفين نوصّل الطلب دلوقتي — جرّب تاني أو نادِ الجرسون';
  } finally {
    confirmBtn.disabled = false;
    confirmBtn.textContent = 'تأكيد الطلب';
  }
});

/* ---------- تحميل المنيو ---------- */
function apply(json) {
  if (!json || !Array.isArray(json.items)) return;
  data = json;
  // نظّف السلة من أي صنف مش موجود أو خلص
  let dirty = false;
  Object.keys(cart).forEach((id) => {
    const it = itemById(id);
    if (!it || it.available === false) { delete cart[id]; dirty = true; }
  });
  if (dirty) writeCart();
  document.title = `${json.restaurant} — المنيو`;
  const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  const words = (json.restaurant || '').trim().split(/\s+/);
  const lastWord = (words[words.length - 1] || '').replace(/^ال/, '');
  const initial = lastWord.charAt(0) || 'ش';
  setTxt('brandname', json.restaurant);
  setTxt('brandmark', initial);
  setTxt('footname', json.restaurant);
  setTxt('footcopy', json.restaurant);
  setTxt('footmark', initial);
  document.getElementById('stamp').textContent = 'آخر تحديث: ' + new Date().toLocaleDateString('ar-EG-u-nu-latn');
  if (!json.categories.some((c) => c.id === active)) active = 'all';
  tabs();
  render();
}

// المصدر الوحيد للأسعار هو لوحة التعديل — مفيش نسخة محلية قديمة تعرض أسعار غلط.
let tries = 0;
function load() {
  fetch(MENU_API, {cache: 'no-store'})
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error('api'))))
    .then(apply)
    .catch(() => {
      if (++tries < 3) return setTimeout(load, 900);
      if (!data) document.getElementById('list').innerHTML = '<div class="empty">تعذّر تحميل المنيو — حدّث الصفحة</div>';
    });
}
load();

document.getElementById('q').addEventListener('input', (e) => {
  query = e.target.value;
  render();
});
