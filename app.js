// منيو المطعم: كل الأصناف والأسعار في menu.json، والصفحة بتبني نفسها منه.
const dishIcon = '<svg viewBox="0 0 64 64" fill="none" aria-hidden="true"><path d="M12 38h40a20 20 0 0 0-40 0z" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M8 45h48" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
const money = (n) => new Intl.NumberFormat('ar-EG').format(n);

let data = null;
let active = 'all';
let query = '';

function card(item) {
  return `<article class="card">
    <div class="thumb" style="background:${item.color}">${dishIcon}</div>
    <div class="info"><h2>${item.name}</h2><p>${item.desc}</p></div>
    <div class="price">${money(item.price)} ج.م</div>
  </article>`;
}

function render() {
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
  document.getElementById('tabs').addEventListener('click', (e) => {
    const b = e.target.closest('.tab');
    if (!b) return;
    active = b.dataset.id;
    document.querySelectorAll('.tab').forEach((t) => t.setAttribute('aria-selected', t.dataset.id === active));
    render();
  });
}

fetch('menu.json')
  .then((r) => r.json())
  .then((json) => {
    data = json;
    document.title = `${json.restaurant} — المنيو`;
    document.getElementById('stamp').textContent = 'آخر تحديث: ' + new Date().toLocaleDateString('ar-EG');
    tabs();
    render();
  })
  .catch(() => {
    document.getElementById('list').innerHTML = '<div class="empty">تعذّر تحميل المنيو</div>';
  });

document.getElementById('q').addEventListener('input', (e) => {
  query = e.target.value;
  render();
});
