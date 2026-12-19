const menuButton = document.querySelector('.menu-toggle');
const nav = document.querySelector('.main-nav');

function closeMenu(returnFocus = false) {
  menuButton?.setAttribute('aria-expanded', 'false');
  menuButton?.setAttribute('aria-label', 'Открыть меню');
  nav?.classList.remove('is-open');
  document.body.classList.remove('menu-open');
  document.querySelectorAll('main, footer').forEach(element => { element.inert = false; });
  if (returnFocus) menuButton?.focus();
}
menuButton?.addEventListener('click', () => {
  if (menuButton.getAttribute('aria-expanded') === 'true') return closeMenu(true);
  menuButton.setAttribute('aria-expanded', 'true');
  menuButton.setAttribute('aria-label', 'Закрыть меню');
  nav?.classList.add('is-open');
  document.body.classList.add('menu-open');
  document.querySelectorAll('main, footer').forEach(element => { element.inert = true; });
  nav?.querySelector('a')?.focus();
});
nav?.addEventListener('click', event => {
  if (event.target.closest('a')) closeMenu();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.body.classList.contains('menu-open')) closeMenu(true);
});
matchMedia('(min-width: 781px)').addEventListener('change', event => {
  if (event.matches) closeMenu();
});

const cartKey = 'lider-yug-cart-v1';
let cart, storageAvailable = true;
try {
  cart = LiderCart.readCart(localStorage.getItem(cartKey), localStorage.getItem('lider-yug-material-list') || '');
} catch {
  cart = LiderCart.readCart(null);
  storageAvailable = false;
}
const cartItems = document.querySelector('#cart-items');
const cartForm = document.querySelector('#cart-form');
const cartNotes = document.querySelector('#cart-notes');
const cartStatus = document.querySelector('#cart-status');
const cartToast = document.querySelector('.cart-toast');
let toastTimer;
function showCartToast(message) {
  if (!cartToast) return;
  cartToast.querySelector('[data-cart-toast]').textContent = message;
  cartToast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    if (!cartToast.matches(':hover, :focus-within')) cartToast.hidden = true;
  }, 7000);
}
function updateCartSummary() {
  document.querySelectorAll('[data-cart-count]').forEach(badge => { badge.textContent = cart.items.length; });
  document.querySelectorAll('.header-cart').forEach(link => link.setAttribute('aria-label', `Корзина, позиций: ${cart.items.length}`));
  const empty = document.querySelector('#cart-empty');
  if (empty) empty.hidden = cart.items.length > 0;
  const hasContent = cart.items.length > 0 || !!cart.notes.trim();
  document.querySelectorAll('#cart-download, #cart-copy').forEach(button => { button.disabled = !hasContent; });
  const warning = document.querySelector('#cart-storage-warning');
  if (warning) warning.hidden = storageAvailable;
}
function saveCart() {
  try { localStorage.setItem(cartKey, JSON.stringify(cart)); storageAvailable = true; }
  catch { storageAvailable = false; }
  if (cartStatus) cartStatus.textContent = '';
  updateCartSummary();
}
function renderCart() {
  if (!cartItems) return;
  cartItems.replaceChildren();
  cart.items.forEach(item => {
    const product = LiderCart.products.find(product => product.id === item.id);
    const row = document.createElement('article');
    row.className = 'cart-item';
    // Only fixed markup and IDs from the validated product list enter this template.
    row.innerHTML = `<div class="cart-item-image"></div><div class="cart-item-content">
      <div class="cart-item-heading"><h3><a href="catalog.html#${item.id}"></a></h3><button class="cart-remove" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg></button></div>
      <div class="cart-item-controls"><div class="field"><label for="quantity-${item.id}">Количество</label><div class="quantity-control"><button type="button" data-quantity-step="-1" aria-label="Уменьшить количество">−</button><input id="quantity-${item.id}" inputmode="decimal" maxlength="12" required aria-describedby="error-${item.id}"><button type="button" data-quantity-step="1" aria-label="Увеличить количество">+</button></div></div><div class="field"><label for="unit-${item.id}">Единица</label><select id="unit-${item.id}"></select></div></div>
      <p class="cart-item-error" id="error-${item.id}" hidden></p>
      <div class="field cart-item-details"><label for="details-${item.id}">Размеры и характеристики</label><input id="details-${item.id}" maxlength="300" placeholder="Например: сорт, сечение, длина"></div></div>`;
    row.querySelector('h3 a').textContent = product.name;
    const picture = row.querySelector('.cart-item-image');
    if (product.image) {
      const image = document.createElement('img');
      image.src = product.image; image.alt = `Иллюстрация: ${product.name}`;
      image.width = 1536; image.height = 1024;
      picture.append(image);
    } else {
      picture.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 7 9-4 9 4-9 4Zm0 5 9 4 9-4M3 17l9 4 9-4"/></svg><span>Нет фото</span>';
    }
    const quantity = row.querySelector(`#quantity-${item.id}`);
    const unit = row.querySelector('select');
    const details = row.querySelector(`#details-${item.id}`);
    const error = row.querySelector('.cart-item-error');
    const minus = row.querySelector('[data-quantity-step="-1"]');
    const plus = row.querySelector('[data-quantity-step="1"]');
    LiderCart.units.forEach(value => {
      const option = document.createElement('option');
      option.value = value; option.textContent = value; unit.append(option);
    });
    quantity.value = String(item.quantity).replace('.', ',');
    unit.value = item.unit;
    details.value = item.details;
    const validateQuantity = () => {
      const valid = LiderCart.validQuantity(quantity.value, unit.value);
      const message = valid ? '' : LiderCart.units.indexOf(unit.value) < 5
        ? 'Введите целое число от 1 до 9999.'
        : 'Введите число от 0,001 до 9999. После запятой можно указать до трёх цифр.';
      quantity.setCustomValidity(message);
      quantity.setAttribute('aria-invalid', String(!valid));
      error.textContent = message; error.hidden = valid;
      const value = Number(quantity.value.replace(',', '.'));
      minus.disabled = !valid || value <= 1;
      plus.disabled = !valid || value + 1 > 9999;
      return valid;
    };
    const updateQuantity = () => {
      if (validateQuantity()) {
        item.quantity = Number(quantity.value.replace(',', '.'));
        item.unit = unit.value;
        saveCart();
      }
    };
    quantity.addEventListener('input', updateQuantity);
    unit.addEventListener('change', updateQuantity);
    row.querySelectorAll('[data-quantity-step]').forEach(button => button.addEventListener('click', () => {
      if (!validateQuantity()) return quantity.reportValidity();
      const value = Math.round((Number(quantity.value.replace(',', '.')) + Number(button.dataset.quantityStep)) * 1000) / 1000;
      if (!LiderCart.validQuantity(value, unit.value)) return;
      quantity.value = String(Math.round(value * 1000) / 1000).replace('.', ',');
      updateQuantity();
    }));
    details.addEventListener('input', () => { item.details = details.value.slice(0, 300); saveCart(); });
    const remove = row.querySelector('.cart-remove');
    remove.setAttribute('aria-label', `Удалить: ${product.name}`);
    remove.addEventListener('click', () => {
      const index = cart.items.indexOf(item);
      cart.items.splice(index, 1);
      saveCart(); row.remove();
      const remaining = cartItems.querySelectorAll('.cart-remove');
      (remaining[Math.min(index, remaining.length - 1)] || document.querySelector('#cart-empty a'))?.focus();
      if (cartStatus) cartStatus.textContent = `Удалено: ${product.name}.`;
    });
    validateQuantity();
    cartItems.append(row);
  });
}
if (cartNotes) {
  cartNotes.value = cart.notes;
  cartNotes.addEventListener('input', () => { cart.notes = cartNotes.value.slice(0, 10000); saveCart(); });
}
document.querySelectorAll('[data-add-to-cart]').forEach(button => button.addEventListener('click', () => {
  const id = button.dataset.addToCart;
  if (!LiderCart.addItem(cart, id)) return showCartToast('Достигнуто максимальное количество. Измените заказ в корзине.');
  saveCart();
  const product = LiderCart.products.find(product => product.id === id);
  showCartToast(storageAvailable ? `Добавлено: ${product.name}.` : 'Не удалось сохранить корзину в браузере. Разрешите локальное хранилище для сайта.');
}));
document.querySelectorAll('[data-cart-note]').forEach(button => button.addEventListener('click', () => {
  const note = button.dataset.cartNote;
  if (!cart.notes.includes(note)) {
    if (cart.notes.length + note.length + 1 > 10000) return showCartToast('Сократите комментарий, чтобы добавить запрос документов.');
    cart.notes = [cart.notes.trim(), note].filter(Boolean).join('\n');
    saveCart();
  }
  showCartToast(storageAvailable ? 'Запрос документов добавлен к заказу.' : 'Не удалось сохранить запрос в браузере. Разрешите локальное хранилище для сайта.');
}));
function cartText() {
  if (!cartForm?.reportValidity() || (!cart.items.length && !cart.notes.trim())) return null;
  return LiderCart.exportText(cart);
}
cartForm?.addEventListener('submit', event => {
  event.preventDefault();
  const text = cartText();
  if (!text) return;
  try {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url; link.download = 'lider-yug-order.txt';
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    cartStatus.textContent = 'Заявка подготовлена к скачиванию. Отправьте файл менеджеру.';
  } catch { cartStatus.textContent = 'Не удалось скачать файл. Попробуйте скопировать заявку.'; }
});
document.querySelector('#cart-copy')?.addEventListener('click', async () => {
  const text = cartText();
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    cartStatus.textContent = 'Заявка скопирована. Теперь её можно вставить в сообщение.';
  } catch { cartStatus.textContent = 'Не удалось скопировать заявку. Используйте кнопку «Скачать заявку».'; }
});
updateCartSummary();
renderCart();
function refreshCart() {
  let next;
  try {
    next = LiderCart.readCart(localStorage.getItem(cartKey), localStorage.getItem('lider-yug-material-list') || '');
    storageAvailable = true;
  } catch { storageAvailable = false; updateCartSummary(); return; }
  if (JSON.stringify(next) === JSON.stringify(cart)) return updateCartSummary();
  const active = document.activeElement;
  const focusId = active?.id;
  const selection = typeof active?.selectionStart === 'number' ? [active.selectionStart, active.selectionEnd] : null;
  const drafts = [...(cartItems?.querySelectorAll('input[aria-invalid="true"]') || [])].map(input => ({
    id: input.id, value: input.value, unit: input.closest('.cart-item').querySelector('select').value
  }));
  cart = next;
  if (cartNotes) cartNotes.value = cart.notes;
  updateCartSummary(); renderCart();
  drafts.forEach(draft => {
    const input = document.getElementById(draft.id);
    if (!input) return;
    input.value = draft.value;
    input.closest('.cart-item').querySelector('select').value = draft.unit;
    input.dispatchEvent(new Event('input'));
  });
  const focused = focusId && document.getElementById(focusId);
  if (focused) { focused.focus(); if (selection) focused.setSelectionRange(...selection); }
}
window.addEventListener('pageshow', event => { if (event.persisted) refreshCart(); });
window.addEventListener('storage', event => { if (event.key === cartKey || event.key === null) refreshCart(); });

const filterButtons = [...document.querySelectorAll('[data-filter]')];
const catalogCards = [...document.querySelectorAll('[data-category]')];
const search = document.querySelector('#catalog-search');
let currentFilter = 'all';
const normalize = value => value.toLocaleLowerCase('ru').replaceAll('ё', 'е').replace(/\s+/g, ' ').trim();
function filterCatalog() {
  const words = normalize(search?.value || '').split(' ').filter(Boolean);
  let count = 0;
  catalogCards.forEach(card => {
    const matchesCategory = currentFilter === 'all' || card.dataset.category === currentFilter;
    card.hidden = !matchesCategory || !words.every(word => normalize(card.textContent).includes(word));
    if (!card.hidden) count++;
  });
  filterButtons.forEach(button => {
    const active = button.dataset.filter === currentFilter;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  const countLabel = document.querySelector('#catalog-count');
  if (countLabel) countLabel.textContent = `Категорий: ${count} из ${catalogCards.length}`;
  const empty = document.querySelector('#catalog-empty');
  if (empty) empty.hidden = count > 0;
}
filterButtons.forEach(button => button.addEventListener('click', () => {
  currentFilter = button.dataset.filter;
  filterCatalog();
}));
search?.addEventListener('input', filterCatalog);
function revealHash() {
  let id;
  try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
  const target = catalogCards.find(card => card.id === id);
  if (!target) return;
  currentFilter = 'all';
  if (search) search.value = '';
  filterCatalog();
  requestAnimationFrame(() => target.scrollIntoView({ behavior: 'instant', block: 'start' }));
}
filterCatalog();
revealHash();
window.addEventListener('hashchange', revealHash);

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const hero = document.querySelector('.hero');
if (hero) {
  const scenes = [...hero.querySelectorAll('[data-scene]')];
  const selectors = [...hero.querySelectorAll('[data-slide]')];
  const pauseButton = hero.querySelector('.motion-toggle');
  let selected = 0, transitionId = 0, userPaused = false, inView = true, timer;
  let hovered = false, focused = false;
  async function selectScene(index, announce = true) {
    selected = (index + scenes.length) % scenes.length;
    const target = selected;
    const version = ++transitionId;
    try { await scenes[target].decode(); } catch { return; }
    if (version !== transitionId) return;
    scenes.forEach((scene, i) => scene.classList.toggle('is-active', i === target));
    selectors.forEach((button, i) => {
      button.classList.toggle('is-active', i === target);
      button.setAttribute('aria-pressed', String(i === target));
    });
    hero.querySelector('#slide-number').textContent = String(target + 1).padStart(2, '0');
    if (announce) hero.querySelector('#scene-announcement').textContent = selectors[target].textContent.trim();
  }
  function updateMotion() {
    clearInterval(timer);
    const paused = userPaused || reducedMotion.matches || !inView || document.hidden;
    hero.classList.toggle('is-paused', paused);
    pauseButton.setAttribute('aria-pressed', String(userPaused));
    pauseButton.setAttribute('aria-label', userPaused ? 'Возобновить анимацию' : 'Приостановить анимацию');
    pauseButton.querySelector('path').setAttribute('d', userPaused ? 'm9 5 10 7-10 7Z' : 'M9 6v12M15 6v12');
    pauseButton.hidden = reducedMotion.matches;
    if (!paused && !hovered && !focused) timer = setInterval(() => selectScene(selected + 1, false), 7500);
  }
  selectors.forEach(button => button.addEventListener('click', () => {
    selectScene(Number(button.dataset.slide)); updateMotion();
  }));
  hero.querySelectorAll('[data-slide-step]').forEach(button => button.addEventListener('click', () => {
    selectScene(selected + Number(button.dataset.slideStep)); updateMotion();
  }));
  hero.querySelector('.hero-selectors').addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const index = event.key === 'Home' ? 0 : event.key === 'End' ? scenes.length - 1 : selected + (event.key === 'ArrowRight' ? 1 : -1);
    selectScene(index); selectors[selected].focus(); updateMotion();
  });
  pauseButton.addEventListener('click', () => { userPaused = !userPaused; updateMotion(); });
  hero.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') { hovered = true; updateMotion(); } });
  hero.addEventListener('pointerleave', () => {
    hovered = false; hero.style.setProperty('--pointer-x', '0px'); hero.style.setProperty('--pointer-y', '0px'); updateMotion();
  });
  hero.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || reducedMotion.matches || userPaused) return;
    const rect = hero.getBoundingClientRect();
    hero.style.setProperty('--pointer-x', `${((event.clientX - rect.left) / rect.width - .5) * 18}px`);
    hero.style.setProperty('--pointer-y', `${((event.clientY - rect.top) / rect.height - .5) * 14}px`);
  });
  hero.addEventListener('focusin', () => { focused = true; updateMotion(); });
  hero.addEventListener('focusout', event => { focused = hero.contains(event.relatedTarget); updateMotion(); });
  new IntersectionObserver(entries => { inView = entries[0].isIntersecting; updateMotion(); }, { threshold: .12 }).observe(hero);
  document.addEventListener('visibilitychange', updateMotion);
  reducedMotion.addEventListener('change', updateMotion);
  updateMotion();
}
if (!reducedMotion.matches && 'IntersectionObserver' in window) {
  const reveals = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-revealed');
      reveals.unobserve(entry.target);
    });
  }, { threshold: .08 });
  document.querySelectorAll('[data-reveal]').forEach(element => {
    element.classList.add('will-reveal');
    reveals.observe(element);
  });
}
