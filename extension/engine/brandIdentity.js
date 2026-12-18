import { parseDomainHost } from './domainParser.js';
import { approvedProviders, httpOrigin } from '../config/loginPolicy.js';
const KNOWN_BRANDS = [
  // Identity references only. Do not discount risk on university domains.
  { id: "alex-national-university", name: "Alexandria National University", canonicalDomains: ["anu.edu.eg"], aliases: ["Alex National University", "\u062C\u0627\u0645\u0639\u0629 \u0627\u0644\u0625\u0633\u0643\u0646\u062F\u0631\u064A\u0629 \u0627\u0644\u0623\u0647\u0644\u064A\u0629"], keywords: [], category: "OTHER", mismatchOnly: true },
  { id: "mansoura-university", name: "Mansoura University", canonicalDomains: ["mans.edu.eg"], aliases: ["\u062C\u0627\u0645\u0639\u0629 \u0627\u0644\u0645\u0646\u0635\u0648\u0631\u0629"], keywords: [], category: "OTHER", mismatchOnly: true },
  { id: "fawry", name: "Fawry", canonicalDomains: ["fawry.com"], aliases: ["fawry", "\u0641\u0648\u0631\u064A"], keywords: ["fawry"], category: "FINANCIAL" },
  { id: "banque-misr", name: "Banque Misr", canonicalDomains: ["banquemisr.com"], aliases: ["banque misr", "\u0628\u0646\u0643 \u0645\u0635\u0631"], keywords: ["banquemisr"], category: "FINANCIAL" },
  { id: "bosta", name: "Bosta", canonicalDomains: ["bosta.co"], aliases: ["bosta", "\u0628\u0648\u0633\u0637\u0629"], keywords: ["bosta"], category: "LOGISTICS" },
  { id: "twitter", name: "X / Twitter", canonicalDomains: ["x.com", "twitter.com"], keywords: ["twitter"], category: "SOCIAL", aliases: ["twitter", "x"] },
  {
    id: "vinted",
    name: "Vinted",
    canonicalDomains: [
      "vinted.com",
      "vinted.fr",
      "vinted.de",
      "vinted.co.uk",
      "vinted.es",
      "vinted.it",
      "vinted.pl",
      "vinted.lt",
      "vinted.cz",
      "vinted.nl",
      "vinted.be",
      "vinted.at",
      "vinted.se"
    ],
    aliases: ["vinted", "vinted uk", "vinted marketplace", "vinted fr", "vinted de"],
    keywords: ["vinted", "vintedmarket", "second hand", "wardrobe", "vinted balance"],
    category: "ECOMMERCE"
  },
  {
    id: "jumia",
    name: "Jumia",
    canonicalDomains: [
      "jumia.com",
      "jumia.com.ng",
      "jumia.co.ke",
      "jumia.ma",
      "jumia.ci",
      "jumia.ug",
      "jumia.com.gh",
      "jumia.com.eg"
    ],
    aliases: ["jumia", "jumia store", "jumia online", "jumia online shopping", "jumia market"],
    keywords: ["jumia", "jumia store", "jumia market", "jumia pay"],
    category: "ECOMMERCE"
  },
  {
    id: "paypal",
    name: "PayPal",
    canonicalDomains: ["paypal.com", "paypal-objects.com", "paypal.me", "paypal-community.com"],
    knownAuthDomains: ["www.paypal.com/signin", "paypal.com/auth"],
    knownPaymentDomains: ["checkout.paypal.com", "paypal.com/checkout"],
    aliases: ["paypal", "paypal inc", "paypal security"],
    keywords: ["paypal", "paypaii", "paypai", "paypal balance", "send money"],
    category: "FINANCIAL"
  },
  {
    id: "google",
    name: "Google / Gmail",
    canonicalDomains: ["google.com", "google.co.uk", "google.ca", "gmail.com", "accounts.google.com", "gstatic.com", "googleusercontent.com"],
    knownAuthDomains: ["accounts.google.com"],
    aliases: ["google", "gmail", "google workspace", "google account"],
    keywords: ["google", "gmail", "g00gle", "goog1e", "google sign in"],
    category: "TECH"
  },
  {
    id: "microsoft",
    name: "Microsoft / Outlook / Office",
    canonicalDomains: ["microsoft.com", "cloud.microsoft", "live.com", "office.com", "office365.com", "outlook.com", "microsoftonline.com", "msn.com", "sharepoint.com"],
    knownAuthDomains: ["login.microsoftonline.com", "login.live.com"],
    aliases: ["microsoft", "outlook", "office 365", "microsoft 365"],
    keywords: ["microsoft", "outlook", "office365", "micros0ft", "ms-online"],
    category: "TECH"
  },
  {
    id: "apple",
    name: "Apple / iCloud",
    canonicalDomains: ["apple.com", "icloud.com", "appleid.apple.com", "itunes.com"],
    knownAuthDomains: ["appleid.apple.com"],
    aliases: ["apple", "icloud", "apple id", "apple account"],
    keywords: ["apple", "icloud", "appl-id", "apple-id", "apple id sign in"],
    category: "TECH"
  },
  {
    id: "amazon",
    name: "Amazon",
    canonicalDomains: ["amazon.com", "amazon.co.uk", "amazon.de", "aws.amazon.com", "media-amazon.com"],
    aliases: ["amazon", "aws", "amazon prime"],
    keywords: ["amazon", "amaz0n", "amazon prime", "amazon order"],
    category: "ECOMMERCE"
  },
  {
    id: "netflix",
    name: "Netflix",
    canonicalDomains: ["netflix.com", "nflxvideo.net", "netflix.net"],
    aliases: ["netflix", "netflix streaming"],
    keywords: ["netflix", "netf1ix", "netflix account", "netflix billing"],
    category: "TECH"
  },
  {
    id: "chase",
    name: "Chase Bank",
    canonicalDomains: ["chase.com", "jpmorganchase.com"],
    aliases: ["chase", "jpmorgan chase", "chase online"],
    keywords: ["chase", "chase bank", "chase online", "jpmorgan"],
    category: "FINANCIAL"
  },
  {
    id: "wellsfargo",
    name: "Wells Fargo",
    canonicalDomains: ["wellsfargo.com"],
    aliases: ["wells fargo", "wf bank"],
    keywords: ["wellsfargo", "wells fargo", "wf online"],
    category: "FINANCIAL"
  },
  {
    id: "bankofamerica",
    name: "Bank of America",
    canonicalDomains: ["bankofamerica.com", "bofa.com"],
    aliases: ["bank of america", "bofa"],
    keywords: ["bankofamerica", "bofa", "bofa online banking"],
    category: "FINANCIAL"
  },
  {
    id: "meta",
    name: "Meta / Facebook / Instagram",
    canonicalDomains: ["facebook.com", "fb.com", "instagram.com", "meta.com", "messenger.com", "whatsapp.com"],
    aliases: ["facebook", "instagram", "meta", "whatsapp"],
    keywords: ["facebook", "instagram", "meta", "fb login"],
    category: "SOCIAL"
  },
  {
    id: "binance",
    name: "Binance",
    canonicalDomains: ["binance.com", "binance.us", "bnbstatic.com"],
    aliases: ["binance", "binance exchange"],
    keywords: ["binance", "binance wallet", "bnb"],
    category: "CRYPTO"
  },
  {
    id: "coinbase",
    name: "Coinbase",
    canonicalDomains: ["coinbase.com", "pro.coinbase.com"],
    aliases: ["coinbase", "coinbase exchange"],
    keywords: ["coinbase", "c0inbase", "coinbase wallet"],
    category: "CRYPTO"
  },
  {
    id: "github",
    name: "GitHub",
    canonicalDomains: ["github.com", "github.io", "githubusercontent.com", "github.blog"],
    aliases: ["github", "github inc"],
    keywords: ["github", "g1thub", "github sign in"],
    category: "TECH"
  },
  {
    id: "stripe",
    name: "Stripe",
    canonicalDomains: ["stripe.com", "checkout.stripe.com", "stripe.network"],
    aliases: ["stripe", "stripe payments"],
    keywords: ["stripe", "stripe checkout", "powered by stripe"],
    category: "FINANCIAL"
  },
  {
    id: "steam",
    name: "Steam / Valve",
    canonicalDomains: ["steampowered.com", "steamcommunity.com", "valvesoftware.com"],
    aliases: ["steam", "valve", "steam community"],
    keywords: ["steam", "steam community", "steam login", "steam guard"],
    category: "TECH"
  },
  {
    id: "docusign",
    name: "DocuSign",
    canonicalDomains: ["docusign.com", "docusign.net"],
    aliases: ["docusign", "docusign inc"],
    keywords: ["docusign", "sign document", "docusign envelope"],
    category: "PRODUCTIVITY"
  },
  {
    id: "dhl",
    name: "DHL Express",
    canonicalDomains: ["dhl.com", "dhl.de", "dhl.co.uk", "dhl-express.com"],
    aliases: ["dhl", "dhl express"],
    keywords: ["dhl", "dhl tracking", "dhl delivery", "shipment delivery"],
    category: "LOGISTICS"
  }
];
const FREE_HOSTING_PROVIDERS = {
  "netlify.app": "Netlify App Hosting",
  "vercel.app": "Vercel Platform",
  "firebaseapp.com": "Google Firebase",
  "web.app": "Google Firebase Web",
  "pages.dev": "Cloudflare Pages",
  "workers.dev": "Cloudflare Workers",
  "github.io": "GitHub Pages",
  "gitlab.io": "GitLab Pages",
  "glitch.me": "Glitch Hosting",
  "render.com": "Render Cloud",
  "onrender.com": "Render Cloud App",
  "surge.sh": "Surge Static Web",
  "herokuapp.com": "Heroku Cloud",
  "supabase.co": "Supabase Storage/Auth",
  "s3.amazonaws.com": "AWS S3 Bucket",
  "blob.core.windows.net": "Azure Blob Storage",
  "000webhostapp.com": "000Webhost Free Tier",
  "weebly.com": "Weebly Free Site",
  "wixsite.com": "Wix Free Subdomain",
  "sites.google.com": "Google Sites Free",
  "godaddysites.com": "GoDaddy Free Site Builder"
};
function sharedHost(hostname) {
  const host = hostname.trim().toLowerCase().replace(/\.$/, "");
  return Object.keys(FREE_HOSTING_PROVIDERS).find(
    (provider) => host.endsWith("." + provider)
  );
}
function extractRegisteredDomain(hostname) {
  return parseDomainHost(hostname).registeredDomain;
}
function normalizeIdentity(text) {
  return text.normalize("NFKC").toLowerCase().replace(/[\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed]/gu, "").replace(/[أإآ]/gu, "\u0627").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}
function claimsLoginIdentity(text, name) {
  const prefixes = ["sign in to", "log in to", "login to", "\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0627\u0644\u0649", "\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0627\u0644\u0649 \u062D\u0633\u0627\u0628", "\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0644\u062D\u0633\u0627\u0628"];
  const suffixes = ["login", "sign in", "account login", "login verification", "account verification", "security verification", "\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644"];
  return prefixes.some((prefix) => text === `${prefix} ${name}`) || suffixes.some((suffix) => text === `${name} ${suffix}`);
}
function matchesBrandHost(host, domains) {
  return domains.some((domain) => host === domain || host.endsWith("." + domain));
}
function isApprovedBrandLogin(candidate, formMeta, pageUrl, loginProviders) {
  const allowed = approvedProviders(pageUrl, loginProviders);
  if (!allowed.length || !candidate.hasIdentityClaim) return false;
  const forms = (formMeta?.suspiciousForms ?? []).filter((form) => form.hasPasswordField || form.has2FAField);
  return forms.length > 0 && forms.every((form) => {
    const origin = httpOrigin(form.action);
    if (!origin || !allowed.includes(origin) || form.method.toUpperCase() !== "POST") return false;
    const host = new URL(origin).hostname;
    return matchesBrandHost(host, candidate.canonicalDomains) && !sharedHost(host) || (candidate.knownAuthDomains ?? []).some((domain) => httpOrigin("https://" + domain) === origin);
  });
}
function inferBrandIdentity(hostname, pageTitle, visibleTokens = [], formMeta, socialMeta, customBrands = KNOWN_BRANDS) {
  const host = hostname.trim().toLowerCase().replace(/\.$/, "");
  const provider = sharedHost(host);
  const tenant = provider ? host.slice(0, -(provider.length + 1)) : host;
  const rawTitle = pageTitle || "";
  const title = normalizeIdentity(rawTitle);
  const titleParts = rawTitle.split(/\s+(?:[|·–—-])\s+/u).map(normalizeIdentity);
  const primary = normalizeIdentity(socialMeta?.primaryHeading ?? "");
  const headings = visibleTokens.map(normalizeIdentity);
  const forms = (formMeta?.suspiciousForms ?? []).filter((form) => form.hasPasswordField || form.has2FAField);
  const labels = [
    ...forms.flatMap((form) => form.identityLabels ?? []),
    ...formMeta?.credentialIdentityLabels ?? []
  ].map(normalizeIdentity);
  const rows = customBrands.map((brand) => {
    const names = [brand.id, ...brand.aliases, brand.name].map(normalizeIdentity).filter(Boolean);
    const hostMatch = [brand.id, ...brand.keywords].some((keyword) => keyword.length >= 3 && tenant.includes(keyword.toLowerCase().replace(/\s+/g, "")));
    const formClaim = labels.some((label) => names.some((name) => claimsLoginIdentity(label, name) || name.length > 1 && label === name));
    const titleClaim = names.some((name) => claimsLoginIdentity(title, name)) || titleParts.length === 2 && names.includes(titleParts[1]) && names.some((name) => claimsLoginIdentity(titleParts[0], name));
    const official = provider ? brand.canonicalDomains.includes(host) && host !== provider : matchesBrandHost(host, brand.canonicalDomains);
    const mentioned = [title, ...headings].some((text) => names.some((name) => text === name || name.length > 1 && ` ${text} `.includes(` ${name} `)));
    const titleMention = names.some((name) => name.length > 1 && title === name);
    const pageClaim = titleMention && names.some((name) => name.length > 1 && name === primary);
    return { brand, pageClaim, formClaim, titleClaim, titleMention, hostMatch, official, mentioned };
  }).sort((a, b) => a.brand.id.localeCompare(b.brand.id));
  const owner = rows.find((row2) => row2.official);
  const formClaims = rows.filter((row2) => row2.formClaim);
  const titleClaims = rows.filter((row2) => row2.titleClaim);
  const pageClaims = rows.filter((item) => item.pageClaim);
  const hasLogin = forms.length > 0 || formMeta?.hasPasswordInput;
  const competing = formClaims.length ? void 0 : hasLogin && titleClaims.length === 1 ? titleClaims[0] : (owner || hasLogin) && !titleClaims.length && pageClaims.length === 1 ? pageClaims[0] : void 0;
  const row = competing ?? (formClaims.length === 1 ? formClaims[0] : void 0) ?? owner ?? (titleClaims.length === 1 ? titleClaims[0] : void 0) ?? rows.find((row2) => row2.titleMention) ?? rows.find((row2) => row2.hostMatch);
  if (!row) return null;
  const hasIdentityClaim = row === competing || formClaims.length === 1 && row.formClaim || formClaims.length === 0 && titleClaims.length === 1 && row.titleClaim;
  return {
    candidateName: row.brand.name,
    confidence: row.official ? 0.99 : 0.85,
    source: row.official ? "KNOWN_REGISTRY" : row.formClaim ? "LOGIN_TEXT" : row.titleClaim || row.titleMention ? "DOCUMENT_TITLE" : "HOSTNAME_TOKEN",
    isKnownBrand: true,
    knownBrandId: row.brand.id,
    hasIdentityClaim,
    domainOwnerId: owner?.brand.id,
    mentionedBrandIds: rows.filter((r) => r.mentioned).map((r) => r.brand.id),
    canonicalDomains: row.brand.canonicalDomains,
    knownAuthDomains: row.brand.knownAuthDomains,
    evidence: [row.official ? "Official domain" : row.formClaim ? "Brand claim inside credential form" : row.pageClaim ? "Page title and visible main heading agree" : row.titleClaim ? "Page title claims a brand login" : row.titleMention ? "Brand name in page title" : "Brand token in hostname"]
  };
}
function evaluateBrandDomainMismatch(hostname, candidate, formMeta, pageUrl, loginProviders) {
  if (!candidate) return null;
  const cleanHostname = hostname.toLowerCase().trim().replace(/\.$/, "");
  const provider = sharedHost(cleanHostname);
  const matchedFreeHosting = provider ? FREE_HOSTING_PROVIDERS[provider] : void 0;
  const isOfficial = provider ? candidate.canonicalDomains.includes(cleanHostname) : matchesBrandHost(cleanHostname, candidate.canonicalDomains);
  if (isOfficial) {
    return {
      candidate,
      isOfficial: true,
      isSubdomainAbuse: false,
      isFreeHostingAbuse: false,
      isCombosquat: false,
      details: `Official verified ${candidate.candidateName} domain (${cleanHostname}).`
    };
  }
  if (!candidate.hasIdentityClaim || isApprovedBrandLogin(candidate, formMeta, pageUrl, loginProviders)) {
    return null;
  }
  if (matchedFreeHosting) {
    return {
      candidate,
      isOfficial: false,
      isSubdomainAbuse: true,
      isFreeHostingAbuse: true,
      isCombosquat: true,
      freeHostingProvider: matchedFreeHosting,
      details: `Page represents ${candidate.candidateName} hosted on third-party cloud platform (${matchedFreeHosting}) rather than official domain.`
    };
  }
  const isCombosquat = cleanHostname.includes(candidate.candidateName.toLowerCase().replace(/[^a-z0-9]/g, ""));
  return {
    candidate,
    isOfficial: false,
    isSubdomainAbuse: cleanHostname.split(".").length > 2,
    isFreeHostingAbuse: false,
    isCombosquat,
    details: `Page claims identity "${candidate.candidateName}" but is hosted on unrelated domain (${cleanHostname}).`
  };
}
function evaluateBrandImpersonation(hostname, pageTitle, visibleTokens = [], formMeta, socialMeta, customBrands = KNOWN_BRANDS, pageUrl, loginProviders) {
  const candidate = inferBrandIdentity(hostname, pageTitle, visibleTokens, formMeta, socialMeta, customBrands);
  if (!candidate) return null;
  const evalResult = evaluateBrandDomainMismatch(hostname, candidate, formMeta, pageUrl, loginProviders);
  if (!evalResult) return null;
  if (evalResult.isOfficial && customBrands.some((b) => b.id === candidate.knownBrandId && b.mismatchOnly)) return null;
  const matchedBrand = customBrands.find((b) => b.name === candidate.candidateName) || {
    id: candidate.candidateName.toLowerCase().replace(/[^a-z0-9]/g, ""),
    name: candidate.candidateName,
    canonicalDomains: candidate.canonicalDomains,
    aliases: [candidate.candidateName],
    keywords: [candidate.candidateName.toLowerCase()],
    category: "OTHER"
  };
  return {
    brand: matchedBrand,
    isOfficial: evalResult.isOfficial,
    isSubdomainAbuse: evalResult.isSubdomainAbuse,
    isFreeHostingAbuse: evalResult.isFreeHostingAbuse,
    isCombosquat: evalResult.isCombosquat,
    isHomoglyphOrTypo: false,
    freeHostingProvider: evalResult.freeHostingProvider,
    identityEvidence: candidate.evidence[0],
    details: evalResult.details
  };
}
export {
  FREE_HOSTING_PROVIDERS,
  KNOWN_BRANDS,
  evaluateBrandDomainMismatch,
  evaluateBrandImpersonation,
  extractRegisteredDomain,
  inferBrandIdentity,
  sharedHost
};
