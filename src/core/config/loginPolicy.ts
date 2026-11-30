export function httpOrigin(value: string | undefined) {
  try {const u=new URL(value ?? '');return ['http:','https:'].includes(u.protocol)?u.origin:null;} catch {return null;}
}
export function approvedProviders(page: string | undefined, pairs: Record<string,string[]> = {}) {
  const top=httpOrigin(page);
  const entries=top && top.startsWith('https://') ? pairs[top] : [];
  return Array.isArray(entries) ? entries.filter(v=>typeof v==='string' && v.startsWith('https://') && httpOrigin(v)===v) : [];
}
