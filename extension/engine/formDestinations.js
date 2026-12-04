import { parseDomainHost } from './domainParser.js';
function parseHttpUrl(value, base) {
  try {
    const url = new URL(value, base);
    return url.protocol === "http:" || url.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}
function isSameSite(a, b) {
  return a.protocol === b.protocol && parseDomainHost(a.hostname).registeredDomain === parseDomainHost(b.hostname).registeredDomain;
}
export {
  isSameSite,
  parseHttpUrl
};
