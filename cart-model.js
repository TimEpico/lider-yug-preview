(function (root) {
  'use strict';

  const units = Object.freeze(['шт.', 'лист', 'меш.', 'уп.', 'компл.', 'м', 'м²', 'м³', 'кг', 'т']);
  const wholeUnits = new Set(units.slice(0, 5));
  const products = Object.freeze([
    ['timber', 'Доска и брус', 'шт.', 'catalog-timber.jpg'],
    ['lipa', 'Липа и вагонка', 'м²', 'catalog-lipa.jpg'],
    ['sheets', 'Фанера и листовые материалы', 'лист', 'catalog-plywood.jpg'],
    ['mixes', 'Сухие смеси', 'меш.'],
    ['metal', 'Металл и сетка', 'м'],
    ['fasteners', 'Крепёж и кладочные материалы', 'шт.'],
    ['plumbing', 'Сантехника', 'шт.'],
    ['tools', 'Инструмент', 'шт.'],
    ['finishing', 'Краски и сопутствующие материалы', 'шт.'],
    ['aggregates', 'Щебень', 'м³'],
    ['scaffolding', 'Строительные леса', 'компл.']
  ].map(([id, name, defaultUnit, image]) => Object.freeze({
    id, name, defaultUnit, image: image ? `assets/images/${image}` : null
  })));
  const byId = new Map(products.map(product => [product.id, product]));
  const boundedText = (value, limit) => typeof value === 'string' ? value.slice(0, limit) : '';

  function quantityNumber(value, unit) {
    if (!units.includes(unit) || !['string', 'number'].includes(typeof value)) return null;
    const text = String(value).trim();
    if (!/^\d+(?:[.,]\d{1,3})?$/.test(text)) return null;
    const quantity = Number(text.replace(',', '.'));
    if (!(quantity > 0 && quantity <= 9999) || (wholeUnits.has(unit) && !Number.isInteger(quantity))) return null;
    return quantity;
  }
  const validQuantity = (value, unit) => quantityNumber(value, unit) !== null;

  function normalizeCart(value, legacyNotes = '') {
    const cart = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    const notes = boundedText(typeof cart.notes === 'string' ? cart.notes : legacyNotes, 10000);
    const items = [], seen = new Set();
    for (const item of Array.isArray(cart.items) ? cart.items : []) {
      if (!item || !byId.has(item.id) || seen.has(item.id)) continue;
      const quantity = quantityNumber(item.quantity, item.unit);
      if (quantity === null) continue;
      seen.add(item.id);
      items.push({ id: item.id, quantity, unit: item.unit, details: boundedText(item.details, 300) });
    }
    return { items, notes };
  }

  function readCart(raw, legacyNotes = '') {
    try { return normalizeCart(typeof raw === 'string' ? JSON.parse(raw) : null, legacyNotes); }
    catch { return normalizeCart(null, legacyNotes); }
  }

  function addItem(state, id) {
    const product = byId.get(id);
    if (!product || !state || !Array.isArray(state.items)) return false;
    const item = state.items.find(entry => entry && entry.id === id);
    if (item) {
      const quantity = quantityNumber(item.quantity, item.unit);
      if (quantity === null || quantity + 1 > 9999) return false;
      item.quantity = Math.round((quantity + 1) * 1000) / 1000;
    } else {
      state.items.push({ id, quantity: 1, unit: product.defaultUnit, details: '' });
    }
    return true;
  }

  function exportText(state) {
    const { items, notes } = normalizeCart(state);
    const lines = items.map((item, index) => {
      const quantity = String(item.quantity).replace('.', ',');
      const details = item.details.trim();
      return `${index + 1}. ${byId.get(item.id).name} — ${quantity} ${item.unit}${details ? `\n   ${details}` : ''}`;
    });
    return ['ЛИДЕР ЮГ — КОРЗИНА', lines.join('\n\n') || 'В корзине пока нет материалов.',
      ...(notes.trim() ? [`Комментарий к заказу:\n${notes.trim()}`] : []),
      'Подскажите, пожалуйста, что есть в наличии и сколько будет стоить заказ.'].join('\n\n') + '\n';
  }

  const api = Object.freeze({ products, units, validQuantity, readCart, addItem, exportText });
  root.LiderCart = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
