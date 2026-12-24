// Produto pelo código de barras, no Open Food Facts (base aberta, licença ODbL). Só o número do código sai do aparelho.
const API = 'https://world.openfoodfacts.org/api/v2/product/';
const FIELDS = 'product_name,product_name_pt,brands,serving_size,serving_quantity,nutriments';
const TIMEOUT_MS = 12000;

const number = (v) => (v === '' || v === null || v === undefined || !Number.isFinite(Number(v)) || Number(v) < 0 ? null : Number(v));
const text = (v) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');

// "20 g (1 colher de sopa)" → "colher de sopa"; "30 g (4 biscoitos)" → "4 biscoitos".
function portionName(size) {
  const inside = text(size).match(/\(([^)]+)\)/)?.[1] || '';
  const name = inside.replace(/^1\s+(?=\D)/, '').trim();
  return !name || name.length > 24 || /^[\d.,]+\s*(g|ml|l|kg)?$/i.test(name) ? '' : name;
}

// Do formato da base para o do app: valores por 100 g (ou 100 ml) e a porção do rótulo.
// Devolve { name, food }; food é null quando faltam números ou eles são impossíveis (quem cadastra são pessoas).
export function readProduct(raw) {
  const p = raw || {};
  const n = p.nutriments || {};
  const brand = text(text(p.brands).split(',')[0]);
  let name = text(p.product_name_pt) || text(p.product_name);
  if (brand && !name.toLowerCase().includes(brand.toLowerCase())) name = name ? `${name} (${brand})` : brand;
  name = name.slice(0, 60).trim();

  const kj = number(n['energy-kj_100g']) ?? number(n.energy_100g);
  const values = {
    kcal: number(n['energy-kcal_100g']) ?? (kj === null ? null : kj / 4.184),
    p: number(n.proteins_100g),
    c: number(n.carbohydrates_100g),
    f: number(n.fat_100g),
  };
  const ok = Object.values(values).every((v) => v !== null) && values.kcal <= 950 && values.p + values.c + values.f <= 105;
  const serving = number(p.serving_quantity);
  const known = serving >= 1 && serving <= 1000;
  return { name, food: ok ? { ...values, measures: [{ label: (known && portionName(p.serving_size)) || 'porção', g: known ? serving : 100 }] } : null };
}

// null = a base não tem esse código. Sem internet ou base fora do ar: dá erro.
export async function findProduct(code) {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${API}${code}.json?fields=${FIELDS}`, { signal: stop.signal });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!data.product) return null;
    const found = readProduct(data.product);
    return found.name || found.food ? found : null;
  } finally {
    clearTimeout(timer);
  }
}
