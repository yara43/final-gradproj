
import { parseDomainHost } from './domainParser';

export function parseHttpUrl(
  value: string,
  base?: string
): URL | null {
  try {
    const url = new URL(value, base);
    return url.protocol === 'http:' ||
      url.protocol === 'https:' ? url : null;
  } catch {
    return null;
  }
}

export function isSameSite(a: URL, b: URL): boolean {
  return a.protocol === b.protocol &&
    parseDomainHost(a.hostname).registeredDomain ===
    parseDomainHost(b.hostname).registeredDomain;
}
