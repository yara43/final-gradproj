export function origin(url) {
  try { const u=new URL(url); return ['https:','http:'].includes(u.protocol) ? u.origin : null; } catch { return null; }
}
// Relations are explicit, directional, HTTPS-only, and scoped to the top origin.
export function inspectFrame(sender,settings={}) {
  const top=origin(sender.tab?.url), frame=sender.origin === 'null' ? null : origin(sender.origin ?? sender.url);
  const list=settings.loginProviders?.[top];
  const providers=top?.startsWith('https://') && Array.isArray(list)
    ? list.filter(v=>typeof v==='string' && v.startsWith('https://') && origin(v)===v) : [];
  const status=!top || !frame ? 'unverified' : frame===top ? 'same-origin' :
    providers.includes(frame) ? 'approved-provider' : 'unexpected-frame';
  return {top,frame,providers,status,enabled:settings.protectionEnabled!==false};
}
