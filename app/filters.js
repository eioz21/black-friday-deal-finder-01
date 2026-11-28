// Bargain Atlas — search, filter and sort logic for the deal list.
// Pure functions only: no DOM here, so the same rules drive the list view
// and the counts shown above it.

/** Discount percent of a deal, rounded to a whole number (0-100). */
export function discountPct(deal) {
  if (!deal.usual_price || deal.usual_price <= deal.price) return 0;
  return Math.round(((deal.usual_price - deal.price) / deal.usual_price) * 100);
}

/** Dollars saved on a deal. */
export function saving(deal) {
  return Math.max(0, deal.usual_price - deal.price);
}

/** Human label for a deal-signal value. */
export function signalLabel(signal) {
  return { new_low: 'New low', strong: 'Strong deal', routine: 'Routine sale', inflated: 'Inflated list' }[signal] || signal;
}

/** Rank for "best signal" sorting: a new low beats a strong deal, and so on. */
export const SIGNAL_RANK = { new_low: 0, strong: 1, routine: 2, inflated: 3 };

/** A price as $123.45 (whole dollars stay whole: $65). */
export function formatPrice(value) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}

/** A checked_at timestamp as "28 Nov 2026, 11:06 WIB".
 * The stored stamps carry a +07:00 offset, so the wall-clock time in the
 * string IS the WIB time — read it straight from the string instead of
 * converting through Date, which would shift it to UTC. */
export function formatChecked(checkedAt) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(String(checkedAt));
  if (!m) return checkedAt;
  const month = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(m[2]) - 1];
  return `${Number(m[3])} ${month} ${m[1]}, ${m[4]}:${m[5]} WIB`;
}

/** Where a price was read, in shopper words. */
export function sourceLabel(source) {
  return source === 'store' ? "Store's own page" : 'deals.make.fun listing';
}

/**
 * Filter deals by the toolbar state.
 * query matches product, store or category (case-insensitive, any word);
 * tier is a minimum discount percent ('' = any).
 */
export function filterDeals(deals, { query = '', category = '', store = '', tier = '' } = {}) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const minPct = tier === '' ? 0 : Number(tier);
  return deals.filter((deal) => {
    if (category && deal.category !== category) return false;
    if (store && deal.store !== store) return false;
    if (discountPct(deal) < minPct) return false;
    if (words.length) {
      const hay = `${deal.product} ${deal.store} ${deal.category}`.toLowerCase();
      if (!words.every((w) => hay.includes(w))) return false;
    }
    return true;
  });
}

/**
 * Sort a deal list. Keys: discount (biggest % first), price (lowest first),
 * signal (best signal first, then biggest discount), savings (most $ first).
 * Returns a new array; the input is untouched.
 */
export function sortDeals(deals, key = 'discount') {
  const list = [...deals];
  if (key === 'price') return list.sort((a, b) => a.price - b.price || discountPct(b) - discountPct(a));
  if (key === 'signal') {
    return list.sort((a, b) =>
      (SIGNAL_RANK[a.signal] ?? 9) - (SIGNAL_RANK[b.signal] ?? 9) || discountPct(b) - discountPct(a));
  }
  if (key === 'savings') return list.sort((a, b) => saving(b) - saving(a));
  return list.sort((a, b) => discountPct(b) - discountPct(a) || a.price - b.price);
}

/** Distinct values of a field, in alphabetical order, for building filter menus. */
export function distinctValues(deals, field) {
  return [...new Set(deals.map((d) => d[field]))].sort((a, b) => a.localeCompare(b));
}
