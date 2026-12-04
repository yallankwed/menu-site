// منيو المطعم: الأصناف والأسعار بتتعدل من لوحة التعديل، والصفحة بتبني نفسها من البيانات.
// المصدر الأساسي هو لوحة التعديل (Cloudflare)؛ ولو مش متاحة بنقرأ ملف menu.json الموجود في الريبو،
// فالصفحة بتفتح فورًا وبعدها تتحدّث بأحدث نسخة.
// الصفحة تبدأ من فوق عند التحديث
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

const dishIcon = '<svg viewBox="0 0 64 64" fill="none" aria-hidden="true"><path d="M12 38h40a20 20 0 0 0-40 0z" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M8 45h48" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
const money = (n) => new Intl.NumberFormat('ar-EG-u-nu-latn').format(n);

const MENU_API = 'https://menu-api.yallankwed.workers.dev/menu';
const IMG_BASE = 'https://menu-api.yallankwed.workers.dev/img/';
const PHOTO = {grill: 'grill', main: 'main', drinks: 'drinks', dessert: 'dessert'};
// صورة لكل صنف على حدة (نفس الاستايل) — ولو الصنف مش موجود بنرجع لصورة القسم
const ITEM_PHOTO = {m1:'m1', m2:'m2', m3:'m3', m4:'m4', m5:'m5', m6:'m6', m7:'m7', m8:'m8', m9:'m9'};

let data = null;
let active = 'all';
let query = '';

function card(item) {
  const off = item.available === false;
  const own = ITEM_PHOTO[item.id];
  const photo = own ? IMG_BASE + own : (PHOTO[item.cat] ? IMG_BASE + PHOTO[item.cat] : null);
  return `<article class="card${off ? ' off' : ''}">
    <div class="thumb" style="background:${item.color}">${
      photo ? `<img src="${photo}" alt="" loading="lazy" width="80" height="80">` : dishIcon
    }</div>
    <div class="info"><h2>${item.name}</h2><p>${item.desc}</p></div>
    <div class="price">${off ? 'خلص' : money(item.price) + ' ج.م'}</div>
  </article>`;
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

function apply(json) {
  if (!json || !Array.isArray(json.items)) return;
  data = json;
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
