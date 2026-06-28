export function truncateWords(text: string, wordLimit: number = 20): string {
  if (!text) return "";

  const words = text.trim().split(/\s+/);

  if (words.length <= wordLimit) {
    return text;
  }

  return words.slice(0, wordLimit).join(" ") + "...";
}

export function toLower(str: string): string {
  return str.toLowerCase();
}

export function toUpper(str: string): string {
  return str.toUpperCase();
}

export function toTitleCase(str: string): string {
  return str.split(" ").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
}

export function toSentenceCase(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

const currencySymbols: Record<string, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  NGN: '₦',
  JPY: '¥',
  CAD: 'C$',
  AUD: 'A$',
};

export function getCurrencySymbol(currency?: string | null): string {
  if (!currency) return '$';
  const clean = currency.trim().toUpperCase();
  return currencySymbols[clean] || currency;
}

export function formatSalary(meta: any): string {
  if (!meta) return 'Salary not listed';
  const symbol = getCurrencySymbol(meta.currency);

  const formatNum = (num: number) => num >= 1000 ? `${(num / 1000).toFixed(0)}k` : num.toString();

  const min = meta.min ? `${symbol}${formatNum(meta.min)}` : null;
  const max = meta.max ? `${symbol}${formatNum(meta.max)}` : null;

  let typeSuffix = '';
  const period = meta.period || meta.type;
  if (period) {
    const t = String(period).toLowerCase();
    if (t === 'hourly' || t === 'per_hour' || t === 'hour') typeSuffix = '/hr';
    else if (t === 'monthly' || t === 'per_month' || t === 'month') typeSuffix = '/mo';
    else if (t === 'yearly' || t === 'per_year' || t === 'year' || t === 'annually') typeSuffix = '/yr';
    else if (t === 'weekly' || t === 'per_week' || t === 'week') typeSuffix = '/wk';
    else typeSuffix = `/${t}`;
  }

  if (min && max) return `${min} – ${max}${typeSuffix}`;
  if (min) return `${min}+${typeSuffix}`;
  if (max) return `Up to ${max}${typeSuffix}`;
  return 'Salary not listed';
}

export function getImageUrl(path: string | null): string {
  if (!path) return '';
  // Upgrade any http:// absolute URLs to https:// to avoid mixed-content issues
  if (path.startsWith('http://')) {
    if (process.env.NEXT_PUBLIC_ENV !== 'local') {
      return path.replace('http://', 'https://');
    }
    return path; // Locally, just return the http:// path as-is
  }
  if (path.startsWith('https://') || path.startsWith('data:')) {
    return path;
  }
  // Allow local frontend assets to pass through untouched
  if (path.startsWith('/images/') || path.startsWith('/_next/')) {
    return path;
  }
  const rawHost = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'https://localhost:8300';
  // Ensure the host itself is always HTTPS
  const host = process.env.NEXT_PUBLIC_ENV !== 'local' ? rawHost.replace('http://', 'https://') : rawHost;
  if (path.startsWith('/storage')) {
    return `${host}${path}`;
  }
  const cleanPath = path.startsWith('/') ? path.substring(1) : path;
  return `${host}/storage/${cleanPath}`;
}


export function getCategoryTaxonomy(
  categoryId: number | undefined | null,
  categories: any[]
): string {
  if (!categoryId || !Array.isArray(categories) || categories.length === 0) return '';
  const path: string[] = [];
  let currentId: number | null | undefined = categoryId;
  const visited = new Set<number>();

  while (currentId && !visited.has(currentId)) {
    visited.add(currentId);
    const cat = categories.find((c) => c.id === currentId);
    if (cat) {
      path.unshift(cat.name);
      currentId = cat.parent_id;
    } else {
      break;
    }
  }
  return path.join(' > ');
}


export function getCategoryTaxonomyArray(
  categoryId: number | undefined | null,
  categories: any[]
): string[] {
  if (!categoryId || !Array.isArray(categories) || categories.length === 0) return [];
  const path: string[] = [];
  let currentId: number | null | undefined = categoryId;
  const visited = new Set<number>();

  while (currentId && !visited.has(currentId)) {
    visited.add(currentId);
    const cat = categories.find((c) => c.id === currentId);
    if (cat) {
      path.unshift(cat.name);
      currentId = cat.parent_id;
    } else {
      break;
    }
  }
  return path;
}

export function formatNumber(value: number | string): string {
  const num = Number(value);

  if (isNaN(num)) return "0";

  return new Intl.NumberFormat("en-US").format(num);
}

export function formatMoney(
  amount: number | string,
  currency: string = 'USD',
  locale: string = 'en-US'
): string {
  const value = typeof amount === 'string' ? Number(amount) : amount;

  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);
}

export function stripMarkdown(markdown: string | null | undefined): string {
  if (!markdown) return '';
  return markdown
    .replace(/#+\s+/g, '')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    .replace(/`{1,3}(.*?)`{1,3}/g, '$1')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '')
    .replace(/^\s*[-+*]\s+/gm, '')
    .replace(/^\s*\d+\.\s+/gm, '')
    .replace(/^\s*>\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}
