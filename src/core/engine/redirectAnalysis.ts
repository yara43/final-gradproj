import { DetectionSignal, RedirectAnalysisData } from '../types';
import { KNOWN_URL_SHORTENERS } from '../config/brands';

/**
 * Analyzes navigation redirect chains and URL shorteners
 */
import { approvedProviders } from '../config/loginPolicy';
import { parseDomainHost } from './domainParser';

// Evaluate every recorded origin. A shared site never grants permission to send credentials.
function relatedRoute(data: RedirectAnalysisData, page: string, providers: Record<string,string[]>) {
  try {
    if (data.hopCount !== data.hops.length || data.hasShortener || data.hasUrlShortener) return null;
    const end = new URL(page);
    const hops = data.hops.map(h => new URL(h.url));
    if (hops[0].href !== new URL(data.initialUrl).href ||
        hops[hops.length-1].href !== new URL(data.finalUrl).href ||
        new URL(data.finalUrl).origin !== end.origin) return null;
    const approved = approvedProviders(end.origin, providers);
    const site = parseDomainHost(end.hostname).registeredDomain;
    let related = false;
    for (const hop of hops) {
      if (hop.protocol !== 'https:' || hop.username || hop.password ||
          KNOWN_URL_SHORTENERS.some(s => hop.hostname === s || hop.hostname.endsWith('.' + s))) return null;
      if (hop.origin === end.origin || approved.includes(hop.origin)) continue;
      if (hop.port !== end.port || parseDomainHost(hop.hostname).registeredDomain !== site) return null;
      related = true;
    }
    return related ? 'same-site' : 'same-origin or approved';
  } catch { return null; }
}

export function analyzeRedirectChain(redirectData?: RedirectAnalysisData | null, currentPage = "", providers: Record<string,string[]> = {}, isLogin = Boolean(currentPage)): DetectionSignal[] {
  const signals: DetectionSignal[] = [];
  if (!redirectData || !redirectData.hops || redirectData.hops.length <= 1) {
    return signals;
  }

  const hopCount = redirectData.hopCount || redirectData.hops.length;
  
  // 1. Long Redirect Chain (>= 3 hops)
  if (hopCount >= 3) {
    const route = currentPage && relatedRoute(redirectData, currentPage, isLogin ? providers : {});
    if (route) {
      if (route === 'same-site') signals.push({
        id: isLogin ? 'SIGNAL_RELATED_LOGIN_REDIRECT' : 'SIGNAL_RELATED_SITE_REDIRECT', category: 'REDIRECT_CHAIN',
        type: 'MULTI_HOP_REDIRECT_CHAIN', severity: 'LOW', weight: 6, confidence: 0.5,
        title: isLogin ? 'Login navigation across related HTTPS origins' : 'Navigation across related HTTPS origins',
        description: 'The chain includes a related subdomain. Form destinations are verified separately.',
        evidence: { hopCount }
      });
      return signals;
    }
    signals.push({
      id: 'SIGNAL_LONG_REDIRECT_CHAIN',
      category: 'REDIRECT_CHAIN',
      type: 'MULTI_HOP_REDIRECT_CHAIN',
      severity: hopCount >= 4 ? 'HIGH' : 'MEDIUM',
      weight: hopCount >= 4 ? 30 : 22,
      title: `Multi-Hop Navigation Redirect Chain (${hopCount} hops)`,
      description: `Navigation included ${hopCount} recorded locations. Verify the destination before entering sensitive data.`,
      confidence: 0.88,
      evidence: {
        hopCount,
        hops: redirectData.hops.map(h => h.url)
      }
    });
  }

  // 2. URL Shortener Used as Gateway
  let initialHost = '';
  try {
    const parsed = new URL(redirectData.initialUrl);
    initialHost = parsed.hostname.toLowerCase();
  } catch {
    initialHost = redirectData.initialUrl;
  }

  const isShortener = KNOWN_URL_SHORTENERS.some(s => initialHost === s || initialHost.endsWith('.' + s));
  if (isShortener) {
    signals.push({
      id: 'SIGNAL_SHORTENER_REDIRECT',
      category: 'REDIRECT_CHAIN',
      type: 'URL_SHORTENER_INTERMEDIARY',
      severity: 'LOW',
      weight: 12,
      title: `URL Shortener Intermediary (${initialHost})`,
      description: `Traffic routed through a public URL shortening service (${initialHost}) which masks the destination domain.`,
      confidence: 0.85,
      evidence: {
        shortenerDomain: initialHost,
        destinationUrl: redirectData.finalUrl
      }
    });
  }

  return signals;
}
