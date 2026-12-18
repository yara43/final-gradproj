(() => {
  // extension/config/loginPolicy.js
  function httpOrigin(value) {
    try {
      const u = new URL(value ?? "");
      return ["http:", "https:"].includes(u.protocol) ? u.origin : null;
    } catch {
      return null;
    }
  }
  function approvedProviders(page, pairs = {}) {
    const top = httpOrigin(page);
    const entries = top && top.startsWith("https://") ? pairs[top] : [];
    return Array.isArray(entries) ? entries.filter((v) => typeof v === "string" && v.startsWith("https://") && httpOrigin(v) === v) : [];
  }

  // extension/background/loginFrameInspector.js
  function origin(url) {
    try {
      const u = new URL(url);
      return ["https:", "http:"].includes(u.protocol) ? u.origin : null;
    } catch {
      return null;
    }
  }
  function inspectFrame(sender, settings = {}) {
    const top = origin(sender.tab?.url), frame = sender.origin === "null" ? null : origin(sender.origin ?? sender.url);
    const providers = approvedProviders(top ?? void 0, settings.loginProviders);
    const status = !top || !frame ? "unverified" : frame === top ? "same-origin" : providers.includes(frame) ? "approved-provider" : "unexpected-frame";
    return { top, frame, providers, status, enabled: settings.protectionEnabled !== false };
  }

  // extension/config/brands.js
  var DEFAULT_PROTECTED_BRANDS = [
    { id: "twitter", name: "X / Twitter", canonicalDomains: ["x.com", "twitter.com"], keywords: ["twitter"], category: "SOCIAL" },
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
      keywords: ["vinted", "vintedmarket", "vinted-market", "secondhand", "vinted-verify"],
      category: "ECOMMERCE"
    },
    {
      id: "paypal",
      name: "PayPal",
      canonicalDomains: ["paypal.com", "paypal-objects.com", "paypal.me", "paypal-community.com"],
      keywords: ["paypal", "paypaii", "paypai", "paypal-verify", "paypal-security"],
      category: "FINANCIAL"
    },
    {
      id: "stripe",
      name: "Stripe",
      canonicalDomains: ["stripe.com", "checkout.stripe.com", "stripe.network"],
      keywords: ["stripe", "stripe-checkout", "stripe-auth"],
      category: "FINANCIAL"
    },
    {
      id: "steam",
      name: "Steam / Valve",
      canonicalDomains: ["steampowered.com", "steamcommunity.com", "valvesoftware.com"],
      keywords: ["steam", "steamcommunity", "steam-login", "steamguard"],
      category: "TECH"
    },
    {
      id: "docusign",
      name: "DocuSign",
      canonicalDomains: ["docusign.com", "docusign.net"],
      keywords: ["docusign", "docusign-sign", "docusign-envelope"],
      category: "PRODUCTIVITY"
    },
    {
      id: "dhl",
      name: "DHL Express",
      canonicalDomains: ["dhl.com", "dhl.de", "dhl.co.uk"],
      keywords: ["dhl", "dhl-tracking", "dhl-delivery"],
      category: "OTHER"
    },
    {
      id: "google",
      name: "Google / Gmail",
      canonicalDomains: ["google.com", "google.co.uk", "google.ca", "gmail.com", "accounts.google.com", "gstatic.com", "googleusercontent.com"],
      keywords: ["google", "gmail", "g00gle", "goog1e", "google-verify", "google-security"],
      category: "TECH"
    },
    {
      id: "microsoft",
      name: "Microsoft / Outlook / Office",
      canonicalDomains: ["microsoft.com", "cloud.microsoft", "live.com", "office.com", "office365.com", "outlook.com", "microsoftonline.com", "msn.com", "sharepoint.com"],
      keywords: ["microsoft", "outlook", "office365", "micros0ft", "ms-online", "office-update"],
      category: "TECH"
    },
    {
      id: "apple",
      name: "Apple / iCloud",
      canonicalDomains: ["apple.com", "icloud.com", "appleid.apple.com", "itunes.com"],
      keywords: ["apple", "icloud", "appl-id", "apple-id", "apple-support", "icloud-find"],
      category: "TECH"
    },
    {
      id: "amazon",
      name: "Amazon",
      canonicalDomains: ["amazon.com", "amazon.co.uk", "amazon.de", "aws.amazon.com", "media-amazon.com"],
      keywords: ["amazon", "amaz0n", "amazon-order", "amazon-security", "aws-login"],
      category: "ECOMMERCE"
    },
    {
      id: "netflix",
      name: "Netflix",
      canonicalDomains: ["netflix.com", "nflxvideo.net"],
      keywords: ["netflix", "netf1ix", "netflix-verify", "netflix-billing"],
      category: "TECH"
    },
    {
      id: "chase",
      name: "Chase Bank",
      canonicalDomains: ["chase.com", "jpmorganchase.com"],
      keywords: ["chase", "chase-online", "chase-security", "chase-verify"],
      category: "FINANCIAL"
    },
    {
      id: "wellsfargo",
      name: "Wells Fargo",
      canonicalDomains: ["wellsfargo.com"],
      keywords: ["wellsfargo", "wells-fargo", "wf-online", "wellsfargo-verify"],
      category: "FINANCIAL"
    },
    {
      id: "bankofamerica",
      name: "Bank of America",
      canonicalDomains: ["bankofamerica.com", "bofa.com"],
      keywords: ["bankofamerica", "bofa", "bofa-security", "bankofamerica-login"],
      category: "FINANCIAL"
    },
    {
      id: "facebook",
      name: "Meta / Facebook / Instagram",
      canonicalDomains: ["facebook.com", "fb.com", "instagram.com", "meta.com", "messenger.com"],
      keywords: ["facebook", "instagram", "faceb00k", "fb-verify", "meta-auth"],
      category: "SOCIAL"
    },
    {
      id: "binance",
      name: "Binance",
      canonicalDomains: ["binance.com", "binance.us", "bnbstatic.com"],
      keywords: ["binance", "binance-auth", "binance-verify", "binance-wallet"],
      category: "CRYPTO"
    },
    {
      id: "coinbase",
      name: "Coinbase",
      canonicalDomains: ["coinbase.com", "pro.coinbase.com"],
      keywords: ["coinbase", "c0inbase", "coinbase-login", "coinbase-verify"],
      category: "CRYPTO"
    },
    {
      id: "github",
      name: "GitHub",
      canonicalDomains: ["github.com", "github.io", "githubusercontent.com", "github.blog"],
      keywords: ["github", "g1thub", "github-login", "github-auth"],
      category: "TECH"
    },
    {
      id: "dropbox",
      name: "Dropbox",
      canonicalDomains: ["dropbox.com", "dropboxstatic.com"],
      keywords: ["dropbox", "dr0pbox", "dropbox-verify", "dropbox-share"],
      category: "TECH"
    }
  ];
  var DEFAULT_ALLOWLIST = [
    "google.com",
    "accounts.google.com",
    "mail.google.com",
    "microsoft.com",
    "login.microsoftonline.com",
    "apple.com",
    "appleid.apple.com",
    "amazon.com",
    "paypal.com",
    "github.com",
    "cloudflare.com",
    "wikipedia.org",
    "mozilla.org",
    "developer.chrome.com",
    "nytimes.com",
    "bbc.com",
    "cnn.com",
    "stackexchange.com",
    "stackoverflow.com"
  ];
  var DEMO_KNOWN_MALICIOUS_DOMAINS = [
    "paypal-security-verification-login.com",
    "secure-apple-id-verify.online",
    "accounts-google-auth-login.xyz",
    "chase-online-banking-alert.click",
    "netflix-payment-failed-update.top",
    "binance-wallet-synchronize.cfd",
    "microsoft-365-passcode-reset.vip"
  ];
  var KNOWN_URL_SHORTENERS = [
    "bit.ly",
    "tinyurl.com",
    "t.co",
    "goo.gl",
    "is.gd",
    "buff.ly",
    "ow.ly",
    "cutt.ly",
    "rebrand.ly",
    "shorte.st",
    "tiny.cc",
    "bc.vc"
  ];

  // extension/config/rules.js
  var SUSPICIOUS_KEYWORDS = [
    "login",
    "signin",
    "sign-in",
    "log-in",
    "verify",
    "verification",
    "verif",
    "security",
    "secure",
    "account",
    "acc-update",
    "update-account",
    "manage-account",
    "recover",
    "recovery",
    "unlock",
    "unusual-activity",
    "billing",
    "payment",
    "invoice",
    "credit-card",
    "wallet",
    "seed-phrase",
    "private-key",
    "auth",
    "authenticate",
    "2fa",
    "session",
    "confirm",
    "suspend",
    "suspended",
    "re-login",
    "password-reset",
    "passcode",
    "webscr",
    "cmd=_login-run",
    "portal",
    "client-area",
    "customer-service",
    "support-ticket"
  ];
  var HIGH_RISK_TLDS = [
    "xyz",
    "top",
    "click",
    "link",
    "work",
    "gq",
    "cf",
    "ml",
    "ga",
    "tk",
    "surf",
    "icu",
    "cam",
    "buzz",
    "rest",
    "fit",
    "monster",
    "vip",
    "quest",
    "sbs",
    "cfd",
    "live",
    "online",
    "site",
    "pw"
  ];
  var HOMOGLYPH_MAP = {
    "\u0430": "a",
    // Cyrillic small letter a
    "\u0441": "c",
    // Cyrillic small letter es
    "\u0435": "e",
    // Cyrillic small letter ie
    "\u043E": "o",
    // Cyrillic small letter o
    "\u0440": "p",
    // Cyrillic small letter er
    "\u0455": "s",
    // Cyrillic small letter dze
    "\u0501": "d",
    // Cyrillic small letter komi de
    "\u051B": "q",
    // Cyrillic small letter san
    "\u0456": "i",
    // Ukrainian-Byelorussian i
    "\u0458": "j",
    // Cyrillic small letter je
    "\u0443": "y",
    // Cyrillic small letter u
    "\u0445": "x",
    // Cyrillic small letter ha
    "\u0475": "v",
    // Cyrillic small letter izhitsa
    "\u0461": "w",
    // Cyrillic small letter omega
    "0": "o",
    // digit 0 to letter o
    "1": "l",
    // digit 1 to letter l (paypa1 -> paypal)
    "v": "u",
    "vv": "w",
    "rn": "m",
    "cl": "d"
  };
  var SUSPICIOUS_PORTS = [
    "8080",
    "8443",
    "8000",
    "8888",
    "2082",
    "2083",
    "2086",
    "2087",
    "8880",
    "3000",
    "5000",
    "9000"
  ];
  var COMPOUND_PENALTY_TYPOSQUAT_LOGIN = 30;
  var COMPOUND_PENALTY_IP_LOGIN = 35;
  var COMPOUND_PENALTY_CROSS_ORIGIN = 20;
  var COMPOUND_PENALTY_SOCENG_LOGIN = 25;
  var LEGITIMATE_BRAND_DAMPENER_FACTOR = 0.15;
  var DEFAULT_SETTINGS = {
    protectionEnabled: true,
    detectionSensitivity: "BALANCED",
    warningThreshold: 70,
    blockThreshold: 90,
    enableUrlAnalysis: true,
    enableTyposquatting: true,
    enableDomAnalysis: true,
    enableSocialEngineering: true,
    enableRedirectAnalysis: true,
    enableDownloadContext: true,
    enableReputationLayer: true,
    enableNotifications: true,
    protectedBrands: DEFAULT_PROTECTED_BRANDS,
    allowlist: DEFAULT_ALLOWLIST,
    blocklist: DEMO_KNOWN_MALICIOUS_DOMAINS,
    developerMode: false,
    scanHistoryLimit: 100
  };
  var SENSITIVITY_MULTIPLIERS = {
    CONSERVATIVE: 0.85,
    BALANCED: 1,
    AGGRESSIVE: 1.25
  };

  // extension/engine/domainParser.js
  function shareSameDomainSuffix(hostname, vhost) {
    if (hostname.endsWith(vhost)) {
      return hostname.length === vhost.length || hostname[hostname.length - vhost.length - 1] === ".";
    }
    return false;
  }
  function extractDomainWithSuffix(hostname, publicSuffix) {
    const publicSuffixIndex = hostname.length - publicSuffix.length - 2;
    const lastDotBeforeSuffixIndex = hostname.lastIndexOf(".", publicSuffixIndex);
    if (lastDotBeforeSuffixIndex === -1) {
      return hostname;
    }
    return hostname.slice(lastDotBeforeSuffixIndex + 1);
  }
  function getDomain(suffix, hostname, options) {
    if (options.validHosts !== null) {
      const validHosts = options.validHosts;
      for (const vhost of validHosts) {
        if (
          /*@__INLINE__*/
          shareSameDomainSuffix(hostname, vhost)
        ) {
          return vhost;
        }
      }
    }
    let numberOfLeadingDots = 0;
    if (hostname.startsWith(".")) {
      while (numberOfLeadingDots < hostname.length && hostname[numberOfLeadingDots] === ".") {
        numberOfLeadingDots += 1;
      }
    }
    if (suffix.length === hostname.length - numberOfLeadingDots) {
      return null;
    }
    return (
      /*@__INLINE__*/
      extractDomainWithSuffix(hostname, suffix)
    );
  }
  function getDomainWithoutSuffix(domain, suffix) {
    return domain.slice(0, -suffix.length - 1);
  }
  var CONTROL_CHARS = /[\t\n\r]/g;
  var extractedHostnameValidated = false;
  function isValidHostnameChar(code) {
    return code >= 97 && code <= 122 || // a-z
    code >= 48 && code <= 57 || // 0-9
    code > 127 || // non-ASCII (accepted, not punycode-checked)
    code >= 65 && code <= 90 || // A-Z (becomes valid once lowercased)
    code === 45 || // '-'
    code === 95;
  }
  function getSpecialScheme(url, schemeStart, colonIndex) {
    const length = colonIndex - schemeStart;
    const c0 = url.charCodeAt(schemeStart) | 32;
    if (length === 2) {
      return c0 === 119 && (url.charCodeAt(schemeStart + 1) | 32) === 115 ? 1 : 0;
    } else if (length === 3) {
      const c1 = url.charCodeAt(schemeStart + 1) | 32;
      const c2 = url.charCodeAt(schemeStart + 2) | 32;
      if (c0 === 119 && c1 === 115 && c2 === 115)
        return 1;
      if (c0 === 102 && c1 === 116 && c2 === 112)
        return 1;
      return 0;
    } else if (length === 4) {
      const c1 = url.charCodeAt(schemeStart + 1) | 32;
      const c2 = url.charCodeAt(schemeStart + 2) | 32;
      const c3 = url.charCodeAt(schemeStart + 3) | 32;
      if (c0 === 104 && c1 === 116 && c2 === 116 && c3 === 112)
        return 1;
      if (c0 === 102 && c1 === 105 && c2 === 108 && c3 === 101)
        return 2;
      return 0;
    } else if (length === 5) {
      return c0 === 104 && (url.charCodeAt(schemeStart + 1) | 32) === 116 && (url.charCodeAt(schemeStart + 2) | 32) === 116 && (url.charCodeAt(schemeStart + 3) | 32) === 112 && (url.charCodeAt(schemeStart + 4) | 32) === 115 ? 1 : 0;
    }
    return 0;
  }
  function extractHostname(url, urlIsValidHostname, validate = false) {
    let start = 0;
    let end = url.length;
    let hasUpper = false;
    let isSpecial = true;
    extractedHostnameValidated = false;
    if (!urlIsValidHostname) {
      while (start < url.length && url.charCodeAt(start) <= 32) {
        start += 1;
      }
      if (url.charCodeAt(start + 4) === 58 && (url.charCodeAt(start) | 32) === 100 && (url.charCodeAt(start + 1) | 32) === 97 && (url.charCodeAt(start + 2) | 32) === 116 && (url.charCodeAt(start + 3) | 32) === 97 || url.charCodeAt(start + 10) === 58 && (url.charCodeAt(start) | 32) === 106 && (url.charCodeAt(start + 1) | 32) === 97 && (url.charCodeAt(start + 2) | 32) === 118 && (url.charCodeAt(start + 3) | 32) === 97 && (url.charCodeAt(start + 4) | 32) === 115 && (url.charCodeAt(start + 5) | 32) === 99 && (url.charCodeAt(start + 6) | 32) === 114 && (url.charCodeAt(start + 7) | 32) === 105 && (url.charCodeAt(start + 8) | 32) === 112 && (url.charCodeAt(start + 9) | 32) === 116) {
        return null;
      }
      while (end > start + 1 && url.charCodeAt(end - 1) <= 32) {
        end -= 1;
      }
      if ((url.charCodeAt(start) === 47 || url.charCodeAt(start) === 92) && (url.charCodeAt(start + 1) === 47 || url.charCodeAt(start + 1) === 92)) {
        start += 2;
      } else {
        let indexOfProtocol = url.indexOf(":/", start);
        if (indexOfProtocol !== -1) {
          const special = getSpecialScheme(url, start, indexOfProtocol);
          if (special === 1) {
            start = indexOfProtocol + 2;
            while (url.charCodeAt(start) === 47 || url.charCodeAt(start) === 92) {
              start += 1;
            }
          } else if (special === 2) {
            start = indexOfProtocol + 1;
            let slashes = 0;
            while ((url.charCodeAt(start) === 47 || url.charCodeAt(start) === 92) && slashes < 2) {
              start += 1;
              slashes += 1;
            }
            if (slashes < 2) {
              return null;
            }
          } else {
            for (let i = start; i < indexOfProtocol; i += 1) {
              const code = url.charCodeAt(i);
              if (!((code | 32) >= 97 && (code | 32) <= 122 || // [a-zA-Z] (fold letters only)
              code >= 48 && code <= 57 || // [0, 9]
              code === 46 || // '.'
              code === 45 || // '-'
              code === 43)) {
                if (code === 9 || code === 10 || code === 13) {
                  return extractHostname(url.replace(CONTROL_CHARS, ""), urlIsValidHostname, validate);
                }
                for (let j = i; j < indexOfProtocol; j += 1) {
                  const c = url.charCodeAt(j);
                  if (c === 47 || c === 92 || c === 63 || c === 35) {
                    indexOfProtocol = -1;
                    break;
                  }
                }
                if (indexOfProtocol !== -1) {
                  return null;
                }
                break;
              }
            }
            if (indexOfProtocol !== -1) {
              if (url.charCodeAt(indexOfProtocol + 2) === 47) {
                isSpecial = false;
                start = indexOfProtocol + 3;
              } else {
                return null;
              }
            }
          }
        }
        if (indexOfProtocol === -1 && url.charCodeAt(start) !== 91) {
          let indexOfColon = -1;
          for (let i = start; i < end; i += 1) {
            const code = url.charCodeAt(i);
            if (code === 9 || code === 10 || code === 13) {
              return extractHostname(url.replace(CONTROL_CHARS, ""), urlIsValidHostname, validate);
            }
            if (code === 58) {
              indexOfColon = i;
              break;
            }
            if (code === 47 || code === 92 || code === 63 || code === 35) {
              break;
            }
          }
          if (indexOfColon !== -1) {
            let hasIdentifier = false;
            for (let i = indexOfColon + 1; i < end; i += 1) {
              const code = url.charCodeAt(i);
              if (code === 47 || code === 92 || code === 63 || code === 35) {
                break;
              }
              if (code === 64) {
                hasIdentifier = true;
                break;
              }
            }
            if (!hasIdentifier) {
              let allDigits = true;
              let i = indexOfColon + 1;
              for (; i < end; i += 1) {
                const code = url.charCodeAt(i);
                if (code === 47 || code === 92 || code === 63 || code === 35) {
                  break;
                }
                if (code < 48 || code > 57) {
                  allDigits = false;
                  break;
                }
              }
              if (i === indexOfColon + 1) {
                allDigits = false;
              }
              if (!allDigits) {
                const special = getSpecialScheme(url, start, indexOfColon);
                if (special === 0) {
                  let isBareIpv6 = false;
                  for (let j = indexOfColon + 1; j < end; j += 1) {
                    const code = url.charCodeAt(j);
                    if (code === 47 || code === 92 || code === 63 || code === 35) {
                      break;
                    }
                    if (code === 58) {
                      isBareIpv6 = true;
                      break;
                    }
                  }
                  if (!isBareIpv6) {
                    return null;
                  }
                } else {
                  start = indexOfColon + 1;
                  if (special === 2) {
                    let slashes = 0;
                    while ((url.charCodeAt(start) === 47 || url.charCodeAt(start) === 92) && slashes < 2) {
                      start += 1;
                      slashes += 1;
                    }
                    if (slashes < 2) {
                      return null;
                    }
                  } else {
                    while (url.charCodeAt(start) === 47 || url.charCodeAt(start) === 92) {
                      start += 1;
                    }
                  }
                }
              }
            }
          }
        }
      }
      let indexOfIdentifier = -1;
      let indexOfClosingBracket = -1;
      let indexOfPort = -1;
      let indexOfFirstColon = -1;
      let hasControl = false;
      let vValid = validate;
      let vLastDot = start - 1;
      let vLastCode = -1;
      if (validate && start < end) {
        const c0 = url.charCodeAt(start);
        if (
          // Keep these parens: they scope /*@__INLINE__*/ for terser.
          // prettier-ignore
          !/*@__INLINE__*/
          (isValidHostnameChar(c0) || c0 === 46 || c0 === 95) || c0 === 45
        ) {
          vValid = false;
        }
      }
      for (let i = start; i < end; i += 1) {
        const code = url.charCodeAt(i);
        if (code < 64) {
          if (code === 47 || code === 35 || code === 63) {
            end = i;
            break;
          } else if (code === 58) {
            if (indexOfFirstColon === -1) {
              indexOfFirstColon = i;
            }
            indexOfPort = i;
          } else if (code === 9 || code === 10 || code === 13) {
            hasControl = true;
          } else if (validate) {
            if (code === 46) {
              if (i - vLastDot > 64 || vLastCode === 46 || vLastCode === 45) {
                vValid = false;
              }
              vLastDot = i;
            } else if (code < 48 || code > 57) {
              if (code !== 45 || vLastCode === 46) {
                vValid = false;
              }
            }
          }
        } else if (isSpecial && code === 92) {
          end = i;
          break;
        } else if (code === 64) {
          indexOfIdentifier = i;
          indexOfFirstColon = -1;
        } else if (code === 93) {
          indexOfClosingBracket = i;
        } else if (code >= 65 && code <= 90) {
          hasUpper = true;
        } else if (validate && !/*@__INLINE__*/
        isValidHostnameChar(code)) {
          vValid = false;
        }
        if (validate) {
          vLastCode = code;
        }
      }
      if (hasControl) {
        return extractHostname(url.replace(CONTROL_CHARS, ""), urlIsValidHostname, validate);
      }
      if (indexOfIdentifier !== -1 && indexOfIdentifier >= start && indexOfIdentifier < end) {
        start = indexOfIdentifier + 1;
      }
      if (url.charCodeAt(start) === 91) {
        if (indexOfClosingBracket !== -1) {
          return url.slice(start + 1, indexOfClosingBracket).toLowerCase();
        }
        return null;
      } else if (indexOfPort !== -1 && indexOfPort > start && indexOfPort < end && // A host:port has exactly one ':' in the host (so its first ':' is its
      // last); a bare, unbracketed IPv6 literal ("2a01:e35::1") has >= 2, so
      // its first ':' precedes the last. Only the former has a ':port' to trim.
      indexOfFirstColon === indexOfPort) {
        end = indexOfPort;
      }
      if (start >= end) {
        return null;
      }
      if (validate && vValid && indexOfIdentifier === -1 && indexOfPort === -1 && indexOfClosingBracket === -1 && url.charCodeAt(end - 1) !== 46 && end - start <= 255 && // total length
      end - vLastDot - 1 <= 63 && // last label length
      vLastCode !== 45) {
        extractedHostnameValidated = true;
      }
    }
    while (end > start + 1 && url.charCodeAt(end - 1) === 46) {
      end -= 1;
    }
    const hostname = start !== 0 || end !== url.length ? url.slice(start, end) : url;
    if (hasUpper) {
      return hostname.toLowerCase();
    }
    return hostname;
  }
  function isProbablyIpv4(hostname) {
    if (hostname.length < 7) {
      return false;
    }
    if (hostname.length > 15) {
      return false;
    }
    let numberOfDots = 0;
    for (let i = 0; i < hostname.length; i += 1) {
      const code = hostname.charCodeAt(i);
      if (code === 46) {
        numberOfDots += 1;
      } else if (code < 48 || code > 57) {
        return false;
      }
    }
    return numberOfDots === 3 && hostname.charCodeAt(0) !== 46 && hostname.charCodeAt(hostname.length - 1) !== 46;
  }
  function isProbablyIpv6(hostname) {
    if (hostname.length < 3) {
      return hostname === "::";
    }
    let start = hostname.startsWith("[") ? 1 : 0;
    let end = hostname.length;
    if (hostname[end - 1] === "]") {
      end -= 1;
    }
    if (end - start > 39) {
      return false;
    }
    let hasColon = false;
    for (; start < end; start += 1) {
      const code = hostname.charCodeAt(start);
      if (code === 58) {
        hasColon = true;
      } else if (!(code >= 48 && code <= 57 || // 0-9
      code >= 97 && code <= 102 || // a-f
      code >= 65 && code <= 70)) {
        return false;
      }
    }
    return hasColon;
  }
  function isIp(hostname) {
    return isProbablyIpv6(hostname) || isProbablyIpv4(hostname);
  }
  var SPECIAL_USE_DOMAINS = [
    "test",
    // RFC 6761
    "localhost",
    // RFC 6761
    "invalid",
    // RFC 6761
    "example",
    // RFC 6761
    "example.com",
    // RFC 6761
    "example.net",
    // RFC 6761
    "example.org",
    // RFC 6761
    "local",
    // RFC 6762 (mDNS)
    "onion",
    // RFC 7686 (Tor)
    "alt",
    // RFC 9476
    "home.arpa",
    // RFC 8375
    "ipv4only.arpa",
    // RFC 8880
    "resolver.arpa",
    // RFC 9462
    "service.arpa",
    // RFC 9665
    "6tisch.arpa",
    // RFC 9031
    "eap.arpa"
    // RFC 9965
  ];
  function isSpecialUse(hostname) {
    for (const name of SPECIAL_USE_DOMAINS) {
      if (hostname.endsWith(name) && (hostname.length === name.length || hostname.charCodeAt(hostname.length - name.length - 1) === 46)) {
        return true;
      }
    }
    return false;
  }
  function isValidAscii(code) {
    return code >= 97 && code <= 122 || code >= 48 && code <= 57 || code > 127;
  }
  function is_valid_default(hostname) {
    if (hostname.length > 255) {
      return false;
    }
    if (hostname.length === 0) {
      return false;
    }
    if (
      /*@__INLINE__*/
      !isValidAscii(hostname.charCodeAt(0)) && hostname.charCodeAt(0) !== 46 && // '.' (dot)
      hostname.charCodeAt(0) !== 95
    ) {
      return false;
    }
    let lastDotIndex = -1;
    let lastCharCode = -1;
    const len = hostname.length;
    for (let i = 0; i < len; i += 1) {
      const code = hostname.charCodeAt(i);
      if (code === 46) {
        if (
          // Check that previous label is < 63 bytes long (64 = 63 + '.')
          i - lastDotIndex > 64 || // Check that previous character was not already a '.'
          lastCharCode === 46 || // Check that the previous label does not end with '-' (RFC 1035 §2.3.1 LDH).
          // '_' is intentionally NOT restricted: DNS allows any octet (RFC 2181 §11) and
          // WHATWG URL does not treat '_' as a forbidden host code point.
          lastCharCode === 45
        ) {
          return false;
        }
        lastDotIndex = i;
      } else if (
        // A forbidden character in the label...
        // Keep these parens: they scope /*@__INLINE__*/ for terser.
        // prettier-ignore
        !/*@__INLINE__*/
        (isValidAscii(code) || code === 45 || code === 95) || // ...or a '-' starting a label (the byte right after a '.'). A label must
        // not begin with a hyphen (RFC 1034 §3.5 / RFC 1035 §2.3.1 LDH, as amended
        // by RFC 1123 §2.1; cf. UTS #46 CheckHyphens). The first label is covered by
        // the leading-character guard above; mirrors the trailing-'-' rule below.
        code === 45 && lastCharCode === 46
      ) {
        return false;
      }
      lastCharCode = code;
    }
    return (
      // Check that last label is shorter than 63 chars
      len - lastDotIndex - 1 <= 63 && // Check that the last character is an allowed trailing label character.
      // Since we already checked that the char is a valid hostname character,
      // we only need to check that it's different from '-'.
      lastCharCode !== 45
    );
  }
  function extraSuffixLookup(hostname, options, isException, out) {
    const suffix = out.publicSuffix;
    if (suffix === null) {
      return;
    }
    const none = hostname.length + 1;
    let exception = none;
    let exceptionIsIcann = false;
    let rule = none;
    let ruleIsIcann = false;
    const extra = options.extraSuffixes;
    for (let section = 0; section < 2; section += 1) {
      const isIcann = section === 0;
      const rules = isIcann ? options.allowIcannDomains && extra.icann : options.allowPrivateDomains && extra.private;
      if (!Array.isArray(rules)) {
        continue;
      }
      for (const r of rules) {
        if (typeof r !== "string") {
          continue;
        }
        const exceptionRule = r.startsWith("!");
        const wildcard = r.startsWith("*.");
        const body = exceptionRule ? r.slice(1) : wildcard ? r.slice(2) : r;
        if (body === "" || exceptionRule && !body.includes(".") || !shareSameDomainSuffix(hostname, body)) {
          continue;
        }
        let start = hostname.length - body.length;
        if (exceptionRule) {
          if (start < exception) {
            exception = start;
            exceptionIsIcann = isIcann;
          }
          continue;
        }
        if (wildcard && start > 1 && hostname.charCodeAt(start - 2) !== 46) {
          start = hostname.lastIndexOf(".", start - 2) + 1;
        }
        if (start < rule) {
          rule = start;
          ruleIsIcann = isIcann;
        }
      }
    }
    const suffixStart = hostname.length - suffix.length;
    const builtin = isException ? hostname.lastIndexOf(".", suffixStart - 2) + 1 : suffixStart;
    if (exception <= rule && (isException ? exception < builtin : exception <= builtin)) {
      out.publicSuffix = hostname.slice(hostname.indexOf(".", exception) + 1);
      out.isIcann = exceptionIsIcann;
      out.isPrivate = !exceptionIsIcann;
    } else if (rule < builtin || rule === builtin && !out.isIcann && !out.isPrivate) {
      out.publicSuffix = hostname.slice(rule);
      out.isIcann = ruleIsIcann;
      out.isPrivate = !ruleIsIcann;
    }
  }
  function setDefaultsImpl({ allowIcannDomains = true, allowPrivateDomains = false, detectIp = true, detectSpecialUse = false, extraSuffixes = null, extractHostname: extractHostname2 = true, mixedInputs = true, validHosts = null, validateHostname = true }) {
    return {
      allowIcannDomains,
      allowPrivateDomains,
      detectIp,
      detectSpecialUse,
      extraSuffixes,
      extractHostname: extractHostname2,
      mixedInputs,
      validHosts,
      validateHostname
    };
  }
  var DEFAULT_OPTIONS = (
    /*@__INLINE__*/
    setDefaultsImpl({})
  );
  function setDefaults(options) {
    if (options === void 0) {
      return DEFAULT_OPTIONS;
    }
    return (
      /*@__INLINE__*/
      setDefaultsImpl(options)
    );
  }
  function getSubdomain(hostname, domain) {
    if (domain.length === hostname.length) {
      return "";
    }
    return hostname.slice(0, -domain.length - 1);
  }
  function getEmptyResult() {
    return {
      domain: null,
      domainWithoutSuffix: null,
      hostname: null,
      isIcann: null,
      isIp: null,
      isPrivate: null,
      isSpecialUse: null,
      publicSuffix: null,
      subdomain: null
    };
  }
  function parseImpl(url, step, suffixLookup2, partialOptions, result) {
    const options = (
      /*@__INLINE__*/
      setDefaults(partialOptions)
    );
    if (typeof url !== "string") {
      return result;
    }
    let urlIsValid = false;
    if (!options.extractHostname) {
      let end = url.length;
      while (end > 1 && url.charCodeAt(end - 1) === 46) {
        end -= 1;
      }
      result.hostname = end === url.length ? url : url.slice(0, end);
    } else if (options.mixedInputs) {
      urlIsValid = is_valid_default(url);
      result.hostname = extractHostname(url, urlIsValid, options.validateHostname);
    } else {
      result.hostname = extractHostname(url, false, options.validateHostname);
    }
    if (options.detectIp && result.hostname !== null) {
      result.isIp = isIp(result.hostname);
      if (result.isIp) {
        return result;
      }
    }
    if (options.validateHostname && options.extractHostname && result.hostname !== null && // Skip the re-scan when `url` was already validated and extractHostname
    // returned it unchanged (same reference => identical string, still valid).
    !(urlIsValid && result.hostname === url) && // Skip the re-scan when extractHostname already validated the host inline
    // (a confirmed-valid simple authority — see extract-hostname.ts).
    !extractedHostnameValidated && !is_valid_default(result.hostname)) {
      result.hostname = null;
      return result;
    }
    if (step === 0 || result.hostname === null) {
      return result;
    }
    if (step === 5 && options.detectSpecialUse) {
      result.isSpecialUse = isSpecialUse(result.hostname);
    }
    const isException = suffixLookup2(result.hostname, options, result);
    if (options.extraSuffixes !== null) {
      extraSuffixLookup(result.hostname, options, isException === true, result);
    }
    if (step === 2 || result.publicSuffix === null) {
      return result;
    }
    result.domain = getDomain(result.publicSuffix, result.hostname, options);
    if (step === 3 || result.domain === null) {
      return result;
    }
    result.subdomain = getSubdomain(result.hostname, result.domain);
    if (step === 4) {
      return result;
    }
    result.domainWithoutSuffix = getDomainWithoutSuffix(result.domain, result.publicSuffix);
    return result;
  }
  function fast_path_default(hostname, options, out) {
    if (!options.allowPrivateDomains && options.allowIcannDomains && hostname.length > 3) {
      const last = hostname.length - 1;
      const c3 = hostname.charCodeAt(last);
      const c2 = hostname.charCodeAt(last - 1);
      const c1 = hostname.charCodeAt(last - 2);
      const c0 = hostname.charCodeAt(last - 3);
      if (c3 === 109 && c2 === 111 && c1 === 99 && c0 === 46) {
        out.isIcann = true;
        out.isPrivate = false;
        out.publicSuffix = "com";
        return true;
      } else if (c3 === 103 && c2 === 114 && c1 === 111 && c0 === 46) {
        out.isIcann = true;
        out.isPrivate = false;
        out.publicSuffix = "org";
        return true;
      } else if (c3 === 117 && c2 === 100 && c1 === 101 && c0 === 46) {
        out.isIcann = true;
        out.isPrivate = false;
        out.publicSuffix = "edu";
        return true;
      } else if (c3 === 118 && c2 === 111 && c1 === 103 && c0 === 46) {
        out.isIcann = true;
        out.isPrivate = false;
        out.publicSuffix = "gov";
        return true;
      } else if (c3 === 116 && c2 === 101 && c1 === 110 && c0 === 46) {
        out.isIcann = true;
        out.isPrivate = false;
        out.publicSuffix = "net";
        return true;
      } else if (c3 === 101 && c2 === 100 && c1 === 46) {
        out.isIcann = true;
        out.isPrivate = false;
        out.publicSuffix = "de";
        return true;
      }
    }
    return false;
  }
  var nodeFlags = /* @__PURE__ */ new Uint8Array([1, 2, 1, 1, 1, 1, 1, 1, 0, 1, 1, 2, 1, 1, 2, 2, 2, 0, 2, 2, 2, 2, 0, 2, 2, 2, 1, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 0, 2, 0, 1, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 1, 1, 1, 1, 1, 0, 0, 2, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 0, 2, 0, 0, 0, 1, 1, 1, 0, 2, 0, 0, 0, 0, 0, 0, 0, 2, 0, 2, 2, 0, 0, 2, 2, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 1, 0, 2, 1, 1, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 2, 0, 0, 2, 0, 0, 2, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 0, 0, 0, 0, 1, 0, 2, 2, 0, 0, 0, 2, 0, 1, 1, 0, 2, 0, 2, 2, 2, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0, 0, 0, 0, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 2, 2, 0, 2, 2, 0, 0, 0, 0, 0, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 0, 2, 2, 0, 2, 2, 2, 2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 2, 2, 0, 0, 0, 2, 2, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 2, 2, 0, 0, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 2, 2, 1, 2, 1, 1, 1, 2, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0]);
  var edgeStart = /* @__PURE__ */ new Uint16Array([0, 0, 0, 10, 11, 18, 106, 111, 117, 118, 126, 132, 133, 140, 149, 150, 151, 152, 153, 154, 156, 157, 159, 160, 161, 163, 165, 240, 253, 255, 256, 257, 272, 274, 281, 282, 285, 286, 287, 290, 292, 311, 312, 314, 323, 328, 345, 346, 349, 350, 352, 354, 390, 391, 393, 396, 397, 401, 403, 407, 410, 442, 445, 458, 459, 467, 468, 470, 480, 494, 495, 496, 497, 506, 507, 544, 549, 565, 585, 591, 633, 635, 636, 637, 638, 665, 692, 693, 841, 847, 850, 851, 852, 857, 862, 871, 893, 894, 895, 896, 897, 898, 899, 918, 920, 921, 924, 926, 927, 929, 931, 946, 961, 966, 967, 969, 970, 971, 972, 973, 975, 978, 983, 984, 985, 987, 988, 991, 994, 995, 996, 1009, 1011, 1023, 1034, 1042, 1044, 1084, 1087, 1091, 1092, 1094, 1097, 1108, 1110, 1120, 1122, 1128, 1130, 1131, 1133, 1136, 1137, 1138, 1191, 1193, 1195, 1215, 1216, 1217, 1218, 1220, 1231, 1262, 1273, 1274, 1287, 1297, 1306, 1314, 1315, 1320, 1334, 1345, 1357, 1369, 1383, 1384, 1395, 1429, 1430, 1431, 1447, 1463, 1475, 1548, 1549, 1551, 1552, 1588, 1607, 1608, 1609, 1610, 1611, 1614, 1618, 1621, 1623, 1657, 1658, 1666, 1667, 1668, 1669, 1670, 1672, 1674, 1676, 1677, 1681, 1682, 1683, 1685, 1687, 1688, 1690, 1691, 1692, 1703, 1705, 1706, 1710, 1711, 1714, 1721, 1722, 1727, 1731, 1732, 1734, 1735, 1736, 1737, 1738, 1739, 1740, 1741, 1742, 1743, 1744, 1745, 1746, 1747, 1749, 1750, 1751, 2214, 2217, 2218, 2220, 2227, 2234, 2244, 2248, 2259, 2260, 2261, 2273, 2274, 2276, 2278, 2279, 2286, 2287, 2289, 2290, 2292, 2293, 2294, 2295, 2296, 2371, 2373, 2394, 2395, 2396, 2398, 2399, 2401, 2402, 2458, 2459, 2460, 2467, 2473, 2483, 2493, 2546, 2547, 2548, 2558, 2572, 2573, 2576, 2583, 2584, 2592, 2594, 2595, 2596, 2597, 2608, 2609, 2610, 2612, 2613, 2615, 2616, 2625, 2637, 2643, 2645, 2677, 2681, 2683, 2684, 2686, 2687, 2699, 2700, 2702, 2710, 2717, 2723, 2728, 2729, 2735, 2738, 2744, 2751, 2758, 2766, 2767, 2768, 2806, 2812, 2816, 2833, 2834, 2839, 2857, 2888, 2906, 2908, 2911, 2919, 2921, 2928, 2980, 3004, 3005, 3006, 3007, 3008, 3009, 3010, 3017, 3018, 3019, 3020, 3021, 3022, 3024, 3025, 3029, 3113, 3126, 3127, 3564, 3568, 3582, 3634, 3662, 3684, 3742, 3764, 3779, 3842, 3893, 3931, 3967, 3992, 4134, 4180, 4231, 4250, 4284, 4299, 4319, 4349, 4380, 4403, 4434, 4464, 4496, 4523, 4598, 4620, 4658, 4668, 4702, 4721, 4747, 4789, 4839, 4865, 4934, 4935, 4937, 4960, 4983, 5019, 5050, 5067, 5124, 5137, 5161, 5190, 5192, 5226, 5242, 5270, 5575, 5584, 5593, 5600, 5617, 5621, 5627, 5666, 5668, 5675, 5682, 5691, 5698, 5699, 5700, 5712, 5715, 5730, 5731, 5740, 5741, 5750, 5759, 5765, 5767, 5768, 5769, 5807, 5808, 5810, 5818, 5825, 5838, 5842, 5844, 5845, 5851, 5858, 5872, 5882, 5887, 5895, 5903, 5909, 5910, 5914, 5916, 5917, 5929, 6001, 6002, 6003, 6004, 6006, 6007, 6010, 6012, 6015, 6019, 6020, 6021, 6027, 6028, 6029, 6031, 6033, 6035, 6036, 6037, 6040, 6042, 6045, 6046, 6048, 6246, 6253, 6254, 6255, 6265, 6270, 6287, 6301, 6310, 6311, 6312, 6316, 6317, 6319, 6321, 6327, 6328, 6331, 6332, 6334, 6335, 6336, 7236, 7239, 7243, 7261, 7270, 7273, 7280, 7281, 7283, 7284, 7285, 7287, 7339, 7340, 7343, 7344, 7462, 7463, 7474, 7492, 7499, 7502, 7511, 7512, 7513, 7528, 7583, 7775, 7777, 7779, 7780, 7782, 7787, 7800, 7801, 7817, 7824, 7833, 7836, 7839, 7846, 7854, 7858, 7859, 7860, 7874, 7879, 7888, 7889, 7890, 7894, 7929, 7930, 7951, 7958, 7966, 7967, 7972, 7980, 8024, 8025, 8031, 8034, 8047, 8052, 8053, 8055, 8057, 8097, 8098, 8104, 8111, 8112, 8122, 8131, 8146, 8150, 8152, 8204, 8205, 8210, 8211, 8214, 8216, 8217, 8218, 8227, 8241, 8249, 8263, 8274, 8275, 8277, 8279, 8301, 8312, 8318, 8319, 8331, 8343, 8430, 8442, 8450, 8453, 8459, 8484, 8487, 8488, 8489, 8490, 8492, 8495, 8498, 8509, 8511, 8513, 8541, 8616, 8623, 8627, 8628, 8637, 8659, 8660, 8665, 8666, 8748, 8750, 8751, 8760, 8764, 8770, 8776, 8782, 8792, 8797, 8798, 8816, 8827, 8832, 8837, 8847, 8853, 8857, 8863, 8869, 10476, 10477, 10478, 10485, 10487]);
  var edgeLength = /* @__PURE__ */ new Uint8Array([3, 3, 3, 3, 3, 3, 3, 3, 5, 8, 8, 2, 2, 3, 3, 3, 3, 3, 8, 5, 5, 5, 5, 5, 3, 3, 5, 5, 9, 12, 19, 8, 19, 8, 11, 9, 9, 8, 7, 7, 6, 8, 9, 16, 10, 7, 7, 11, 8, 6, 6, 9, 7, 11, 7, 14, 4, 4, 4, 4, 4, 4, 10, 7, 6, 6, 6, 6, 10, 10, 6, 10, 10, 22, 11, 9, 10, 10, 10, 9, 10, 8, 7, 7, 7, 8, 21, 13, 11, 11, 9, 10, 9, 13, 10, 8, 8, 9, 12, 9, 7, 10, 7, 7, 13, 7, 3, 3, 3, 3, 3, 2, 3, 3, 3, 3, 3, 4, 3, 3, 3, 3, 3, 8, 4, 6, 3, 3, 3, 3, 3, 3, 1, 2, 5, 3, 3, 3, 3, 7, 2, 2, 2, 2, 2, 2, 3, 3, 3, 1, 7, 8, 5, 2, 2, 7, 4, 5, 7, 2, 2, 1, 4, 1, 11, 9, 9, 5, 5, 8, 5, 5, 5, 5, 5, 5, 5, 3, 3, 3, 3, 3, 5, 5, 11, 9, 9, 8, 9, 9, 13, 7, 14, 7, 6, 6, 6, 7, 6, 6, 6, 6, 6, 6, 10, 7, 11, 9, 4, 4, 4, 4, 4, 6, 6, 6, 6, 13, 6, 8, 7, 10, 10, 9, 9, 7, 9, 8, 8, 9, 8, 7, 10, 6, 9, 8, 10, 10, 7, 8, 1, 9, 10, 12, 12, 12, 10, 9, 9, 10, 10, 9, 9, 1, 1, 5, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 6, 6, 6, 4, 2, 3, 3, 3, 3, 7, 4, 4, 4, 3, 3, 6, 7, 3, 4, 1, 2, 2, 2, 6, 1, 2, 2, 2, 2, 2, 12, 5, 3, 8, 9, 13, 4, 4, 13, 9, 9, 11, 7, 3, 12, 9, 2, 2, 2, 3, 3, 3, 3, 3, 8, 2, 2, 3, 3, 3, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 3, 7, 10, 15, 15, 7, 15, 20, 15, 9, 10, 10, 12, 14, 14, 14, 12, 12, 12, 12, 12, 14, 14, 10, 10, 10, 10, 14, 9, 9, 9, 9, 10, 14, 14, 14, 13, 13, 14, 9, 9, 9, 9, 9, 9, 7, 8, 6, 8, 8, 6, 8, 13, 8, 8, 6, 13, 8, 11, 13, 8, 6, 13, 8, 6, 9, 10, 10, 12, 14, 14, 14, 12, 12, 12, 12, 14, 14, 10, 10, 10, 10, 9, 9, 9, 10, 14, 14, 11, 13, 13, 9, 9, 9, 9, 9, 9, 2, 6, 9, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 2, 3, 3, 3, 3, 3, 3, 7, 7, 2, 3, 2, 2, 5, 3, 3, 3, 3, 3, 3, 4, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 4, 5, 7, 4, 2, 2, 12, 8, 10, 8, 10, 7, 18, 4, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 5, 2, 2, 3, 3, 3, 5, 5, 3, 8, 8, 6, 8, 6, 6, 4, 6, 7, 7, 7, 10, 11, 2, 5, 5, 3, 3, 3, 3, 3, 3, 5, 5, 6, 11, 10, 7, 7, 7, 4, 4, 4, 2, 3, 3, 3, 3, 3, 2, 2, 7, 5, 5, 3, 3, 3, 3, 3, 3, 3, 3, 7, 7, 7, 11, 7, 6, 9, 6, 6, 8, 10, 8, 6, 8, 13, 4, 4, 4, 4, 4, 10, 8, 11, 8, 8, 8, 10, 10, 7, 5, 4, 4, 4, 10, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1, 1, 2, 2, 2, 2, 2, 2, 5, 5, 5, 5, 5, 5, 5, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 7, 10, 13, 7, 8, 7, 11, 8, 8, 6, 9, 8, 8, 6, 6, 6, 8, 8, 6, 6, 6, 6, 6, 9, 7, 6, 4, 4, 4, 4, 4, 4, 4, 6, 6, 6, 9, 7, 8, 10, 8, 8, 2, 3, 3, 3, 3, 3, 2, 8, 9, 9, 2, 2, 2, 3, 3, 3, 2, 3, 3, 3, 9, 2, 2, 3, 3, 3, 3, 3, 3, 5, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 12, 5, 5, 3, 5, 4, 2, 3, 2, 4, 3, 9, 2, 2, 2, 2, 2, 5, 5, 3, 3, 8, 8, 13, 6, 10, 9, 4, 7, 9, 11, 2, 3, 7, 3, 3, 4, 1, 3, 4, 2, 9, 3, 3, 12, 5, 3, 7, 10, 10, 7, 4, 4, 6, 14, 7, 9, 7, 13, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 8, 15, 4, 4, 2, 3, 3, 3, 7, 4, 9, 9, 2, 3, 3, 3, 5, 3, 2, 2, 7, 2, 7, 6, 6, 7, 2, 4, 2, 2, 2, 2, 2, 2, 8, 8, 8, 9, 5, 2, 3, 3, 3, 3, 3, 3, 10, 7, 4, 4, 4, 4, 3, 4, 2, 3, 3, 3, 3, 3, 10, 7, 4, 4, 4, 4, 2, 3, 3, 3, 3, 10, 7, 4, 4, 4, 4, 3, 9, 6, 6, 6, 9, 13, 9, 2, 2, 2, 8, 7, 9, 5, 3, 3, 3, 5, 5, 13, 12, 9, 10, 7, 8, 7, 6, 8, 6, 11, 12, 7, 10, 4, 4, 7, 8, 11, 6, 7, 9, 8, 7, 10, 8, 9, 15, 7, 8, 5, 4, 7, 2, 3, 3, 3, 2, 14, 10, 2, 14, 10, 2, 14, 3, 9, 13, 13, 10, 14, 16, 17, 11, 2, 14, 2, 14, 3, 9, 13, 10, 14, 16, 17, 11, 14, 10, 14, 2, 7, 3, 10, 7, 14, 10, 2, 14, 10, 9, 9, 17, 6, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 10, 10, 10, 12, 9, 4, 10, 10, 11, 8, 8, 8, 7, 9, 5, 3, 3, 3, 3, 3, 3, 3, 3, 5, 8, 4, 4, 4, 4, 4, 4, 6, 16, 3, 3, 14, 3, 14, 2, 14, 9, 13, 10, 10, 14, 16, 17, 11, 6, 9, 10, 10, 12, 14, 14, 14, 12, 12, 12, 12, 14, 14, 10, 10, 10, 10, 14, 9, 9, 9, 10, 14, 14, 14, 9, 9, 9, 9, 9, 9, 2, 14, 9, 13, 10, 10, 14, 16, 17, 11, 6, 14, 2, 14, 9, 17, 13, 10, 10, 14, 17, 16, 17, 11, 6, 2, 14, 9, 13, 10, 14, 17, 16, 17, 11, 2, 14, 9, 13, 10, 14, 16, 17, 11, 2, 14, 9, 13, 10, 17, 16, 11, 17, 2, 14, 10, 19, 7, 2, 14, 9, 13, 10, 19, 10, 7, 14, 17, 16, 17, 11, 6, 2, 14, 9, 13, 10, 19, 7, 14, 16, 17, 11, 2, 14, 9, 13, 10, 10, 14, 17, 16, 17, 11, 6, 2, 14, 9, 13, 10, 10, 14, 17, 16, 17, 11, 6, 2, 14, 9, 13, 17, 13, 10, 10, 14, 17, 16, 17, 11, 6, 3, 2, 14, 9, 13, 10, 10, 14, 16, 17, 11, 6, 9, 10, 12, 14, 14, 14, 12, 12, 12, 12, 12, 14, 14, 14, 10, 10, 10, 14, 9, 9, 9, 9, 14, 14, 14, 13, 13, 14, 9, 9, 9, 9, 9, 9, 4, 11, 2, 14, 9, 13, 17, 13, 10, 19, 10, 7, 14, 17, 16, 17, 11, 6, 2, 14, 9, 13, 17, 13, 10, 19, 10, 7, 14, 17, 16, 17, 11, 6, 2, 14, 9, 13, 10, 19, 7, 14, 17, 16, 17, 11, 2, 9, 10, 10, 7, 17, 3, 3, 12, 12, 16, 15, 15, 12, 14, 14, 14, 20, 20, 13, 12, 12, 12, 12, 12, 12, 20, 25, 14, 14, 12, 12, 10, 10, 10, 10, 14, 9, 9, 9, 25, 4, 9, 17, 10, 7, 14, 16, 21, 13, 13, 14, 20, 14, 13, 17, 24, 9, 12, 13, 25, 13, 21, 20, 17, 9, 9, 9, 9, 9, 9, 12, 17, 4, 4, 9, 9, 9, 10, 10, 12, 14, 14, 14, 12, 12, 12, 12, 12, 14, 14, 10, 10, 10, 10, 14, 9, 9, 9, 9, 10, 14, 14, 14, 13, 13, 14, 9, 9, 9, 9, 9, 9, 9, 10, 14, 12, 12, 14, 14, 10, 9, 9, 9, 10, 14, 14, 14, 9, 9, 9, 9, 2, 1, 5, 8, 7, 11, 11, 1, 3, 3, 3, 5, 3, 3, 4, 8, 9, 10, 10, 12, 14, 14, 14, 12, 12, 12, 12, 14, 14, 10, 10, 10, 10, 14, 9, 9, 9, 10, 14, 14, 14, 13, 13, 14, 9, 9, 9, 9, 9, 9, 7, 4, 4, 4, 4, 4, 4, 4, 4, 10, 2, 2, 6, 7, 6, 2, 3, 2, 3, 6, 2, 7, 6, 10, 7, 4, 9, 12, 6, 14, 4, 12, 7, 2, 2, 1, 2, 7, 6, 4, 4, 4, 6, 8, 8, 7, 2, 2, 13, 2, 2, 2, 2, 6, 2, 8, 12, 2, 7, 7, 6, 8, 10, 12, 2, 2, 2, 3, 3, 13, 2, 2, 3, 3, 6, 7, 6, 4, 5, 6, 3, 3, 3, 3, 4, 16, 8, 5, 4, 3, 3, 3, 5, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 11, 12, 7, 7, 13, 9, 10, 17, 12, 8, 9, 7, 17, 17, 8, 5, 12, 10, 13, 14, 5, 5, 5, 13, 5, 5, 5, 3, 3, 3, 5, 16, 5, 5, 5, 5, 7, 12, 14, 8, 12, 8, 10, 12, 9, 11, 7, 9, 7, 10, 7, 13, 13, 9, 7, 12, 8, 17, 7, 7, 16, 10, 13, 13, 8, 10, 10, 14, 17, 7, 16, 16, 15, 8, 10, 10, 12, 17, 17, 7, 17, 14, 7, 10, 17, 8, 7, 7, 7, 8, 15, 15, 7, 14, 10, 10, 10, 11, 11, 7, 7, 13, 8, 10, 7, 16, 7, 8, 7, 14, 17, 12, 10, 11, 21, 8, 9, 7, 13, 9, 8, 6, 13, 6, 12, 7, 6, 13, 10, 10, 10, 8, 18, 9, 17, 13, 10, 12, 6, 13, 6, 11, 8, 13, 10, 13, 18, 13, 11, 13, 8, 16, 7, 10, 8, 16, 12, 10, 8, 8, 14, 11, 8, 15, 8, 8, 7, 7, 12, 7, 8, 9, 14, 15, 8, 9, 10, 9, 15, 7, 8, 8, 12, 13, 9, 10, 15, 13, 7, 10, 10, 20, 7, 6, 9, 6, 6, 14, 11, 14, 11, 12, 9, 10, 16, 16, 12, 7, 11, 28, 8, 11, 10, 7, 21, 8, 7, 9, 4, 4, 4, 17, 7, 8, 6, 9, 6, 6, 13, 6, 6, 6, 6, 18, 20, 14, 8, 11, 12, 9, 10, 13, 15, 15, 19, 8, 9, 12, 7, 10, 16, 12, 9, 9, 9, 14, 12, 11, 10, 9, 12, 11, 18, 9, 9, 9, 10, 7, 7, 16, 8, 9, 7, 13, 12, 10, 14, 18, 7, 8, 11, 10, 7, 7, 8, 8, 13, 7, 7, 7, 11, 15, 13, 11, 7, 8, 15, 11, 7, 8, 18, 8, 14, 13, 18, 15, 10, 12, 12, 9, 7, 11, 11, 8, 7, 10, 8, 14, 12, 10, 18, 7, 10, 9, 7, 8, 13, 10, 14, 10, 8, 8, 23, 7, 7, 11, 12, 12, 17, 7, 7, 11, 11, 17, 16, 16, 7, 8, 11, 14, 14, 8, 10, 7, 15, 7, 16, 16, 13, 9, 11, 9, 15, 15, 11, 11, 7, 7, 14, 7, 9, 7, 7, 16, 10, 13, 10, 11, 14, 7, 11, 10, 11, 7, 11, 10, 11, 15, 11, 15, 10, 12, 10, 14, 13, 11, 11, 12, 13, 10, 7, 13, 16, 12, 21, 15, 9, 10, 10, 7, 11, 14, 17, 7, 7, 8, 11, 13, 12, 8, 15, 14, 14, 8, 17, 12, 10, 10, 7, 9, 11, 7, 10, 7, 11, 18, 7, 11, 7, 12, 11, 8, 8, 14, 12, 7, 8, 15, 3, 7, 7, 5, 2, 9, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 2, 5, 3, 3, 3, 3, 3, 3, 4, 4, 3, 3, 3, 3, 3, 3, 5, 11, 6, 4, 7, 10, 7, 7, 11, 1, 10, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 5, 7, 3, 5, 6, 3, 3, 5, 2, 2, 5, 3, 4, 13, 11, 3, 3, 6, 3, 5, 14, 2, 2, 3, 8, 2, 2, 12, 5, 18, 5, 3, 3, 3, 3, 16, 5, 5, 5, 10, 7, 13, 12, 13, 9, 12, 14, 19, 9, 9, 21, 9, 9, 10, 6, 9, 6, 15, 10, 6, 12, 8, 6, 10, 15, 4, 4, 6, 6, 9, 9, 12, 16, 14, 23, 7, 7, 7, 14, 9, 7, 7, 11, 14, 10, 7, 10, 10, 10, 12, 6, 11, 10, 13, 11, 15, 11, 7, 12, 10, 3, 7, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 4, 3, 7, 5, 1, 5, 2, 2, 2, 5, 5, 5, 5, 5, 5, 3, 3, 3, 3, 3, 5, 5, 10, 9, 11, 8, 7, 12, 8, 9, 7, 6, 13, 11, 6, 13, 7, 9, 9, 4, 4, 4, 4, 4, 6, 10, 7, 8, 13, 11, 8, 8, 9, 14, 7, 14, 8, 10, 7, 9, 7, 7, 9, 6, 9, 2, 12, 5, 3, 3, 13, 4, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 2, 3, 3, 3, 3, 3, 3, 3, 3, 4, 5, 5, 5, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 8, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 9, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 2, 2, 2, 5, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 1, 7, 6, 4, 12, 3, 3, 3, 3, 3, 8, 7, 3, 3, 3, 3, 3, 3, 4, 4, 11, 15, 14, 2, 8, 3, 5, 5, 8, 10, 8, 6, 4, 7, 17, 7, 4, 5, 2, 6, 3, 5, 4, 2, 2, 12, 5, 5, 3, 15, 13, 8, 11, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 5, 3, 3, 3, 3, 4, 2, 3, 18, 2, 12, 5, 3, 3, 3, 3, 3, 5, 16, 8, 8, 9, 6, 6, 4, 4, 4, 4, 31, 6, 6, 10, 11, 21, 10, 9, 7, 10, 7, 7, 2, 4, 4, 4, 4, 6, 5, 3, 3, 4, 3, 3, 3, 3, 3, 3, 3, 3, 3, 6, 6, 4, 6, 2, 2, 2, 5, 3, 3, 3, 7, 7, 4, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 2, 3, 3, 3, 3, 8, 2, 3, 3, 3, 3, 3, 5, 9, 11, 3, 3, 3, 3, 4, 4, 3, 3, 3, 3, 3, 5, 10, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 2, 3, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 11, 10, 10, 10, 10, 10, 11, 10, 11, 10, 11, 10, 9, 9, 11, 3, 3, 3, 3, 3, 3, 2, 2, 3, 3, 5, 5, 3, 7, 8, 8, 7, 6, 6, 11, 4, 4, 4, 4, 7, 8, 9, 9, 2, 3, 7, 4, 4, 2, 5, 5, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 2, 2, 5, 5, 5, 5, 5, 3, 3, 5, 5, 5, 7, 7, 6, 6, 6, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 6, 6, 8, 8, 1, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 4, 4, 6, 9, 12, 3, 7, 10, 7, 2, 2, 3, 3, 3, 3, 3, 4, 3, 3, 2, 2, 2, 2, 3, 3, 3, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 5, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 5, 5, 8, 8, 6, 6, 8, 6, 7, 4, 4, 4, 4, 4, 4, 6, 7, 5, 5, 20, 19, 8, 10, 9, 7, 10, 6, 8, 11, 6, 6, 6, 6, 13, 12, 8, 6, 7, 14, 11, 9, 2, 5, 3, 6, 2, 3, 2, 2, 2, 2, 2, 2, 2, 5, 4, 3, 7, 6, 4, 7, 4, 3, 6, 4, 7, 2, 2, 7, 7, 7, 5, 5, 5, 5, 3, 3, 3, 3, 3, 3, 3, 3, 3, 5, 9, 10, 10, 10, 11, 7, 8, 20, 7, 9, 8, 9, 8, 12, 6, 6, 6, 8, 9, 8, 12, 6, 6, 8, 13, 10, 12, 6, 6, 7, 7, 9, 6, 4, 4, 4, 4, 4, 4, 10, 6, 6, 6, 7, 14, 11, 10, 7, 8, 10, 8, 11, 14, 11, 11, 9, 7, 9, 8, 11, 13, 9, 17, 10, 9, 2, 2, 2, 9, 3, 3, 3, 3, 15, 14, 9, 5, 5, 2, 8, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 15, 12, 22, 19, 17, 18, 18, 19, 21, 7, 16, 16, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 7, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 9, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 5, 7, 16, 11, 11, 7, 7, 7, 7, 17, 7, 8, 12, 15, 9, 19, 7, 19, 8, 21, 11, 12, 19, 14, 22, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 16, 16, 19, 24, 12, 7, 14, 7, 12, 7, 8, 10, 10, 13, 7, 12, 12, 7, 7, 10, 18, 15, 12, 16, 7, 14, 12, 17, 10, 16, 17, 12, 17, 25, 7, 7, 7, 13, 6, 9, 6, 9, 18, 6, 6, 11, 20, 10, 6, 6, 6, 6, 6, 6, 17, 6, 6, 6, 15, 6, 6, 6, 6, 6, 8, 14, 11, 12, 11, 15, 13, 19, 17, 21, 7, 18, 8, 13, 13, 8, 12, 8, 6, 6, 13, 6, 15, 15, 16, 6, 6, 16, 6, 6, 6, 14, 6, 18, 6, 6, 6, 17, 18, 9, 13, 15, 8, 19, 8, 15, 15, 18, 14, 16, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 6, 11, 10, 11, 6, 21, 23, 12, 17, 12, 11, 14, 13, 22, 15, 15, 11, 12, 14, 12, 7, 12, 8, 12, 14, 12, 18, 10, 8, 16, 19, 17, 12, 14, 15, 8, 19, 17, 12, 13, 13, 15, 18, 13, 23, 24, 23, 21, 17, 24, 8, 21, 8, 14, 14, 16, 20, 14, 8, 8, 15, 20, 8, 19, 21, 9, 8, 13, 12, 13, 15, 11, 8, 11, 9, 9, 8, 11, 8, 21, 14, 21, 15, 15, 13, 7, 19, 7, 7, 7, 7, 7, 7, 16, 12, 17, 18, 7, 7, 11, 11, 7, 9, 9, 2, 2, 3, 3, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 5, 5, 5, 5, 5, 5, 5, 5, 3, 3, 10, 10, 7, 9, 7, 7, 7, 6, 8, 6, 6, 6, 6, 6, 6, 6, 7, 6, 8, 6, 6, 9, 7, 7, 7, 4, 4, 4, 4, 4, 4, 4, 4, 8, 9, 8, 7, 8, 7, 8, 10, 7, 5, 5, 5, 5, 5, 5, 3, 9, 7, 7, 8, 6, 6, 6, 6, 6, 6, 6, 6, 9, 6, 6, 9, 11, 13, 7, 8, 9, 9, 5, 5, 5, 7, 8, 6, 6, 6, 6, 6, 6, 6, 7, 8, 9, 7, 10, 9, 10, 7, 8, 5, 5, 5, 5, 5, 5, 7, 7, 9, 8, 7, 7, 6, 6, 6, 6, 6, 6, 10, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 9, 10, 4, 4, 4, 4, 8, 7, 7, 10, 10, 9, 8, 8, 15, 9, 8, 8, 8, 8, 8, 9, 10, 9, 10, 7, 8, 13, 5, 5, 5, 5, 5, 3, 3, 7, 7, 8, 6, 6, 6, 4, 4, 11, 9, 7, 8, 9, 10, 7, 5, 5, 5, 5, 5, 3, 3, 7, 6, 6, 13, 7, 9, 8, 7, 5, 5, 5, 5, 5, 5, 5, 5, 3, 3, 3, 3, 7, 8, 7, 8, 13, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 8, 8, 6, 6, 6, 6, 7, 6, 7, 6, 6, 9, 7, 4, 4, 4, 4, 4, 4, 4, 7, 8, 7, 8, 9, 8, 8, 8, 7, 10, 7, 8, 5, 5, 5, 5, 5, 5, 5, 5, 3, 7, 7, 7, 7, 9, 7, 10, 9, 6, 6, 6, 6, 6, 8, 8, 6, 6, 6, 7, 6, 6, 6, 9, 9, 4, 4, 13, 7, 10, 9, 9, 12, 7, 8, 8, 10, 8, 8, 8, 8, 8, 8, 5, 5, 5, 5, 3, 7, 7, 11, 7, 9, 8, 8, 6, 6, 10, 6, 8, 8, 8, 6, 7, 6, 6, 12, 4, 4, 4, 4, 4, 4, 4, 4, 4, 9, 8, 8, 16, 8, 9, 8, 7, 5, 5, 5, 5, 5, 3, 3, 7, 7, 7, 10, 15, 8, 9, 8, 9, 9, 6, 6, 6, 6, 6, 6, 7, 4, 8, 7, 8, 8, 7, 8, 11, 8, 5, 5, 5, 5, 5, 3, 7, 7, 6, 11, 16, 7, 6, 4, 4, 4, 4, 9, 9, 8, 8, 8, 13, 12, 8, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 11, 7, 8, 8, 9, 13, 7, 7, 7, 9, 8, 8, 9, 12, 7, 12, 7, 12, 8, 7, 10, 12, 9, 9, 6, 6, 8, 8, 6, 6, 6, 6, 6, 6, 6, 9, 8, 9, 11, 8, 6, 6, 6, 6, 6, 12, 7, 6, 6, 6, 9, 7, 7, 6, 6, 6, 6, 6, 11, 9, 6, 6, 6, 6, 6, 7, 9, 4, 4, 4, 4, 4, 4, 4, 4, 9, 9, 9, 9, 7, 7, 7, 7, 7, 11, 7, 7, 8, 8, 8, 8, 8, 8, 9, 8, 9, 9, 7, 7, 11, 11, 7, 12, 8, 8, 8, 8, 8, 7, 8, 8, 8, 8, 8, 13, 12, 8, 8, 8, 8, 7, 7, 7, 9, 5, 5, 5, 5, 5, 5, 5, 3, 3, 7, 7, 11, 7, 8, 8, 8, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 10, 11, 6, 7, 9, 4, 4, 4, 4, 4, 4, 9, 9, 8, 9, 8, 8, 8, 7, 7, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 3, 3, 11, 7, 7, 7, 9, 6, 6, 11, 8, 10, 6, 6, 6, 12, 8, 8, 7, 6, 6, 8, 7, 4, 4, 4, 4, 4, 4, 4, 4, 9, 10, 9, 9, 8, 10, 9, 11, 8, 5, 5, 5, 7, 6, 6, 8, 7, 4, 4, 4, 4, 8, 7, 7, 8, 7, 8, 8, 5, 5, 5, 5, 7, 7, 8, 8, 8, 6, 6, 6, 6, 6, 10, 8, 9, 13, 6, 7, 6, 6, 8, 7, 8, 4, 4, 4, 4, 11, 8, 8, 8, 10, 5, 5, 8, 7, 8, 13, 8, 7, 6, 8, 6, 9, 7, 8, 7, 5, 5, 5, 5, 5, 5, 3, 3, 7, 8, 9, 6, 4, 8, 10, 10, 8, 12, 9, 13, 2, 7, 5, 5, 5, 5, 5, 7, 7, 10, 6, 6, 6, 6, 6, 6, 6, 8, 4, 4, 9, 8, 8, 8, 14, 8, 8, 8, 9, 8, 5, 5, 5, 5, 5, 3, 3, 9, 6, 6, 6, 6, 10, 12, 6, 6, 6, 6, 6, 6, 6, 4, 4, 4, 4, 11, 8, 7, 8, 8, 8, 5, 5, 3, 3, 3, 3, 7, 7, 6, 8, 6, 8, 11, 7, 6, 6, 6, 7, 4, 8, 11, 9, 10, 5, 5, 5, 3, 3, 3, 7, 7, 8, 9, 8, 15, 9, 6, 6, 6, 6, 6, 6, 11, 11, 4, 4, 4, 4, 4, 7, 9, 9, 10, 8, 7, 5, 5, 5, 5, 5, 5, 3, 3, 8, 6, 6, 6, 6, 6, 6, 6, 6, 6, 9, 7, 4, 4, 4, 4, 4, 9, 9, 8, 8, 10, 13, 5, 5, 5, 3, 17, 7, 7, 7, 7, 7, 8, 6, 8, 13, 6, 6, 6, 6, 6, 6, 6, 6, 4, 4, 4, 9, 10, 8, 8, 8, 5, 5, 5, 5, 3, 7, 7, 7, 8, 8, 6, 6, 6, 8, 8, 8, 9, 10, 8, 4, 8, 10, 9, 8, 8, 8, 9, 13, 10, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 3, 3, 7, 8, 9, 9, 7, 7, 7, 10, 9, 9, 8, 9, 8, 8, 8, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 8, 12, 6, 6, 6, 6, 6, 6, 6, 6, 6, 12, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 11, 8, 8, 9, 9, 10, 8, 9, 7, 7, 5, 5, 5, 5, 5, 5, 3, 7, 8, 7, 6, 6, 8, 6, 6, 10, 4, 7, 8, 9, 12, 8, 7, 7, 5, 5, 5, 5, 5, 5, 3, 3, 7, 14, 7, 9, 8, 8, 6, 6, 8, 12, 12, 6, 6, 7, 7, 10, 4, 4, 4, 4, 4, 9, 9, 14, 9, 13, 8, 7, 5, 5, 5, 6, 6, 6, 7, 4, 8, 7, 5, 5, 5, 5, 5, 5, 5, 5, 3, 3, 7, 7, 7, 8, 6, 6, 6, 6, 6, 6, 12, 6, 6, 6, 6, 4, 4, 9, 9, 8, 8, 11, 7, 7, 7, 5, 5, 5, 3, 9, 8, 6, 6, 7, 4, 4, 4, 4, 4, 4, 8, 8, 11, 5, 5, 5, 7, 7, 7, 9, 6, 6, 6, 6, 6, 6, 9, 8, 4, 4, 4, 4, 7, 12, 9, 8, 8, 8, 7, 10, 10, 5, 5, 5, 5, 5, 5, 5, 3, 11, 14, 8, 7, 8, 8, 6, 6, 6, 6, 6, 8, 7, 6, 6, 6, 7, 6, 8, 9, 4, 4, 4, 7, 8, 9, 7, 9, 7, 7, 9, 8, 5, 5, 5, 5, 5, 5, 5, 5, 5, 11, 3, 9, 7, 7, 12, 14, 8, 6, 6, 12, 11, 8, 6, 6, 6, 6, 6, 6, 6, 6, 6, 15, 7, 4, 4, 4, 16, 9, 9, 9, 8, 9, 9, 9, 9, 9, 8, 8, 8, 13, 11, 8, 5, 5, 5, 5, 3, 7, 6, 6, 8, 8, 8, 6, 6, 7, 10, 7, 4, 4, 4, 4, 9, 7, 8, 7, 7, 7, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 3, 7, 7, 7, 9, 6, 6, 6, 6, 6, 8, 8, 7, 7, 9, 6, 6, 6, 7, 6, 6, 6, 6, 6, 15, 4, 4, 4, 4, 4, 8, 8, 7, 8, 12, 9, 8, 8, 8, 8, 8, 9, 8, 8, 10, 8, 8, 8, 8, 16, 9, 10, 2, 5, 5, 5, 5, 5, 5, 5, 9, 7, 6, 8, 9, 4, 4, 4, 4, 4, 7, 8, 8, 8, 9, 8, 11, 10, 5, 5, 5, 5, 3, 7, 8, 6, 6, 6, 6, 6, 8, 6, 6, 6, 6, 4, 12, 10, 12, 7, 7, 7, 7, 7, 7, 7, 5, 5, 5, 5, 3, 3, 7, 7, 10, 8, 9, 7, 6, 10, 7, 6, 6, 4, 4, 8, 9, 7, 9, 9, 9, 9, 8, 8, 8, 8, 10, 5, 5, 5, 5, 5, 5, 8, 7, 6, 6, 6, 10, 6, 7, 10, 7, 4, 4, 4, 4, 4, 4, 4, 12, 9, 10, 7, 7, 10, 8, 10, 5, 12, 9, 6, 6, 6, 6, 6, 7, 6, 4, 4, 4, 10, 9, 9, 8, 7, 7, 5, 5, 5, 5, 5, 5, 3, 3, 13, 7, 7, 9, 7, 7, 7, 8, 9, 9, 7, 8, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 7, 13, 9, 15, 15, 4, 4, 4, 4, 4, 10, 10, 9, 8, 9, 8, 8, 9, 7, 8, 7, 8, 5, 5, 7, 6, 6, 6, 4, 4, 4, 7, 8, 11, 8, 5, 5, 5, 5, 5, 5, 5, 7, 6, 6, 6, 6, 6, 6, 9, 11, 10, 7, 4, 4, 4, 9, 8, 8, 5, 5, 5, 5, 5, 9, 9, 6, 6, 6, 6, 6, 6, 6, 9, 9, 4, 4, 4, 4, 8, 8, 8, 9, 9, 8, 8, 8, 13, 2, 4, 2, 7, 5, 5, 5, 5, 5, 5, 9, 9, 6, 6, 6, 6, 10, 8, 8, 8, 6, 6, 6, 4, 4, 9, 8, 10, 8, 9, 8, 8, 8, 9, 8, 8, 5, 3, 3, 3, 11, 6, 6, 6, 7, 6, 6, 6, 4, 4, 9, 8, 5, 5, 5, 5, 5, 3, 11, 8, 6, 6, 6, 6, 6, 9, 7, 4, 4, 14, 10, 9, 8, 12, 8, 8, 8, 11, 15, 8, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 11, 11, 11, 10, 10, 7, 7, 3, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 3, 3, 3, 7, 11, 7, 7, 11, 11, 7, 8, 9, 10, 7, 7, 9, 9, 9, 9, 7, 7, 10, 8, 13, 8, 8, 8, 8, 11, 10, 6, 6, 8, 10, 11, 14, 14, 6, 6, 6, 6, 6, 6, 9, 11, 7, 7, 6, 8, 12, 11, 11, 6, 6, 10, 6, 6, 6, 6, 6, 10, 7, 7, 6, 6, 11, 6, 6, 6, 11, 8, 9, 7, 6, 10, 11, 9, 10, 11, 7, 11, 8, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 8, 6, 6, 8, 9, 10, 9, 6, 6, 6, 10, 6, 6, 6, 6, 11, 10, 11, 10, 9, 8, 7, 7, 7, 7, 11, 14, 8, 10, 9, 9, 8, 8, 7, 11, 8, 8, 8, 11, 11, 10, 10, 9, 10, 8, 11, 10, 8, 11, 9, 12, 8, 10, 8, 11, 8, 9, 9, 11, 11, 10, 11, 13, 8, 7, 8, 8, 9, 7, 8, 8, 8, 8, 7, 8, 2, 2, 2, 2, 2, 2, 2, 4, 4, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 2, 3, 3, 3, 3, 3, 3, 3, 3, 8, 6, 4, 4, 4, 11, 7, 11, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 5, 5, 5, 5, 3, 3, 3, 3, 8, 7, 7, 8, 8, 4, 8, 7, 7, 7, 9, 7, 8, 9, 8, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 6, 3, 3, 3, 3, 3, 3, 3, 3, 4, 2, 2, 3, 3, 3, 3, 3, 3, 4, 5, 5, 3, 3, 8, 8, 6, 9, 4, 4, 10, 7, 3, 3, 3, 2, 5, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 3, 2, 2, 2, 3, 3, 3, 3, 3, 4, 10, 2, 3, 3, 3, 3, 3, 3, 3, 4, 2, 3, 3, 3, 3, 3, 3, 3, 3, 2, 2, 3, 3, 3, 5, 2, 4, 2, 6, 2, 2, 9, 5, 5, 3, 3, 3, 3, 3, 3, 3, 3, 5, 5, 5, 9, 8, 7, 9, 6, 6, 11, 4, 4, 4, 4, 4, 4, 4, 4, 6, 6, 7, 7, 11, 8, 8, 6, 5, 11, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 2, 2, 3, 3, 3, 3, 3, 3, 6, 4, 4, 4, 4, 3, 3, 3, 3, 5, 7, 2, 3, 3, 3, 3, 3, 8, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 6, 4, 4, 4, 4, 2, 2, 3, 3, 3, 3, 3, 3, 3, 4, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 2, 2, 3, 3, 3, 3, 3, 3, 2, 3, 3, 3, 3, 3, 6, 3, 3, 8, 10, 3, 4, 4, 1, 1, 1, 1, 1, 1, 1, 8, 9, 10, 7, 7, 1, 14, 18, 13, 18, 13, 10, 10, 16, 13, 18, 16, 13, 16, 18, 13, 22, 16, 16, 16, 14, 21, 16, 9, 14, 16, 9, 9, 14, 10, 10, 14, 12, 14, 19, 12, 11, 18, 13, 17, 15, 15, 15, 15, 16, 14, 13, 19, 18, 15, 19, 18, 12, 18, 12, 11, 20, 14, 15, 10, 17, 17, 16, 19, 20, 21, 15, 13, 16, 15, 15, 15, 1, 1, 3, 8, 7, 7, 8, 8, 8, 1, 6, 1, 1, 6, 3, 3, 4, 7, 3, 3, 5, 5, 4, 4, 4, 4, 4, 2, 7, 7, 8, 12, 3, 4, 5, 1, 3, 4, 4, 10, 4, 3, 3, 3, 8, 7, 7, 2, 2, 2, 2, 2, 2, 2, 2, 2, 12, 9, 20, 7, 5, 5, 5, 9, 13, 5, 5, 5, 5, 5, 3, 3, 3, 16, 5, 5, 5, 13, 7, 8, 8, 11, 8, 7, 9, 7, 11, 12, 9, 9, 8, 8, 11, 10, 14, 7, 12, 10, 11, 13, 7, 9, 11, 17, 17, 14, 13, 7, 8, 7, 10, 10, 7, 16, 13, 7, 8, 17, 12, 9, 8, 6, 7, 10, 6, 6, 12, 6, 8, 10, 8, 8, 8, 6, 8, 6, 14, 6, 6, 6, 13, 6, 10, 6, 6, 7, 14, 8, 6, 6, 10, 11, 10, 9, 9, 7, 7, 6, 6, 6, 9, 9, 7, 9, 10, 9, 13, 12, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 6, 6, 6, 8, 8, 6, 8, 9, 10, 9, 7, 10, 10, 8, 7, 8, 7, 10, 12, 9, 8, 15, 8, 7, 8, 8, 7, 7, 15, 13, 7, 10, 9, 14, 18, 16, 7, 24, 7, 8, 10, 11, 16, 8, 14, 7, 9, 9, 9, 13, 19, 14, 15, 14, 11, 7, 13, 9, 10, 7, 13, 9, 10, 11, 12, 8, 9, 2, 3, 5, 8, 7, 4, 4, 15, 10, 5, 3, 3, 3, 3, 3, 5, 4, 4, 4, 2, 2, 2, 2, 2, 1, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 2, 12, 5, 3, 8, 10, 15, 6, 7, 2, 3, 2, 5, 5, 12, 2, 5, 5, 5, 5, 2, 2, 5, 5, 12, 9, 5, 2, 2, 9, 5, 5, 12, 12, 5, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 9, 12, 5, 8, 8, 9, 5, 5, 5, 8, 19, 7, 16, 15, 14, 9, 9, 9, 9, 7, 11, 11, 11, 7, 14, 10, 10, 5, 5, 5, 5, 5, 5, 5, 5, 5, 15, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 9, 9, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 14, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 15, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 5, 5, 5, 5, 5, 5, 5, 12, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 9, 9, 12, 9, 9, 12, 12, 12, 15, 7, 11, 7, 14, 11, 18, 13, 8, 18, 15, 18, 12, 14, 12, 8, 8, 8, 8, 9, 9, 9, 12, 7, 10, 10, 8, 8, 12, 12, 12, 7, 12, 12, 9, 7, 7, 7, 7, 7, 8, 15, 12, 9, 10, 10, 7, 10, 10, 13, 11, 10, 9, 22, 11, 9, 8, 8, 8, 8, 8, 13, 18, 13, 9, 15, 19, 9, 7, 7, 10, 7, 7, 7, 11, 8, 13, 17, 7, 7, 10, 10, 10, 7, 20, 16, 7, 7, 7, 7, 7, 7, 11, 21, 12, 12, 13, 11, 14, 16, 8, 8, 13, 11, 7, 7, 13, 7, 7, 14, 15, 15, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 13, 10, 18, 6, 6, 6, 6, 6, 6, 6, 6, 6, 11, 8, 8, 12, 12, 11, 11, 8, 12, 9, 9, 9, 13, 13, 9, 9, 9, 9, 9, 9, 6, 10, 12, 6, 6, 6, 6, 17, 11, 7, 7, 7, 7, 14, 14, 12, 6, 7, 7, 6, 6, 15, 10, 13, 10, 6, 8, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 7, 13, 9, 9, 15, 13, 6, 12, 12, 6, 19, 11, 10, 7, 7, 16, 8, 19, 17, 9, 9, 9, 9, 9, 6, 6, 6, 10, 8, 16, 8, 6, 6, 9, 6, 6, 6, 6, 6, 6, 6, 6, 8, 8, 8, 6, 7, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 14, 6, 6, 6, 6, 20, 6, 9, 6, 14, 9, 9, 9, 6, 9, 8, 8, 12, 9, 8, 8, 8, 8, 7, 8, 12, 7, 8, 8, 8, 6, 8, 6, 6, 6, 6, 6, 6, 6, 9, 8, 8, 6, 6, 13, 9, 12, 13, 12, 14, 13, 12, 11, 11, 6, 8, 8, 8, 6, 13, 12, 11, 11, 12, 6, 11, 12, 11, 13, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 15, 6, 6, 6, 6, 6, 6, 6, 13, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 8, 8, 8, 8, 6, 18, 6, 12, 13, 13, 13, 9, 10, 15, 9, 12, 6, 6, 6, 6, 6, 6, 6, 6, 9, 15, 10, 9, 10, 13, 9, 19, 8, 18, 17, 10, 10, 8, 8, 6, 6, 6, 6, 6, 6, 10, 14, 8, 16, 16, 9, 8, 15, 8, 8, 10, 12, 14, 7, 7, 8, 8, 7, 7, 7, 7, 8, 13, 13, 11, 9, 9, 9, 12, 10, 17, 8, 11, 9, 7, 7, 14, 8, 14, 14, 7, 7, 7, 7, 7, 7, 14, 7, 7, 7, 7, 7, 10, 10, 8, 14, 7, 7, 7, 7, 8, 8, 8, 8, 8, 17, 9, 7, 15, 7, 8, 12, 7, 9, 14, 7, 7, 7, 9, 13, 8, 14, 7, 16, 18, 13, 15, 14, 12, 13, 10, 15, 9, 7, 7, 7, 10, 13, 15, 15, 9, 9, 9, 9, 19, 11, 7, 11, 11, 13, 8, 8, 8, 8, 7, 12, 19, 17, 9, 9, 13, 7, 7, 7, 9, 7, 7, 7, 12, 13, 15, 10, 8, 8, 14, 15, 12, 13, 13, 8, 12, 14, 7, 11, 7, 14, 15, 13, 12, 8, 8, 8, 8, 11, 13, 15, 15, 8, 13, 12, 8, 8, 8, 13, 10, 16, 14, 11, 8, 8, 12, 12, 9, 15, 15, 12, 12, 13, 8, 8, 9, 12, 13, 9, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 11, 12, 11, 7, 14, 7, 13, 13, 13, 12, 18, 16, 7, 12, 11, 10, 10, 15, 9, 9, 9, 21, 7, 7, 7, 11, 16, 8, 8, 11, 11, 7, 7, 7, 7, 7, 19, 7, 7, 7, 7, 7, 7, 7, 7, 7, 12, 8, 9, 12, 14, 11, 9, 9, 9, 22, 12, 3, 3, 4, 8, 8, 15, 4, 2, 2, 5, 5, 3, 3, 3, 3, 3, 3, 6, 6, 4, 4, 4, 12, 7, 10, 2, 3, 3, 3, 3, 3, 3, 3, 6, 7, 3, 7, 5, 14, 4, 4, 7, 8, 10, 4, 1, 3, 3, 6, 2, 4, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 4, 2, 2, 5, 3, 4, 2, 2, 2, 2, 2, 2, 2, 11, 5, 5, 5, 11, 5, 5, 3, 5, 5, 5, 5, 11, 14, 13, 9, 11, 9, 12, 8, 11, 11, 8, 11, 16, 9, 9, 7, 10, 9, 12, 8, 15, 6, 7, 6, 6, 13, 10, 8, 11, 8, 6, 6, 6, 12, 16, 6, 11, 7, 8, 9, 18, 6, 6, 9, 4, 4, 6, 13, 6, 6, 6, 6, 8, 8, 9, 16, 7, 7, 14, 7, 8, 8, 8, 7, 7, 7, 7, 7, 7, 15, 13, 7, 10, 7, 7, 10, 12, 16, 15, 7, 9, 9, 14, 11, 11, 10, 9, 10, 8, 12, 7, 8, 7, 7, 10, 12, 7, 12, 8, 7, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 5, 5, 3, 3, 5, 5, 5, 10, 8, 7, 4, 4, 4, 8, 7, 10, 9, 7, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 1, 3, 3, 3, 3, 3, 3, 3, 7, 4, 5, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 5, 5, 5, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 5, 6, 6, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 9, 8, 2, 2, 2, 8, 12, 7, 7, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 8, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 5, 5, 5, 7, 11, 9, 8, 8, 8, 7, 8, 9, 7, 7, 9, 7, 7, 7, 10, 7, 7, 10, 9, 10, 6, 6, 6, 6, 6, 6, 15, 7, 8, 9, 9, 8, 6, 6, 10, 9, 6, 8, 13, 9, 7, 6, 6, 6, 6, 6, 6, 12, 6, 6, 7, 6, 7, 6, 6, 6, 10, 10, 7, 6, 6, 6, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 6, 14, 6, 6, 7, 7, 9, 6, 6, 6, 6, 9, 9, 8, 9, 10, 9, 8, 9, 12, 7, 7, 7, 8, 7, 10, 12, 11, 9, 10, 7, 7, 7, 9, 10, 10, 8, 12, 9, 7, 7, 9, 8, 8, 8, 10, 7, 7, 8, 9, 9, 7, 7, 7, 8, 2, 4, 2, 4, 6, 3, 4, 2, 3, 3, 3, 3, 2, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 5, 5, 3, 3, 3, 3, 3, 3, 3, 3, 5, 5, 8, 6, 4, 7, 3, 3, 3, 3, 3, 3, 3, 12, 3, 3, 3, 3, 3, 3, 4, 4, 2, 3, 5, 3, 4, 7, 3, 3, 3, 3, 3, 3, 4, 3, 3, 3, 3, 3, 3, 3, 4, 3, 3, 6, 4, 3, 4, 2, 2, 2, 5, 3, 3, 3, 3, 3, 5, 4, 4, 4, 4, 2, 7, 6, 8, 9, 2, 2, 2, 2, 3, 3, 3, 5, 7, 2, 3, 3, 8, 7, 7, 2, 2, 8, 5, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 5, 5, 8, 8, 7, 7, 6, 10, 6, 9, 7, 11, 4, 6, 8, 8, 7, 8, 4, 2, 5, 5, 5, 5, 3, 3, 3, 11, 8, 9, 6, 6, 8, 7, 4, 4, 7, 6, 8, 7, 2, 2, 3, 3, 3, 3, 4, 3, 3, 3, 3, 3, 3, 3, 3, 7, 2, 2, 5, 3, 3, 2, 3, 3, 3, 3, 3, 3, 4, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 12, 5, 5, 3, 3, 3, 5, 10, 12, 6, 15, 4, 6, 6, 7, 14, 9, 3, 3, 3, 3, 3, 8, 2, 2, 3, 5, 5, 3, 3, 3, 3, 3, 3, 8, 8, 6, 8, 7, 5, 8, 4, 6, 11, 2, 2, 7, 3, 3, 2, 9, 8, 5, 5, 5, 3, 3, 3, 5, 5, 5, 7, 7, 6, 6, 10, 6, 8, 6, 8, 9, 7, 4, 4, 4, 4, 4, 7, 6, 6, 8, 7, 7, 10, 9, 9, 8, 11, 8, 3, 3, 3, 3, 3, 4, 4, 2, 3, 3, 3, 3, 3, 7, 6, 2, 5, 5, 6, 7, 6, 4, 8, 9, 11, 2, 2, 3, 3, 3, 3, 3, 3, 3, 2, 2, 5, 3, 3, 3, 3, 3, 9, 9, 6, 4, 8, 7, 7, 5, 9, 8, 6, 2, 6, 8, 7, 8, 5, 5, 5, 5, 5, 3, 3, 3, 16, 8, 7, 7, 7, 8, 7, 7, 7, 7, 9, 6, 9, 6, 10, 7, 7, 7, 6, 10, 8, 9, 11, 11, 8, 4, 4, 10, 8, 8, 6, 9, 6, 11, 8, 8, 8, 15, 7, 8, 9, 5, 3, 3, 3, 3, 3, 5, 2, 2, 3, 8, 9, 10, 3, 2, 2, 2, 2, 2, 2, 3, 6, 4, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 2, 3, 3, 3, 3, 3, 3, 3, 11, 5, 3, 3, 3, 3, 3, 3, 3, 3, 6, 7, 4, 4, 2, 3, 3, 3, 3, 3, 3, 3, 12, 7, 4, 12, 4, 6, 5, 4, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 2, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 11, 10, 6, 4, 6, 10, 8, 3, 3, 3, 3, 3, 3, 3, 3, 5, 4, 4, 4, 2, 2, 2, 2, 2, 2, 2, 2, 5, 3, 4, 4, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 10, 5, 5, 5, 5, 5, 5, 3, 3, 3, 3, 3, 3, 3, 3, 7, 8, 8, 7, 13, 12, 10, 10, 8, 8, 7, 7, 9, 12, 11, 6, 6, 8, 8, 9, 7, 7, 7, 10, 15, 10, 4, 4, 4, 4, 4, 11, 8, 8, 9, 7, 9, 14, 14, 12, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 12, 5, 5, 5, 11, 10, 7, 9, 3, 8, 7, 3, 15, 13, 11, 4, 4, 2, 2, 2, 19, 7, 5, 5, 3, 3, 3, 3, 3, 3, 3, 5, 22, 18, 6, 14, 17, 4, 4, 19, 16, 18, 2, 3, 3, 7, 2, 3, 2, 3, 3, 6, 4, 2, 3, 3, 2, 5, 3, 3, 3, 3, 3, 3, 3, 9, 9, 2, 3, 2, 2, 2, 3, 3, 3, 5, 7, 14, 7, 7, 12, 9, 13, 6, 11, 6, 10, 9, 7, 7, 8, 12, 12, 8, 8, 8, 10, 7, 7, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 5, 8, 10, 7, 8, 11, 8, 12, 9, 4, 14, 7, 7, 9, 13, 2, 3, 3, 3, 3, 3, 3, 2, 3, 3, 3, 1, 2, 2, 3, 3, 3, 3, 3, 3, 5, 2, 2, 5, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 8, 4, 4, 4, 3, 2, 3, 3, 3, 3, 5, 2, 2, 2, 2, 2, 2, 2, 5, 5, 5, 5, 3, 3, 3, 3, 3, 3, 3, 3, 3, 7, 7, 7, 7, 7, 8, 8, 8, 8, 8, 12, 9, 8, 8, 9, 8, 6, 17, 6, 6, 6, 8, 8, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 7, 4, 4, 8, 8, 9, 9, 9, 7, 7, 7, 7, 7, 7, 7, 9, 9, 9, 7, 8, 8, 8, 10, 7, 13, 10, 8, 9, 3, 3, 5, 3, 3, 3, 3, 3, 7, 7, 6, 6, 10, 13, 11, 11, 8, 8, 9, 8, 9, 9, 10, 10, 10, 11, 10, 10, 13, 13, 16, 15, 11, 12, 9, 9, 10, 9, 11, 10, 9, 9, 14, 7, 8, 3, 10, 7, 7, 3, 2, 2, 2, 5, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 6, 7, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 4, 11, 6, 7, 4, 6, 2, 2, 3, 3, 3, 1, 3, 3, 3, 3, 3, 3, 6, 4, 4, 2, 2, 2, 3, 3, 3, 3, 4, 4, 6, 6, 6, 6, 5, 4, 4, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 9, 11, 6, 10, 9, 12, 7, 7, 11, 14, 9, 7, 12, 3, 3, 7, 12, 11, 12, 7, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 9, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 3, 3, 3, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 11, 5, 5, 5, 5, 5, 5, 5, 5, 11, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 5, 5, 5, 5, 5, 5, 5, 3, 3, 3, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 3, 3, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 6, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 3, 10, 3, 3, 3, 11, 3, 5, 9, 11, 8, 12, 14, 9, 7, 8, 7, 7, 11, 11, 7, 7, 10, 9, 8, 10, 9, 7, 7, 7, 7, 7, 7, 8, 8, 7, 11, 8, 8, 8, 7, 7, 10, 8, 7, 13, 12, 7, 17, 10, 8, 8, 11, 7, 11, 11, 14, 7, 11, 7, 8, 6, 9, 20, 8, 7, 9, 16, 7, 10, 6, 11, 10, 8, 9, 7, 16, 11, 11, 9, 8, 9, 8, 8, 8, 11, 8, 15, 8, 8, 9, 7, 8, 8, 11, 10, 7, 5, 7, 10, 10, 15, 7, 7, 7, 8, 7, 8, 8, 10, 11, 10, 10, 10, 11, 11, 7, 8, 6, 8, 8, 10, 6, 8, 6, 6, 7, 8, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 16, 6, 15, 6, 7, 11, 11, 7, 9, 10, 11, 13, 10, 6, 16, 8, 10, 12, 11, 6, 6, 6, 6, 6, 6, 6, 10, 6, 10, 7, 7, 7, 11, 7, 11, 6, 6, 6, 6, 6, 6, 17, 7, 7, 6, 6, 12, 22, 6, 6, 6, 6, 6, 8, 6, 6, 6, 6, 7, 6, 6, 5, 6, 6, 8, 11, 6, 9, 14, 11, 9, 11, 7, 7, 8, 6, 6, 6, 8, 10, 9, 6, 6, 6, 6, 9, 7, 6, 6, 6, 6, 6, 15, 6, 4, 4, 4, 6, 4, 17, 8, 11, 6, 6, 9, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 7, 6, 6, 6, 6, 10, 6, 10, 6, 6, 6, 6, 12, 8, 6, 6, 6, 6, 6, 6, 6, 6, 6, 9, 6, 6, 6, 6, 18, 6, 6, 6, 8, 9, 10, 7, 8, 9, 10, 11, 7, 13, 6, 8, 8, 6, 6, 14, 7, 7, 7, 7, 10, 7, 14, 9, 6, 6, 9, 15, 9, 7, 14, 6, 11, 14, 13, 7, 12, 8, 7, 7, 7, 7, 7, 12, 7, 10, 9, 16, 6, 8, 6, 5, 17, 6, 8, 10, 4, 6, 4, 10, 15, 17, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 8, 4, 4, 11, 7, 4, 4, 7, 7, 7, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 19, 17, 6, 10, 11, 6, 6, 6, 6, 18, 6, 6, 11, 4, 4, 4, 5, 6, 6, 6, 9, 5, 6, 4, 6, 6, 4, 6, 6, 6, 6, 10, 6, 6, 4, 6, 6, 10, 6, 10, 6, 6, 6, 6, 11, 6, 6, 10, 6, 6, 8, 6, 6, 6, 8, 6, 11, 4, 11, 9, 10, 9, 11, 4, 8, 4, 11, 12, 7, 9, 8, 6, 7, 7, 8, 12, 12, 11, 13, 10, 11, 7, 7, 7, 9, 7, 11, 10, 7, 7, 7, 16, 11, 10, 11, 17, 9, 9, 8, 8, 7, 7, 7, 9, 7, 7, 7, 14, 7, 13, 9, 11, 10, 14, 10, 10, 12, 11, 10, 7, 10, 5, 14, 8, 8, 8, 9, 7, 8, 7, 7, 9, 8, 7, 8, 7, 7, 7, 7, 7, 7, 7, 11, 8, 10, 8, 7, 8, 14, 11, 8, 9, 9, 9, 8, 24, 10, 10, 12, 7, 7, 15, 11, 8, 8, 12, 11, 8, 9, 9, 7, 8, 9, 10, 11, 10, 11, 7, 12, 7, 7, 11, 9, 8, 14, 13, 12, 8, 11, 10, 8, 8, 7, 7, 14, 9, 10, 8, 9, 11, 7, 14, 8, 8, 13, 8, 8, 12, 7, 10, 14, 14, 11, 9, 10, 9, 9, 7, 7, 11, 11, 13, 9, 13, 5, 5, 5, 7, 9, 5, 11, 12, 14, 8, 7, 7, 11, 10, 9, 7, 8, 8, 7, 10, 11, 11, 5, 5, 7, 5, 5, 5, 7, 7, 15, 7, 7, 8, 7, 15, 12, 12, 10, 7, 8, 7, 11, 7, 7, 7, 23, 11, 8, 8, 11, 10, 7, 8, 11, 7, 19, 7, 7, 6, 9, 9, 9, 11, 3, 4, 7, 8, 6, 6, 4, 10, 8, 2, 2]);
  var edgeChild = /* @__PURE__ */ new Uint16Array([0, 0, 0, 1, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 8, 1, 0, 0, 0, 0, 0, 0, 1, 0, 1, 11, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 11, 1, 1, 1, 1, 1, 18, 1, 1, 1, 1, 1, 1, 11, 1, 11, 1, 11, 14, 1, 1, 1, 1, 11, 1, 11, 1, 1, 1, 1, 1, 15, 24, 1, 1, 1, 1, 1, 1, 21, 1, 1, 1, 1, 22, 11, 1, 1, 1, 1, 1, 1, 1, 1, 23, 1, 1, 1, 17, 19, 1, 1, 16, 1, 1, 1, 1, 11, 1, 1, 1, 1, 1, 1, 1, 1, 1, 25, 1, 1, 1, 1, 1, 11, 1, 1, 1, 1, 1, 20, 1, 1, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 1, 27, 28, 29, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 1, 1, 11, 11, 11, 11, 1, 36, 0, 0, 0, 1, 1, 1, 1, 39, 38, 1, 1, 1, 1, 1, 37, 1, 1, 1, 1, 41, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 42, 0, 0, 0, 0, 43, 44, 0, 0, 0, 0, 11, 1, 1, 1, 11, 1, 1, 1, 47, 49, 49, 49, 47, 49, 47, 47, 48, 49, 47, 49, 47, 47, 47, 47, 47, 47, 49, 47, 47, 48, 47, 47, 47, 47, 49, 50, 50, 48, 49, 47, 47, 47, 47, 47, 11, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 53, 55, 53, 53, 53, 55, 53, 54, 53, 56, 53, 54, 54, 53, 53, 53, 54, 56, 54, 56, 53, 54, 54, 11, 58, 58, 57, 59, 54, 56, 53, 53, 51, 52, 60, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 63, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 1, 1, 70, 71, 11, 1, 1, 69, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 11, 11, 80, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 85, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 83, 86, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 84, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 1, 11, 1, 1, 1, 1, 96, 1, 98, 1, 1, 1, 1, 1, 1, 1, 1, 101, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 104, 104, 1, 1, 11, 1, 107, 1, 1, 1, 1, 1, 1, 1, 105, 1, 106, 1, 108, 1, 1, 1, 1, 1, 109, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 117, 118, 1, 1, 1, 1, 1, 1, 120, 120, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 128, 129, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 129, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 129, 1, 1, 1, 1, 1, 1, 1, 1, 1, 133, 130, 132, 127, 1, 131, 1, 1, 121, 1, 1, 1, 1, 124, 1, 134, 1, 1, 1, 1, 1, 1, 126, 1, 115, 1, 116, 1, 11, 135, 113, 119, 1, 1, 1, 1, 1, 114, 122, 1, 11, 11, 11, 125, 123, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 1, 11, 11, 1, 1, 1, 1, 1, 11, 141, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 11, 143, 1, 1, 1, 1, 1, 1, 1, 1, 144, 145, 11, 11, 142, 140, 49, 49, 147, 53, 53, 146, 149, 148, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 152, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 150, 0, 0, 0, 0, 1, 0, 151, 139, 1, 0, 1, 1, 11, 11, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 155, 154, 23, 1, 1, 11, 11, 1, 23, 11, 11, 1, 1, 1, 1, 1, 141, 1, 1, 159, 1, 1, 1, 1, 160, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 1, 1, 143, 1, 1, 159, 1, 1, 1, 1, 160, 1, 1, 1, 141, 1, 1, 1, 159, 1, 164, 1, 1, 1, 160, 1, 1, 141, 1, 1, 1, 164, 1, 1, 1, 1, 1, 141, 1, 1, 1, 1, 1, 1, 1, 1, 141, 1, 1, 164, 1, 1, 164, 1, 1, 1, 1, 1, 1, 1, 170, 1, 1, 1, 159, 1, 1, 164, 1, 1, 1, 160, 1, 1, 170, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 143, 1, 1, 159, 1, 164, 1, 1, 1, 160, 1, 1, 141, 1, 1, 159, 1, 164, 1, 1, 1, 160, 1, 1, 141, 1, 1, 1, 1, 159, 1, 164, 1, 1, 1, 160, 1, 1, 1, 141, 1, 1, 159, 1, 1, 1, 1, 176, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 1, 179, 1, 1, 170, 1, 1, 1, 1, 1, 159, 1, 1, 164, 1, 1, 1, 160, 1, 1, 170, 1, 1, 1, 1, 1, 159, 1, 1, 164, 1, 1, 1, 160, 1, 1, 170, 1, 1, 1, 1, 1, 164, 1, 1, 1, 1, 174, 166, 166, 11, 1, 11, 178, 1, 1, 1, 1, 1, 167, 167, 167, 161, 1, 1, 1, 165, 167, 171, 177, 1, 1, 1, 1, 165, 165, 1, 1, 163, 161, 174, 165, 169, 182, 173, 182, 1, 1, 180, 1, 173, 162, 165, 1, 1, 1, 1, 165, 1, 168, 1, 1, 1, 11, 1, 183, 1, 172, 1, 1, 1, 172, 171, 175, 181, 163, 174, 1, 1, 1, 1, 1, 1, 185, 185, 185, 185, 185, 185, 185, 185, 185, 185, 185, 185, 185, 185, 185, 185, 185, 185, 185, 186, 185, 185, 186, 185, 185, 185, 185, 187, 187, 185, 185, 186, 185, 186, 185, 185, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 189, 11, 1, 11, 11, 11, 11, 1, 11, 11, 11, 11, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 201, 1, 203, 204, 202, 201, 201, 1, 1, 207, 1, 208, 206, 1, 11, 1, 1, 1, 1, 1, 1, 11, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 219, 201, 201, 201, 201, 219, 1, 1, 1, 1, 222, 223, 221, 1, 1, 1, 1, 1, 1, 225, 225, 1, 1, 1, 225, 225, 227, 228, 226, 1, 230, 1, 1, 1, 1, 11, 236, 237, 238, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 11, 1, 1, 1, 1, 205, 209, 1, 1, 1, 1, 158, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 233, 1, 1, 1, 8, 1, 1, 1, 1, 244, 1, 1, 241, 1, 1, 1, 1, 1, 1, 1, 1, 1, 11, 1, 1, 1, 1, 1, 1, 1, 1, 1, 11, 1, 1, 1, 1, 1, 11, 1, 1, 1, 1, 1, 1, 1, 1, 192, 216, 1, 1, 1, 212, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 199, 1, 1, 1, 1, 1, 1, 1, 217, 1, 1, 1, 1, 232, 1, 1, 1, 1, 184, 1, 220, 1, 215, 1, 1, 1, 218, 1, 1, 1, 11, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 197, 1, 11, 1, 1, 11, 1, 1, 1, 1, 200, 1, 1, 1, 214, 1, 11, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 11, 1, 1, 245, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 231, 1, 1, 1, 1, 1, 11, 1, 1, 1, 1, 1, 1, 1, 1, 191, 11, 1, 1, 1, 194, 11, 1, 1, 1, 1, 1, 1, 1, 235, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 193, 1, 1, 1, 1, 1, 1, 1, 240, 1, 1, 1, 198, 1, 1, 1, 213, 1, 11, 1, 229, 210, 11, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 217, 1, 1, 1, 1, 196, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 188, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 211, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 242, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 11, 1, 243, 1, 1, 11, 1, 1, 1, 1, 195, 1, 1, 1, 211, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 11, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 11, 1, 1, 1, 234, 1, 1, 1, 190, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 224, 1, 1, 1, 11, 11, 1, 1, 1, 1, 1, 1, 1, 1, 1, 239, 1, 1, 11, 1, 1, 1, 11, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 255, 0, 0, 0, 0, 0, 256, 0, 0, 0, 0, 0, 0, 1, 11, 1, 1, 1, 260, 1, 1, 1, 0, 261, 258, 259, 1, 1, 1, 1, 1, 1, 266, 1, 268, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 264, 1, 1, 1, 1, 1, 270, 1, 1, 11, 1, 11, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 269, 1, 1, 1, 11, 1, 1, 1, 1, 265, 1, 1, 1, 263, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 267, 1, 1, 1, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 1, 11, 1, 1, 1, 1, 11, 1, 1, 276, 1, 1, 14, 1, 1, 1, 11, 11, 273, 274, 1, 1, 1, 1, 275, 1, 1, 11, 1, 1, 1, 1, 1, 1, 1, 278, 1, 1, 11, 17, 1, 1, 1, 1, 1, 1, 279, 1, 1, 1, 277, 11, 11, 1, 1, 1, 1, 1, 1, 1, 1, 279, 11, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 288, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 292, 292, 1, 0, 0, 0, 0, 0, 1, 11, 0, 0, 0, 0, 0, 0, 0, 0, 185, 1, 297, 298, 1, 11, 1, 1, 1, 1, 11, 300, 1, 1, 299, 1, 1, 302, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 307, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 11, 1, 1, 1, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 11, 0, 319, 0, 0, 320, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 1, 11, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 336, 1, 1, 1, 1, 1, 1, 0, 0, 63, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 1, 0, 344, 0, 0, 0, 0, 0, 0, 0, 0, 0, 346, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 11, 1, 1, 1, 1, 1, 1, 1, 1, 1, 11, 1, 1, 1, 1, 1, 362, 362, 363, 362, 0, 1, 211, 1, 1, 14, 358, 1, 356, 0, 0, 0, 0, 0, 0, 0, 359, 1, 1, 364, 1, 1, 241, 1, 1, 1, 1, 357, 1, 1, 354, 1, 360, 1, 352, 1, 361, 1, 353, 1, 1, 1, 1, 1, 1, 1, 11, 1, 1, 1, 1, 11, 355, 355, 1, 1, 1, 8, 1, 1, 11, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 11, 1, 1, 1, 1, 11, 1, 1, 1, 1, 1, 351, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 367, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 302, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 407, 407, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 399, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 1, 1, 1, 0, 1, 375, 386, 1, 1, 374, 409, 1, 380, 1, 1, 372, 404, 1, 1, 390, 371, 376, 1, 1, 1, 383, 414, 392, 1, 1, 1, 1, 1, 1, 393, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 1, 0, 402, 406, 0, 0, 86, 1, 1, 0, 400, 377, 413, 378, 381, 388, 1, 403, 0, 1, 0, 86, 397, 395, 1, 0, 0, 1, 1, 1, 0, 0, 0, 0, 416, 1, 1, 387, 1, 86, 1, 0, 1, 1, 1, 419, 1, 0, 0, 86, 394, 0, 1, 373, 1, 1, 1, 0, 1, 1, 396, 1, 0, 1, 1, 1, 0, 1, 421, 384, 1, 1, 0, 1, 0, 0, 412, 0, 1, 1, 1, 86, 405, 1, 1, 401, 398, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 379, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 411, 0, 86, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1, 415, 1, 1, 1, 0, 0, 418, 0, 0, 0, 1, 391, 1, 0, 86, 417, 1, 0, 0, 0, 0, 420, 1, 1, 0, 0, 1, 0, 1, 0, 389, 0, 385, 0, 1, 1, 1, 0, 1, 1, 0, 408, 382, 410, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 11, 1, 1, 1, 11, 436, 436, 1, 1, 11, 11, 1, 436, 1, 1, 11, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 448, 1, 1, 0, 1, 1, 1, 1, 241, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 466, 466, 1, 1, 0, 0, 352, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 11, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 479, 1, 478, 1, 1, 1, 1, 1, 1, 1, 1, 1, 483, 1, 11, 11, 1, 1, 1, 1, 1, 11, 1, 1, 1, 1, 491, 1, 1, 1, 493, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 490, 1, 485, 1, 1, 1, 1, 472, 1, 1, 1, 1, 1, 1, 1, 1, 486, 11, 1, 1, 1, 1, 492, 1, 1, 1, 487, 481, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 352, 1, 469, 1, 1, 11, 489, 1, 1, 352, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 474, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 492, 1, 1, 1, 1, 352, 1, 488, 1, 1, 1, 482, 476, 1, 1, 1, 1, 1, 477, 1, 494, 480, 1, 1, 1, 1, 1, 475, 1, 1, 1, 1, 1, 1, 1, 1, 1, 470, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 484, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 473, 1, 1, 1, 1, 1, 471, 1, 255, 495, 1, 1, 1, 1, 1, 11, 1, 1, 1, 1, 11, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 1, 0, 0, 0, 501, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 11, 1, 71, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 505, 0, 505, 505, 505, 505, 505, 505, 505, 0, 505, 505, 505, 505, 505, 1, 505, 505, 505, 0, 505, 505, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 510, 509, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 514, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 507, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 508, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 516, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 505, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 513, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 506, 0, 0, 517, 512, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 511, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 505, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 506, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 505, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 515, 0, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 11, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 527, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 235, 235, 1, 531, 1, 1, 1, 530, 1, 1, 1, 1, 1, 526, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 528, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 532, 1, 1, 529, 1, 1, 1, 1, 1, 1, 1, 1, 407, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 533, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 544, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 1, 1, 11, 1, 547, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 552, 1, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 11, 11, 1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 1, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 1, 1, 1, 1, 1, 0, 0, 0, 1, 0, 0, 0, 1, 63, 1, 1, 11, 11, 11, 11, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 567, 1, 1, 1, 1, 1, 1, 1, 568, 1, 1, 1, 1, 1, 1, 1, 566, 1, 1, 1, 11, 1, 1, 570, 274, 1, 1, 1, 11, 11, 1, 1, 11, 1, 11, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 574, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 1, 1, 580, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 139, 1, 1, 11, 585, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 114, 1, 1, 1, 11, 1, 1, 1, 1, 11, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 590, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 11, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 151, 1, 1, 1, 263, 1, 1, 11, 34, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 615, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 255, 1, 363, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 620, 1, 1, 1, 1, 0, 622, 0, 86, 0, 621, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 11, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 629, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 624, 624, 0, 628, 626, 624, 624, 624, 624, 624, 630, 624, 624, 634, 624, 624, 624, 624, 624, 624, 624, 624, 624, 624, 631, 628, 624, 624, 628, 624, 624, 624, 624, 624, 624, 624, 624, 624, 624, 624, 624, 624, 626, 624, 624, 624, 624, 624, 632, 624, 624, 624, 624, 624, 624, 0, 0, 0, 1, 633, 1, 1, 1, 1, 627, 1, 1, 1, 1, 1, 625, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 11, 638, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 1, 11, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 11, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 11, 1, 1, 11, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 103, 68, 316, 342, 447, 576, 0, 4, 72, 271, 290, 318, 343, 369, 423, 449, 0, 538, 560, 577, 640, 10, 0, 64, 95, 433, 445, 465, 618, 0, 536, 559, 573, 655, 0, 34, 6, 0, 500, 539, 645, 603, 74, 0, 7, 321, 291, 424, 502, 452, 579, 86, 641, 0, 619, 345, 454, 504, 10, 112, 324, 545, 6, 34, 0, 347, 86, 426, 86, 522, 12, 6, 138, 284, 310, 0, 656, 549, 0, 606, 0, 67, 6, 6, 287, 102, 2, 468, 434, 446, 639, 0, 6, 0, 6, 322, 110, 6, 604, 540, 581, 0, 503, 425, 308, 323, 9, 75, 111, 642, 584, 427, 348, 335, 455, 153, 78, 326, 588, 550, 644, 607, 370, 365, 518, 6, 79, 156, 13, 311, 285, 563, 589, 608, 555, 593, 613, 654, 40, 6, 296, 330, 368, 340, 253, 34, 569, 596, 253, 45, 251, 301, 331, 341, 442, 459, 520, 309, 0, 77, 605, 0, 439, 453, 334, 86, 283, 86, 0, 623, 587, 543, 328, 457, 86, 428, 422, 0, 0, 0, 10, 598, 614, 252, 0, 460, 443, 572, 557, 616, 658, 92, 253, 46, 332, 431, 461, 612, 0, 551, 329, 312, 86, 250, 87, 31, 425, 34, 6, 429, 366, 339, 647, 635, 565, 592, 554, 0, 294, 88, 34, 441, 458, 0, 34, 462, 0, 254, 636, 558, 10, 444, 463, 253, 284, 93, 257, 637, 617, 600, 521, 464, 432, 286, 262, 94, 62, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 663, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 450, 0, 0, 0, 0, 0, 0, 0, 0, 89, 0, 136, 0, 0, 546, 591, 0, 0, 0, 0, 0, 0, 0, 30, 0, 594, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 450, 0, 0, 0, 0, 542, 0, 293, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 282, 0, 0, 0, 0, 0, 0, 0, 660, 0, 0, 0, 0, 0, 659, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 430, 0, 0, 0, 523, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 73, 0, 0, 0, 0, 0, 0, 534, 0, 0, 0, 0, 0, 0, 440, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 246, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 556, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 535, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 305, 317, 0, 0, 0, 0, 0, 571, 313, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 553, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 496, 0, 0, 0, 350, 0, 0, 0, 0, 81, 0, 289, 0, 0, 0, 0, 0, 0, 26, 0, 0, 0, 0, 611, 0, 0, 0, 0, 643, 562, 0, 0, 0, 0, 280, 0, 0, 0, 0, 0, 0, 498, 0, 0, 519, 0, 0, 0, 0, 0, 65, 0, 0, 0, 303, 61, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 82, 0, 0, 0, 0, 0, 0, 0, 282, 0, 0, 0, 0, 0, 315, 653, 0, 76, 0, 0, 0, 0, 0, 0, 0, 0, 0, 662, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 157, 0, 314, 0, 0, 0, 0, 0, 0, 610, 0, 0, 0, 0, 0, 0, 564, 0, 0, 0, 0, 0, 0, 0, 0, 0, 609, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 66, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 248, 0, 0, 0, 0, 0, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 91, 0, 541, 0, 0, 0, 0, 0, 597, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 91, 90, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 525, 0, 524, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 295, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 497, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 325, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 578, 0, 0, 0, 0, 0, 0, 0, 0, 333, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 73, 272, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 91, 0, 649, 0, 0, 595, 0, 0, 0, 0, 0, 0, 0, 0, 0, 281, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 652, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 561, 0, 0, 0, 91, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 537, 0, 657, 0, 0, 467, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 438, 0, 0, 0, 586, 0, 100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 35, 0, 0, 0, 0, 0, 0, 33, 99, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 327, 0, 0, 0, 249, 0, 0, 0, 0, 0, 0, 601, 0, 0, 0, 0, 137, 0, 0, 0, 0, 0, 602, 0, 0, 0, 0, 0, 0, 0, 450, 456, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 435, 0, 349, 0, 0, 0, 0, 0, 5, 0, 0, 0, 0, 306, 0, 0, 337, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 575, 0, 0, 0, 451, 0, 0, 437, 0, 0, 0, 0, 0, 0, 646, 0, 0, 0, 582, 0, 0, 97, 0, 583, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 548, 499, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 32, 0, 0, 32, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 304, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 450, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 651, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 650, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 661, 0, 0, 0, 0, 0, 599, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 338, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 648, 0, 0, 247, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 666, 666, 666, 666, 666, 666, 666, 665, 667]);
  var labelText = "orgmilcomschnetedugovdrrformsfeedbackofficialaccoorgmilschnetgovmagazinemediaunioncargopilotgroupcaarespressworksaerodromeworkinggroupair-traffic-controlaircraftaccident-preventioneducatormarketplaceambulanceinsurancecateringairportrepbodyenginesoftwaremodellingair-surveillanceconsultingchartertrainermaintenanceservicesdesignflightskydivingfreightassociationstudentgroundhandlingdgcafuelclubtaxicrewshowballooningexpresstraderbrokerauthoragentsairtrafficjournalistsafetyconsultantmicrolightaccident-investigationparachutingequipmentproductionfederationrecreationscientistnavigationengineertradingglidingleasingresearchpassenger-associationentertainmentparaglidinghangglidingaerobaticrotorcraftemergencycertificationgovernmentaeroclubexchangelogisticschampionshiphomebuiltcouncilconferencecontrolairlinecivilaviationjournalorgcomnetedugovcoorgcomnomnetobjappsofforgcomnetuwukiloappsdevsframerorgmilcomnetedugov*coradio2naorgcomnetcommuneedogpbcoitgvorgedugovspreviewfrontendrelayononstagingauthcloudsandboxupid*mtls*privatelinktypedreamdeveloperbravemochawindsurfaivenmirenupsunwnextbegetngrokclerkwale2bwebcsbrunputercrbtsflutterflowcloudzyrospawnbasesliplanemodelenceshiptodaymagicpatternsnetlifyondigitaloceanrailwayhostedclaudehasurabotdashretoolvercelgithubluyanigadgetreplitcloudflaretelebitedgecomputeevervaultexponyatnoopencrpplxzeaburwasmerframerzeropsrocketpreviewconvexmedusajsspritesagilevibesonherculeseasypanelstreamlitglideossnowflakefastedgemesserliloginlinehackclubcodepennorthflankbase44corespeedleapcellngrok-freeclerkstagelovableon-fleek*us-west-3ap-south-2us-central-2us-central-1eu-central-1ap-south-1us-west-2us-east-2eu-north-1ap-north-1us-west-1us-east-1*rcloudintsegorgmilcomgobbetnetintedugovturmusicasenasamutualcoopv6dnsip6uriurnin-addre164homeirisgovdixdaemoncloudnssthwien*inexexkunden4accogvormymyspreadshop4lima2ixortsinfofuturecmsfuturehosting12hpprivfuturemailinglima-cityfunkfeuer123webseitednshomemelmyspreadshopcloudletswasantqldvicactnswtascatholicwasaqldvictasidwasantozqldorgcomvicasnactnetedugovnswtasconfcomairflowlambda-urltransfer-webapptransfer-webappairflowtransfer-webapptransfer-webapp-fipstransfer-webappeu-west-3ap-south-2eu-south-2eu-central-2ap-southeast-3ap-southeast-4ap-northeast-3eu-central-1mx-central-1me-central-1ca-central-1il-central-1ap-northeast-1ap-southeast-1me-south-1af-south-1eu-south-1ap-south-1ap-southeast-7us-west-2eu-west-2ap-east-2us-east-2eu-north-1ap-southeast-2ap-northeast-2ap-southeast-5us-gov-west-1us-gov-east-1ap-southeast-6ca-west-1us-west-1eu-west-1us-east-1ap-east-1sa-east-1privatenotebookstudiolabelingnotebookstudionotebooknotebook-fipslabelingnotebookstudionotebook-fipsnotebookstudio-fipsnotebook-fipsnotebookstudionotebook-fipsnotebookstudioeu-west-3ap-south-2eu-south-2eu-central-2ap-southeast-3ap-southeast-4ap-northeast-3eu-central-1me-central-1ca-central-1il-central-1ap-northeast-1ap-southeast-1me-south-1af-south-1eu-south-1ap-south-1us-west-2eu-west-2us-east-2eu-north-1ap-southeast-2ap-northeast-2experimentsus-gov-west-1us-gov-east-1ca-west-1us-west-1eu-west-1us-east-1ap-east-1sa-east-1onrepostsagemakercopporgmilcompronetintedugovbiznameinfoshoprsorgmilcomnetedugovbrendlyresolvenzauscotvstoreorgcomnetedugovbizinfoidacaicoittvorgmilcomschnetedugovinfocloudezproxysiteacmymyspreadshopkuleuvenwebhostingtransurl123websitecloudnsinterhostsolutionsddns5476103298edgfacbmlonihkjutwvqpsryxzbarsycoororgcomedumyftpno-iporxcloud-ipfor-somemmafanfor-morewebhopselfipjozidyndnscloudnsdscloudfor-thefor-betteractivetrailcoeconorestooteorgcomeconeteduassurmoneyafricaarchitectesrestaurantloisirstourismavocatsinfoagrounivcoorgcomnetedugoviatvdeportesaludtksatorgmilcomwebgobnetinteducienciaboliviarevistacooperativaempresanombreindustriamusicapatriamedicinademocraciapoliticapuebloindigenaplurinacionalarteblogwikiinfoagrotransportenoticiasprofesionalacademiaeconomiaecologiamovimientotecnologianaturalpagesappsgroksailsimplesitecepesebamapadfmgalampbacscpirngorotomtrjspaprrprrsesmscepesebamapadfmgalampbacscpirngorotomtrjspaprrprrsesms*biaamfmtcmptvfeirasampajampanatalbelemananiradiog12medindfndbmdtrdthepoaggfjdfdefinfenflegsegongengcngorgzlgslglogppgmillelqslcimcomnomadmjabimbbibbsbabcrectecsjcetcpscpvhudieticriapipsiecnbiorioecogeoteoodoproatoartfstmatvetdetbetnetcntnotfotgrueduajuespappreptmpemparqsrvadvdevgovntrturagrjorfarjusmusdesvixxyzcozfozslzbhzmaringasantamariacampinagrandegoianiasorocabafloripasaobernardocuritibaboavistarecifeaparecidasaogoncasalvadorcuiabamorenamacapalondrinacontagemsocialfortalmaceioleilaoosascoriobranconiteroi9guacutcheblogflogvlogwikitaxicoopmanauspalmascaxiasjoinvillebaruericampinassantoandreribeiraoriopretoweorgcomnetedugovv0windsurfshiptodaycloudsitecoaccoorgnetgovofmilcomgovmediatechzacoorgcomnetedugsjgovmydnspenfnlabnbmbgcbcqconcontnuyksknsmyspreadshopno-ipawdevboxbarsyonidatemfuinabusavinstanceseceuguukussryzespawnloccsxcloud-ipmyphotosfantasyleaguetwmailcleverappsscrappingccwucloudnsftpaccessgame-serverccgovobjectsrmalpgcust*svcalp1aeappenginermalpgmyspreadshop4lima2ixsquare7cloudscale123websitefirenet12hpflowgotdnslinkyard-cloudcloudnslima-citydnskingobjectstorageedaccogoorusorgcomnetintedua\xE9roportxn--aroport-byaassogouvcomilgobgovcloudnses-1eu-west-1us-east-1euvipit1eurarubait1s3lbwebsites3websiteru-spbru-mskelasticcsrunstnukukcaukusnl-ams-1fr-par-1fr-par-2functionsnodess3ddlwhmrdbfnck8sifrs3-websitecockpitscblmgdbdtwhkafkpubprivs3ddlwhmrdbk8sifrs3-websitecockpitscblmgdbdtwhkafks3ddlrdbk8sifrs3-websitecockpitscblmgdbdtwhkafkk8sscalebookpl-wawfr-parnl-amsbaremetalsmartlabelinginstancesdechk2kuleuvenlaravelvoorloperurownoxazapscwhstgrvaporonline-serverobservablehqelementorantagonistreclaimjoteluluencowaydiademjelasticmatlabmagentositetrendhostingaxarnetjenv-arubajelejoteravendbemergenttrafficplexconvexkeliwebserveboltbegetcdnstaticson-rancherprimetelonstackitunison-servicesdnshomelinkyardbarsyjelecloudnscocomnetgovmycn-northwest-1cn-north-1s3s3-accesspoints3-websites3s3-accesspointrdsdualstacks3-deprecatedemrappui-prods3-websiteemrstudio-prods3-object-lambdaemrnotebooks-prodexecute-apis3s3-accesspoints3s3-accesspointrdsdualstackemrappui-prods3-websiteemrstudio-prods3-object-lambdaemrnotebooks-prodexecute-apicn-northwest-1cn-north-1cn-northwest-1ebcomputeelbcn-north-1airflowcn-northwest-1cn-north-1oncn-northwest-1cn-north-1amazonawssagemakeramazonwebservicesdirectasgdsdhehahljlnmhbacscahqhshhihnlnynsnmofjbjzjxjtjhkcqtwgsjssxnxjxgxxzgz\u7DB2\u7D61\u7F51\u7EDC\u516C\u53F8orgmilcomnetedugovxn--55qx5dcanva-appsxn--io0a7iquickconnectcanvasitekhsjxn--od0algcanva-codemyqnapcloudsrvrlessclustersrealtimestorageleadpagescarrdcrdorgmilcomnomnetedugovhidnssupabaserdpareplmypiumsoxmitotaplpagesfirewalledreplitowodevwebview-assetsvfswebview-assetss3s3-accesspointdualstackemrappui-prods3-websiteaws-cloud9emrstudio-prods3-object-lambdaemrnotebooks-prodexecute-apicloud9eu-west-3ap-south-2eu-south-2eu-central-2ap-southeast-3ap-southeast-4ap-northeast-3eu-central-1me-central-1ca-central-1il-central-1ap-northeast-1ap-southeast-1me-south-1af-south-1eu-south-1ap-south-1ap-southeast-7us-west-2eu-west-2us-east-2eu-north-1ap-southeast-2ap-northeast-2ap-southeast-5ca-west-1us-west-1eu-west-1us-east-1ap-east-1sa-east-1s3s3-accesspointdualstackemrappui-prods3-websiteaws-cloud9emrstudio-prods3-object-lambdaemrnotebooks-prodexecute-apicloud9consent-portals3s3-accesspointdualstackanalytics-gatewayemrappui-prods3-websiteaws-cloud9emrstudio-prodbedrock-agentcores3-object-lambdaemrnotebooks-prodexecute-apicloud9s3s3-accesspointdualstackemrappui-prods3-websiteemrstudio-prodbedrock-agentcores3-object-lambdaemrnotebooks-prodexecute-apis3s3-accesspointdualstackemrappui-prods3-websiteemrstudio-prods3-object-lambdaemrnotebooks-prodexecute-apis3s3-accesspointdualstacks3-deprecateds3-websitebedrock-agentcores3-object-lambdaexecute-apibedrock-agentcores3s3-accesspoints3-websites3-accesspoint-fipss3-fipss3s3-accesspointdualstackemrappui-prods3-websites3-accesspoint-fipsaws-cloud9s3-fipsemrstudio-prodbedrock-agentcores3-object-lambdaemrnotebooks-prodexecute-apicloud9s3s3-accesspointdualstackemrappui-prods3-websites3-accesspoint-fipss3-fipsemrstudio-prods3-object-lambdaemrnotebooks-prodexecute-apis3s3-accesspointdualstackemrappui-prods3-websiteaws-cloud9emrstudio-prodbedrock-agentcores3-object-lambdaemrnotebooks-prodexecute-apicloud9s3s3-accesspointdualstackemrappui-prods3-websiteaws-cloud9emrstudio-prodbedrock-agentcores3-object-lambdaemrnotebooks-prodexecute-apicloud9s3s3-accesspointdualstacks3-deprecatedanalytics-gatewayemrappui-prods3-websiteaws-cloud9emrstudio-prodbedrock-agentcores3-object-lambdaemrnotebooks-prodexecute-apicloud9vfss3s3-accesspointdualstackemrappui-prods3-websiteaws-cloud9emrstudio-prods3-object-lambdaemrnotebooks-prodexecute-apicloud9eu-west-3ap-south-2eu-central-2ap-southeast-3ap-southeast-4ap-northeast-3eu-central-1mx-central-1me-central-1ca-central-1il-central-1ap-northeast-1us-northeast-1ap-southeast-1me-south-1af-south-1ap-south-1ap-southeast-7us-west-2eu-west-2ap-east-2us-east-2ap-southeast-2ap-northeast-2ap-southeast-5us-gov-west-1us-gov-east-1ap-southeast-6ca-west-1us-west-1eu-west-1us-east-1ap-east-1sa-east-1mrapaccesspoints3s3-accesspointdualstacks3-deprecatedanalytics-gatewayemrappui-prods3-websites3-accesspoint-fipsaws-cloud9s3-fipsemrstudio-prodbedrock-agentcores3-object-lambdaemrnotebooks-prodexecute-apicloud9s3s3-accesspointdualstacks3-deprecatedanalytics-gatewayemrappui-prods3-websites3-accesspoint-fipsaws-cloud9s3-fipsemrstudio-prodbedrock-agentcores3-object-lambdaemrnotebooks-prodexecute-apicloud9s3s3-accesspointdualstackemrappui-prods3-websites3-accesspoint-fipss3-fipsemrstudio-prodbedrock-agentcores3-object-lambdaemrnotebooks-prodexecute-apis3eu-west-3ap-south-2eu-south-2computes3-ap-northeast-2elbrdss3-ap-east-1s3-sa-east-1s3-us-gov-west-1s3-eu-central-1s3-ca-central-1eu-central-2ap-southeast-3ap-southeast-4ap-northeast-3s3-website-us-west-2s3-website-eu-west-1s3-external-1eu-central-1me-central-1ca-central-1il-central-1s3-us-west-1s3-eu-west-1s3-website-sa-east-1s3-website-ap-southeast-2ap-northeast-1ap-southeast-1s3-us-west-2s3-eu-west-2me-south-1af-south-1eu-south-1ap-south-1ap-southeast-7us-west-2eu-west-2us-east-2s3-website-ap-southeast-1s3-1s3-globals3-ap-northeast-3eu-north-1airflowap-southeast-2s3-us-gov-east-1s3-fips-us-gov-east-1s3-me-south-1s3-ap-south-1ap-northeast-2s3-website-us-west-1ap-southeast-5s3-eu-north-1s3-ap-southeast-1s3-website-us-gov-west-1compute-1s3-eu-west-3us-gov-west-1s3-website-ap-northeast-1us-gov-east-1s3-fips-us-gov-west-1s3-website-us-east-1s3-ap-southeast-2ca-west-1us-west-1eu-west-1us-east-1ap-east-1sa-east-1s3-us-east-2s3-ap-northeast-1authauthauth-fipsauth-fipseu-west-3ap-south-2eu-south-2eu-central-2ap-southeast-3ap-southeast-4ap-northeast-3eu-central-1mx-central-1me-central-1ca-central-1il-central-1ap-northeast-1ap-southeast-1me-south-1af-south-1eu-south-1ap-south-1ap-southeast-7us-west-2eu-west-2ap-east-2us-east-2eu-north-1ap-southeast-2ap-northeast-2ap-southeast-5us-gov-west-1us-gov-east-1ap-southeast-6ca-west-1us-west-1eu-west-1us-east-1ap-east-1sa-east-1eu-west-3eu-south-2ap-southeast-3eu-central-1ca-central-1ap-northeast-1ap-southeast-1ap-south-1us-west-2eu-west-2us-east-2eu-north-1ap-southeast-2ap-northeast-2ap-southeast-5eu-west-1us-east-1ap-east-1sa-east-1csrframeservicesbuilderstg-builderdev-builder*ociocpocsazuregcpawsdemoinstanceeu-west-3ap-south-2eu-south-2eu-central-2ap-southeast-3ap-southeast-4ap-northeast-3eu-central-1me-central-1ca-central-1il-central-1ap-northeast-1ap-southeast-1me-south-1af-south-1eu-south-1ap-south-1ap-southeast-7us-west-2eu-west-2us-east-2eu-north-1ap-southeast-2ap-northeast-2ap-southeast-5us-gov-west-1us-gov-east-1ap-southeast-6ca-west-1us-west-1eu-west-1us-east-1ap-east-1sa-east-1previeweu-4us-4us-1eu-1us-2eu-2us-3eu-3s3-websitekrkrobjectprivateobjectkrkrskrkrsobjectkrprivateobjectkr-privatecomputepaasrag-cloudrag-cloud-chjcloudjcloud-ver-jpcdemonodebalancermembersipeuxvsoncillaocelotonzayalilynxsphinxfentigercustomercaracalsgkrobjectstoragedesgkrusobjectkrkr-naverkr-naver-devkrprivatewebsiteobjectkr-naverkr-privatekr-naver-devjpjpkrjp4jp5s3-website-jpjpkrjp4jp5objectprivateobjecto365cloudstaticxendevapp001testcode-builder-stgplatformmediasiteprojedrydpagesjsx0desazacncoitrueu4uhkukgrbrushatenadiarymyspreadshopfrom-flfrom-wvwebspace-hosttheworkpchatenablogcursorusercontentservesarcasmapplinzisakuratanwixsitefin-ncloudstoragegov-ncloudstorageappchizigiizeis-into-carsdnsiskinkyadobeaemcloudis-a-therapistpgfogmyvncdojinis-an-actress1kappfldrvkozowqa2jpnmexprgmrfirewall-gatewaydynnscafjsfbsbxooguyfrom-gawoltlab-demois-a-anarchistwiardwebteaches-yogadattowebtb-hostinglive-websiteservegamegotpantheonfrom-nhsubsc-payfrom-ohvipsinaappfrom-cadyndns-officeztna-dingtalkhomelinuxfrom-mahercules-appservebbsstreakusercontentfrom-okfrom-wyfastly-terrariumis-a-llamaqualyhqportalserveexchangeon-vaporvivenushopciscofreakgrayjayleaguesmetaaiusercontentfrom-iais-a-libertariansaves-the-whalestaveusercontentyolasiteoperaunitepoint2thisis-a-catererclaudeusercontentlinodeusercontentfrom-vagithubusercontentsells-for-lesshosteurcanva-appsplaystation-cloudddnsfreefrom-pafrom-prfrom-waddnskingoutsystemscloudhotelwithflightmydattois-a-nascarfanmydbserverminiserverdamnserverservehumouris-a-playerfrom-nvfrom-nmemergentagentgentappsamplifyappfrom-kyis-an-accountantnfshostserveircfrom-akpythonanywherestackhero-networkpostman-echolikescandydyndns-mailobservableusercontentserveftpfreeboxosfrom-utcdn77-storageamazonawsneat-urlnclouddyndns-serverlinodeis-a-teacherfrom-vtgleezemythic-beastsus1-pleniteu1-plenitla1-plenitpaywhirlservecounterstrikejdevcloudhealth-carereformis-into-animegoogleapisis-a-painterafricaisa-hockeynutatmetais-an-actora2hostedis-a-democratdatadetectest-le-patrondigitaloceanspacesis-a-designeris-a-hunterlinodeobjectstemp-dnsissmarterthanyoufrom-arsimplesiteevennodetownnews-stagingis-a-liberalgooglecodejelasticservemp3qualyhqpartnerdyndns-free1cooldnsest-a-la-masiondrayddnsdynuddnsfrom-orfrom-miis-a-bloggerfrom-himydobisscanvacodeis-an-engineerest-a-la-maisonupsunappdevinappswafflecellmyasustorwpenginepoweredfrom-ctservep2psame-appmyshopblocksthingdustdatalikes-piediscordsezis-with-thebandlpusercontentis-leetshopitsite3utilitiesis-a-personaltrainersinaappladeskis-a-cheflogoipselfipbase44-sandboxnospamproxyalibabacloudcsmesswithdnsauthgearappsiamallamawithgooglelutrausercontentmochausercontentframercanvasmytabitdyndns-homew-credentialless-staticblitzcpserverdiscordsaysis-a-nurseappspotatlassian-isolated-3premotewdfrom-mtwixstudiocode0emm180rmyactivedirectoryawsappsmytuleapdnsabrpolyspaceqbuserrenderbuiltwithdarkboutirgotdnsabrdnsdopaascanva-hosted-embedawsglobalacceleratorhomesecuritypcmyiphostditchyouripclever-clouddyndns-ipon-aptibleis-a-musicianhosted-by-filessecuritytacticsappspaceusercontenthomeunixstrapiappsame-previewcf-ipfsmycloudnaselasticbeanstalkis-certifieddontexistkasserverik-serverdrive-platformatlassian-3pfirebaseappncpstorageherokuappawsapprunnerbarsycenteris-a-cubicle-slaveservehttpmyshopifyis-a-guruquicksytessiiitesorsitesmagicpatternsappis-a-cpameteorappfrom-wiis-a-rockstarbumbleshrimpdattolocaldatabricksappsreadthedocs-hostedfrom-rifamilydsdyndns-picsmyoxypagesplesknsbplaceddnsaliasdynaliasdyndns-remotedoomdnsip-ddnsblogdnsis-a-doctorroutingthecloudamazoncognitobarsyonlinedsmynasddnsgurucloudflare-ipfsdeus-canvasfrom-idsmushcdnpagespeedmobilizergcorecdndyndns-at-homeunusualpersonhosted-by-previderis-a-republicandyn-o-saurstreamlitappworkisboringonthewificprapidqualifioappis-uberleetis-slickgetmyipwpdevcloudtypeformdyndns-at-workgentlentapismynascloudw-corp-staticblitzfrom-ingeekgalaxyservebeerfrom-mdonrenderspace-to-rentaivencloudappspacehostedwafaicloudcodespotblogspotatlassian-3p-us-gov-modfrom-ndfrom-msis-a-techieis-a-studentcustomer-ociis-a-photographerdurumisfrom-ksmassivegriddyndns-wikiis-an-entertaineris-a-hard-workermysecuritycamerafrom-mnrackmazedyndns-blogis-a-bulls-fanwritesthisblogfreemyipsimple-urlfrom-sdninjaneer-sitesreservdauthgear-stagingest-mon-blogueuris-into-gamesrice-labsxtooldevicesakurawebis-an-anarchistoraclecloudappsdyndns-worksells-for-urhcloudfrom-dcfastvps-serverwpmucdnis-a-geekscrysecfrom-txis-into-cartoonsmodelscapetrycloudflarelocaltonetstreak-linkbalena-devicesfrom-njforgeblocksfreebox-oswebadorsitefrom-ncdoesntexisthobby-sitestreaklinkshomesecuritymacownprovidertuleap-partnersdattorelaywphostedmailservequakeis-a-socialistservehalflifepivohostingdynuhostingquipelementsw-staticblitzdyndns-webfrom-deproject-studyis-not-certifiedhercules-devis-a-financialadvisoramazonlightsailservepicsis-a-greenloseyouripfrom-ilwithyoutubemwcloudnonprodwiredbladehostingdnsdojofrom-tnpixolinomyqnapcloudncloudstorageis-an-artisthostedpiis-a-landscaperauiusercontentoaiusercontenton-forgeis-a-conservativedreamhostersnet-freaksapps-1and1is-goneencoreapifastly-edgefrom-nesalesforcefrom-scdeployagentoraclegovcloudappsfrom-alis-a-lawyercechirevultrobjectsstufftoreadisa-geekddnsgeeklovableprojecttry-snowplowfrom-moblogsyteis-a-bookkeepernogmyforumravendbmyboxdeelementoredsaacficogoorinforgcomgobnatneteduidstoreorgcomnetintedudevnomepublorgcomneteduathgovtestscalculatorspaynowinfoquizzesresearchedcloudnsfunnelsassessmentsjscaleforcetmacltdorgmilcompronetgovbizpresseklogesrsccloudcustomfltusrcloude4corealmgovmunicontentproxy9metacentrumdyndyndyndnsdynpagespages-researchitionoccustomercomymyspreadshopipv64diskussionsbereich4limacomrubgov2ixfirewall-gatewayddnssspdnsbarsykeymachinesquare7myhome-serverspeedpartnercommunity-proschuldockxenonconnectg\xFCnstigliefernbwcloud-os-instancedyndnssecmy-routerxn--gnstigliefern-wobin-butterl-o-g-i-nisteingeekin-dslin-berlinin-brbfuettertdasnetzleitungsenin-vpnlcube-serverdyn-ip24logoipdyn-berlinruhr-uni-bochum12hpgoipsrvdnsfruskygit-repossvn-reposinternet-dnsg\xFCnstigbestellenhome-webserverxn--gnstigbestellen-zvbbplacedheimdnscosidnswebspaceconfiglima-citydyndns1istmeinvirtualuserschulplattformmy-gatewayddnsseclebtimnetztest-iservmein-iservvirtual-userhome64iservschuletaifun-dnstraeumtgeradeschulserverdynamisches-dns123webseitednshomehs-heilbronndnsupdaterbssgraphicdwadpdwdaepeweaawapaafpfwfabwbpbacwcpcciwebuserapiobjectssites*teamst3r2lpuncldabymebravepanelngrokiservstglclcrmerpflypagesbarsyvivenushoplocalcertlocalplayerbearbloggatewaydeno-stagingis-not-ais-a-goodbotdashvercelmocha-sandboxplatter-appreplitgithubpreviewworkersinbrowserevervaultis-ahrsndenoxmitmodxmyaddrstorageapipayloadgrebedocruncontainersreliantlabsstgstagelclstageloginlineis-a-fullstackcodepenreliantpreviewleapcellngrok-freeis-coolpagelemonstoragewebharemediatechlibp2pdiscoursecomyspreadshopstoreregbiz123hjemmesidefirmcoorgcomnetedugovsldorgmilcomwebgobartnetedugovtmorgpolcomsocartnetedugovassoagrondiscoodontk12medcuegyecpaabgengorgmilgalsaltulcomadmesmgobpubdocmonfindgnriouioproartlatvetnetfotedulojgovntrturibrbarxxxofficialbasechefprofmktgpsictechinfoarqtcontdentrrpppsiqgit-pagesritmedfieorgcomlibprieduaipgovriikmeactvsportorgmilcomscieunnetedugovnameinfopintouchtawktotawkmyspreadshoporgcomnomgobedu123miwebcomputeorgcomnetedugovbiznameinfocognito-idptransfer-webappeusc-de-east-1onjelasticnxaspdnsbarsydirectwpdeuxfleurstransurldogadoprvwcloudnsamazonwebservicesdnshomeuserpartycokoobinmkmspaceviewfidymyspreadshopalandkapsiikixn--hkkinen-5wacloudplatformh\xE4kkinen123kotisivuidacorgmilcompronetedugovbiznameinforadioorgcomneteduusercocomexperts-comptablestmmyspreadshopgretaprdcomnomynhccifbxoshuissier-justicenotairesaeroportfreeboxoson-webavocatassoportgouvkdnschirurgiens-dentistes-en-franceavouesfbx-os123sitewebveterinairechirurgiens-dentistespharmacienchambagrimedecinfreebox-osdediboxgoupilemszicpyicpvicppleysheezypagesedugovcnpyorgcomcybllcpvtnetedugovtnxonlineschoolddnsdaemond6atcopanelorgnetplybotdashstackitkaasorgmilcomnetedugovbizmodltdorgcomedugovcoorgcomneteduappwriteacorgcomnetedugovcloudtranslateusercontentorgcomnetedumobiassoorgcomnetedugovbarsysimplesiteindorgmilcomgobneteduorgcomwebnetedugovguaminfonxhra\u6559\u80B2\u654E\u80B2\u7DB2\u7D61\u7F51\u7D61\u7EC4\u7E54\u7D44\u7E54\u7F51\u7EDC\u7DB2\u7EDC\u7EC4\u7EC7\u7D44\u7EC7\u516C\u53F8\u653F\u5E9C\u500B\u4EBA\u4E2A\u4EBA\u7B87\u4EBAltdorgcomincneteduidvgovxn--uc0ay4axn--55qx5dxn--mk0axixn--io0a7ixn--uc0atvxn--zf0avxxn--lcvr32dxn--od0algxn--wcvs22dxn--gmqw5axn--od0aq3bxn--mxtq1mxn--ciqpnxn--tn0agxn--gmq050iorgmilcomgobnetedufngocdnappvoatiiservwp2tempurlmircloudfreesitewpmudevmyfastgadgetcloudaccessjeleambahalfboltfastvpsemergenteasypanelopencraftizcombrendlynamefromrtpersoadultmedorgpolrelcomproartnetedufirminfoassoshopcoopgouvtmcomediahotelforumvideosportorgsexagrargameslakaseroticaerotikatozsdereklamcasino2000filmsuliinfoboltshopprivnewsszexcityutazasjogaszkonyveloingatlaneacaicogoormy\u1B29\u1B2E\u1B36milwebschnetkopbizzonedesaponpesxn--9tfkymyspreadshopgovmytabittabitorderravpageaccok12idforgnetgovmuniltdplcaccotttvorgcomnetmeca6g5gpgamubacaicniocoukuptverdruscsdelhiindorgmilcomwebnicfingenpronetintedugovresbizbiharbarsyinternetbusinessschooltravelsupabasealumnigujaratfirminfoaeropostbankcoopindevscloudnsno-ipbarsybarrell-of-knowledgebarrel-of-knowledgensupdategroks-thisdnsupdatefor-ourknowsitalldvrcammittwalddynamic-dnsv-infowebhopselfipdyndnshere-for-moreilovecollegemayfirstforumzcloudnsmittwaldservertypo3servergroks-theeusekd1cdndyndnsidrawsainaueuapjpusstagemocksysdevicesclientcustreservdcustdevdisrecprodtestingcowzbeebyteutwenteboxfusebravepstmndedynngrokorgmilcomnomnetedugovqcxqzzbarsythingdustmailerpagemo-siemensrb-hostingfh-muenstergitbookbluebitecloudbeesusercontentnodeartterramindkiloappsforgerockdarklangresinstagingapigeebubbleb-datascryptedhypernodedappnodepantheonsitegitlabgithubkeeneticvirtualservercleverappshostyhostingon-rioedugitticketstelebitwixstudioon-k3sicp0icp12038jeleqotolairbubbleappsmyaddrstolosmyrdbxwebflowdrive-platformbeagleboardhasura-applolipopdefinimavaporcloudmusicianwebflowtestazurecontainerresindevicereadthedocsloginlineeditorxmoonscalesandcatsbasicserversubscribepagewebthingsbrowsersafetymarkbeebyteappbitbucketidaccovistablogorgschnetgovxn--mgba3a4f16axn--mgba3a4fraarvanedge\u0627\u064A\u0631\u0627\u0646\u0627\u06CC\u0631\u0627\u0646jclaspeziapdudcefegelemeperetevebacanatavaparasabgagfgogrgpgalclblimfmrmcbmbvbfclcmcvcrcpcchlimifibicivipirisimncnbnanenrnpntnnolomobocoaogorosopotoptvtatctbtmtltotpusulunutpspapaqsvpvvvtvavvrtrsrprgrfrcrbrarorkrvstsssbscsmsispzczbzbozen-suedtirolmyspreadshopxn--bulsan-sdtirol-nsbxn--valledaoste-ebbtrentinoaltoadigetrentin-sued-tirolxn--forlcesena-c8axn--forl-cesena-fcbxn--bozen-sdtirol-2obtriestetrentinsuedtiroltrentino-s-tirollecceudineaostesienaparmaluccapaviagenoapaduaaostamonzaabruzzoternirietiturinmilanbozenlaziofermoleccocuneonuoropratola-speziavdataaligfvgpugmolcalcamlomumbsicpmnvenvaoedugovabrsarmaremrbastoslazibxosfirenzetrentinos\xFCdtirolval-d-aostavalle-aostamessinacremonaravennatoscanatrentin-suedtirolbolognacalabriaurbinopesarofriuli-v-giuliaogliastraxn--valle-aoste-ebblaquilaandriatranibarlettasyncloudxn--valle-d-aoste-ehbaostavalleyvalled-aostatrentino-alto-adigevallee-d-aostexn--balsan-sdtirol-nsbpistoiasicilialucaniacataniaiserniaperugiabresciaveneziagorizialiguriaimperiabulsan-suedtirolbalsan-suedtirolbarlettatraniandriaxn--trentino-sdtirol-szbforl\xEC-cesenatuscanyvall\xE9e-d-aostemantovavall\xE9e-aostecasertapiemontevalleaostaval-daostafriulivgiuliatrevisoforli-cesenavall\xE9edaosteferrarapescaravald-aostatrentino-altoadigefriuli-vegiuliavallee-aostecarboniaiglesiastarantomediocampidanovalleedaostetrentinosud-tirolcampobassotrentins\xFCd-tiroltrentinos\xFCd-tirolmonzabrianzatrentino-s\xFCdtirolxn--trentino-sd-tirol-c3bpotenzacosenzavicenzaemiliaromagnavenicefrosinonemarchepordenonetrentinosued-tirolvaresemolisevall\xE9eaostefriuli-veneziagiuliabasilicatalatinaanconasavonaveronamodenabiellabolzano-altoadigepugliafoggiaumbriatrentino-stirolgenovapadovamateranovararagusapiacenzatrentinostirolvalleeaostetempio-olbiasudsardegnatrentinsudtirolmassa-carrarafriuliveneziagiuliatrentinosuedtirolandria-barletta-tranitrapanixn--cesenaforl-i8amaceratacaltanissettaascoli-picenobrindisicarraramassacagliaririmininapolivibo-valentiachietibulsan-sudtirolbalsan-sudtiroltrentino-a-adigebulsanbalsaniglesiascarboniamilanotorinoteramodell-ogliastraarezzotrentinoalto-adigerovigotrentovenetoiglesias-carboniatrentino-sud-tirolaltoadigereggio-emiliareggio-calabriasardegnatranibarlettaandriapiedmontxn--sdtirol-n2amedio-campidanotrentino-s\xFCd-tirolfriuli-vgiuliafriuli-ve-giuliaromeennaromapisa32-b16-b64-blodiastibarineencomonaplesforlicesenailiadboxosalessandriasicilytrani-barletta-andriaxn--trentin-sdtirol-7vbpesarourbinotrentinsued-tirolcesena-forliforl\xECcesenaemilia-romagnamonzaebrianzaxn--trentinsdtirol-nsbtrentinos-tiroltrentins\xFCdtirolvalledaostaolbia-tempiocampidanomediovibovalentiasassarivalle-daostalombardysud-sardegnafriulivegiuliareggioemiliamonzaedellabrianzaalto-adigevercellitrentin-sudtiroltraniandriabarlettatrentino-sudtirolascolipicenobozen-s\xFCdtirolfriulive-giuliaflorencexn--cesena-forl-mcbcarbonia-iglesiasaosta-valleycarrara-massadellogliastratrentinoa-adigexn--valleaoste-e7apesaro-urbinoxn--trentinosdtirol-7vbxn--trentin-sd-tirol-rzbxn--trentinsd-tirol-6vbtrani-andria-barlettatrentin-s\xFCd-tirolxn--trentinosd-tirol-rzbgrossetomonza-e-della-brianzas\xFCdtirolreggiocalabriatrentinoaadigetrentin-s\xFCdtirolverbano-cusio-ossolafriuliv-giuliaverbaniacampaniatrentino-aadigefriulivenezia-giuliasardiniaandriabarlettatranibarletta-trani-andriacatanzarooristanourbino-pesarocesena-forl\xECvalle-d-aostacampidano-medio123homepagesiracusatempioolbiasuedtirollombardiaavellinocesenaforl\xECtrentinofriuli-venezia-giuliabozen-sudtirolandria-trani-barlettabulsan-s\xFCdtirolbalsan-s\xFCdtirolmonza-brianzabolzanotrentino-sued-tirolbellunosalernolivornocrotonesondriodnshometrentinsud-tirolmassacarraratrentin-sud-tiroltrentino-suedtirolviterbobergamocesenaforliolbiatempiopalermobeneventoagrigentoofcoorgnetfmaitvphdengorgmilcomschnetedugovperagrikanieasukehandachitatokaiaisaikonanoharuamaobuhigashiuraowariasahiinuyamatobishimaiwakurashitarainazawatoyonegamagorimihamatoyotataharakariyayatomioguchikomakimiyoshinishiotokonamekiyosuchiryutoyohashiokazakiisshikikasugaikotakiratoeianjotogofusosetohazutsushimashinshirotakahamanisshinshikatsuhekinantoyokawaichinomiyatoyoakeodateogataakitaikawakyowahonjoogayurihonjonoshirokamiokakatagamimitanegojomeyokotekosakadaisenkazunonikahohonjyomoriyoshimisatohappoukamikoanihachirogatahigashinarusesembokufujisatokitaakitaitayanagiowanitakkomutsutsurutahirosakigonoheoirasetowadamisawanohejiaomorishingohiranairokunohehashikamitsugarushichinohehachinohenakadomarisannohekuroishisakaeisumiasahiotakiinzaiabikomatsudoyachiyomutsuzawakujukuriomigawakashiwatoganemihamanaritasakuranagaramobarahanamigawachoshishiroichoseikozakishisuikatorimidorichonankyonanfuttsuonjukufunabashinagareyamanodasosatakochuotohnoshourayasukimitsuyokaichibayotsukaidosodegauratateyamakamagayayokoshibahikariyachimatakatsuuratomisatokisarazukamogawaichikawanarashinoichinomiyashimofusaminamibososhirakoichiharaoamishirasatoikatahonaiainansaijoseiyoiyoozuuwajimaniihamanamikatamasakiuchikokihokutobetoonshikokuchuomatsuyamaimabarikamijimakumakogenyawatahamamatsunosabaeikedaobamasakaifukuiohionotsurugamihamawakasaminamiechizeneiheijikatsuyamatakahamaechizensoedaukihaomutaokawanishiogoribuzenonojosueumiokiotochikugosasagurisaigawamizumakishinyoshitomikurumekurateyamadakasuganakamamiyamanogatatakatahakataiizukakawaratagawakasuyaashiyainatsukimunakataminamitsuikishonaikurogifukuchikeisenhigashimiyakoshinguyukuhashiokagakiyamekogaongausuikahotohochuotoyotsumiyawakadazaifuhisayamatachiaraiyanagawanakagawahirokawachikujochikushinochikuhochikuzennamieotamaokumashowateneiiwakikoorinangoononishigoshimogoomotegomishimafukushimaasakawakagamiishishirakawaiitatefutabahiratayugawahanawakitakatakawamatakunimiyabukibandaihigashihironoyamatomiharuyamatsuriaizubangedatesomaaizuwakamatsuyanaizuaizumisatonishiaizuizumizakikitashiobarataishinkaneyamakoriyamainawashirotanagurafurudonosamegawasukagawaishikawatamakawaikedaogakitaruiginanenahashimahichisonakatsugawaibigawashirakawamizunamiminokamomitakekawauesekigaharatomikasakahogikitagatayamagatatajimianpachimotosuyaotsukakamigaharahidakanisekitokigujominogodoyorogifukasamatsutakayamawanouchihigashishirakawakasaharashimonitatsumagoichiyodakannakanrashowameiwakiryuotaoratomiokafujiokaitakuranaganoharahigashiagatsumatakasakishibukawaminakamikatashinatsukiyonokawabanumataannakaoizumimidorishintoisesakiuenoyoshiokakusatsutakayamanakanojonanmokutamamuratatebayashimaebashiotakekaitadaiwahongofuchukuietajimashobaramiharahatsukaichihigashihiroshimamiyoshikumanokurenakasakaseraseranishiasaminamifukuyamashinichionomichiosakikamijimajinsekikogentakeharaotobenanaeikedatohmaozoraobiraabirakyowaeniwataikibibaisharirebunerimohiroooketootarupippunishiokoppechitosefurubirahakodateshiranukakitahiroshimakushiroobihironanporoiwamizawaniikappukunneppufukushimanakasatsunaitoyourakuromatsunaiakabirakamisunagawashibechaurakawakamifuranonakatombetsuasahikawashimokawakayabeokoppebiratoriabashirisaromaatsumanumatahidakabifukamukawamikasahorokanaitoyotomisarufutsuhigashikawaishikarikitamiyoichiesashiiwanaitomariminamifuranoakkeshifuranotoyakoyakumootoineppushikaoishiraoinemuronayorohaboroashorobihororishirifujiutashinaihokutotakasuebetsuurausuassabukikonaishimamakinaiedatetoyabieinikiesanuryuoumuteshikagarikubetsuashibetsukimobetsuaibetsutobetsusobetsuembetsushimizuchippubetsurishirihokuryuhoronobeshintokutsubetsushibetsuhonbetsumombetsutsukigatakuriyamakoshimizushiriuchikutchanmurorannoboribetsukamishihorowassamushinshinotsukembuchiwakkanaikamoenaikiyosatotakinoueshikabesunagawafukagawanakagawatakikawakamikawahigashikagurahamatonbetsumatsumaemoseushirankoshishakotanimakanemashikeotofuketomakomaisandatambaitamiawajikasaiasagoshisoonoakoyashirotoyookaminamiawajiinagawafukusakitakasagokamigorikasugaharimayokawaashiyahimejiakashitaishiaogakisannantakinosumototakarazukanishinomiyashingugoshikinishiwakiyokatakaaioimikisayoyabukawanishiamagasakisasayamashinonsenkakogawaichikawakamikawatatsunotsukubaiwamaogawaasahisakaitokaioaraiitakobandodaigosuifuinaamikasumigaurakashimaomitamayachiyoshimodatetomobetoridehitachinakainashikisakuragawakasamayawaramoriyahitachiomiyanamegatayamagatahitachikamisuushikutakahagiibarakitonekoganakasowayukimihojosomitoryugasakishimotsumafujishirotsuchiurachikuseihitachiotashirosatotamatsukuriuchiharashikahakuinanaotsubatawajimakahokukawakitatsurugikaganominotosuzuuchinadakomatsuanamizunakanotohakusannonoichikanazawaiwateshiwafudaikawaimoriokaofunatohanamakikuzumakikitakamininohekunoheyamadayahabasumitaichinosekitanohatahiraizumirikuzentakatajobojiotsuchihironomiyakoiwaizumikarumaiichinohenodakujitonooshushizukuishifujisawamizusawakamaishikanegasakimannoutazukotohiraayagawazentsujihigashikagawauchinomikanonjisanukimarugamemitoyotakamatsutadotsunaoshimatonoshoakuneamamiizumihiokiyusuikinkoisasookouyamanakatanekagoshimakanoyaisenkawanabeminamitanemakurazakitarumizunishinoomotematsumotosatsumasendaioimatsudaayaseebinamiurazushinakaiodawaraiseharasagamiharahakoneaikawakaiseiatsugitsukuihadanoyamatoyamakitazamaoisochigasakininomiyayokosukakamakuraminamiashigarafujisawasamukawakiyokawahiratsukayugawaraokawaumajikochitsunootoyoakiinonishitosayasudahidakamiharasakawaniyodogawahigashitsunokagamigeiseisusakiotsukinaharisukumomurototosakamiochitoyotosashimizumotoyamanankokunakamurakitagawayusuharaogunichoyoukiasoutoozugyokutoamakusamifunetakamoriyamagaminamataminamiogunikikuchisumotoyamatonagasumashikiaraokumamotokamiamakusanishiharayatsushiroayabeseikasakyoideineujinakagyokameokakyotangokyotanabekyotambaminamiyamashiroyamashinatanabeyawatawazukaminaminantanmiyazuhigashiyamafukuchiyamakitamukokamojoyokizumaizuruujitawaraoyamazakinagaokakyokumiyamakawagoeinabeshimameiwaasahitaikiudonoisetsukisosakikuwanamihamamiyamasuzukatamakimisuginabarikumanokomonominamiisewataraitobakiwatakikihotadomatsusakayokkaichikameyamaureshinoishinomakishichikashukuohirataiwaosakizaohigashimatsushimashikamaiwanumashibataogawaraonagawakawasakiseminemarumoriminamisanrikukakudamuratawakuyatomiyanatoriwataritagajomisatotomekamirifushiroishimatsushimayamamotoshiogamafurukawahyugaebinotsunosaitoayakushimanobeokakitauramiyazakitakazakigokaseshiibamimatashintomikunitomikitakatakobayashikawaminamitakaharukijotakanabemiyakonojonishimeranichinankitagawakadogawamorotsukakisofukushimaminamimakisakaeobuseikedaogawamiasaokayaasahiotakiotarichinoinaomichikumakomaganechikuhokukaruizawayasuokaooshikaikusakaminamiaikitogakushimatsukawakawakamitateshinatakamorikitaaikishiojirimiyadahakubaiizunaiijimaiiyamamiyotasuzakayasakatoguraookuwanagawaminowahirayayamagataminamiminowafujimiomachisakakitakaginaganonakanosakuhokomoronagisoshinanomachiwadauedaiidaharasuwatomiachiaokianankisosakunozawaonsenagematsutakayamashimosuwamatsumotoyamanouchinakagawamochizukiazuminotatsunoobamaomuraseihiunzenosetofutsuikichijiwanagasakiisahayahasamisaikaikawatanasasebohiradokuchinotsugototogitsutsushimashimabarashinkamigotomatsuurayamazoekashibaikomakawaitenrioyodosangokoryoudaojiikarugayamatokoriyamatenkawakatsuragikurotakikawakamimiyakemitsuetakatorikamikitayamayamatotakadahegurishinjokanmakisakuraitawaramotogoseoudanarasoniandokawanishishimoichihigashiyoshinokashiharashimokitayamanosegawayoshinomintsivorytopazsakuragehirnsumomoaseinetopalmail-boxmokurenyoitamuikaojiyagosensanjoaganomyokoseiroagaomishibataniigatanagaokamurakamiuonumayuzawakariwatagamitainaitsunanminamiuonumatochioyahikojoetsuseiroukamosadoizumozakitokamachiitoigawasekikawakashiwazakitsubamemitsukekokonoesaikiusukibeppuusahimeshimakunisakihasamataketatsukumihitaoitahijikusuyufukujukamitsuebungoonobungotakadaibaraniimibizentsuyamaokayamakasaokahayashimayakagemaniwaakaiwamisakishinjotamanotakahashikibichuowakesojanagishookumenannishiawakurakurashikiasakuchisetouchikagaminosatoshotomigusukunakagusukuyaeseizenaurumaiheyaaguniogiminanjokinminamidaitokitanakagusukuyonaguniokinawaishigakikunigamiurasoekadenataramahiraraginozataketomishimojizamamitonakiitomanhigashimotobuyonabarugushikamionnanahanagohaebarukumejimakitadaitonakijinnishiharayomitanginowantokashikiishikawaikedasuitaminohizuminishisakaikananabenodaitoosakasayamayaokishiwadatadaokakaizukatondabayashichihayaakasakakumatorikadomasayamahigashiosakashijonawatehirakatataishimisakitajirihannansennankatanotoyonominatosettsuhigashiyodogawaibarakinosekitachuohigashisumiyoshifujiiderakashiwaraizumiotsutoyonakamatsubaramoriguchiizumisanoshimamototakatsukineyagawahabikinotakaishikawachinaganoyoshinogarikamiminearitaouchiimarihizenogikashimaariakekiyamafukudomikitagatakitahataomachigenkaikanzakinishiaritakyuragisagataratosutakushiroishikaratsuhamatamakouhokukawagoeyoshidasatteogoseirumaasakaurawaogawaniizaomiyayoriiotakishikihonjooganohannohanyuinasaitamaokegawaarakawayoshikawayokozehasudasayamahidakafukayachichibuiwatsukiryokamiyoshimikamiizumifujimiwarabiranzanmiyoshiminanoyashiosakadosugitomisatohigashichichibutodasokakukiyonokazoshiraokakasukabekounosukawajimatsurugashimamiyashirokitamotohatoyamamoroyamahatogayakumagayakawaguchinagatorokamisatomatsubushinamegawatokigawakamikawafujiminohigashimatsuyamakoshigayatokorozawas3isk01isk02ryuohkoseikonanaishorittotakashimamaibarahikonetorahimenishiazaikokagamokotoyasuotsukusatsunagahamamoriyamatoyosatotakatsukinotogawaomihachimanhigashiomiakagiunnanizumogotsuamayatsukakakinokimatsuehamadamasudahikawahikimiokuizumoyasugiyakumomisatotamayuohdahigashiizumookinoshimanishinoshimatsuwanoshimaneshimadafujiedayoshidashimodagotembaiwataatamikosaiyaizuitoizumishimahaibaramakinoharaomaezakikawanehonkannamisusonohigashiizufukuroinumazukawazufujiaraishizuokahamamatsushimizuizunokunimatsuzakimorimachiminamiizunishiizukikugawakakegawafujikawafujinomiyaujiietsugaoyamayaitaohiranikkoashikagakuroisokanumasakurashioyakarasuyamamotegiichikaikaminokawatochigihagamokanogisanobatonasumibunasushiobaranishikatautsunomiyaiwafunemashikoshimotsukeohtawaratakanezawaitanokomatsushimatokushimaichibaminamiaizumiwajikikainanmiyoshinarutomimamugiananmatsushigesanagochishishikuinakagawamachidachiyodakomaefussainagitaitochofufuchuomeotahigashiyamatotoshimaokutamaaogashimakodairaedogawaarakawahachiojishinagawatachikawashibuyasuginamihinodekiyosesumidaoshimanerimamitakahamuraadachinakanomizuhobunkyomegurominatokoganeihigashikurumekokubunjihigashimurayamamusashimurayamatamakitahinochuokotokatsushikakouzushimaogasawaraakishimakunitachishinjukusetagayamusashinohachijoitabashiakirunohinoharachizunanbukotouramisasawakasayonagokogehinoyazutottorinichinansakaiminatokawaharaoyabetairainamiasahinantoimizufuchutakaokakurobeyamadajohanatoyamatonaminyuzenfunahashinakaniikawanamerikawaunazukitogahimiuozufukumitsutateyamakamiichiiwadearidayuasainamitaijikatsuragiaridagawatanabemihamahidakakainankiminomisatoshingushirahamakamitondayurakozakoyagobokitayamawakayamakudoyamahashimotokushimotokozagawahirogawakinokawanachikatsuurarsuseroeoishidasagaeoguniasahinagaitendonanyoobanazawanishikawasakataohkuratozawamikawamamurogawayamagatafunagatatakahatashonaishinjokahokuiideyuzakawanishitsuruokakaminoyamayamanobeshiratakamurayamanakayamakaneyamahigashineyonezawasakegawamitouubeyuuabushimonosekitabuseoshimatoyotaiwakunihikarishunannagatohagihofukudamatsutokuyamashowadoshitsurunanbukoshukaiminami-alpsnirasakikosugeotsukioshinohokutominobuyamanashifuefukichuokofuichikawamisatoyamanakakonakamichitabayamanishikatsuranarusawafujikawahayakawafujiyoshidafujikawaguchikouenohara\u9577\u91CE\u4EAC\u90FD\u5C90\u961C\u5927\u962A\u4E09\u91CD\u7FA4\u99AC\u5343\u8449\u6ECB\u8CC0\u4F50\u8CC0\u5948\u826Fadednelgaccogogror\u79CB\u7530\u611B\u77E5\u9AD8\u77E5\u57FC\u7389\u6C96\u7E04\u6803\u6728\u718A\u672C\u5CA9\u624B\u9752\u68EE\u5C71\u68A8\u65B0\u6F5F\u5CF6\u6839\u9CE5\u53D6\u9577\u5D0E\u9999\u5DDD\u5BAE\u57CE\u77F3\u5DDD\u5927\u5206\u5BAE\u5D0E\u8328\u57CE\u5C71\u53E3\u5175\u5EAB\u5C71\u5F62\u5FB3\u5CF6\u5E83\u5CF6\u798F\u5CF6\u798F\u5CA1\u5CA1\u5C71\u5BCC\u5C71\u9759\u5CA1\u611B\u5A9B\u798F\u4E95\u6771\u4EACxn--4it168dhatenadiaryxn--vgu402ckawaiishophatenablogcocottenamaste\u5317\u6D77\u9053penneehimeiwateversestabachibashigagonnagunmapermahaccaakitaosakauh-ohblushkochiaichifukuikuroncapooitigohyogotokyokyotopunyuthickcheap0t00g00j0mie2-ddaapyawjg0amfemsubxiiboomoobutchueekpgwrgrherskrboyrdyupperunderflierchipsmydnsheavyangryhippygirlyrulez\u795E\u5948\u5DDD\u9E7F\u5150\u5CF6\u548C\u6B4C\u5C71bambinaxn--nit225kokayamasaitamaxn--k7yn95exn--1lqs03nsapporoparasitelolipopmcxn--efvn9sniigatafukuokatokushimafukushimahiroshimakagoshimafakefurokinawaxn--8pvr4ucoolblogxn--0trq7p7nnkawasakinagasakimiyazakichilloutxn--8ltr62kxn--klty5xpeeweezombiecutegirlxn--rny31hxn--uuwu58axn--ntso0iqx3axn--djrs72d6uytoyamanikitanyantakagawamimozanagoyaboyfriendxn--2m4a15egreaterchowderegoismyamagatafashionstorexn--elqq16hxn--pssu33lsendaimiyagixn--rht27zpecoriaomorisaloonwatsonvivianxn--djty4knobushipigboatnaganopinokoxn--f6qx53asadistvelvetsecretxn--5js045dchicappayamanashiibarakidigickgirlfriendxn--1lqs71dmongolianxn--c3s14mxn--qqqt11mtochigixn--5rtq34kparallelo0o0mondkobesagabonadecaoitanarafoolkilldecimainhiholomosblokilociaoundopupugifutankcrapflopnooroopsmodsholyjeezstripperpepperbittershizuokaxn--rht3dkitakyushureadymadeicurusversusmatrixxn--rht61ehungryfloppygloomycrankyhandcraftedlittlestarxn--klt787dxn--kltx9awhitesnowsunnydaytottorilovepoptheshopbuyshopxn--5rtp49cxn--d5qv7z876cwebaccelxn--kbrq7oxn--4pvxsxn--1ctwolovesickkumamotocatfoodxn--tor131oyokohamawakayamatonkotsuxn--ehqz56nxn--uist22hxn--6btw5axn--kltp7dyamaguchifrenchkisspussycatxn--4it797kxn--uisz3gbabybluexn--zbx025dnetgamersxn--7t0a264ckanagawaxn--6orx2rishikawaxn--ntsq17ghalfmoonschoolbusjellybeanxn--mkru45iusercontentlolitapunkxn--32vp30hsakurastoragehokkaidoshimanecandypopbabymilksupersaleweblikeraindropbackdropwebsozaikikirarahateblodaynightmeneacsccogoormobiinfoaeusxxorgmilcomnetedugovorgcomnetedugovbizinfotmprdorgmilcomnomedugovassnotairespresseassocoopgouvveterinairemedecinpharmaciensorgnetedugovtraorgcomedurepgovmeneperekgacscaiiocogoitoresmshsseoulbusanulsandaeguc01milvkimmvchungnamjeonnamjeonbukeliv-dnsgyeonggijejueliv-cdnincheondaejeongangwongyeongbukgwangjuchungbukgyeongnameliv-apicoeduindorgcomembnetedugovorgmilcomnetedugovjcloudorgcomnetintedugovperbnrinfocooyorgcomnetedugovethipfscanvamypepethw3sstorachakeeneticjoinmcinbrowserdwebcyonnftstoragemyfritzaemewphlxachotelltdorgcomwebsocschngonetintedugrpgovassnomgacsccoorgnetedugovbizinfo123websiteidorgmilcomasnnetedugovconfidmedorgcomplcschnetedugovaccoorgnetgovpresstmassoirseproxaccosoundcasthoptocraftvp4c66orgnetedugovitsxwxmcdirmyboxbarsyedgestacksynologylogintoopencloudnohostwebhopdiskstationi234tcp4hoocgroknoipprivmydsddnsdnsforlohmustransipdscloudfilegear-sgbrasiliafilegearframerbarsybarsyonlinecoprdorgmilcomnomedugovinforgcomnetedugovnameacprorgcomartnetedugovpresseinfoassoinstgouvorgnycedugovbarsydscloudjuorgcomnetedugovminisiteaccoororgcomnetgovorgmilcompronetintedugovbizmuseumnameinfoaerocoopaccoorgcomnetintedugovbizcooporgcomgobneteduorgmilcomnetedugovbiznameaccoorgmilneteduadvgovcoorgcomnetaltgovforgotherhiskeeneticispmanagernomassoprod5476132eastasiacentraluswesteuropewestus2eastus2pnortheurope-01newzealandnorth-01southindia-01southcentralus2-01norwaywest-01eastus2-01westus2-01australiaeast-01italynorth-01israelnorthwest-01swedencentral-01westeurope-01centraluseuap-01taiwannorthwest-01uaecentral-01northcentralusstage-01israelcentral-01mexicocentral-01canadacentral-01austriaeast-01germanywestcentral-01francecentral-01ukwest-01denmarkeast-01polandcentral-01eastus-01westus-01swedensouth-01eastus3-01westus3-01brazilsouth-01centralus-01francesouth-01australiacentral-01westindia-01uaenorth-01jioindiacentral-01canadaeast-01belgiumcentral-01spaincentral-01koreacentral-01chilecentral-01qatarcentral-01westcentralus-01eastus2euap-01norwayeast-01southafricanorth-01brazilsoutheast-01germanynorth-01switzerlandnorth-01switzerlandwest-01japanwest-01southafricawest-01japaneast-01eastasia-01indiasouthcentral-01taiwannorth-01centralindia-01uksouth-01southcentralus-01northcentralus-01eastasiastage-01indonesiacentral-01australiacentral2-01australiasoutheast-01malaysiawest-01koreasouth-01southeastasia-01southeastus5-01northeastus5-01jioindiawest-01rucdnwest1-usfra1-desandboxjls-sto1jls-sto3jls-sto2aglobalabglobalsslmapprodfreetlsmapvpslon-1lon-2ny-1fr-1sg-1ny-2paassnwebpaashostingjelasticnordeste-idcsocuserpagescwebfileblobservicebuscoreatlricnjsjelasticwebsitestoragesezagbinruhuukjptsmyspreadshopmynetnameakamaiorigin-stagingfrom-coipv64dynv6cdn77serveblogadobeaemcloudhicamsprytdnsupno-ipownipde5ovhicpfirewall-gatewaysytesmypsxbarsyusgovcloudapimyamazemyradwebakamaihdsaveincloudfastlylbfrom-lasubsc-paysquare7in-the-bandblackbaudcdnhomelinuxoninfernoctfcloudservebbsdns-dynamiccloudfrontakamai-stagingipifonyham-radio-opsenseeringclickrisingcommunity-profrom-nylocalcertgrafana-devedgesuite-stagingcloudflareanycasteating-organicatlassian-devmydattofeste-iplocaltotorprojectknx-serveredgekeycloudflareglobalcloudyclustercasacamserveftpakamaized-stagingakamaiorigindns-cloudmyeffectboomlabotdashbuyshousestwmailhetemlazure-mobilein-dslthruhereredirectmedynuddnsbouncemesupabaseluyanicloudappakamaicloudfunctionsdebiannhlfanpgafanstatic-accessin-vpnmysynologymafeloappudohomeftptrafficmanagersiteleafseidatmemsetcloudflarecloudaccesskeyword-onazure-apiis-a-chefdoes-itgets-itwebhopselfiphomeipkicks-assedgesuitewindowsserver-ontunnelmolemydissentscrapper-sitecloudflarecnuni5srcfggffiobbzabchrsndenodynuopikddnsvpndnsakadnselastxkinghostvps-hostfastlyhomeunixazureedgeshopselectdontexistmyfritzcloudjiffyalwaysdatasells-itsquaresbroke-itazurefddattolocalat-band-campmeinforumfamilydsazurestaticappsdefinimabplaceddnsaliasdynaliasnow-dnsblogdnsroutingthecloudendofinternetdsmynasakamaiedgemymediapcadobeio-staticakamaiedge-stagingakamaihd-stagingddns-ipprivatizehealthinsurancelive-onkrellianschokokeksmassivegridmysecuritycamerarackmazeserveminecraftfrom-azis-a-geekakamaizedmoonscaleoffice-on-theusgovtrafficmanageradobeioruntimeedgekey-stagingreserve-onlinechannelsdvrdnsdojousgovcloudappcdn77-sslapps-1and1podzoneazurewebsitesdynathomescaleforceyandexcloudvusercontentisa-geekcdn-edgescoaemalcesappwriteazimuthtlonarvobuiltwithrocketnoticeablestorecomwebrecnetperotherfirminfoartslgdloncogoiltdorgmilcolcomplcschgenngonetedugovbiznamefirmmobiacincoorgmilcomnomwebgobnetintedubizinfocomyspreadshopdemongovtransurl123websitehosting-clusterkhplaycistrongsnesosvalerv\xE5lerxn--vler-qoaossandeheroysandeher\xF8yb\xF8boheroyher\xF8yxn--hery-iraxn--b-5gavalerb\xF8boxn--b-5gasandesandexn--hery-iraxn--vler-qoav\xE5lerh\xE5re\xE5laahavaofsfvfhlolnlalrlhmfmtmahcostntbu\xE5strmreigersundmyspreadshopg\xE1ls\xE1eidsvolltingvollgildeskalflor\xF8vads\xF8vard\xF8vanylvenxn--bhccavuotna-k7astrandaxn--kvnangen-k0axn--sknland-fxaxn--mosjen-eyarakkestadhyllestadnannestadvevelstadvaapstenordre-landsondre-lands\xF8ndre-landtjieltexn--vrggt-xqads\xF8r-aurdalsor-aurdalheradstordmoldefordef\xF8rdeseljefedjeryggehemnexn--krehamn-dxasognegranes\xF8gnebrynetjomevallebykletokkegiskedovretj\xF8mehob\xF8lvoldasaudatolgas\xF8mnaviknad\xF8nnasomnadonnatranafrananesnaraumasmolatr\xE6nafr\xE6nalesjasm\xF8la\xF8rstaorstahitrafloraaukraloppafr\xF8yarissasnasahalsagalsaromsaraisar\xE1isafroyasn\xE5sagronghobolfjelltydal\xE5rdalardalaskimharamkraanghkekr\xE5anghkesorumbarumhurumb\xE6rums\xF8rummodums\xE1l\xE1tb\xE1l\xE1tfrognbjugnv\xE5ganvagangulenskienl\xF8tenlotenstrynvefsnxn--merker-kuaskaunsveiob\xF8mlobomloskj\xE5kvardoflorovadsosalatbalats\xE1latkl\xE6buklabuselbubarduulvikskjakkleppris\xF8rxn--nttery-byaefl\xE5eidflahofmilgolholsellomskifetvikdepvgsfhsaskerrisorhamarasnes\xE5snesr\xF8rosrorosxn--slat-5namasoynaroyvaroyluroydyroyaskoyradoyandoyrodoymeloyrad\xF8yand\xF8yr\xF8d\xF8ymel\xF8yask\xF8ylur\xF8ydyr\xF8ym\xE5s\xF8yv\xE6r\xF8yn\xE6r\xF8yhoylandeth\xF8ylandetdivtasvuodnal\xF8renskoglorenskognesoddtangenxn--tjme-hraxn--smla-hraxn--stjrdal-s1aunjargalillehammerunj\xE1rgaxn--hamary-fyadavvenjargaxn--bearalvhki-y4a123hjemmesidegjerdrumxn--brnnysund-m8acxn--tnsberg-q1axn--mlatvuopmi-s4axn--snsa-roaxn--skierv-utaxn--brum-voatysfjordkvafjordeidfjordkv\xE6fjordsongdalenmjondalenmj\xF8ndalenxn--gls-elackragerog\xE1\u014Bgaviikagangaviikas\xF8rreisasorreisas\xF8r-varangersor-varangerxn--risr-iraskiervaxn--frna-woaxn--trna-woakvinesdalleksvikleirvikr\xF8yrvikroyrviksvelvikvenneslaevje-og-hornnessandnessj\xF8enmarnardalvindafjordsandefjordenebakksnillfjordullensvangxn--trany-yuabr\xF8nn\xF8ysundnamsskoganaustevollxn--stjrdalshalsen-sqbnord-aurdalnord-frontr\xF8gstadtrogstadgrimstadflakstadgjerstadxn--sandy-yuaxn--leagaviika-52bnore-og-uvdalvegarsheixn--rlingen-mxaxn--ggaviika-8ya47hveg\xE5rsheikarlsoykvitsoymasfjordenhamaroyinderoyosteroydavvenj\xE1rgasauheradguovdageaidnuxn--vre-eiker-k8abronnoysiellakkr\xF8dsheradkrodsheradkvinnheradbr\xF8nn\xF8yxn--mtta-vrjjat-k7afxn--lrenskog-54akvits\xF8yv\xE1rgg\xE1tkarls\xF8yoster\xF8yinder\xF8yhamar\xF8ybronnoysundxn--aurskog-hland-jnbbahccavuotnab\xE1hccavuotnagiehtavuoatnastor-elvdalmidtre-gauldalxn--gildeskl-g0akarasjokevenassixn--bievt-0qaxn--yer-znalebesbynessebyxn--hbmer-xqamalselvm\xE5lselvxn--unjrga-rtam\xF8re-og-romsdalmore-og-romsdalhareidmeland\xF8rlandorlandstrand\xE5lg\xE5rdsolundalgardafjord\xE5fjorddielddanuorrikautokeinoxn--stre-toten-zcbskodjeaejriestangeliernebamblestokkefauskesn\xE5asesnaasekongsvingerlangevagberlevagxn--flor-jrahattfjelldalostre-toten\xF8stre-totenvestfoldxn--mely-ira\xE1laheadjualaheadjunordreisaxn--troms-zuaxn--lgrd-poacporsangerflatangerstavangerleikangerbremangersamnangergieldakarasjohkaxn--rdy-0nabfrostautsirasnoasatromsaxn--sr-aurdal-l8aflekkefjordj\xF8lsterjolsteraremarkhedmarkn\xE5\xE5mesjevuemienaamesjevuemiexn--vard-jrarollagmer\xE5kermerakerorskog\xF8rskogxn--bdddj-mrabd\xE1k\u014Boluoktaxn--osyro-wuaaknoluoktatrysilskjerv\xF8ymandaljondalbindalrindalmeldalsuldalorkdalsigdalalvdall\xE6rdalhurdalsirdalverdallerdallardaloppdal\xE5seralaseralhadselkrager\xF8divttasvuotnaoverhallasteinkjerxn--hnefoss-q1askedsmokorsettroms\xF8xn--dyry-iravestre-totenmuseumxn--sandnessjen-ogbrahkkeravjufylkesbiblb\xE1jddarbajddarxn--laheadju-7yarennes\xF8yxn--koluokta-7ya57hxn--hgebostad-g3aleirfjordstorfjordbalsfjordb\xE5tsfjordbatsfjordmuos\xE1tbiev\xE1tloab\xE1tk\xE1r\xE1\u0161johkan\xF8tter\xF8yxn--mjndalen-64anordkappl\xE1hppilahppialstahaugsiljanverranr\xF8ykenroykenhaldenlyngenbergenhortenh\xF8nefosshonefosstroandinbeiarnvarggatosoyroos\xF8yrotromsoidrettmuosatbievatruovatloabatvoagattynsetnessetxn--indery-fyask\xE1nitskanitraholtr\xE5holtxn--ystre-slidre-ujbandebusarpsborgbearduxn--karlsy-fyahordalandjorpelandj\xF8rpelanddeatnuringsakers\xF8r-odalsor-odalxn--slt-elabringerikeaudnedalnittedalnissedalhemsedalslattumsurnadalxn--blt-elabelverumstj\xF8rdalnaustdalhjartdalgj\xF8vikfyresdalhasviknarviklarvikgjovikmalvikgamviklenvikporsgrunnstjordalengerdaldrobakdr\xF8bakxn--msy-ula0hvestvagoyxn--vgan-qoaxn--ryken-vuaxn--lten-graxn--stfold-9xaxn--hpmir-xqaxn--lury-iram\xE1latvuopmimalatvuopmitysv\xE6rkirkenesbirkenesmoskenesb\xE1id\xE1rxn--fjord-lraxn--rdal-poabahcavuotnab\xE1hcavuotnaxn--frde-gralind\xE5sbearalvahkixn--hobl-irar\xE1hkker\xE1vjuxn--loabt-0qav\xE5g\xE5\xE1lt\xE1bod\xF8sundlundrader\xE5deetnetimeholeauregrueoddavagavegaranatanaarnasolasulaaltalekafusavangbergkvam\xE5mliamlibokntinnroangranosenoslobodor\xF8stroststat\xE5motamotivgupriv\xF8yeroyerliermossvossxn--nvuotna-hwalusterlunnermarkerh\xE1bmerhabmerhvalerfjalerxn--rholt-mratysvarbaidarfitjargaularh\xE1pmirhapmirmelhusfosnes\xF8ksnesoksnestysneshemnesevenesflesbergeidsbergtonsbergt\xF8nsberglindasxn--sndre-land-0cbnamsosxn--srum-gra\xF8ystre-slidreoystre-slidrevestre-slidretrondheimbalestrandxn--langevg-jxaaustrheimxn--skjk-soavagsoyaveroysandoykarmoyfinnoytranoyvestbytranbysykkylvenxn--hyanger-q1aspjelkavikandasuoloxn--fl-ziaxn--drbak-wuastathellexn--sr-varanger-ggbtelemarkxn--bhcavuotna-s4axn--porsgu-sta26f\u010D\xE1hcesuolocahcesuoloakrehamn\xE5krehamnsand\xF8ykarm\xF8yfinn\xF8ytran\xF8yv\xE5gs\xF8yaver\xF8ynamdalseidxn--lesund-huabadaddjaxn--vegrshei-c0axn--btsfjord-9zagildesk\xE5lporsanguxn--trgstad-r1an\xE1vuotnanavuotnahammerfestxn--sgne-graxn--brnny-wuacibestadharstadnarviikaeven\xE1\u0161\u0161ivestnesgjemnessandnesagdenesrennesoyxn--avery-yuaxn--tysvr-vrabearalv\xE1hkikongsbergspydebergrandabergxn--andy-iradavvesiidaxn--krdsherad-m8apors\xE1\u014Bgufredrikstadbjerkreimringeburennebuaurskog-holandnotteroyxn--vgsy-qoa0jxn--rmskog-byaskierv\xE1ivelandbyglandfrolandaurlandforsandxn--bjddar-ptamidsund\xE5lesundalesundfetsundfarsundovre-eiker\xF8vre-eikerakershusxn--moreke-juas\xF8rfold\xF8stfoldostfoldsorfoldh\xF8yangerhoyangerlevangerorkangertanangerxn--vestvgy-ixa6olillesandulsteinxn--rennesy-v1agranvinskjervoyxn--klbu-woalavagisxn--h-2faxn--ryrvik-byakafjordk\xE5fjordseljordfolkebiblxn--gjvik-wuajevnakerxn--kfjord-iuabudejjuxn--kranghke-b0axn--davvenjrga-y4axn--rland-uuaxn--ldingen-q1axn--mlselv-iuaxn--rady-iraxn--linds-prabrumunddalxn--ygarden-p1amo-i-ranaeidskogr\xF8mskogromskoghjelmelandxn--finny-yuaxn--sr-odal-q1axn--skjervy-v1aballangenkvanangenkv\xE6nangengratangenxn--hmmrfeasta-s4acvossevangensuohkanxn--rde-ulaxn--mli-tlaxn--ksnes-uuanordlandskanlandsk\xE5nlandsortlandfuoiskuxn--rros-graxn--hcesuolo-7ya35bxn--eveni-0qa01gagaivuotnag\xE1ivuotnaxn--seral-lradrammenmodalenmosjoenjan-mayentorskensteigengloppenxn--snes-poamatta-varjjatxn--sr-fron-q1aomasvuotnajessheimb\xE5d\xE5ddj\xE5xn--krager-gyaxn--kvfjord-nxaxn--asky-iraxn--snase-nraxn--bidr-5nacholt\xE5lenxn--vads-jraxn--jlster-byamosj\xF8enxn--rst-0nastavernxn--ostery-fyaxn--oppegrd-ixaxn--sknit-yqaxn--risa-5naoppeg\xE5rdskiptvetrendalenholtalenxn--mot-tlaxn--lhppi-xqaxn--holtlen-hxaxn--srreisa-q1akopervikxn--muost-0qaxn--bmlo-grahokksundkvalsundegersundxn--karmy-yuaullensakerxn--hylandet-54axn--kvitsy-fyaxn--bod-2nalangev\xE5gberlev\xE5gkristiansandxn--rsta-frahornindalstj\xF8rdalshalsenstjordalshalsensandnessjoenh\xE1mm\xE1rfeastaxn--lrdal-sras\xF8r-fronsor-fronnord-odalkristiansundm\xE1tta-v\xE1rjjatvestv\xE5g\xF8ynesoddennotoddenbuskerud\xF8ygardenoygardensalangenlavangenralingenr\xE6lingenlodingenl\xF8dingenlea\u014Bgaviikalaakesvuemieleangaviikauenorgexn--srfold-byaaskvollxn--rskog-uuaxn--nry-yla5gxn--vry-yla5ghammarfeastaxn--rhkkervju-01afxn--givuotna-8yakommunekrokstadelvanedre-eikerhagebostadh\xE6gebostadxn--berlevg-jxakviteseidxn--s-1faxn--l-1faxn--nmesjevuemie-tcbafuosskomo\xE5rekemoarekexn--lt-liacxn--jrpeland-54asvalbardoppegardholmestrandtvedestrandsogndalsokndalarendalsunndalfolldalxn--krjohka-hwab49jlyngdaletnedalnorddalsaltdalgausdalskedsmovaksdalgjesdalstordalxn--frya-hraaarbortedrangedalxn--smna-graaurskog-h\xF8landxn--vg-yiabtjeldsundhaugesundlindesnesxn--mre-og-romsdal-qqbxn--dnna-gradyntmpheremerseineshacknetenterprisecloudmineaccomaorim\u0101oriorgmilcriiwigennetschoolhealthkiwigovtgeekxn--mori-qsacloudnsparliamentcomedorgcompronetedugovmuseumwebsitekinservicebarsywebsitebuildereerobookheimdnsleapcelleero-stagetechcrscsslorigingohomecdbedeeeiemesecabgngilnlalplchfisiincnnoroptatitmtltruauhulumkdkukskjplvtrgrfrkrhrusesismycynzcznetinteduassoososcloudstgbetaaezaeuhkusjswzhatenadiarycdn77hoptozaptois-a-knightmyftpno-ipjpnddnssdpdnsspdnsbarsysweetpepperis-a-bruinsfanis-very-sweetservegameis-a-soxfanhomelinuxcdn77-secureservebbsmisconfusedwebredirectblogsitefreedesktopcouchpotatofriestoolforgeaccesscamis-lostreadmyblogsmall-webfedorapeopleserveftpis-a-celticsfanmywirepotagertwmailin-dslsellsyourhomeread-booksfreeddnscable-modemis-savednflfanufcfanmlbfanstuff-4-saleendoftheinternetin-vpnmy-firewallhomeftpis-localis-a-chefboldlygoingnowherewebhopselfipkicks-assroxatunkcamdvrfedoraprojectgotdnsdvrdnsdyndnspubtlspimientahomeunixdontexistfedorainfracloudwmflabsfspagesbmoattachmentsteckidsfamilydsdnsaliasdynaliasnow-dnscloudnsdoomdnsduckdnsblogdnshomednsroutingthecloudendofinternetdsmynasip-dynamicpoivronhttpbinmyfirewallis-very-evilmysecuritycamerais-a-linux-userwmcloudis-a-geektuxfamilyis-a-candidatedoesntexistis-very-badhobby-sitegame-hostaltervistais-foundis-a-patsfandnsdojohepforgepodzonedynservcollegefanis-very-goodfrom-meis-very-niceisa-geeknerdpolacmedsldingorgcomnomgobabonetedugintapleskaemhlxmyboxrockyprvcydeuxfleurssolidresvibekitprodomgspdnscodebergheyflowstatichostlinkyhostmymagicorgmilcomnomgobneteduorgcomeduiorgmilcomngonetedugovcloudns1337ngrokacorggogfamcomwebgobnetedugokgopgkpgovgosbizpasaugumicsopozpapuwmwsrprusiskwpspkppspkmpspokeoiawsawifoumsdnskokwpmuppuppsppiwwiwoowuzswkzoschrzpisdnwzmiuwwitdpssewsseumigugimoirmpinbwinbwiihupporzgwgriwupowwskrwioswuozstarostwokonsulattmpccopruszkowmyspreadshopostrodakartuzyopolegminamediaustkazgorajgoraolawailawalomzawloclradombytomjaworznotargilubinkoninzagantorunkutnokepnonakloczestsopotsanokturekplockslasksklepzarowlukowmedaidgdaorgmilrelcomnomatmgsmartneteduelkgovwawsossexbiztgorysejnytychypomorzeboleslawiechomesklepsdscloudunicloudzakopanelegnicarawa-mazbydgoszczswidnikkrasnikwloclawekbielawamragowograjeworealestatebeskidykaszubymalopolskaprzeworskswiebodzinlecznadfirmaszkolawarmiagdyniamiastakazimierz-dolnymalborkswidnicadlugolekaostrolekapodlasieelblagtravelsimplesitezachpomormielecszczecinnieruchomosciwalbrzychlezajsklublinbedzinpoznanwielunmielnooleckostarachowicedkontopowiatwroclawrybniksuwalkileborkslupskgdanskostrowwlkptarnobrzegtourismwegrowkrakowglogowyou2pilanysamailwrocinfoagroautobeepshoppriviqhslapypiszlodzcfolksecommerce-shopmazurypulawyskoczowrzeszowpomorskiezgierzkaliszolkuszlowiczostrowiecsosnowiecmazowszewodzislawbialowiezazgorzeleckatowicepabianicejelenia-gorawolominkarpaczsieradznowarudaczeladzkonskowolaskierniewiceswinoujscieturystykabieszczadycieszynketrzynolsztynbialystokbabia-goraprochowicewarszawastalowa-wolapolkowicegorlicegliwiceponiatowalimanowalubartowaugustowkobierzyceopocznognieznoszczytnokolobrzegshoparenapodhalebielskoklodzkostargardcoshipatwithplayitownnamecoorgnetedugovacorgcomproestnetedugovbiznameislaprofinfoprodrechtngrokmedaaaacacpaenglawjurbarenterbarsykeeneticavocatacctcloudnsorgcomsecplonetedugov123paginaweborgcomnetintedugovnomepublidkinbarsygovx443cloudnsorgmilcomnetedugovcooporgmilcomschnetedugovnamecomcannetlibassoaemclantmcontstoreorgcomnomrecwwwbarsyfirminfoshopartsv6stackitmyddnswebspacelima-cityacincooxorgedugovbarsybrendlyhbvpsvpsspectrumlandinghostingacppmordoviamcprecbgorgmilcomspbnetintedumsknovgovbirrasmcdirmytismircloudvladimirnalchikadygeyamarinepyatigorskmyjinobashkiriaeurodirvladikavkazna4ugroznykustanaikalmykiacldmaildagestaniransmbuildcloudcanvaliaravalrwxwixdevelopmentappwritemigrationneedleverceldatabasestackitcodereplravendbsanityonporterlovableaccoorgmilnetgovcoopmedorgcompubschnetedugovservicemecomygovorggovtvmedorgcomnetedugovinfoedgfacbmlonihkutwpsryxzbdtmacfhppmyspreadshopbrandpartiorgcomfhvpress123minsidaitcouldbeworlanbibkommunalforbundfhskiopsyskomvuxkomforbnaturbruksgymnloginlineorgcomnetedugovenscaledeuusentsurgebotdaorgmilcomnetgovnowteleporthashbangbearlyplatformlovablebarsyshopwarebasehoplixbarsyonlinemsf5gitpagewawamscofigma-govcaffeinefigmacanvaceerosoltstscwputernippybarsysupportchatgptsquareomniweopensocialcpanelplaycodenotionnovecorewpsquaredpreviewjelecyonbyensrhtklivfastvpspieboxconvexmedusajsjouwwebheyflowplatformshdocsflowyloginlinemadethissourcecraftclouderaorgorgcomartedugouvunivmeorgcomnetedugovsurveysstatichfheiyumanusxs4allprojectmyfastubervibehostapp-ionosdeployagentmecoorgcomschnetedugovbizcncostoreorgmilcomneteduembaixadaconsuladokiraranohoprincipesaotomeheliohobarsystorebaseshopwaresellfyaisanityabkhaziavologdamordoviapenzalenugsochinavoiexnetspbmsknovnorth-kazakhstanashgabadkareliaarmeniageorgiavladimirnalchikivanovobukharaadygeyakhakassiakalugakrasnodarjambylaktyubinsktroitskbryanskobninskkurganazerbaijanpokrovskbashkiriatselinogradvladikavkazmurmansktulatuvamangyshlaktashkentchimkentgroznykaragandatermezarkhangelskkustanaikalmykiabalashoveast-kazakhstankaracoldagestantogliattibarsyredorgcomgobedumirenaccoorgjelasticdiscoursecleverappsschacmiincogoornetonlineshopcogoorgmilcomwebnicnetintedugovbiznametestcoorgmilcomnomnetedugovorangecloudpersoindorgcomfinnatnetgovensmincomtourismintlinfox0611orgmilcomnetedugovquickconnectvpnplusnettprequalifymeaddrmyaddrntdllwadlnctvavdrk12orgmilpolbeltelcomwebgennetedutskkepgovbbsbiznameinfocoorgmilcompronetedugovbiznameinfobetter-thanworse-thansakurafromdyndnson-the-webmymailerorgmilurlcomneteduidvgovmydnsgameclubebizmeneacsccogotvorhotelmilmobiinfovodteiflgplkmsmsbcckhincndnvncoztltmkckppzpdprvcvkvlvcrkrkscxuzchernovtsyrivneyaltaodesavolynrovnolutskltdinforgcomnetedugovbizvinnicazhitomirternopilpoltavakropyvnytskyizaporizhzhiasevastopolsebastopoluzhgoroduzhhorodkharkovkharkivvinnytsiakhmelnytskyizaporizhzhecrimeaodessazhytomyrnikolaevcherkassydonetskluganskluhanskkirovogradivano-frankivskchernivtsikrymkievkyivlvivsumyzakarpattiamykolaivcherkasychernigovkhersonchernihivdnipropetrovskdnepropetrovskkhmelnitskiyneacsccogoorusorgmilcomedugovmyspreadshopadimono-ipbarsybarsyonlinelayershiftnh-servretrosnubapicampaignservicelugaffinitylotteryweeklylotteryraffleentrygluglugsmeaccoindependent-inquestnimsitecopropymntltdorgplcschnetgovnhsbarsyindependent-commissionindependent-reviewpolicepublic-inquiryindependent-panelconnhospindependent-inquiryroyal-commissionoraclegovcloudappscck12libaws-govccphxcclibpvtparochchtrcck12libcceatonk12coglibtecgendstmusann-arborwashtenawcck12glghcck12sealibforksolympiabainbridge-islkeyporthoquiamyarrow-pointcentraliaport-townsendsequimport-ludlowrentonsilverdalebremertonredmondsheltonbellevueport-orchardport-angeleskingstonchehalisaberdeengig-harborseattlepoulsboidmdndsddemenegacalamaiavawapailalflnmdcncscohnhmihiviwiriinmntnmocoutvtctmtgunjokakwvnvprarorasmskstxwynykyazisadninsnngosrvis-bymircloudservernamepointtoenscaledland-4-salefreeddnsstuff-4-saleazure-apinoipdatabricksappscloudnsgolffanheliohostazurewebsitesgvorgmilcomgubneteducoorgcomnetd0egvorgmilcomnetedugovmydnsiacostoree12orgmilcomnomwebgobbibrectecnetintedugovraremprendefirminfoartseducok12orgcomnethidnsadidacaionioapsonlahanamhanoicamauhueorgcompronetintedugovbizbacninhtayninhhoabinhnamdinhtravinhhaiphongvinhlonghaiduongquangnamquangtrithuathienhuequangninhbacgianghaugiangquangbinhsoctrangbentrethanhphohochiminhdanangkontumhatinhkhanhhoathanhhoahealthgialailaocaiyenbaibackanngheanlonganphuyenphuthocanthodaklakdongnainameinfovinhphucdongthapkiengiangtiengiangquangngailaichaulangsonlamdongdaknonghagiangangiangcaobangbinhduongninhthuanbinhthuanbaclieuthaibinhninhbinhbinhdinhtuyenquanghungyenbaria-vungtauthainguyendienbienbinhphuocschbizputerorgcomnetedugovcloud66advisormypetsdyndnsxn--8dbq2axn--4dbgdty6cxn--5dbhl8dxn--hebda8bxn--80auxn--d1atxn--c1avgxn--o1acxn--o1achxn--90azhxn--55qx5dxn--uc0atvxn--od0algxn--wcvs22dxn--gmqw5axn--mxtq1mxn--12c1fe0brxn--h3cuzk1dixn--12co0c3b4evaxn--12cfi8ixb8lxn--o3cyx2axn--m3ch0j3axn--j1adpxn--90amcxn--90a1afxn--h1ahnxn--j1ael8bxn--h1alizxn--c1avgxn--j1aefxn--80aaa0cvacxn--41acaffeineexeopentunnelbotdashtelebitorgtmaccoagricorgmilnomwebnicngonetaltedugovlawnisschoolgrondaraccoorgmilcomschnetedugovbizinfoprg1-zeropstritonstackitlimazeropsaccoorgmilgov\u044F\u0441\u043F\u0431\u043E\u0440\u0433\u043A\u043E\u043C\u043C\u0441\u043A\u0431\u0438\u0437\u043C\u0438\u0440\u0441\u0430\u043C\u0430\u0440\u0430\u043A\u0440\u044B\u043C\u0441\u043E\u0447\u0438\u0430\u043A\u043E\u0434\u043F\u0440\u043E\u0440\u0433\u043E\u0431\u0440\u0443\u043F\u0440\u05E6\u05D4\u05DC\u05DE\u05DE\u05E9\u05DC\u05D9\u05E9\u05D5\u05D1\u05D0\u05E7\u05D3\u05DE\u05D9\u05D4\u0E2D\u0E07\u0E04\u0E4C\u0E01\u0E23\u0E18\u0E38\u0E23\u0E01\u0E34\u0E08\u0E23\u0E31\u0E10\u0E1A\u0E32\u0E25\u0E28\u0E36\u0E01\u0E29\u0E32\u0E17\u0E2B\u0E32\u0E23\u0E40\u0E19\u0E47\u0E15\u6559\u80B2\u7DB2\u7D61\u7D44\u7E54\u516C\u53F8\u653F\u5E9C\u500B\u4EBA\uB2F7\uB137\uD55C\uAD6D\u6FB3\u95E8\u65B0\u95FB\u6FB3\u9580\u8054\u901A\u5BB6\u96FB\u5609\u91CC\u62DB\u8058\u901A\u8CA9\uB2F7\uCEF4\uC0BC\uC131\u30B3\u30E0\u10D2\u10D4\u0431\u0433\u0440\u0444\u0435\u044Eadcdbdgdidmdsdtdaebedeeegeiejekemenepereseveyegabacalamanauavapaqasazacfbfafgfnfpfwftfbgcgagggegkgngmgsgpgvgtgugilmlnlalclglplsltlhmimjmkmmmomambmcmdmfmgmzmpmsmtmgbbblbsbecccacnclcmcvctcscmhkhghchbhthphshlinikifigiaibicivisikninhnmncnbngnsnpnvntnjoionomobocoaofodorosotoptstttytatbtetgtithtmtltrusuvuaucueuguhulumunufjdjbjtjsjlkmkhkfkdkcktkukskpkgpmpnpkpjpgqaqmqiqsvtvcvbvmvlvrwpwtwzwbwcwawgwkwmwtrsrprgrfrercrbrarnrmrlrkrirhrwsusrssspsgsesbsaslsmsissxmxaxcxuypysylymykygybycyuztzsznzmzkzdzczbzaz\u03B5\u03BB\u03B5\u03C5\u4E16\u754C\u53F0\u7063\u8D2D\u7269\u516C\u76CA\u70B9\u770B\u81FA\u7063\u7F51\u7EDC\u66F8\u7C4D\u5728\u7EBF\u7F51\u7AD9\u624B\u673A\u673A\u6784\u5927\u62FF\u6E38\u620F\u4FE1\u606F\u53F0\u6E7E\u8C37\u6B4C\u6148\u5584\u5546\u6807\u9999\u6E2F\u4E2D\u56FD\u9910\u5385\u7F51\u5740\u4E2D\u570B\u5546\u57CE\u98DF\u54C1\u5FAE\u535A\u653F\u52A1\u79FB\u52A8\u96C6\u56E2\u516C\u53F8\u516B\u5366\u5546\u5E97\u5065\u5EB7\u7F51\u5E97\u653F\u5E9C\u65F6\u5C1A\u4F5B\u5C71\u4E2D\u4FE1\u5A31\u4E50\u5E7F\u4E1C\u4F01\u4E1Ahomedepotengineering\u0627\u0645\u0627\u0631\u0627\u062Arepublicankuokgroupversicherungchannelcitadelxn--pgbs0dhxn--b4w605ferdstatebankwebsitexn--mgb9awbf\u4E9A\u9A6C\u900A\u6DE1\u9A6C\u9521alibabaxn--ngbc5azdxn--mgbbh1axn--45br5cyltoshibabuildworldcloudtradeguideplacespacedancemoviephoneprimesmilebiblestyleappleazurestoreskypegripexn--l1accdrivelottehorsehouseleasechasereisestadahondaomegaaetnaamicaninjanokiamediadeltavodkaedekaosakapizzaslingemailgmailtirolshelltmallfinallegaltotalhotelamfamforumrehabmusicciticricohcoachwatchboschearthfaithirishmiamiarchidubaiguccipraxi\u307F\u3093\u306A\u30B9\u30C8\u30A2\u30BB\u30FC\u30EBcanonsalononionnikonepsonkoelngreensevencrownikanoradioaudioweiboglobopromogalloyahoociscorodeovideomangobingotokyovolvolottokyotophotosmartsportquesttrusthyattjetztadultcymrubaidutushuxn--kprw13dubankclickblackmerckgroupsharpcheapnowtvxn--h2brj9c\u05E7\u05D5\u05DD\u0570\u0561\u0575\u043E\u0440\u0433\u0441\u0440\u0431\u043C\u043E\u043D\u043A\u043E\u043C\u0431\u0435\u043B\u043C\u043A\u0434\u049B\u0430\u0437\u0440\u0443\u0441\u0443\u043A\u0440\u0645\u0635\u0631\u0642\u0637\u0631\u0639\u0631\u0628\u0643\u0648\u0645dadcfdmedwedredphdthdbidpidkrdmsdltdiceonewmeglemoerwecfageacbanbambaaaammakianraspacpaaxawtfbcgaegongingaigvigorgdogdhlmilrilonlaolloluoljllcalgalnflafltelsrlfrllplkimibmcamcombommomifmabbjcbscbwebcabnabtabmlbpubabcbbcnecincpncllcstcwtcpwcnyckfhbzhovhmoiskiobisbitcifyituipinvinwinxincbnbcnmanfangdnmenrenkpnmtnyunrunfununobiojioriohbogmofooboooooacoecoceongoproartistottnttbbtcateatlatvetpetbetnethktmitfitintjothotgotdotbotprueduicujnjyouinknhktdkappsapgapmapdnptopgopllpjmpzipvipripesqtrvdtvitvdevmovgovhivnrwlawsewnewbmwwownowhowdvrftrmtrsfrbarcartvscrseusawsupsubssbsadsddsldssasbmsmlsxxxboxfoxgmxtjxsextaxbuyflydiysoyjoyskypaydaygayxyzanzbizwebersenerpokerlameractortatarsolar\u0EA5\u0EB2\u0EA7\u0E04\u0E2D\u0E21\u0E44\u0E17\u0E22tourslocusnexuslexusgiftsbeatsboatspartspressglassswiss\u0915\u0949\u092E\u0928\u0947\u091Ftiresgivescodeshomesgamestunesshoescardswalesloansvegastoolsdealsautosparis\u30D5\u30A1\u30C3\u30B7\u30E7\u30F3workssucksrocksxeroxforexfedexpartylillymoneystudyrugbytoraytoday\u4E2D\u6587\u7F51xn--unup4y\u5929\u4E3B\u6559\u98DE\u5229\u6D66\u65B0\u52A0\u5761enterprises\u6211\u7231\u4F60\u5609\u91CC\u5927\u9152\u5E97christmasxn--fct429kholdingsxn--8y0a063axn--mgbx4cd0ablifestyleabogadoallstatenetbank\u0643\u0627\u062B\u0648\u0644\u064A\u0643xn--s9brj9cxn--gk3at1ebestbuycharityxn--55qx5dmicrosoftpropertybasketballhomegoodscorsicajewelrygallerygrocerysurgerycountrybrusselsverisignferreroxn--czr694bhdfcbankcommbanksoftbank\u067E\u0627\u0643\u0633\u062A\u0627\u0646\u067E\u0627\u06A9\u0633\u062A\u0627\u0646nextdirect\u0627\u0644\u0633\u0639\u0648\u062F\u064A\u0647\u0627\u0644\u0639\u0644\u064A\u0627\u0646xn--h2brj9c8cxn--80adxhksshikshaxn--mgbai9azgqp6jcuisinellabarclayscatholicxn--kpry57dcompanyxn--xhq521bblackfridayxn--mgba3a3ejtsandvikxn--d1acj3bacademydownload\u0645\u0644\u064A\u0633\u064A\u0627xn--j1amhxn--w4r85el8fhu5dnraipirangaathletaxn--fhbeixn--mgbqly7cvafrzuerichxn--c2br7g\u0B87\u0BB2\u0B99\u0BCD\u0B95\u0BC8contractorsxn--io0a7igraphicsinsurancetemasekxn--xkc2al3hye2amotorcyclesphotographydirectoryplumbingxn--vhquvclothingtrainingcleaningwilliamhilllightingxn--mgba3a4f16ashoppingcateringeducationokinawapicturesventuresproductionsxn--9et52uwalmart\u0D2D\u0D3E\u0D30\u0D24\u0D02supportrealestatecapitalonexn--nqv7fs00emaauspostfloristdentistxn--qxamgodaddybradescobargainsmitsubishikerryhotelsxn--9dbq2axn--3pxu8kimmobilienxn--fjq720axn--mgbtx2bholidaymckinseymadridbusinessbuildersxn--4gbrim\u043C\u043E\u0441\u043A\u0432\u0430\u0627\u0644\u0633\u0639\u0648\u062F\u06CC\u0629coffeedegreelacaixapartnersalsaceofficeabbvievoyageorangegeorgeonlinechromemobilekindlegoogleoraclecircleschulesecureinsurexn--mgba7c0bbn0aestatexn--mgbc0a9azcgcruisehangoutxn--vuq861bxn--42c2d9arexrothfirestoneuniversityxn--nnx388alifeinsuranceextraspace\u043E\u043D\u043B\u0430\u0439\u043Dverm\xF6gensberatersoftwarexn--fiqs8sxn--mgbab2bdxn--w4rs40ltienda\u092D\u093E\u0930\u0924\u092E\u094Dafricatoyotaotsukasakuracameracreditcardnagoyaconsultingnetworktheatermonsterprogressivepioneerxn--55qw42gracingdatingvotingvikinglivinggivingxn--bck1b9a5dre4cbrotherweatherjoburg\u0641\u0644\u0633\u0637\u064A\u0646lplfinancialxn--clchc0ea0b2g2a9gcdfutbolschoolsocialglobaldentalwoodsidechanelairtelmatteltravelrealtorwebcamstream\u0C2D\u0C3E\u0C30\u0C24\u0C4Dunicomalstomxn--nodexn--6frz82gmuseumfurniturexn--rvc1e0am3exn--mix891faccenturexn--11b4c3dismailineustardiscountquebeccomsecclinicservicesxn--y9a3aqxn--c1avgswatchchurchsearch\u0627\u0644\u0627\u0631\u062F\u0646marketingcontacthealthmonashshoujisanofitaipeiamericanexpresssuzuki\u30A2\u30DE\u30BE\u30F3\u30AF\u30E9\u30A6\u30C9\u30DD\u30A4\u30F3\u30C8bharti\u30B0\u30FC\u30B0\u30EBxn--mgberp4a5d4armemorialxn--1qqw23alondonmormoninstitutevisionbostonnortoncouponmaisonamazonvirginberlindesigndurbanolayannissananquanxihuanhitachikaufengardenreisenbayerntechnologydatsunxn--90a3aclatinocasinostudiophysioxn--ngbe9e0apharmacytattootaobaoaramcoexpertreportabbottdirectselectimamatfairwindspictettargetmarketintuittravelersinsurancecreditdupontryukyusuppliesxn--tckwebnpparibasschmidtmerckmsdyodobashirestaurantbridgestonecricketxn--fpcrj9c3dbostikbroadwayattorneylefrakemerckxn--fiq228c5hscareersfarmerswinnersflowersxn--wgbh1cguitarsxn--54b7fta0ccxn--p1acfmakeupgalluplandroverxn--kcrx77d1x4agoldpointbauhausxn--mgbayh7gpahiphopplaystationxn--mgba3a4fraxn--eckvdtc9dhyundaixn--gckr3f0fistanbulticketsmarketsflightschintaireviewsxn--3e0b707ewindowsxn--fiqz9sfinancialxn--fzys8d69uvgm\u0627\u0628\u0648\u0638\u0628\u064Adiscoverreview\u09AC\u09BE\u0982\u09B2\u09BExn--5su34j936bgsgmoscowobserverapartments\u0434\u0435\u0442\u0438\u0627\u0631\u0627\u0645\u0643\u0648\u0441\u0430\u0439\u0442eurovisionxn--i1b6b1a6a2exn--xkc2dl3a5ee0h\u062A\u0648\u0646\u0633\u0645\u0648\u0642\u0639\u0628\u0627\u0631\u062A\u0680\u0627\u0631\u062A\u0634\u0628\u0643\u0629\u0639\u0645\u0627\u0646\u0628\u064A\u062A\u0643\u0639\u0631\u0627\u0642readkredbondlandbandfundfoodprodgoldfordtubecafesafelifeggeeieeefreefagepagegugezonewinememenamegamesaleablebikenikelikecarecbreherefiresaveloveliveblueartedatesitevotecaseluxebofamodaltdaasdatiaayogasinavanashiaasiajavabbvatevavivadatazaraarpacasavisasncfprofmaifsurfgolfdvagsongbingpingwangkpmggoogblogpohlfailcooldellcalldeallidlsarlfilmteamroomfarmimdbarabclubhdfcicbchsbcgmbhrichtechfishdishcashminiernikddiaudiwikimobitaxicitikiwidesiqponskinloanakdnwienopenporncerntownimmolimoolloinfonicofidolegosaxozeroaerovivoautovotomotofastbestresthostpostnextlgbtchatseatgiftmeetdietreitmintrentgentspotscotguruitausohumenucyoubanklinkpinkdclktalksilkbookseekworkrsvpaarpjeepshopcoophelpcamppccwshowbeerstarruhrflirweirhaircarsparsjprshausplusnewstipstoysjobskidsfanspicsdocsxboxamexsexynavycitysonyarmyallybabyplaydeliverybuzzgbizlamborghiniphilips\u0DBD\u0D82\u0D9A\u0DCF\u0CAD\u0CBE\u0CB0\u0CA4fitnessexpresslanxesspfizercenterwalterlawyersoccercareerkosherbrokerlockerdealerdoctorauthorxn--mgbqly7c0a67fbcverm\xF6gensberatungjaguarxn--pssy2uxn--hxt814eflickrrepairrogersairbusxn--mgbai9a5eva00beventsyachtsxn--t60b56a\u09AD\u09BE\u09F0\u09A4\u09AD\u09BE\u09B0\u09A4\u092D\u093E\u0930\u0924\u092D\u093E\u0930\u094B\u0924viajeshermeshughesxn--j1aef\u0938\u0902\u0917\u0920\u0928villas\u0B2D\u0B3E\u0B30\u0B24claimshotels\u0AAD\u0ABE\u0AB0\u0AA4zapposphotosjuegoscondostatamotorsgratistennis\u0A2D\u0A3E\u0A30\u0A24tkmaxxtjmaxxschaeffleryandexxn--80aswgrealtysafetybeautyluxuryxn--3ds443gsupplyfamilyxn--o3cw4hhockeysydneyxn--90aenissayalipayenergycomputeragencyxn--rovu88b\u96FB\u8A0A\u76C8\u79D1xn--gecrj9cstatefarmaccountantaquarelleolayangroup\u9999\u683C\u91CC\u62C9xn--p1ai\u7EC4\u7EC7\u673A\u6784xn--1ck2e1bxn--mgbt3dhdschwarz\u0645\u0648\u0631\u064A\u062A\u0627\u0646\u064A\u0627abudhabinowruzkomatsufujitsuhospitalxn--80asehdbxn--mgbtf8flxn--j6w193gxn--yfro4i67oprudentialxn--flw351ecruisescoursesrecipesxn--e1a4cferrarixn--ses554gxn--wgbl6awatchesstaplessinglesxn--mgbcpq6gpa1axn--otu796dpropertiescreditunionxn--mgbah1a3hjkrdstockholmhisamitsu\u0627\u0644\u0633\u0639\u0648\u062F\u064A\u0629stcgroupdomainsoriginscouponsbloombergclubmedfroganslimitedxn--80aqecdr1aexposedinternationalequipmentbarclaycardxn--q7ce6axn--mgbi4ecexpprotectionassociatesconstructionxn--cck2b3bxn--45q11candroidfoundation\u05D9\u05E9\u05E8\u05D0\u05DCxn--mgbca7dzdocliniqueboutiqueengineerxn--qxa6asystemsfirmdalefashionauctionxn--nqv7finfinitirentalsreliancetradingweddingfishinghostinggentingbookingcookingxn--3hcrj9cgraingerxn--czrs0tdemocratsamsungyokohamaxn--h2breg3evexn--nyqy26alundbeckmelbournevacationssolutionsfrontierxn--vermgensberatung-pwbmanagementxn--cg4bkixn--mgb2ddeslincolnhamburgsandvikcoromantblockbusterairforcebarefootxn--4dbrk0ceinvestmentsfeedbackcommunityxn--ngbrx\u0627\u0644\u0628\u062D\u0631\u064A\u0646diamondsamsterdamhealthcareredumbrellaxn--mxtq1mxn--2scrj9cagakhanxn--mgbpl2fh\u043A\u0430\u0442\u043E\u043B\u0438\u043Acaravan\u0B9A\u0BBF\u0B99\u0BCD\u0B95\u0BAA\u0BCD\u0BAA\u0BC2\u0BB0\u0BCDrichardlimortgageamericanfamilyxn--fzc2c9e2cscholarshipssaarlandxn--imr513nvlaanderensamsclubgoodyearkitchen\u0B87\u0BA8\u0BCD\u0BA4\u0BBF\u0BAF\u0BBEweatherchannelallfinanzxn--kput3i\u0627\u0644\u0633\u0639\u0648\u062F\u06CC\u06C3xn--90aisxn--efvy88h\u0627\u0644\u062C\u0632\u0627\u0626\u0631xn--mgbaam7a8hexchangejpmorganxn--tiq49xqyjfidelitysecurityxn--mk1bu44cwanggouxn--fiq64bxn--6qq986b3xlxn--mgbbh1a71exn--80ao21amarshallsxn--5tzm5gtravelerspanasoniclatrobeyoutubeaccountantsxn--rhqv96gxn--cckwcxetdanalyticsxn--ygbi2ammx\u0628\u0627\u0632\u0627\u0631\u0628\u06BE\u0627\u0631\u062A\u0633\u0648\u0631\u064A\u0629organicfresenius\u0633\u0648\u0631\u064A\u0627xn--9krt00axn--qcka1pmcxn--jlq480n2rgdeloittesciencefinancexn--jvr189mxn--30rr7yhomesensehotmailbaseballfootballleclercboehringerxn--q9jyb4cxn--mix082f\u0627\u0644\u064A\u0645\u0646\u0647\u0645\u0631\u0627\u0647politie\u0633\u0648\u062F\u0627\u0646\u0627\u064A\u0631\u0627\u0646\u0627\u06CC\u0631\u0627\u0646netflixyamaxunxn--lgbbat1ad8jcollegestoragecapetowncolognekerrypropertiesxn--mgbgu82axn--ogbpf8flxn--czru2dwhoswhociprianilasallexn--g2xx48cforsalebanamexaudiblexn--vermgensberater-ctbxn--zfr164bericssonvanguardxn--45brj9cindustriestheatremarriottxn--3bst00mcomparexn--mgberp4a5d4a87gcapitaldigital\u0627\u0644\u0645\u063A\u0631\u0628barcelonashangrilaxn--d1alfcalvinkleinwwwcitysapporokawasakinagoyasendaikobekitakyushuyokohamackjp";
  var rulesRoot = 664;
  var exceptionsRoot = 668;
  var numberOfNodes = nodeFlags.length;
  var numberOfEdges = edgeLength.length;
  var edgeOffset = new Uint32Array(numberOfEdges);
  var edgeHash = new Uint32Array(numberOfEdges);
  var wildcardEdge = new Int32Array(numberOfNodes).fill(-1);
  for (let node = 0, offset = 0; node < numberOfNodes; node += 1) {
    for (let edge = edgeStart[node]; edge < edgeStart[node + 1]; edge += 1) {
      edgeOffset[edge] = offset;
      const end = offset + edgeLength[edge];
      let hash = 5381;
      for (let i = end - 1; i >= offset; i -= 1) {
        hash = hash * 33 ^ labelText.charCodeAt(i);
      }
      edgeHash[edge] = hash >>> 0;
      if (edgeLength[edge] === 1 && labelText.charCodeAt(offset) === 42) {
        wildcardEdge[node] = edge;
      }
      offset = end;
    }
  }
  var matchNode = -1;
  var matchStart = 0;
  var matchEnd = 0;
  function labelEquals(edge, hostname, start, length) {
    if (edgeLength[edge] !== length) {
      return false;
    }
    const offset = edgeOffset[edge];
    for (let i = 0; i < length; i += 1) {
      if (labelText.charCodeAt(offset + i) !== hostname.charCodeAt(start + i)) {
        return false;
      }
    }
    return true;
  }
  function findEdge(node, hash, hostname, start, length) {
    let lo = edgeStart[node];
    let hi = edgeStart[node + 1];
    while (lo < hi) {
      const mid = lo + hi >>> 1;
      const value = edgeHash[mid];
      if (value < hash) {
        lo = mid + 1;
      } else if (value > hash) {
        hi = mid;
      } else {
        for (let e = mid; e >= lo && edgeHash[e] === hash; e -= 1) {
          if (labelEquals(e, hostname, start, length))
            return e;
        }
        for (let e = mid + 1; e < hi && edgeHash[e] === hash; e += 1) {
          if (labelEquals(e, hostname, start, length))
            return e;
        }
        return -1;
      }
    }
    return -1;
  }
  function walk(hostname, root, allowedMask) {
    let node = root;
    let end = hostname.length;
    let hash = 5381;
    matchNode = -1;
    for (let i = hostname.length - 1; i >= 0; i -= 1) {
      const code = hostname.charCodeAt(i);
      if (code === 46) {
        const start = i + 1;
        let edge2 = findEdge(node, hash >>> 0, hostname, start, end - start);
        if (edge2 === -1 && end !== start) {
          edge2 = wildcardEdge[node];
        }
        if (edge2 === -1) {
          return matchNode !== -1;
        }
        node = edgeChild[edge2];
        if ((nodeFlags[node] & allowedMask) !== 0) {
          matchNode = node;
          matchStart = start;
          matchEnd = end;
        }
        end = i;
        hash = 5381;
      } else {
        hash = hash * 33 ^ code;
      }
    }
    let edge = findEdge(node, hash >>> 0, hostname, 0, end);
    if (edge === -1 && end !== 0) {
      edge = wildcardEdge[node];
    }
    if (edge !== -1) {
      node = edgeChild[edge];
      if ((nodeFlags[node] & allowedMask) !== 0) {
        matchNode = node;
        matchStart = 0;
        matchEnd = end;
      }
    }
    return matchNode !== -1;
  }
  function suffixLookup(hostname, options, out) {
    if (fast_path_default(hostname, options, out)) {
      return false;
    }
    const allowedMask = (options.allowPrivateDomains ? 2 : 0) | (options.allowIcannDomains ? 1 : 0);
    if (walk(hostname, exceptionsRoot, allowedMask)) {
      out.isIcann = (nodeFlags[matchNode] & 1) !== 0;
      out.isPrivate = (nodeFlags[matchNode] & 2) !== 0;
      out.publicSuffix = hostname.slice(matchEnd + 1);
      return true;
    }
    if (walk(hostname, rulesRoot, allowedMask)) {
      out.isIcann = (nodeFlags[matchNode] & 1) !== 0;
      out.isPrivate = (nodeFlags[matchNode] & 2) !== 0;
      out.publicSuffix = hostname.slice(matchStart);
      return false;
    }
    out.isIcann = false;
    out.isPrivate = false;
    const lastDot = hostname.lastIndexOf(".");
    out.publicSuffix = lastDot === -1 ? hostname : hostname.slice(lastDot + 1);
    return false;
  }
  var RESULT = getEmptyResult();
  function parse(url, options) {
    return parseImpl(url, 5, suffixLookup, options, getEmptyResult());
  }
  function parseDomainHost(hostname) {
    const host = hostname.trim().toLowerCase().replace(/\.$/, "");
    const result = parse(host, { allowPrivateDomains: true });
    return {
      registeredDomain: result.domain || host,
      publicSuffix: result.publicSuffix,
      subdomainCount: result.subdomain ? result.subdomain.split(".").filter(Boolean).length : 0
    };
  }

  // extension/engine/idn.js
  function decodeLabel(label) {
    if (!label.startsWith("xn--")) return label;
    const input = label.slice(4);
    const output = [];
    const delimiter = input.lastIndexOf("-");
    let position = delimiter >= 0 ? delimiter + 1 : 0;
    if (delimiter >= 0) {
      for (let index = 0; index < delimiter; index++) output.push(input.charCodeAt(index));
    }
    let codePoint = 128;
    let offset = 0;
    let bias = 72;
    const digit = (character) => {
      const code = character.charCodeAt(0);
      if (code >= 48 && code <= 57) return code - 22;
      if (code >= 65 && code <= 90) return code - 65;
      if (code >= 97 && code <= 122) return code - 97;
      throw new Error("Invalid Punycode digit");
    };
    const adapt = (delta, points, first) => {
      delta = first ? Math.floor(delta / 700) : Math.floor(delta / 2);
      delta += Math.floor(delta / points);
      let nextBias = 0;
      while (delta > 455) {
        delta = Math.floor(delta / 35);
        nextBias += 36;
      }
      return nextBias + Math.floor(36 * delta / (delta + 38));
    };
    while (position < input.length) {
      const previousOffset = offset;
      let multiplier = 1;
      for (let base = 36; ; base += 36) {
        if (position >= input.length) throw new Error("Truncated Punycode label");
        const value = digit(input[position++]);
        offset += value * multiplier;
        const threshold = base <= bias ? 1 : base >= bias + 26 ? 26 : base - bias;
        if (value < threshold) break;
        multiplier *= 36 - threshold;
        if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(multiplier)) throw new Error("Punycode overflow");
      }
      const points = output.length + 1;
      bias = adapt(offset - previousOffset, points, previousOffset === 0);
      codePoint += Math.floor(offset / points);
      offset %= points;
      if (codePoint > 1114111 || codePoint >= 55296 && codePoint <= 57343) throw new Error("Invalid Unicode code point");
      output.splice(offset++, 0, codePoint);
    }
    return String.fromCodePoint(...output);
  }
  function decodePunycodeHostname(hostname) {
    return hostname.split(".").map((label) => {
      try {
        return decodeLabel(label);
      } catch {
        return label;
      }
    }).join(".");
  }

  // extension/engine/urlAnalysis.js
  function extractUrlFeatures(rawUrl) {
    const signals = [];
    let cleanUrl = rawUrl.trim();
    if (!/^(https?|ftp):\/\//i.test(cleanUrl)) {
      cleanUrl = "https://" + cleanUrl;
    }
    let parsed;
    try {
      parsed = new URL(cleanUrl);
    } catch {
      try {
        parsed = new URL("https://" + cleanUrl.replace(/^[a-z][a-z0-9+.-]*:\/\//i, ""));
      } catch {
        parsed = new URL("https://invalid-url-format.local");
      }
    }
    const protocol = parsed.protocol.replace(":", "").toLowerCase();
    const hostname = parsed.hostname.toLowerCase();
    const path = parsed.pathname;
    const query = parsed.search;
    const port = parsed.port;
    const ipv4Pattern = /^(\d{1,3}\.){3}\d{1,3}$/;
    const hexIpPattern = /^0x[0-9a-f]+$/i;
    const intIpPattern = /^\d{8,12}$/;
    const isIpv4 = ipv4Pattern.test(hostname);
    const isIpv6 = hostname.startsWith("[") && hostname.endsWith("]");
    const isHexOrInt = hexIpPattern.test(hostname) || intIpPattern.test(hostname);
    const isIpAddress = isIpv4 || isIpv6 || isHexOrInt;
    if (isIpAddress && hostname !== "127.0.0.1" && hostname !== "localhost" && hostname !== "[::1]") {
      signals.push({
        id: "SIGNAL_IP_HOST",
        category: "URL_STRUCTURE",
        type: "IP_ADDRESS_HOSTNAME",
        severity: "HIGH",
        weight: 45,
        title: "IP Address Used as Hostname",
        description: `Website uses a direct IP address (${hostname}) instead of a standard registered domain name. Legitimate web services rarely use raw IP addresses for user-facing web pages.`,
        confidence: 0.95,
        evidence: { hostname }
      });
    }
    const isPunycode = hostname.split(".").some((part) => part.startsWith("xn--"));
    let decodedPunycode;
    if (isPunycode) {
      decodedPunycode = decodePunycodeHostname(hostname);
      signals.push({
        id: "SIGNAL_PUNYCODE_IDN",
        category: "URL_STRUCTURE",
        type: "IDN_PUNYCODE_DETECTED",
        severity: "HIGH",
        weight: 35,
        title: "Internationalized Domain Name (Punycode / IDN)",
        description: `Domain contains Punycode encoded characters (${hostname}). Attackers frequently use IDN characters to craft visual lookalikes of popular domains.`,
        confidence: 0.9,
        evidence: { hostname, decodedPunycode }
      });
    }
    const rawAuthority = rawUrl.trim().replace(/^[a-z][a-z0-9+.-]*:\/\//i, "").split(/[\/?#]/, 1)[0];
    const rawHostPort = rawAuthority.slice(rawAuthority.lastIndexOf("@") + 1);
    const rawHost = rawHostPort.startsWith("[") ? rawHostPort.slice(0, rawHostPort.indexOf("]") + 1) : rawHostPort.replace(/:\d+$/, "");
    const hasNonAsciiInHost = /[^\u0000-\u007F]/.test(rawHost);
    if (hasNonAsciiInHost && !isPunycode) {
      signals.push({
        id: "SIGNAL_NON_ASCII_DOMAIN",
        category: "URL_STRUCTURE",
        type: "NON_ASCII_HOST_CHARS",
        severity: "HIGH",
        weight: 40,
        title: "Non-ASCII Characters in Hostname",
        description: "Hostname contains raw Unicode characters outside standard ASCII, which is a common homograph attack technique.",
        confidence: 0.95,
        evidence: { hostname: rawHost }
      });
    }
    const domainParts = hostname.split(".").filter(Boolean);
    const { registeredDomain: effectiveDomain, subdomainCount } = parseDomainHost(hostname);
    const tld = domainParts.length > 0 ? domainParts[domainParts.length - 1] : "";
    if (subdomainCount >= 3) {
      const depthPenalty = Math.min(20, (subdomainCount - 2) * 8);
      signals.push({
        id: "SIGNAL_EXCESSIVE_SUBDOMAINS",
        category: "URL_STRUCTURE",
        type: "EXCESSIVE_SUBDOMAINS",
        severity: subdomainCount >= 4 ? "HIGH" : "MEDIUM",
        weight: 20 + depthPenalty,
        title: `Excessive Subdomain Depth (${subdomainCount} subdomains)`,
        description: `Hostname contains ${subdomainCount} subdomains. Phishing sites frequently stack multiple subdomains (e.g. login.paypal.com.attacker.xyz) to deceive mobile users.`,
        confidence: 0.85,
        evidence: { subdomainCount, effectiveDomain, fullHost: hostname }
      });
    }
    const hasUserinfo = Boolean(parsed.username || parsed.password) || rawAuthority.includes("@");
    if (hasUserinfo) {
      signals.push({
        id: "SIGNAL_USERINFO_SPOOF",
        category: "URL_STRUCTURE",
        type: "USERINFO_AUTHENTICATION_SPOOF",
        severity: "CRITICAL",
        weight: 60,
        title: 'Deceptive User Authentication "@" Spoof',
        description: 'URL contains an "@" symbol in the authority segment. Browsers treat preceding text as user credentials and navigate to the domain after the "@", disguising the actual destination.',
        confidence: 0.98,
        evidence: { rawUrl }
      });
    }
    const hasSuspiciousPort = port !== "" && SUSPICIOUS_PORTS.includes(port);
    if (hasSuspiciousPort) {
      signals.push({
        id: "SIGNAL_SUSPICIOUS_PORT",
        category: "URL_STRUCTURE",
        type: "SUSPICIOUS_NON_STANDARD_PORT",
        severity: "MEDIUM",
        weight: 22,
        title: `Non-Standard Network Port (:${port})`,
        description: `Website runs on port ${port} instead of standard HTTP (80) or HTTPS (443). Phishing kits frequently host payloads on non-standard ports to evade enterprise filters.`,
        confidence: 0.8,
        evidence: { port }
      });
    }
    if (protocol === "http" && hostname !== "localhost" && hostname !== "127.0.0.1" && hostname !== "[::1]") {
      signals.push({
        id: "SIGNAL_INSECURE_HTTP",
        category: "URL_STRUCTURE",
        type: "UNENCRYPTED_HTTP_PROTOCOL",
        severity: "LOW",
        weight: 15,
        title: "Unencrypted HTTP Connection",
        description: "Website does not enforce TLS encryption (HTTPS). Any login credentials or personal data entered can be intercepted in transit.",
        confidence: 0.9,
        evidence: { protocol }
      });
    }
    const hasHighRiskTld = HIGH_RISK_TLDS.includes(tld);
    if (hasHighRiskTld) {
      signals.push({
        id: "SIGNAL_HIGH_RISK_TLD",
        category: "URL_STRUCTURE",
        type: "HIGH_RISK_TOP_LEVEL_DOMAIN",
        severity: "LOW",
        weight: 12,
        title: `High-Risk Top Level Domain (.${tld})`,
        description: `Domain uses .${tld}, a TLD statistically associated with high volumes of automated spam and disposable phishing campaigns.`,
        confidence: 0.7,
        evidence: { tld }
      });
    }
    const searchTokens = (hostname + "/" + path).toLowerCase().split(/[^a-z0-9]+/);
    const matchedKeywords = [];
    for (const kw of SUSPICIOUS_KEYWORDS) {
      if (searchTokens.includes(kw)) {
        matchedKeywords.push(kw);
      }
    }
    if (matchedKeywords.length >= 2) {
      const isMainDomainKeyword = matchedKeywords.includes(effectiveDomain.split(".")[0]);
      const hostnameTerms = hostname.toLowerCase().split(/[^a-z0-9]+/);
      const weight = matchedKeywords.filter((kw) => hostnameTerms.includes(kw)).length >= 2 ? isMainDomainKeyword ? 18 : 28 : 0;
      signals.push({
        id: "SIGNAL_SUSPICIOUS_KEYWORDS",
        category: "URL_STRUCTURE",
        type: "SECURITY_KEYWORDS_DENSITY",
        severity: matchedKeywords.length >= 3 ? "MEDIUM" : "LOW",
        weight,
        title: `High Security Keyword Density (${matchedKeywords.length} terms)`,
        description: `Security-related URL terms: [${matchedKeywords.slice(0, 4).join(", ")}]. Normal authentication paths can contain these terms; path terms alone do not increase risk.`,
        confidence: 0.75,
        evidence: { matchedKeywords }
      });
    }
    const hyphenCount = (hostname.match(/-/g) || []).length;
    const dotCount = (hostname.match(/\./g) || []).length;
    if (rawUrl.length > 120) {
      signals.push({
        id: "SIGNAL_EXCESSIVE_URL_LENGTH",
        category: "URL_STRUCTURE",
        type: "ANOMALOUS_URL_LENGTH",
        severity: "LOW",
        weight: 10,
        title: `Excessive URL Length (${rawUrl.length} chars)`,
        description: "The overall URL is unusually long, which is often used in obfuscated phishing links to push the actual host off mobile address bars.",
        confidence: 0.65,
        evidence: { length: rawUrl.length }
      });
    }
    if (hyphenCount >= 3) {
      signals.push({
        id: "SIGNAL_EXCESSIVE_HYPHENS",
        category: "URL_STRUCTURE",
        type: "EXCESSIVE_HYPHENATION",
        severity: "LOW",
        weight: 14,
        title: `Excessive Domain Hyphenation (${hyphenCount} hyphens)`,
        description: "Domain uses multiple hyphens to chain brand names with deceptive security words (e.g. paypal-security-update-center).",
        confidence: 0.75,
        evidence: { hyphenCount }
      });
    }
    const entropy = calculateEntropy(hostname);
    if (entropy > 4.1 && hostname.length > 16 && !isIpAddress) {
      signals.push({
        id: "SIGNAL_HIGH_ENTROPY_HOST",
        category: "URL_STRUCTURE",
        type: "RANDOMIZED_DGA_HOSTNAME",
        severity: "MEDIUM",
        weight: 24,
        title: "High Character Entropy (Randomized Hostname)",
        description: "Hostname has an unusually high degree of randomness, characteristic of Domain Generation Algorithms (DGAs) used by automated botnets and phishing infrastructure.",
        confidence: 0.8,
        evidence: { entropy: entropy.toFixed(2) }
      });
    }
    const features = {
      protocol,
      hostname,
      path,
      query,
      port,
      isIpAddress,
      isPunycode,
      decodedPunycode,
      hasNonAsciiInHost,
      subdomainCount,
      domainParts,
      tld,
      hasUserinfo,
      hasSuspiciousPort,
      hasHighRiskTld,
      suspiciousKeywords: matchedKeywords,
      length: rawUrl.length,
      entropy,
      hyphenCount,
      dotCount
    };
    return { features, signals };
  }
  function calculateEntropy(str) {
    if (!str) return 0;
    const len = str.length;
    const frequencies = {};
    for (let i = 0; i < len; i++) {
      const char = str[i];
      frequencies[char] = (frequencies[char] || 0) + 1;
    }
    let entropy = 0;
    for (const char in frequencies) {
      const p = frequencies[char] / len;
      entropy -= p * Math.log2(p);
    }
    return entropy;
  }

  // extension/engine/brandIdentity.js
  var KNOWN_BRANDS = [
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
  var FREE_HOSTING_PROVIDERS = {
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
      const origin2 = httpOrigin(form.action);
      if (!origin2 || !allowed.includes(origin2) || form.method.toUpperCase() !== "POST") return false;
      const host = new URL(origin2).hostname;
      return matchesBrandHost(host, candidate.canonicalDomains) && !sharedHost(host) || (candidate.knownAuthDomains ?? []).some((domain) => httpOrigin("https://" + domain) === origin2);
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

  // extension/engine/typosquatting.js
  var COMPOUND_LOGIN_TERMS = /* @__PURE__ */ new Set([
    "account",
    "accountlogin",
    "auth",
    "billing",
    "checkout",
    "id",
    "login",
    "payment",
    "portal",
    "recover",
    "security",
    "secure",
    "signin",
    "support",
    "update",
    "validation",
    "verification",
    "verify",
    "wallet"
  ]);
  function hasEmbeddedBrand(tokens, brand, name) {
    if (tokens.length > 1 && tokens.includes(name)) return true;
    return tokens.some((token) => {
      if (token.startsWith(name)) {
        return COMPOUND_LOGIN_TERMS.has(token.slice(name.length)) || token !== name && brand.keywords.some((keyword) => keyword.toLowerCase() === token);
      }
      return token.endsWith(name) && COMPOUND_LOGIN_TERMS.has(token.slice(0, -name.length));
    });
  }
  function normalizeVisualSubstitutions(text) {
    let normalized = "";
    let i = 0;
    while (i < text.length) {
      if (i + 1 < text.length) {
        const twoChar = text.substring(i, i + 2);
        if (HOMOGLYPH_MAP[twoChar]) {
          normalized += HOMOGLYPH_MAP[twoChar];
          i += 2;
          continue;
        }
      }
      const singleChar = text[i];
      normalized += HOMOGLYPH_MAP[singleChar] || singleChar;
      i++;
    }
    return normalized;
  }
  function damerauLevenshteinDistance(source, target) {
    const srcLen = source.length;
    const tgtLen = target.length;
    if (srcLen === 0) return tgtLen;
    if (tgtLen === 0) return srcLen;
    const matrix = [];
    for (let i = 0; i <= srcLen; i++) {
      matrix[i] = [i];
    }
    for (let j = 0; j <= tgtLen; j++) {
      matrix[0][j] = j;
    }
    for (let i = 1; i <= srcLen; i++) {
      for (let j = 1; j <= tgtLen; j++) {
        const cost = source[i - 1] === target[j - 1] ? 0 : 1;
        matrix[i][j] = Math.min(
          matrix[i - 1][j] + 1,
          // deletion
          matrix[i][j - 1] + 1,
          // insertion
          matrix[i - 1][j - 1] + cost
          // substitution
        );
        if (i > 1 && j > 1 && source[i - 1] === target[j - 2] && source[i - 2] === target[j - 1]) {
          matrix[i][j] = Math.min(matrix[i][j], matrix[i - 2][j - 2] + cost);
        }
      }
    }
    return matrix[srcLen][tgtLen];
  }
  function analyzeTyposquatting(hostname, customBrands) {
    const signals = [];
    const brands = customBrands && customBrands.length > 0 ? customBrands : DEFAULT_PROTECTED_BRANDS;
    const cleanHost = hostname.toLowerCase();
    const provider = sharedHost(cleanHost);
    const hostParts = cleanHost.split(".").filter(Boolean);
    if (hostParts.length === 0) {
      return { signals, isLegitimateBrand: false };
    }
    for (const brand of brands) {
      for (const canonical of brand.canonicalDomains) {
        if (!provider && (cleanHost === canonical || cleanHost.endsWith("." + canonical))) {
          return {
            signals: [],
            targetBrand: brand,
            isLegitimateBrand: true
          };
        }
      }
    }
    let matchedBrand;
    const candidateSegments = provider ? hostParts.slice(0, -provider.split(".").length) : hostParts.slice(0, -1);
    const normalizedCandidateSegments = candidateSegments.map((s) => normalizeVisualSubstitutions(s));
    for (const brand of brands) {
      const brandName = brand.id.toLowerCase();
      const brandDisplay = brand.name;
      for (let sIdx = 0; sIdx < candidateSegments.length; sIdx++) {
        const rawSegment = candidateSegments[sIdx];
        const normSegment = normalizedCandidateSegments[sIdx];
        if (normSegment === brandName && rawSegment !== brandName) {
          matchedBrand = brand;
          signals.push({
            id: `SIGNAL_HOMOGLYPH_${brand.id.toUpperCase()}`,
            category: "TYPOSQUATTING",
            type: "HOMOGLYPH_SUBSTITUTION",
            severity: "CRITICAL",
            weight: 65,
            title: `Visual Homoglyph Impersonation (${brandDisplay})`,
            description: `Segment "${rawSegment}" visually mimics protected brand "${brandDisplay}" using character substitution (normalized: "${normSegment}").`,
            confidence: 0.98,
            evidence: {
              brand: brandDisplay,
              spoofedSegment: rawSegment,
              normalized: normSegment
            }
          });
          break;
        }
        const subTokens = rawSegment.split(/[-_]/);
        const spoofedToken = subTokens.find((token) => token !== brandName && normalizeVisualSubstitutions(token) === brandName);
        if (spoofedToken) {
          matchedBrand = brand;
          signals.push({
            id: `SIGNAL_HOMOGLYPH_TOKEN_${brand.id.toUpperCase()}`,
            category: "TYPOSQUATTING",
            type: "HOMOGLYPH_SUBSTITUTION",
            severity: "CRITICAL",
            weight: 60,
            title: `Visual Homoglyph Token Impersonation (${brandDisplay})`,
            description: `Token "${spoofedToken}" within domain mimics protected brand "${brandDisplay}".`,
            confidence: 0.95,
            evidence: {
              brand: brandDisplay,
              spoofedToken,
              normalized: brandName
            }
          });
          continue;
        }
        if (hasEmbeddedBrand(subTokens, brand, brandName)) {
          matchedBrand = brand;
          signals.push({
            id: `SIGNAL_EMBEDDED_BRAND_${brand.id.toUpperCase()}`,
            category: "TYPOSQUATTING",
            type: "BRAND_COMBOSQUATTING",
            severity: "HIGH",
            weight: 48,
            title: `Unauthorized Brand Combosquatting (${brandDisplay})`,
            description: `Domain contains the brand name "${brandName}" embedded inside an unregistered host segment ("${rawSegment}"). Official services host on canonical root domains.`,
            confidence: 0.92,
            evidence: {
              brand: brandDisplay,
              embeddedInSegment: rawSegment
            }
          });
          break;
        }
        if (rawSegment.length >= 4 && brandName.length >= 4) {
          const dist = damerauLevenshteinDistance(rawSegment, brandName);
          if (dist === 1) {
            matchedBrand = brand;
            signals.push({
              id: `SIGNAL_TYPOSQUAT_D1_${brand.id.toUpperCase()}`,
              category: "TYPOSQUATTING",
              type: "TYPOSQUAT_DISTANCE_1",
              severity: "HIGH",
              weight: 52,
              title: `High-Confidence Typosquat (${brandDisplay})`,
              description: `Domain segment "${rawSegment}" is only 1 edit away from official brand "${brandName}". This closely matches common user keyboard slips.`,
              confidence: 0.94,
              evidence: {
                brand: brandDisplay,
                segment: rawSegment,
                editDistance: 1
              }
            });
            break;
          } else if (dist === 2 && rawSegment.length >= 6) {
            matchedBrand = brand;
            signals.push({
              id: `SIGNAL_TYPOSQUAT_D2_${brand.id.toUpperCase()}`,
              category: "TYPOSQUATTING",
              type: "TYPOSQUAT_DISTANCE_2",
              severity: "MEDIUM",
              weight: 35,
              title: `Potential Typosquat Variant (${brandDisplay})`,
              description: `Domain segment "${rawSegment}" is 2 edits away from brand "${brandName}".`,
              confidence: 0.8,
              evidence: {
                brand: brandDisplay,
                segment: rawSegment,
                editDistance: 2
              }
            });
            break;
          }
        }
      }
    }
    return {
      signals,
      targetBrand: matchedBrand,
      isLegitimateBrand: false
    };
  }

  // extension/engine/formDestinations.js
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

  // extension/engine/formAnalysis.js
  function evaluateFormSecurity(pageUrl, formMeta, loginProviders = {}) {
    const signals = [];
    if (!formMeta) return signals;
    const httpUrl = (value, base) => {
      try {
        const url = new URL(value, base);
        return ["http:", "https:"].includes(url.protocol) ? url : null;
      } catch {
        return null;
      }
    };
    const page = httpUrl(pageUrl) ?? httpUrl("https://" + pageUrl);
    const approved = approvedProviders(page?.href, loginProviders);
    const pageHost = page?.hostname ?? "";
    const submissions = (formMeta.suspiciousForms || []).flatMap((form) => {
      if (!(form.hasSensitiveField ?? form.hasPasswordField) || form.hasHttpDestination === false || form.method.toUpperCase() === "DIALOG") return [];
      const destination = httpUrl(form.action, page?.href);
      return destination ? [{ form, destination }] : [];
    });
    if (formMeta.hasPasswordInput) {
      signals.push({
        id: "SIGNAL_PASSWORD_INPUT_PRESENT",
        category: "DOM_SECURITY",
        type: "CREDENTIAL_INPUT_FIELD",
        severity: "LOW",
        weight: 15,
        title: "Credential / Password Entry Field Present",
        description: "The webpage presents a password or credential entry field, indicating an active authentication surface.",
        confidence: 0.95
      });
    }
    if (formMeta.hasCreditCardInput || formMeta.hasSsnInput) {
      signals.push({
        id: "SIGNAL_FINANCIAL_INPUT_PRESENT",
        category: "DOM_SECURITY",
        type: "FINANCIAL_DATA_COLLECTION",
        severity: "MEDIUM",
        weight: 25,
        title: "Payment or Identity Data Input Field Present",
        description: "Page contains input fields explicitly requesting credit card numbers, CVVs, or Social Security numbers.",
        confidence: 0.9
      });
    }
    const insecureForms = submissions.filter(
      ({ destination }) => destination.protocol === "http:"
    );
    if (insecureForms.length > 0) {
      signals.push({
        id: "SIGNAL_INSECURE_FORM_ACTION",
        category: "DOM_SECURITY",
        type: "INSECURE_HTTP_FORM_SUBMISSION",
        severity: "HIGH",
        weight: 40,
        title: "Form Submits Credentials Over Insecure HTTP",
        description: "Form submission endpoint uses unencrypted HTTP protocol. Entered data can be intercepted by network eavesdroppers.",
        confidence: 0.95,
        evidence: {
          insecureFormsCount: insecureForms.length
        }
      });
    }
    const rogueCrossOriginForms = submissions.filter(
      ({ destination }) => page && destination.origin !== page.origin && !(destination.protocol === "https:" && approved.includes(destination.origin))
    );
    if (rogueCrossOriginForms.length > 0) {
      signals.push({
        id: "CROSS_ORIGIN_CREDENTIAL_HARVESTER",
        category: "DOM_SECURITY",
        type: "CROSS_ORIGIN_CREDENTIAL_HARVESTER",
        severity: "CRITICAL",
        weight: 60,
        title: "Cross-Origin Credential Form Action (Data Drop)",
        description: "The form targets a different origin that is not approved for this page. Verify the destination before submitting.",
        confidence: 0.96,
        evidence: {
          pageHost,
          crossOriginActions: [
            ...new Set(
              rogueCrossOriginForms.map(
                ({ destination }) => destination.origin
              )
            )
          ]
        }
      });
    }
    if (submissions.some(
      ({ form }) => form.method.toUpperCase() === "GET" && (form.hasSubmittableSensitiveField === true || form.hasSubmittableSensitiveField === void 0 && form.hasSubmittablePasswordField !== false)
    )) {
      signals.push({
        id: "SIGNAL_PASSWORD_FORM_GET",
        category: "DOM_SECURITY",
        type: "PASSWORD_FORM_GET_SUBMISSION",
        severity: "MEDIUM",
        weight: 25,
        title: "Sensitive form is configured for GET",
        description: "Native submission could put a named sensitive field in the URL. JavaScript may override submission; transmission has not been confirmed.",
        confidence: 0.7
      });
    }
    const observed = /* @__PURE__ */ new Set();
    if (page && (formMeta.hasPasswordInput || formMeta.hasCreditCardInput || formMeta.hasSsnInput || formMeta.has2FAInput)) {
      for (const raw of formMeta.observedDestinations ?? []) {
        const dest = httpUrl(raw);
        if (dest && (dest.protocol === "http:" || dest.origin !== page.origin && !approved.includes(dest.origin))) {
          observed.add(dest.origin);
        }
      }
    }
    if (observed.size) {
      signals.push({
        id: "SIGNAL_POTENTIAL_JS_CREDENTIAL_SUBMISSION",
        category: "DOM_SECURITY",
        type: "POTENTIAL_JS_CREDENTIAL_SUBMISSION",
        severity: "LOW",
        weight: 0,
        confidence: 0.55,
        title: "External request observed on a page with a sensitive form",
        description: "This request may be unrelated to the form; its contents were not inspected.",
        evidence: {
          destinations: [...observed]
        }
      });
    }
    if (formMeta.hasHiddenCredentialFields) {
      signals.push({
        id: "SIGNAL_EXCESSIVE_HIDDEN_FIELDS",
        category: "DOM_SECURITY",
        type: "SUSPICIOUS_HIDDEN_FORM_FIELDS",
        severity: "LOW",
        weight: 12,
        title: "Excessive Hidden State Fields in Auth Form",
        description: "Authentication form includes numerous hidden fields, often utilized by phishing kits to pass stolen session and campaign tracker tags.",
        confidence: 0.7
      });
    }
    if (formMeta.has2FAInput) {
      signals.push({
        id: "SIGNAL_2FA_INTERCEPTION",
        category: "DOM_SECURITY",
        type: "2FA_OTP_INTERCEPTION_FIELD",
        severity: "MEDIUM",
        weight: 20,
        title: "Two-Factor / Passcode Request Field",
        description: "Page requests OTP authentication tokens, 2FA codes, or cryptocurrency seed phrases.",
        confidence: 0.85
      });
    }
    return signals;
  }

  // extension/engine/socialEngineering.js
  function evaluateSocialEngineering(metadata) {
    const signals = [];
    if (!metadata) return signals;
    if (metadata.hasFakeTechSupportLanguage) {
      signals.push({
        id: "SIGNAL_SOCENG_TECH_SUPPORT",
        category: "SOCIAL_ENGINEERING",
        type: "FAKE_TECH_SUPPORT_SCAM",
        severity: "CRITICAL",
        weight: 35,
        title: "Deceptive Tech Support / Scareware Language",
        description: "Page contains language simulating system security warnings or demanding immediate phone calls to support lines.",
        evidence: { phrases: metadata.detectedPhrases },
        confidence: 0.92
      });
    }
    if (metadata.hasAccountSuspensionNotice || metadata.hasUrgencyLanguage) {
      signals.push({
        id: "SIGNAL_SOCENG_URGENCY",
        category: "SOCIAL_ENGINEERING",
        type: "COERCIVE_URGENCY_WARNING",
        severity: "HIGH",
        weight: 22,
        title: "Coercive Urgency or Account Suspension Threat",
        description: "Page uses artificial deadlines or suspension threats to coerce rapid user action without verification.",
        evidence: { phrases: metadata.detectedPhrases },
        confidence: 0.85
      });
    }
    if (metadata.hasCredentialVerificationPrompt) {
      signals.push({
        id: "SIGNAL_SOCENG_CREDENTIAL_LURE",
        category: "SOCIAL_ENGINEERING",
        type: "CREDENTIAL_VERIFICATION_LURE",
        severity: "MEDIUM",
        weight: 18,
        title: "Deceptive Credential / Identity Verification Request",
        description: "Page prompts the visitor to re-enter sensitive passwords, passcodes, or recovery phrases under the guise of account verification.",
        evidence: { phrases: metadata.detectedPhrases },
        confidence: 0.82
      });
    }
    if (metadata.hasPaymentUrgency) {
      signals.push({
        id: "SIGNAL_SOCENG_PAYMENT_URGENCY",
        category: "SOCIAL_ENGINEERING",
        type: "PAYMENT_BILLING_URGENCY",
        severity: "HIGH",
        weight: 24,
        title: "Urgent Payment / Billing Problem Claim",
        description: "Page claims an urgent payment failure, unpaid delivery fee, or billing disruption requiring immediate card details.",
        evidence: { phrases: metadata.detectedPhrases },
        confidence: 0.88
      });
    }
    if (metadata.hasPrizeOrRewardClaim) {
      signals.push({
        id: "SIGNAL_SOCENG_PRIZE_LURE",
        category: "SOCIAL_ENGINEERING",
        type: "PRIZE_REWARD_LURE",
        severity: "HIGH",
        weight: 25,
        title: "Prize / Reward Social Engineering Lure",
        description: "Page presents an unsolicited lottery win, gift card, or reward claim designed to elicit personal details.",
        evidence: { phrases: metadata.detectedPhrases },
        confidence: 0.86
      });
    }
    return signals;
  }

  // extension/engine/downloads.js
  var EXECUTABLE_EXTENSIONS = /* @__PURE__ */ new Set([
    "exe",
    "msi",
    "scr",
    "bat",
    "cmd",
    "vbs",
    "ps1",
    "iso",
    "img",
    "jar",
    "apk",
    "dmg",
    "pkg"
  ]);
  function evaluateDownloadContext(context) {
    const signals = [];
    if (!context) return signals;
    const ext = (context.fileExtension || "").toLowerCase().replace(/^\./, "");
    const isExec = EXECUTABLE_EXTENSIONS.has(ext);
    if (context.originRiskScore >= 70 || context.isDangerousOrigin) {
      signals.push({
        id: "SIGNAL_DOWNLOAD_DANGEROUS_ORIGIN",
        category: "DOWNLOAD_SECURITY",
        type: "DOWNLOAD_FROM_HIGH_RISK_PAGE",
        severity: "CRITICAL",
        weight: 35,
        title: "Download Initiated from High-Risk Website",
        description: `The file "${context.filename}" was initiated from a website evaluated as high-risk (${context.originRiskScore}/100). PhishGuard warns against opening untrusted files from lookalike origins.`,
        evidence: {
          filename: context.filename,
          originRisk: context.originRiskScore,
          originUrl: context.originUrl
        },
        confidence: 0.95
      });
    } else if (context.originRiskScore >= 40) {
      signals.push({
        id: "SIGNAL_DOWNLOAD_SUSPICIOUS_ORIGIN",
        category: "DOWNLOAD_SECURITY",
        type: "DOWNLOAD_FROM_SUSPICIOUS_PAGE",
        severity: "HIGH",
        weight: 20,
        title: "Download Initiated from Suspicious Origin",
        description: `The download "${context.filename}" originates from a page with suspicious security signals.`,
        evidence: {
          filename: context.filename,
          originRisk: context.originRiskScore
        },
        confidence: 0.85
      });
    }
    if (isExec && context.originRiskScore >= 30) {
      signals.push({
        id: "SIGNAL_DOWNLOAD_EXECUTABLE_UNTRUSTED",
        category: "DOWNLOAD_SECURITY",
        type: "EXECUTABLE_DOWNLOAD_UNTRUSTED_SOURCE",
        severity: "HIGH",
        weight: 25,
        title: "Executable File Download from Untrusted Source",
        description: `The file "${context.filename}" is an executable format (.${ext}) triggered from an unverified domain.`,
        evidence: {
          filename: context.filename,
          extension: ext
        },
        confidence: 0.9
      });
    }
    return signals;
  }

  // extension/engine/redirectAnalysis.js
  function relatedRoute(data, page, providers) {
    try {
      if (data.hopCount !== data.hops.length || data.hasShortener || data.hasUrlShortener) return null;
      const end = new URL(page);
      const hops = data.hops.map((h) => new URL(h.url));
      if (hops[0].href !== new URL(data.initialUrl).href || hops[hops.length - 1].href !== new URL(data.finalUrl).href || new URL(data.finalUrl).origin !== end.origin) return null;
      const approved = approvedProviders(end.origin, providers);
      const site = parseDomainHost(end.hostname).registeredDomain;
      let related = false;
      for (const hop of hops) {
        if (hop.protocol !== "https:" || hop.username || hop.password || KNOWN_URL_SHORTENERS.some((s) => hop.hostname === s || hop.hostname.endsWith("." + s))) return null;
        if (hop.origin === end.origin || approved.includes(hop.origin)) continue;
        if (hop.port !== end.port || parseDomainHost(hop.hostname).registeredDomain !== site) return null;
        related = true;
      }
      return related ? "same-site" : "same-origin or approved";
    } catch {
      return null;
    }
  }
  function analyzeRedirectChain(redirectData, currentPage = "", providers = {}, isLogin = Boolean(currentPage)) {
    const signals = [];
    if (!redirectData || !redirectData.hops || redirectData.hops.length <= 1) {
      return signals;
    }
    const hopCount = redirectData.hopCount || redirectData.hops.length;
    if (hopCount >= 3) {
      const route = currentPage && relatedRoute(redirectData, currentPage, isLogin ? providers : {});
      if (route) {
        if (route === "same-site") signals.push({
          id: isLogin ? "SIGNAL_RELATED_LOGIN_REDIRECT" : "SIGNAL_RELATED_SITE_REDIRECT",
          category: "REDIRECT_CHAIN",
          type: "MULTI_HOP_REDIRECT_CHAIN",
          severity: "LOW",
          weight: 6,
          confidence: 0.5,
          title: isLogin ? "Login navigation across related HTTPS origins" : "Navigation across related HTTPS origins",
          description: "The chain includes a related subdomain. Form destinations are verified separately.",
          evidence: { hopCount }
        });
        return signals;
      }
      signals.push({
        id: "SIGNAL_LONG_REDIRECT_CHAIN",
        category: "REDIRECT_CHAIN",
        type: "MULTI_HOP_REDIRECT_CHAIN",
        severity: hopCount >= 4 ? "HIGH" : "MEDIUM",
        weight: hopCount >= 4 ? 30 : 22,
        title: `Multi-Hop Navigation Redirect Chain (${hopCount} hops)`,
        description: `Navigation included ${hopCount} recorded locations. Verify the destination before entering sensitive data.`,
        confidence: 0.88,
        evidence: {
          hopCount,
          hops: redirectData.hops.map((h) => h.url)
        }
      });
    }
    let initialHost = "";
    try {
      const parsed = new URL(redirectData.initialUrl);
      initialHost = parsed.hostname.toLowerCase();
    } catch {
      initialHost = redirectData.initialUrl;
    }
    const isShortener = KNOWN_URL_SHORTENERS.some((s) => initialHost === s || initialHost.endsWith("." + s));
    if (isShortener) {
      signals.push({
        id: "SIGNAL_SHORTENER_REDIRECT",
        category: "REDIRECT_CHAIN",
        type: "URL_SHORTENER_INTERMEDIARY",
        severity: "LOW",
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

  // extension/engine/reputation.js
  function checkDomainReputation(domain, customAllowlist, customBlocklist) {
    const allowlist = customAllowlist || DEFAULT_ALLOWLIST;
    const blocklist = customBlocklist || DEMO_KNOWN_MALICIOUS_DOMAINS;
    const cleanDomain = domain.toLowerCase().trim();
    const signals = [];
    for (const blocked of blocklist) {
      const cleanBlocked = blocked.toLowerCase().trim();
      if (cleanDomain === cleanBlocked || cleanDomain.endsWith("." + cleanBlocked)) {
        signals.push({
          id: "SIGNAL_KNOWN_MALICIOUS_REPUTATION",
          category: "REPUTATION",
          type: "KNOWN_THREAT_DATABASE_HIT",
          severity: "CRITICAL",
          weight: 95,
          title: "Known Threat / Phishing Database Match",
          description: `Domain (${cleanDomain}) matches an active malicious entry in the local threat intelligence blocklist (${cleanBlocked}).`,
          confidence: 0.99,
          evidence: {
            matchedEntry: cleanBlocked,
            domain: cleanDomain
          }
        });
        return {
          isAllowlisted: false,
          isBlocklisted: true,
          matchedDomain: cleanBlocked,
          signals
        };
      }
    }
    for (const allowed of allowlist) {
      const cleanAllowed = allowed.toLowerCase().trim();
      if (cleanDomain === cleanAllowed || cleanDomain.endsWith("." + cleanAllowed)) {
        return {
          isAllowlisted: true,
          isBlocklisted: false,
          matchedDomain: cleanAllowed,
          signals: []
        };
      }
    }
    return {
      isAllowlisted: false,
      isBlocklisted: false,
      signals: []
    };
  }

  // extension/engine/timeline.js
  function formatEventTime(timestamp) {
    const d = new Date(timestamp);
    return d.toTimeString().split(" ")[0] || "";
  }
  function finalizeSecurityTimeline(analysis, correlationReason, tabChange) {
    const assessment = analysis.timeline.find((event) => event.type === "RISK_CALC");
    if (!assessment) return analysis.timeline;
    const events = analysis.timeline.filter((event) => event.type !== "RISK_CALC");
    if (tabChange) {
      events.push({
        id: `ev_tab_change_${tabChange.timestamp}`,
        timestamp: tabChange.timestamp,
        timeString: formatEventTime(tabChange.timestamp),
        type: "TABNABBING",
        title: tabChange.phishingEvidence ? "Tabnabbing Warning" : "Background Tab Changed",
        description: tabChange.description,
        severity: tabChange.phishingEvidence ? "HIGH" : "LOW"
      });
    }
    events.sort((a, b) => a.timestamp - b.timestamp);
    const timestamp = Math.max(Date.now(), events.at(-1)?.timestamp ?? assessment.timestamp);
    events.push({
      ...assessment,
      timestamp,
      timeString: formatEventTime(timestamp),
      title: `Assessment Completed: ${analysis.score}/100 (${analysis.verdict.replace(/_/g, " ")})`,
      description: correlationReason ?? assessment.description,
      severity: analysis.severity
    });
    return events;
  }
  function buildSecurityTimeline(params) {
    const events = [];
    const baseTime = params.timestamp;
    const isHttps = params.url.startsWith("https:");
    events.push({
      id: `ev_nav_${baseTime}`,
      timestamp: baseTime,
      timeString: formatEventTime(baseTime),
      type: "NAVIGATION",
      title: "Page Navigation Observed",
      description: `Navigated to ${params.domain} (${isHttps ? "HTTPS Encrypted" : "Unencrypted HTTP"}).`,
      severity: isHttps ? "SAFE" : "HIGH"
    });
    if (params.redirectData && params.redirectData.hopCount > 1) {
      events.push({
        id: `ev_redir_${baseTime}`,
        timestamp: baseTime,
        timeString: formatEventTime(baseTime),
        type: "REDIRECT_CHAIN",
        title: `${params.redirectData.hopCount}-Hop Navigation Redirect`,
        description: `Observed redirect chain transition from ${params.redirectData.initialUrl.slice(0, 45)}...`,
        severity: params.redirectData.hasUrlShortener ? "MEDIUM" : "LOW"
      });
    }
    if (params.isAllowlisted) {
      events.push({
        id: `ev_rep_${baseTime}`,
        timestamp: baseTime,
        timeString: formatEventTime(baseTime),
        type: "DOMAIN_EVAL",
        title: "Trusted Domain Verified",
        description: `Domain is verified in local trusted allowlist catalog.`,
        severity: "SAFE"
      });
    } else if (params.isBlocklisted) {
      events.push({
        id: `ev_rep_${baseTime}`,
        timestamp: baseTime,
        timeString: formatEventTime(baseTime),
        type: "DOMAIN_EVAL",
        title: "Known Threat Match Flagged",
        description: `Domain matched local security threat intelligence database.`,
        severity: "CRITICAL"
      });
    } else {
      const typoSignals = params.signals.filter((s) => s.category === "TYPOSQUATTING");
      if (typoSignals.length > 0) {
        for (const sig of typoSignals) {
          events.push({
            id: `ev_typo_${sig.id}_${baseTime}`,
            timestamp: baseTime,
            timeString: formatEventTime(baseTime),
            type: "DOMAIN_EVAL",
            title: sig.title,
            description: sig.description,
            severity: sig.severity
          });
        }
      } else {
        events.push({
          id: `ev_domain_${baseTime}`,
          timestamp: baseTime,
          timeString: formatEventTime(baseTime),
          type: "DOMAIN_EVAL",
          title: "Domain Structure Inspected",
          description: `URL authority, entropy, and character mappings evaluated.`,
          severity: "SAFE"
        });
      }
    }
    if (params.formMeta) {
      if (params.formMeta.hasPasswordInput) {
        events.push({
          id: `ev_form_pwd_${baseTime}`,
          timestamp: baseTime,
          timeString: formatEventTime(baseTime),
          type: "FORM_SECURITY",
          title: "Credential Entry Form Detected",
          description: "Page contains active password/authentication input fields.",
          severity: "LOW"
        });
      }
      const crossOriginForms = (params.formMeta.suspiciousForms || []).filter((f) => f.isCrossOrigin && f.hasPasswordField);
      if (crossOriginForms.length > 0) {
        events.push({
          id: `ev_form_cross_${baseTime}`,
          timestamp: baseTime,
          timeString: formatEventTime(baseTime),
          type: "FORM_SECURITY",
          title: "Cross-Origin Form Target Flagged",
          description: `Form posts credentials to an external host: ${crossOriginForms[0].action.slice(0, 45)}...`,
          severity: "CRITICAL"
        });
      }
    }
    if (params.socialMeta && params.socialMeta.detectedPhrases.length > 0) {
      events.push({
        id: `ev_soc_${baseTime}`,
        timestamp: baseTime,
        timeString: formatEventTime(baseTime),
        type: "SOCIAL_ENGINEERING",
        title: "Coercive Social Engineering Cue",
        description: `Observed: ${params.socialMeta.detectedPhrases.slice(0, 2).join("; ")}`,
        severity: "HIGH"
      });
    }
    if (params.downloadContext) {
      events.push({
        id: `ev_down_${baseTime}`,
        timestamp: baseTime,
        timeString: formatEventTime(baseTime),
        type: "DOWNLOAD_CONTEXT",
        title: "File Download Initiated",
        description: `File "${params.downloadContext.filename}" download triggered from current tab context.`,
        severity: params.downloadContext.isDangerousOrigin ? "CRITICAL" : "MEDIUM"
      });
    }
    events.push({
      id: `ev_calc_${baseTime}`,
      timestamp: baseTime,
      timeString: formatEventTime(baseTime),
      type: "RISK_CALC",
      title: `Assessment Completed: ${params.score}/100 (${params.verdict.replace("_", " ")})`,
      description: params.score < 20 ? "Clean baseline security posture affirmed." : `${params.signals.length} security signal(s) evaluated.`,
      severity: params.severity
    });
    return events;
  }

  // extension/engine/riskScoring.js
  function analyzePageSecurity(rawUrl, formMetadata, redirectData, customSettings, socialMeta, downloadContext) {
    const startTime = performance.now();
    const settings = { ...DEFAULT_SETTINGS, ...customSettings };
    let domain = "";
    try {
      const parsed = new URL(rawUrl.startsWith("http") ? rawUrl : "https://" + rawUrl);
      domain = parsed.hostname.toLowerCase();
    } catch {
      domain = rawUrl.toLowerCase();
    }
    if (settings.protectionEnabled === false) {
      const timeline2 = buildSecurityTimeline({
        url: rawUrl,
        domain,
        timestamp: Date.now(),
        score: 0,
        verdict: "SAFE",
        severity: "SAFE",
        signals: [],
        isAllowlisted: true
      });
      return {
        url: rawUrl,
        domain,
        timestamp: Date.now(),
        score: 0,
        severity: "SAFE",
        verdict: "SAFE",
        signals: [],
        evidenceItems: [],
        timeline: timeline2,
        reasons: ["PhishGuard real-time protection is currently disabled by user configuration."],
        scanDurationMs: Math.round(performance.now() - startTime),
        features: {
          reputation: { isAllowlisted: false, isBlocklisted: false }
        }
      };
    }
    const reputation = settings.enableReputationLayer ? checkDomainReputation(domain, settings.allowlist, settings.blocklist) : { isAllowlisted: false, isBlocklisted: false, signals: [] };
    const { features: urlFeatures, signals: urlSignals } = settings.enableUrlAnalysis ? extractUrlFeatures(rawUrl) : { features: void 0, signals: [] };
    const typosquatResult = settings.enableTyposquatting ? analyzeTyposquatting(domain, settings.protectedBrands) : { signals: [], targetBrand: void 0, isLegitimateBrand: false };
    const pageTitle = formMetadata?.pageTitle || "";
    const visibleHeadings = socialMeta?.visibleHeadingsSample || [];
    const brandEval = evaluateBrandImpersonation(
      domain,
      pageTitle,
      visibleHeadings,
      formMetadata,
      socialMeta,
      void 0,
      rawUrl,
      settings.loginProviders
    );
    const brandMismatchWeight = 40;
    const brandSignals = [];
    if (brandEval && !brandEval.isOfficial) {
      if (brandEval.isFreeHostingAbuse) {
        brandSignals.push({
          id: "SIGNAL_BRAND_FREE_HOSTING",
          category: "TYPOSQUATTING",
          type: "BRAND_IMPERSONATION_FREE_HOSTING",
          severity: "CRITICAL",
          weight: 50,
          title: `${brandEval.brand.name} Impersonation on Free Hosting`,
          description: `The website presents ${brandEval.brand.name} branding on third-party cloud infrastructure (${brandEval.freeHostingProvider}) rather than official ${brandEval.brand.canonicalDomains[0]}.`,
          confidence: 0.98,
          evidence: {
            brand: brandEval.brand.name,
            identityEvidence: brandEval.identityEvidence,
            freeHostingProvider: brandEval.freeHostingProvider,
            domain
          }
        });
      } else {
        brandSignals.push({
          id: "SIGNAL_BRAND_MISMATCH",
          category: "TYPOSQUATTING",
          type: "BRAND_DOMAIN_MISMATCH",
          severity: "HIGH",
          weight: brandMismatchWeight,
          title: `Brand Domain Mismatch (${brandEval.brand.name})`,
          description: `Page appears to represent ${brandEval.brand.name}, but hostname (${domain}) does not match official ${brandEval.brand.canonicalDomains[0]}.`,
          confidence: 0.95,
          evidence: {
            brand: brandEval.brand.name,
            identityEvidence: brandEval.identityEvidence,
            domain
          }
        });
      }
    }
    const formSignals = settings.enableDomAnalysis && formMetadata ? evaluateFormSecurity(rawUrl, formMetadata, settings.loginProviders) : [];
    const socialSignals = settings.enableSocialEngineering && socialMeta ? evaluateSocialEngineering(socialMeta) : [];
    const downloadSignals = settings.enableDownloadContext && downloadContext ? evaluateDownloadContext(downloadContext) : [];
    const redirectSignals = settings.enableRedirectAnalysis && redirectData ? analyzeRedirectChain(redirectData, rawUrl, settings.loginProviders, Boolean(settings.enableDomAnalysis && formMetadata?.hasPasswordInput)) : [];
    const allSignals = [
      ...reputation.signals,
      ...urlSignals,
      ...typosquatResult.signals,
      ...brandSignals,
      ...formSignals,
      ...socialSignals,
      ...downloadSignals,
      ...redirectSignals
    ];
    if (!brandSignals.length && socialMeta?.creditedProvider && formSignals.some((s) => s.type === "PASSWORD_FORM_GET_SUBMISSION")) {
      allSignals.unshift({
        id: "SIGNAL_PROVIDER_MISMATCH",
        category: "TYPOSQUATTING",
        type: "BRAND_PROVIDER_MISMATCH",
        severity: "HIGH",
        weight: brandMismatchWeight,
        title: "Brand provider mismatch (" + socialMeta.creditedProvider + ")",
        description: domain + " credits " + socialMeta.creditedProvider + " on a sensitive GET form. Verify the sign-in destination. Impersonation is unconfirmed.",
        confidence: 0.5,
        evidence: { provider: socialMeta.creditedProvider, domain }
      });
    }
    const hasTyposquatOrHomoglyph = typosquatResult.signals.some(
      (s) => s.type === "HOMOGLYPH_SUBSTITUTION" || s.type === "TYPOSQUAT_DISTANCE_1" || s.type === "BRAND_COMBOSQUATTING"
    ) || brandSignals.length > 0;
    const hasCredentialField = formSignals.some(
      (s) => s.type === "CREDENTIAL_INPUT_FIELD" || s.type === "FINANCIAL_DATA_COLLECTION"
    ) || formMetadata?.hasPasswordInput || formMetadata?.hasCreditCardInput || formMetadata?.has2FAInput;
    const isIpAddress = urlSignals.some((s) => s.type === "IP_ADDRESS_HOSTNAME");
    const isCrossOriginHarvest = formSignals.some((s) => s.type === "CROSS_ORIGIN_CREDENTIAL_HARVESTER");
    const isSuspiciousTld = urlSignals.some((s) => s.type === "HIGH_RISK_TOP_LEVEL_DOMAIN");
    const hasSocialUrgency = socialSignals.some(
      (s) => s.type === "COERCIVE_URGENCY_WARNING" || s.type === "FAKE_TECH_SUPPORT_SCAM"
    );
    if (hasTyposquatOrHomoglyph && hasCredentialField) {
      allSignals.push({
        id: "SIGNAL_COMPOUND_TYPO_LOGIN",
        category: "TYPOSQUATTING",
        type: "COMPOUND_SPOOF_LOGIN_RISK",
        severity: "CRITICAL",
        weight: COMPOUND_PENALTY_TYPOSQUAT_LOGIN,
        title: "Active Credential Form on Lookalike / Impersonated Domain",
        description: "The webpage combines a brand lookalike or impersonated domain with an active authentication/verification form. This combination strongly correlates with phishing kit deployments.",
        confidence: 0.98
      });
    }
    if (isIpAddress && hasCredentialField) {
      allSignals.push({
        id: "SIGNAL_COMPOUND_IP_LOGIN",
        category: "DOM_SECURITY",
        type: "COMPOUND_IP_LOGIN_RISK",
        severity: "CRITICAL",
        weight: COMPOUND_PENALTY_IP_LOGIN,
        title: "Credential Entry Requested on Direct IP Hostname",
        description: "The website requests sensitive user authentication credentials while hosted on a bare IP address rather than a registered secure domain.",
        confidence: 0.97
      });
    }
    if (isCrossOriginHarvest && isSuspiciousTld) {
      allSignals.push({
        id: "SIGNAL_COMPOUND_CROSS_TLD",
        category: "DOM_SECURITY",
        type: "COMPOUND_CROSS_TLD_RISK",
        severity: "HIGH",
        weight: COMPOUND_PENALTY_CROSS_ORIGIN,
        title: "Cross-Origin Form on High-Risk TLD",
        description: "Form submission transfers data across domains on an unregistered/high-risk top-level domain.",
        confidence: 0.9
      });
    }
    if (hasSocialUrgency && hasCredentialField) {
      allSignals.push({
        id: "SIGNAL_COMPOUND_SOCENG_LOGIN",
        category: "SOCIAL_ENGINEERING",
        type: "COMPOUND_SOCENG_LOGIN_RISK",
        severity: "CRITICAL",
        weight: COMPOUND_PENALTY_SOCENG_LOGIN,
        title: "Coercive Urgency Combined with Credential Request",
        description: "The page combines coercive suspension/urgency language with sensitive login or credential inputs.",
        confidence: 0.95
      });
    }
    let baseScore = allSignals.reduce((sum, s) => sum + s.weight, 0);
    const isOfficialBrand = typosquatResult.isLegitimateBrand || brandEval && brandEval.isOfficial;
    if (isOfficialBrand && (!brandEval || brandEval.isOfficial)) {
      baseScore = Math.round(baseScore * LEGITIMATE_BRAND_DAMPENER_FACTOR);
    }
    const multiplier = SENSITIVITY_MULTIPLIERS[settings.detectionSensitivity] || 1;
    const rawScore = Math.round(baseScore * multiplier);
    const score = Math.max(0, Math.min(100, rawScore));
    let severity = "SAFE";
    let verdict = "SAFE";
    if (score >= 80) {
      severity = "CRITICAL";
      verdict = "DANGEROUS";
    } else if (score >= 60) {
      severity = "HIGH";
      verdict = "HIGH_RISK";
    } else if (score >= 40) {
      severity = "MEDIUM";
      verdict = "SUSPICIOUS";
    } else if (score >= 20) {
      severity = "LOW";
      verdict = "LOW_RISK";
    } else {
      severity = "SAFE";
      verdict = "SAFE";
    }
    const evidenceItems = allSignals.map((sig) => ({
      id: sig.id,
      category: sig.category,
      severity: sig.severity,
      weight: sig.weight,
      summary: sig.title,
      explanation: sig.description
    }));
    const reasons = [];
    if (reputation.isBlocklisted) {
      reasons.push(`Domain is flagged on local threat blocklists (${reputation.matchedDomain}).`);
    }
    if (allSignals.length === 0) {
      reasons.push("No suspicious heuristics, typosquats, or deceptive form behaviors were detected.");
    } else {
      const topSignals = [...allSignals].sort((a, b) => b.weight - a.weight).slice(0, 4);
      for (const sig of topSignals) {
        reasons.push(sig.description);
      }
    }
    const timeline = buildSecurityTimeline({
      url: rawUrl,
      domain,
      timestamp: Date.now(),
      score,
      verdict,
      severity,
      signals: allSignals,
      formMeta: formMetadata,
      redirectData,
      socialMeta,
      downloadContext,
      isAllowlisted: reputation.isAllowlisted,
      isBlocklisted: reputation.isBlocklisted
    });
    const duration = Math.round(performance.now() - startTime);
    return {
      url: rawUrl,
      domain,
      timestamp: Date.now(),
      score,
      severity,
      verdict,
      signals: allSignals,
      evidenceItems,
      timeline,
      reasons,
      targetBrand: typosquatResult.isLegitimateBrand ? void 0 : typosquatResult.targetBrand,
      scanDurationMs: duration,
      features: {
        url: urlFeatures,
        form: formMetadata,
        social: socialMeta,
        redirect: redirectData,
        download: downloadContext,
        reputation: {
          isAllowlisted: reputation.isAllowlisted,
          isBlocklisted: reputation.isBlocklisted,
          matchedDomain: reputation.matchedDomain
        }
      }
    };
  }

  // extension/events/eventStore.js
  var MAX_EVENTS_PER_TAB = 50;
  var SecurityEventStore = class {
    constructor() {
      this.tabEvents = /* @__PURE__ */ new Map();
    }
    /**
     * Records a security event for a specific browser tab
     */
    recordEvent(event) {
      const tabId = event.tabId;
      if (!this.tabEvents.has(tabId)) {
        this.tabEvents.set(tabId, []);
      }
      const events = this.tabEvents.get(tabId);
      events.push(event);
      if (events.length > MAX_EVENTS_PER_TAB) {
        events.shift();
      }
    }
    /**
     * Retrieves all recorded security events for a tab in chronological order
     */
    getTabEvents(tabId) {
      return [...this.tabEvents.get(tabId) || []];
    }
    /**
     * Cleans up events when a tab is closed
     */
    clearTab(tabId) {
      this.tabEvents.delete(tabId);
    }
    /**
     * Returns the most recent events across all active tabs
     */
    getRecentEvents(limit = 20) {
      const allEvents = [];
      for (const events of this.tabEvents.values()) {
        allEvents.push(...events);
      }
      return allEvents.sort((a, b) => b.timestamp - a.timestamp).slice(0, limit);
    }
    /**
     * Returns whether any events of high or critical severity were recorded for this tab
     */
    hasHighSeverityEvents(tabId) {
      const events = this.tabEvents.get(tabId) || [];
      return events.some((e) => e.severity === "HIGH" || e.severity === "CRITICAL");
    }
  };
  var globalEventStore = new SecurityEventStore();

  // extension/events/networkEvents.js
  function createNetworkSecurityEvent(obs, hasActiveCredentialForm = false, loginProviders = {}) {
    let pageHostname = "";
    let destHostname = "";
    let pageOrigin = "";
    try {
      const pageParsed = new URL(obs.pageUrl.startsWith("http") ? obs.pageUrl : "https://" + obs.pageUrl);
      pageHostname = pageParsed.hostname.toLowerCase();
      pageOrigin = pageParsed.origin;
    } catch {
      pageHostname = obs.pageUrl.toLowerCase();
      pageOrigin = obs.pageUrl;
    }
    try {
      const destParsed = new URL(obs.requestUrl.startsWith("http") ? obs.requestUrl : "https://" + obs.requestUrl);
      destHostname = destParsed.hostname.toLowerCase();
    } catch {
      destHostname = obs.requestUrl.toLowerCase();
    }
    const destOrigin = httpOrigin(obs.requestUrl);
    const isCrossOrigin = !!destOrigin && pageOrigin !== destOrigin;
    const isTrustedFederated = approvedProviders(pageOrigin, loginProviders).includes(destOrigin ?? "");
    const isWrite = ["POST", "PUT", "PATCH"].includes(obs.method.toUpperCase());
    const sensitiveSubmissionPattern = false;
    const coincidentRequest = isCrossOrigin && isWrite && hasActiveCredentialForm && !isTrustedFederated;
    let severity = "SAFE";
    let eventType = "NETWORK_REQUEST_OBSERVED";
    let title = "Network Request Observed";
    let description = `${obs.method} request to ${destHostname}`;
    if (isTrustedFederated) {
      severity = "SAFE";
      eventType = "NETWORK_REQUEST_OBSERVED";
      title = `Legitimate approved provider Request`;
      description = `Authorized communication with trusted provider (${destHostname}).`;
    } else if (coincidentRequest) {
      severity = "LOW";
      eventType = "CROSS_ORIGIN_REQUEST_OBSERVED";
      title = "External request observed on a sensitive page";
      description = `Request to ${destHostname}; its contents were not inspected and it may be unrelated to the form.`;
    } else if (isCrossOrigin && isWrite) {
      severity = "MEDIUM";
      eventType = "CROSS_ORIGIN_REQUEST_OBSERVED";
      title = "Cross-Origin Form or Data Submission";
      description = `${obs.method} submission directed to external domain (${destHostname}) differing from page origin (${pageHostname}).`;
    } else if (isCrossOrigin) {
      severity = "LOW";
      eventType = "CROSS_ORIGIN_REQUEST_OBSERVED";
      title = "Cross-Origin Communication";
      description = `Sub-resource request to ${destHostname}.`;
    }
    return {
      id: `net_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      timestamp: obs.timeStamp || Date.now(),
      tabId: obs.tabId,
      frameId: obs.frameId,
      documentId: obs.documentId,
      pageUrl: obs.pageUrl,
      pageOrigin,
      type: eventType,
      severity,
      title,
      description,
      destinationHostname: destHostname,
      isSameOrigin: !isCrossOrigin,
      isCrossOrigin,
      method: obs.method.toUpperCase(),
      destinationUrl: obs.requestUrl,
      requestType: obs.type,
      sensitiveSubmissionPattern,
      evidence: {
        method: obs.method.toUpperCase(),
        destinationHostname: destHostname,
        pageHostname,
        isCrossOrigin,
        requestType: obs.type,
        sensitiveSubmissionPattern,
        isTrustedFederated
      }
    };
  }

  // extension/events/pageEvents.js
  function createPageBrandingEvent(input) {
    let hostname = "";
    let origin2 = "";
    try {
      const parsed = new URL(input.url.startsWith("http") ? input.url : "https://" + input.url);
      hostname = parsed.hostname.toLowerCase();
      origin2 = parsed.origin;
    } catch {
      hostname = input.url.toLowerCase();
      origin2 = input.url;
    }
    const registeredDomain = extractRegisteredDomain(hostname);
    const visibleTokens = [...input.headings || [], ...input.metaTokens || []];
    const candidate = inferBrandIdentity(hostname, input.title, visibleTokens, input.formMetadata);
    if (!candidate) {
      return null;
    }
    const mismatchEval = evaluateBrandDomainMismatch(hostname, candidate, input.formMetadata, input.url, input.loginProviders);
    if (!mismatchEval) {
      return null;
    }
    const isFreeHosting = mismatchEval.isFreeHostingAbuse;
    const isOfficial = mismatchEval.isOfficial;
    let severity = "SAFE";
    let eventType = "BRAND_IDENTITY_DETECTED";
    let title = `Verified ${candidate.candidateName} Domain`;
    let description = `Official authentic service for ${candidate.candidateName}.`;
    if (!isOfficial) {
      if (isFreeHosting) {
        severity = "CRITICAL";
        eventType = "FREE_HOSTING_DETECTED";
        title = `${candidate.candidateName} Impersonation on Free Hosting`;
        description = `Website displays ${candidate.candidateName} branding on third-party cloud platform (${mismatchEval.freeHostingProvider}) rather than official ${candidate.canonicalDomains[0]}.`;
      } else {
        severity = "HIGH";
        eventType = "DOMAIN_MISMATCH_DETECTED";
        title = `Brand Domain Mismatch (${candidate.candidateName})`;
        description = `Website claims to represent ${candidate.candidateName}, but hostname (${hostname}) does not match official domain (${candidate.canonicalDomains[0]}).`;
      }
    }
    return {
      id: `brand_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      timestamp: Date.now(),
      tabId: input.tabId,
      pageUrl: input.url,
      pageOrigin: origin2,
      type: eventType,
      severity,
      title,
      description,
      claimedBrandName: candidate.candidateName,
      canonicalDomains: candidate.canonicalDomains,
      currentHostname: hostname,
      currentRegisteredDomain: registeredDomain,
      isFreeHostingProvider: isFreeHosting,
      freeHostingProviderName: mismatchEval.freeHostingProvider,
      isOfficialDomain: isOfficial,
      brandTokensFound: candidate.evidence,
      pageTitle: input.title,
      evidence: {
        candidateName: candidate.candidateName,
        canonicalDomains: candidate.canonicalDomains,
        hostname,
        registeredDomain,
        isOfficial,
        isFreeHosting,
        freeHostingProvider: mismatchEval.freeHostingProvider,
        confidence: candidate.confidence,
        evidenceList: candidate.evidence
      }
    };
  }

  // extension/events/formEvents.js
  function createFormSecurityEvent(form) {
    const page = parseHttpUrl(form.pageUrl) ?? parseHttpUrl("https://" + form.pageUrl);
    const destination = form.hasHttpDestination === false || form.method.toUpperCase() === "DIALOG" ? null : form.action?.trim() ? parseHttpUrl(form.action, page?.href) : page;
    const pageHostname = page?.hostname ?? "";
    const pageOrigin = page?.origin ?? "";
    const actionHostname = destination?.hostname ?? "";
    const actionIsCrossOrigin = !!page && !!destination && destination.origin !== page.origin;
    const actionIsInsecure = destination?.protocol === "http:";
    let formType = "GENERIC";
    if (form.has2FAField) {
      formType = "VERIFICATION_2FA";
    } else if (form.hasCreditCardField) {
      formType = "PAYMENT";
    } else if (form.hasPasswordField) {
      formType = "LOGIN";
    } else if (form.hasEmailOrUserField) {
      formType = "REGISTRATION";
    }
    let severity = "LOW";
    let eventType = "CREDENTIAL_FORM_DETECTED";
    let title = "Form Detected";
    let description = `Standard ${formType} form present.`;
    if (actionIsCrossOrigin && (form.hasPasswordField || form.hasCreditCardField || form.has2FAField)) {
      severity = "CRITICAL";
      eventType = "CROSS_ORIGIN_FORM_ACTION";
      title = "Cross-Origin Credential Exfiltration Target";
      description = `Form collects sensitive credentials and targets a different origin (${destination?.origin}) from the page origin (${pageOrigin}).`;
    } else if (actionIsInsecure && (form.hasPasswordField || form.hasCreditCardField)) {
      severity = "HIGH";
      eventType = "INSECURE_FORM_DETECTED";
      title = "Insecure Unencrypted Credential Submission";
      description = "Form targets an unencrypted HTTP endpoint.";
    } else if (form.has2FAField) {
      severity = "MEDIUM";
      eventType = "VERIFICATION_CODE_FORM_DETECTED";
      title = "Two-Factor Verification Code Form";
      description = "Form requests one-time verification passcode (2FA / OTP).";
    } else if (form.hasCreditCardField) {
      severity = "MEDIUM";
      eventType = "PAYMENT_FORM_DETECTED";
      title = "Financial Payment Collection Form";
      description = "Form requests credit card or banking information.";
    } else if (form.hasPasswordField) {
      severity = "LOW";
      eventType = "CREDENTIAL_FORM_DETECTED";
      title = "Authentication Credential Form";
      description = "Form contains password input fields.";
    }
    return {
      id: `form_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      timestamp: Date.now(),
      tabId: form.tabId,
      pageUrl: form.pageUrl,
      pageOrigin,
      type: eventType,
      severity,
      title,
      description,
      formType,
      actionUrl: destination?.origin ?? "",
      actionHostname,
      actionIsCrossOrigin,
      actionIsInsecure,
      hasPasswordField: form.hasPasswordField,
      hasCreditCardField: form.hasCreditCardField,
      has2FAField: form.has2FAField,
      inputCount: form.inputCount,
      hiddenFieldCount: form.hiddenFieldCount,
      evidence: {
        formType,
        actionHostname,
        actionIsCrossOrigin,
        actionIsInsecure,
        hasPasswordField: form.hasPasswordField,
        hasCreditCardField: form.hasCreditCardField,
        has2FAField: form.has2FAField
      }
    };
  }

  // extension/background/tabnabbingTracker.js
  function compareSites(origin2, url) {
    const from = parseHttpUrl(origin2);
    const to = parseHttpUrl(url);
    if (!from || !to || from.hostname === to.hostname) return null;
    const normalizedFrom = new URL(from.origin);
    normalizedFrom.protocol = to.protocol;
    return isSameSite(normalizedFrom, to) ? null : { from: from.hostname, to: to.hostname };
  }
  function createTabnabbingTracker(storage) {
    const pending = /* @__PURE__ */ new Map();
    const key = (tabId) => `tabnabbing_${tabId}`;
    function update(tabId, change) {
      const id = key(tabId);
      const task = (pending.get(tabId) ?? Promise.resolve()).catch(() => {
      }).then(async () => {
        const state = (await storage.get(id))[id] ?? {};
        const next = change(state);
        if (next === null) {
          await storage.remove(id);
        } else if (next !== state) {
          await storage.set({ [id]: next });
        }
        return next;
      });
      pending.set(tabId, task);
      const clear = () => {
        if (pending.get(tabId) === task) pending.delete(tabId);
      };
      task.then(clear, clear);
      return task;
    }
    function leave(tabId, url) {
      return update(tabId, (state) => {
        const origin2 = parseHttpUrl(url)?.origin ?? state.visibleOrigin;
        return origin2 && !state.awayOrigin ? { ...state, awayOrigin: origin2 } : state;
      });
    }
    function observe(tabId, { url, active, clientRedirect = false, userNavigation = false }) {
      const observedAt = Date.now();
      return update(tabId, (state) => {
        const origin2 = parseHttpUrl(url)?.origin;
        if (!origin2) return { ...state, advisory: null };
        if (active && state.awayOrigin) return state;
        if (active) {
          return { visibleOrigin: origin2, advisory: state.advisory?.url === url ? state.advisory : null };
        }
        const change = !userNavigation && compareSites(state.awayOrigin ?? state.visibleOrigin, url);
        return {
          ...state,
          advisory: change ? { ...change, url, observedAt, observedAway: Boolean(state.awayOrigin), clientRedirect } : null
        };
      });
    }
    function returnTo(tabId, url) {
      const observedAt = Date.now();
      return update(tabId, (state) => {
        const origin2 = parseHttpUrl(url)?.origin;
        const change = compareSites(state.awayOrigin, url);
        return {
          visibleOrigin: origin2,
          advisory: change ? {
            ...change,
            url,
            observedAway: true,
            observedAt: state.advisory?.url === url ? state.advisory.observedAt ?? observedAt : observedAt
          } : state.advisory?.url === url ? state.advisory : null
        };
      });
    }
    return {
      leave,
      observe,
      returnTo,
      read: (tabId) => update(tabId, (state) => state).then((state) => state.advisory),
      remove: (tabId) => update(tabId, () => null)
    };
  }

  // extension/events/navigationEvents.js
  function createNavigationSecurityEvent(hop, hopsList = []) {
    let hostname = "";
    let origin2 = "";
    try {
      const parsed = new URL(hop.url.startsWith("http") ? hop.url : "https://" + hop.url);
      hostname = parsed.hostname.toLowerCase();
      origin2 = parsed.origin;
    } catch {
      hostname = hop.url.toLowerCase();
      origin2 = hop.url;
    }
    const hasShortener = hopsList.some((h) => {
      try {
        const u = new URL(h.startsWith("http") ? h : "https://" + h);
        return KNOWN_URL_SHORTENERS.some((s) => u.hostname.endsWith(s));
      } catch {
        return false;
      }
    });
    const hopCount = hopsList.length;
    let severity = "SAFE";
    let title = "Navigation Hop";
    let description = `Navigated to ${hostname}.`;
    if (hopCount >= 3 && hasShortener) {
      severity = "HIGH";
      title = "Multi-Hop Redirect Trampoline via URL Shortener";
      description = `Navigation passed through ${hopCount} redirect hops including intermediary URL shorteners.`;
    } else if (hopCount >= 3) {
      severity = "MEDIUM";
      title = "Multi-Hop Redirect Chain";
      description = `Navigation traversed ${hopCount} redirect hops.`;
    } else if (hasShortener) {
      severity = "LOW";
      title = "URL Shortener Redirection";
      description = `Link resolved through an intermediary URL shortening service.`;
    }
    return {
      id: `nav_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      timestamp: Date.now(),
      tabId: hop.tabId,
      pageUrl: hop.url,
      pageOrigin: origin2,
      type: hopCount > 1 ? "REDIRECT_HOP_OBSERVED" : "NAVIGATION_COMMITTED",
      severity,
      title,
      description,
      initialUrl: hopsList[0] || hop.url,
      redirectHopCount: hopCount,
      hasUrlShortener: hasShortener,
      hopDomains: hopsList.map((h) => {
        try {
          return new URL(h.startsWith("http") ? h : "https://" + h).hostname;
        } catch {
          return h;
        }
      }),
      evidence: {
        hopCount,
        hasShortener,
        hopsList
      }
    };
  }

  // extension/events/downloadEvents.js
  var EXECUTABLE_EXTENSIONS2 = [
    "exe",
    "msi",
    "bat",
    "cmd",
    "scr",
    "vbs",
    "js",
    "jar",
    "apk",
    "iso",
    "img",
    "vhd",
    "hta",
    "ps1",
    "wsf",
    "com",
    "pif"
  ];
  function createDownloadSecurityEvent(ctx) {
    const parts = ctx.filename.split(".");
    const ext = parts.length > 1 ? parts[parts.length - 1].toLowerCase() : "";
    const isExecutable = EXECUTABLE_EXTENSIONS2.includes(ext);
    let originOrigin = "";
    try {
      originOrigin = new URL(ctx.originUrl.startsWith("http") ? ctx.originUrl : "https://" + ctx.originUrl).origin;
    } catch {
      originOrigin = ctx.originUrl;
    }
    let severity = "LOW";
    let title = "File Download Triggered";
    let description = `Download initiated for ${ctx.filename}.`;
    if (isExecutable && ctx.originRiskScore >= 60) {
      severity = "CRITICAL";
      title = "Dangerous Executable Download on High-Risk Site";
      description = `An executable file (${ctx.filename}) was triggered from a high-risk or suspicious webpage (Risk: ${ctx.originRiskScore}/100).`;
    } else if (isExecutable) {
      severity = "MEDIUM";
      title = "Executable File Download";
      description = `Binary executable (${ctx.filename}) download initiated.`;
    }
    return {
      id: `dl_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      timestamp: Date.now(),
      tabId: ctx.tabId,
      pageUrl: ctx.originUrl,
      pageOrigin: originOrigin,
      type: "DOWNLOAD_TRIGGERED",
      severity,
      title,
      description,
      downloadId: ctx.downloadId,
      filename: ctx.filename,
      fileExtension: ext,
      downloadUrl: ctx.url,
      isExecutable,
      originRiskScore: ctx.originRiskScore,
      evidence: {
        filename: ctx.filename,
        fileExtension: ext,
        isExecutable,
        originRiskScore: ctx.originRiskScore
      }
    };
  }

  // extension/events/eventCorrelator.js
  function correlateSecurityEvents(input) {
    const { tabId, url, domain, events, isBlocklisted, matchedBlocklistDomain } = input;
    const timestamp = Date.now();
    const approved = approvedProviders(url, input.loginProviders);
    if (isBlocklisted) {
      return {
        tabId,
        url,
        domain,
        timestamp,
        score: 98,
        severity: "CRITICAL",
        verdict: "DANGEROUS",
        evidence: [{
          id: "EV_BLOCKLIST",
          type: "KNOWN_THREAT_DATABASE",
          severity: "CRITICAL",
          weight: 98,
          title: "Known Phishing Infrastructure Match",
          explanation: `Domain (${domain}) matches known malicious intelligence feed (${matchedBlocklistDomain || domain}).`
        }],
        reasons: [`Website matches confirmed phishing infrastructure database (${matchedBlocklistDomain || domain}).`],
        eventsCount: events.length,
        timeline: events
      };
    }
    const evidenceList = [];
    const reasons = [];
    const brandingEvents = events.filter(
      (e) => e.type === "BRAND_IDENTITY_DETECTED" || e.type === "DOMAIN_MISMATCH_DETECTED" || e.type === "FREE_HOSTING_DETECTED"
    );
    const formEvents = events.filter(
      (e) => e.type === "CREDENTIAL_FORM_DETECTED" || e.type === "PAYMENT_FORM_DETECTED" || e.type === "VERIFICATION_CODE_FORM_DETECTED" || e.type === "INSECURE_FORM_DETECTED" || e.type === "CROSS_ORIGIN_FORM_ACTION"
    );
    const networkEvents = events.filter(
      (e) => e.type === "NETWORK_REQUEST_OBSERVED" || e.type === "CROSS_ORIGIN_REQUEST_OBSERVED" || e.type === "CREDENTIAL_SUBMISSION_PATTERN"
    );
    const typosquatEvents = events.filter((e) => e.type === "TYPOSQUAT_DETECTED" || e.type === "HOMOGLYPH_DETECTED");
    const redirectEvents = events.filter((e) => e.type === "REDIRECT_HOP_OBSERVED");
    const downloadEvents = events.filter((e) => e.type === "DOWNLOAD_TRIGGERED");
    const scarewareEvents = events.filter((e) => e.type === "SCAREWARE_CUE_DETECTED");
    const officialBranding = brandingEvents.find((b) => b.isOfficialDomain);
    const impersonatedBranding = brandingEvents.find((b) => !b.isOfficialDomain);
    const isFreeHostingHost = impersonatedBranding?.isFreeHostingProvider || Boolean(sharedHost(domain));
    const hasLoginForm = formEvents.some((f) => f.hasPasswordField || f.formType === "LOGIN");
    const hasPaymentForm = formEvents.some((f) => f.hasCreditCardField || f.formType === "PAYMENT");
    const has2FAForm = formEvents.some((f) => f.has2FAField || f.formType === "VERIFICATION_2FA");
    const rogueCrossOriginForm = formEvents.find((f) => {
      if (!f.actionIsCrossOrigin) return false;
      return !approved.includes(httpOrigin(f.actionUrl) ?? "");
    });
    const hasCrossOriginFormAction = !!rogueCrossOriginForm;
    const hasInsecureForm = formEvents.some((f) => f.actionIsInsecure);
    const untrustedCrossOriginNetworkPost = networkEvents.find((n) => {
      if (!n.sensitiveSubmissionPattern || !n.isCrossOrigin || n.method !== "POST") return false;
      return !approved.includes(httpOrigin(n.destinationUrl) ?? "");
    });
    const hasCrossOriginNetworkPost = !!untrustedCrossOriginNetworkPost;
    const hasSensitiveExfiltration = networkEvents.some((n) => n.sensitiveSubmissionPattern);
    const isRawIp = /^(\d{1,3}\.){3}\d{1,3}$/.test(domain);
    const hasTyposquat = typosquatEvents.length > 0;
    const hasMultiHopRedirect = redirectEvents.some((r) => (r.evidence?.hopCount || 0) >= 3);
    const hasDangerousDownload = downloadEvents.some((d) => d.severity === "CRITICAL");
    const hasScareware = scarewareEvents.length > 0;
    if (officialBranding && !hasCrossOriginFormAction && !hasSensitiveExfiltration && !hasInsecureForm) {
      return {
        tabId,
        url,
        domain,
        timestamp,
        score: 0,
        severity: "SAFE",
        verdict: "SAFE",
        evidence: [{
          id: "EV_OFFICIAL_BRAND",
          type: "VERIFIED_CANONICAL_BRAND",
          severity: "SAFE",
          weight: 0,
          title: `Verified ${officialBranding.claimedBrandName} Domain`,
          explanation: `Authentic official domain for ${officialBranding.claimedBrandName}.`
        }],
        reasons: [`Verified authentic website for ${officialBranding.claimedBrandName}.`],
        claimedBrand: {
          name: officialBranding.claimedBrandName,
          canonicalDomains: officialBranding.canonicalDomains,
          isImpersonated: false
        },
        eventsCount: events.length,
        timeline: events
      };
    }
    let calculatedScore = 0;
    if (impersonatedBranding && (impersonatedBranding.isFreeHostingProvider || isFreeHostingHost)) {
      const brandName = impersonatedBranding.claimedBrandName;
      const providerName = impersonatedBranding.freeHostingProviderName || "multi-tenant cloud hosting";
      let weight = 55;
      if (hasLoginForm) weight += 25;
      if (has2FAForm) weight += 15;
      if (hasPaymentForm) weight += 20;
      if (hasSensitiveExfiltration || hasCrossOriginNetworkPost || hasCrossOriginFormAction) weight += 15;
      calculatedScore = Math.max(calculatedScore, Math.min(98, weight));
      evidenceList.push({
        id: "EV_BRAND_FREE_HOSTING",
        type: "BRAND_IMPERSONATION_FREE_HOSTING",
        severity: "CRITICAL",
        weight,
        title: `${brandName} Impersonation on Third-Party Hosting`,
        explanation: `Website presents ${brandName} branding while hosted on ${providerName} (${domain}) rather than official ${impersonatedBranding.canonicalDomains[0]}.`
      });
      reasons.push(`This site appears to impersonate ${brandName}.`);
      reasons.push(`Its domain (${domain}) is hosted on ${providerName} rather than official ${impersonatedBranding.canonicalDomains[0]}.`);
      if (hasLoginForm) reasons.push("An active credential or password form was detected.");
      if (has2FAForm) reasons.push("A two-factor verification passcode (2FA) prompt was detected.");
      if (hasSensitiveExfiltration || hasCrossOriginNetworkPost) reasons.push("Suspicious cross-origin data communication was observed.");
    } else if (impersonatedBranding && !isFreeHostingHost) {
      const brandName = impersonatedBranding.claimedBrandName;
      let weight = 45;
      if (hasLoginForm) weight += 30;
      if (has2FAForm) weight += 15;
      if (hasPaymentForm) weight += 20;
      if (hasCrossOriginFormAction || hasCrossOriginNetworkPost) weight += 15;
      calculatedScore = Math.max(calculatedScore, Math.min(95, weight));
      evidenceList.push({
        id: "EV_BRAND_MISMATCH",
        type: "BRAND_DOMAIN_MISMATCH",
        severity: "HIGH",
        weight,
        title: `Brand Domain Mismatch (${brandName})`,
        explanation: `Website presents ${brandName} identity tokens on unrelated domain ${domain}.`
      });
      reasons.push(`This site claims to represent ${brandName}.`);
      reasons.push(`Its domain does not match ${brandName}'s official domain (${impersonatedBranding.canonicalDomains[0]}).`);
      if (hasLoginForm) reasons.push("Authentication credential fields are present.");
      if (hasCrossOriginFormAction) reasons.push("Form data is submitted to an external destination.");
    } else if (isFreeHostingHost && hasPaymentForm) {
      let weight = 50;
      if (hasPaymentForm) weight += 15;
      if (hasLoginForm) weight += 10;
      if (hasCrossOriginFormAction || hasCrossOriginNetworkPost) weight += 15;
      calculatedScore = Math.max(calculatedScore, Math.min(85, weight));
      evidenceList.push({
        id: "EV_FREE_HOSTING_SENSITIVE",
        type: "UNVERIFIED_FINANCIAL_FREE_HOSTING",
        severity: "HIGH",
        weight,
        title: "Payment or Authentication on Free Subdomain",
        explanation: `Page collects payment details or credentials on multi-tenant free hosting (${domain}) without custom verified domain branding.`
      });
      reasons.push(`Sensitive financial or login information is requested on a multi-tenant cloud subdomain (${domain}).`);
      if (hasPaymentForm) reasons.push("Credit card or payment input fields were detected.");
      if (hasLoginForm) reasons.push("Password or login credential inputs were detected.");
    }
    if (isRawIp && (hasLoginForm || hasPaymentForm || formEvents.length > 0)) {
      const weight = 90;
      calculatedScore = Math.max(calculatedScore, weight);
      evidenceList.push({
        id: "EV_RAW_IP_AUTH",
        type: "RAW_IP_CREDENTIAL_FORM",
        severity: "CRITICAL",
        weight,
        title: "Credential Entry on Bare IP Address",
        explanation: `Website requests sensitive authentication credentials directly on an IP address (${domain}) rather than a registered domain.`
      });
      reasons.push(`Website is hosted on a bare IP address (${domain}) without domain registration.`);
      reasons.push("Authentication credentials are requested directly on this IP host.");
    }
    if (hasTyposquat) {
      const typoEv = typosquatEvents[0];
      let weight = 50;
      if (hasLoginForm) weight += 35;
      if (hasPaymentForm) weight += 25;
      calculatedScore = Math.max(calculatedScore, Math.min(96, weight));
      evidenceList.push({
        id: "EV_TYPOSQUAT",
        type: "TYPOSQUATTING_HOMOGLYPH",
        severity: "CRITICAL",
        weight,
        title: typoEv.title,
        explanation: typoEv.description
      });
      if (!reasons.includes(typoEv.description)) {
        reasons.push(typoEv.description);
      }
    }
    if (hasCrossOriginFormAction && (hasLoginForm || hasPaymentForm || has2FAForm)) {
      const formEv = rogueCrossOriginForm;
      const weight = 88;
      calculatedScore = Math.max(calculatedScore, weight);
      evidenceList.push({
        id: "EV_CROSS_ORIGIN_FORM",
        type: "CROSS_ORIGIN_CREDENTIAL_SUBMISSION",
        severity: "CRITICAL",
        weight,
        title: "Cross-Origin Credential Exfiltration Target",
        explanation: `Login form on ${domain} routes user credentials to an untrusted external domain (${formEv.actionHostname}).`
      });
      if (!reasons.some((r) => r.includes("external destination") || r.includes("cross-origin"))) {
        reasons.push(`Form submits authentication credentials to an unrelated external domain (${formEv.actionHostname}).`);
      }
    }
    if (hasInsecureForm && (hasLoginForm || hasPaymentForm)) {
      const weight = 78;
      calculatedScore = Math.max(calculatedScore, weight);
      evidenceList.push({
        id: "EV_INSECURE_FORM",
        type: "INSECURE_HTTP_CREDENTIAL_FORM",
        severity: "HIGH",
        weight,
        title: "Unencrypted Credential Form",
        explanation: "Form transmits authentication credentials over unencrypted HTTP."
      });
      reasons.push("Login credentials are submitted in cleartext over unencrypted HTTP.");
    }
    if (hasScareware) {
      const weight = 82;
      calculatedScore = Math.max(calculatedScore, weight);
      evidenceList.push({
        id: "EV_SCAREWARE",
        type: "COERCIVE_SCAREWARE",
        severity: "HIGH",
        weight,
        title: "Coercive Social Engineering / Scareware",
        explanation: "Page contains deceptive threat alerts, fake virus warnings, or urgency lockouts."
      });
      reasons.push("Page displays coercive urgency or fake security alert warnings.");
    }
    if (hasDangerousDownload) {
      const weight = 92;
      calculatedScore = Math.max(calculatedScore, weight);
      evidenceList.push({
        id: "EV_DANGEROUS_DOWNLOAD",
        type: "SUSPICIOUS_EXECUTABLE_DOWNLOAD",
        severity: "CRITICAL",
        weight,
        title: "Malicious Executable Download Attempt",
        explanation: "Binary executable download triggered from high-risk origin."
      });
      reasons.push("An executable file download was initiated from a suspicious webpage.");
    }
    if (hasMultiHopRedirect && calculatedScore < 40) {
      calculatedScore = 48;
      evidenceList.push({
        id: "EV_REDIRECT_TRAMPOLINE",
        type: "REDIRECT_TRAMPOLINE",
        severity: "MEDIUM",
        weight: 48,
        title: "Multi-Hop Redirect Trampoline",
        explanation: "Multiple navigation locations were observed. Check the final destination."
      });
      reasons.push("Navigation included multiple recorded locations.");
    }
    if (evidenceList.length === 0) {
      reasons.push("No brand spoofing, credential harvesting, or deceptive behaviors were observed.");
    }
    const finalScore = Math.max(0, Math.min(100, Math.round(calculatedScore)));
    let severity = "SAFE";
    let verdict = "SAFE";
    if (finalScore >= 80) {
      severity = "CRITICAL";
      verdict = "DANGEROUS";
    } else if (finalScore >= 60) {
      severity = "HIGH";
      verdict = "HIGH_RISK";
    } else if (finalScore >= 40) {
      severity = "MEDIUM";
      verdict = "SUSPICIOUS";
    } else if (finalScore >= 20) {
      severity = "LOW";
      verdict = "LOW_RISK";
    } else {
      severity = "SAFE";
      verdict = "SAFE";
    }
    return {
      tabId,
      url,
      domain,
      timestamp,
      score: finalScore,
      severity,
      verdict,
      evidence: evidenceList,
      reasons,
      claimedBrand: impersonatedBranding ? {
        name: impersonatedBranding.claimedBrandName,
        canonicalDomains: impersonatedBranding.canonicalDomains,
        isImpersonated: true
      } : void 0,
      eventsCount: events.length,
      timeline: events
    };
  }

  // extension/background/serviceWorker.js
  function providerContext(host, credits) {
    if (!Array.isArray(credits) || !credits.length) return;
    const owns = (brand) => brand.canonicalDomains.some((d) => host === d || host.endsWith("." + d));
    const owner = KNOWN_BRANDS.find(owns);
    if (!owner) return;
    const normalize = (s) => s.normalize("NFKC").toLowerCase().replace(/[أإآ]/g, "\u0627").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    for (const credit of credits.slice(0, 3)) {
      if (typeof credit !== "string" || credit.length > 180 || !/^(?:powere?d by|developed by|تطوير بواسطة|مدعوم من)\s/i.test(credit)) continue;
      const text = normalize(credit);
      const provider = KNOWN_BRANDS.find((b) => !owns(b) && [b.name, ...b.aliases].some((alias) => alias.length >= 4 && text.endsWith(" " + normalize(alias))));
      if (provider) return {
        provider: provider.name,
        severity: "INFO",
        title: "Brand mismatch check \u2014 different software provider",
        description: host + " matches " + owner.name + ". The page credits " + provider.name + " as a provider. This alone does not establish impersonation or change the score."
      };
    }
  }
  var focusKey = (id) => "loginFocus_" + id;
  var tabScanResults = /* @__PURE__ */ new Map();
  var tabRedirectHistory = /* @__PURE__ */ new Map();
  var tabDownloadContexts = /* @__PURE__ */ new Map();
  var tabDomMetadata = /* @__PURE__ */ new Map();
  var hasSensitiveForm = (meta) => meta?.suspiciousForms?.some((form) => form.hasSensitiveField ?? (form.hasPasswordField || form.hasCreditCardField || form.has2FAField));
  var observationScopes = /* @__PURE__ */ new WeakMap();
  var isCurrentObservation = (event, context) => event.type === "CROSS_ORIGIN_REQUEST_OBSERVED" && event.documentId === context.documentId && observationScopes.get(event) === context.scope;
  var tabDocuments = /* @__PURE__ */ new Map();
  var tabnabbing = createTabnabbingTracker(chrome.storage.session);
  var activationScans = /* @__PURE__ */ new Map();
  var activeTabsByWindow = /* @__PURE__ */ new Map();
  var tabWindows = /* @__PURE__ */ new Map();
  var dismissedWarnings = /* @__PURE__ */ new Set();
  chrome.runtime.onInstalled.addListener(async () => {
    const existing = await chrome.storage.local.get(["settings", "history"]);
    if (!existing.settings) {
      await chrome.storage.local.set({
        settings: DEFAULT_SETTINGS,
        history: []
      });
    }
  });
  async function getSettings() {
    const data = await chrome.storage.local.get("settings");
    return { ...DEFAULT_SETTINGS, ...data.settings || {} };
  }
  async function getSessionData(key) {
    try {
      if (chrome.storage && chrome.storage.session) {
        const data = await chrome.storage.session.get(key);
        return data[key];
      }
    } catch {
    }
    return null;
  }
  async function setSessionData(key, value) {
    try {
      if (chrome.storage && chrome.storage.session) {
        await chrome.storage.session.set({ [key]: value });
      }
    } catch {
    }
  }
  async function updateBadge(tabId, verdict, score) {
    if (!tabId || tabId < 0) return;
    let badgeText = "";
    let badgeColor = "#10B981";
    if (verdict === "DANGEROUS") {
      badgeText = "!";
      badgeColor = "#DC2626";
    } else if (verdict === "HIGH_RISK") {
      badgeText = `${score}`;
      badgeColor = "#EF4444";
    } else if (verdict === "SUSPICIOUS") {
      badgeText = `${score}`;
      badgeColor = "#F59E0B";
    } else if (verdict === "LOW_RISK") {
      badgeText = "";
      badgeColor = "#3B82F6";
    } else {
      badgeText = "";
      badgeColor = "#10B981";
    }
    try {
      await Promise.all([
        chrome.action.setBadgeText({ tabId, text: badgeText }),
        chrome.action.setBadgeBackgroundColor({ tabId, color: badgeColor })
      ]);
    } catch (error) {
      if (!/No tab with id/i.test(error?.message ?? "")) {
        console.warn("Badge update failed", error);
      }
    }
  }
  var portalReturns = /* @__PURE__ */ new Map();
  function privateLoginUrl(raw) {
    const u = parseHttpUrl(raw);
    if (!u || u.protocol !== "https:" || u.username || u.password || u.search || u.hash) return null;
    if (!/^\d+\.\d+\.\d+\.\d+$/.test(u.hostname)) return null;
    const ip = u.hostname.split(".").map(Number);
    if (ip.length !== 4 || ip.some((x) => !Number.isInteger(x)) || !(ip[0] === 10 || ip[0] === 192 && ip[1] === 168 || ip[0] === 172 && ip[1] >= 16 && ip[1] <= 31)) return null;
    return u.origin + u.pathname;
  }
  function portalCandidate(analysis) {
    const url = privateLoginUrl(analysis.url);
    const f = analysis.features?.form;
    if (!url || !f?.hasPasswordInput || f.hasCreditCardInput || f.hasSsnInput || f.has2FAInput || f.hasHiddenCredentialFields || analysis.tabnabbingReason || analysis.features?.reputation?.isBlocklisted || analysis.score !== 95 || analysis.signals.length !== 3 || !["SIGNAL_IP_HOST", "SIGNAL_PASSWORD_INPUT_PRESENT", "SIGNAL_COMPOUND_IP_LOGIN"].every((id) => analysis.signals.some((sig) => sig.id === id))) return null;
    const forms = f.suspiciousForms?.filter((x) => x.hasSensitiveField || x.hasPasswordField);
    if (forms?.length !== 1) return null;
    const form = forms[0];
    return form.hasPasswordField && form.hasHttpDestination && form.method === "POST" && form.action === new URL(url).origin && !form.isCrossOrigin && !form.isInsecureHttp ? url : null;
  }
  var portalTLS = /* @__PURE__ */ new Map();
  function observePortalTLS(d) {
    if (d.tabId < 0 || d.frameId !== 0 || d.type !== "main_frame") return;
    portalTLS.delete(d.tabId);
    const tls = d.securityInfo;
    const pin = tls?.certificates?.[0]?.fingerprint?.sha256?.replaceAll(":", "").toLowerCase();
    if (!d.documentId || !privateLoginUrl(d.url) || d.statusCode !== 200 || d.fromCache || tls?.state !== "secure" || !/^[a-f0-9]{64}$/.test(pin)) return;
    portalTLS.set(d.tabId, { doc: d.documentId, url: privateLoginUrl(d.url), pin });
  }
  if (typeof __PG_EXPERIMENTAL_TLS__ !== "undefined" && __PG_EXPERIMENTAL_TLS__ === true) {
    try {
      chrome.webRequest?.onHeadersReceived?.addListener(
        observePortalTLS,
        { urls: ["https://*/*"], types: ["main_frame"] },
        ["securityInfo"]
      );
    } catch {
    }
  }
  async function managedPortal(tabId, portal, navigation, cached) {
    const proof = portalTLS.get(tabId);
    if (!proof || proof.url !== portal || proof.doc !== navigation?.documentId || proof.doc !== cached?.documentId || privateLoginUrl(cached.url) !== portal || privateLoginUrl(navigation.url) !== portal) return false;
    try {
      const { ApprovedPortal, PortalCertificateSHA256 } = await chrome.storage.managed.get(["ApprovedPortal", "PortalCertificateSHA256"]);
      return ApprovedPortal === portal && proof.pin === PortalCertificateSHA256 && portalTLS.get(tabId) === proof && tabDocuments.get(tabId) === navigation && tabDomMetadata.get(tabId) === cached;
    } catch {
      return false;
    }
  }
  async function performTabScan(tabId, url, formMetadata = null, socialMeta = null) {
    if (!url || url.startsWith("chrome://") || url.startsWith("chrome-extension://") || url.startsWith("about:") || url.startsWith("edge://")) {
      return null;
    }
    const navigation = tabDocuments.get(tabId);
    const settings = await getSettings();
    const redirectData = tabRedirectHistory.get(tabId) || {
      initialUrl: url,
      finalUrl: url,
      hops: [{ url, timestamp: Date.now() }],
      hopCount: 1
    };
    const downloadContext = tabDownloadContexts.get(tabId) || null;
    const cached = tabDomMetadata.get(tabId);
    if (!formMetadata && cached?.url === url) {
      formMetadata = cached.formMetadata;
      socialMeta = cached.socialMeta;
    }
    const tabEvents = globalEventStore.getTabEvents(tabId);
    if (formMetadata && cached?.url === url) {
      const observedDestinations = tabEvents.filter(
        (event) => isCurrentObservation(event, cached)
      ).map((event) => event.destinationUrl);
      formMetadata = { ...formMetadata, observedDestinations };
    }
    const context = settings.protectionEnabled && settings.enableDomAnalysis && formMetadata?.hasPasswordInput ? providerContext(new URL(url).hostname, socialMeta?.providerCredits) : void 0;
    if (socialMeta) socialMeta = { ...socialMeta, providerCredits: void 0, creditedProvider: context?.provider };
    const analysis = analyzePageSecurity(url, formMetadata, redirectData, settings, socialMeta, downloadContext);
    if (context && !analysis.signals.some((s) => s.type.startsWith("BRAND_"))) analysis.providerContext = context;
    if (privateLoginUrl(url)) {
      const ip = analysis.signals.find((sig) => sig.id === "SIGNAL_IP_HOST");
      if (ip) {
        const previous = ip.description;
        ip.description = "Private network address. Wi-Fi portals can use IP addresses, but this does not verify the network owner. Stop if Chrome reports Not secure.";
        analysis.reasons = analysis.reasons.map((reason) => reason === previous ? ip.description : reason);
      }
    }
    const requestSignal = analysis.signals.find((s) => s.id === "SIGNAL_POTENTIAL_JS_CREDENTIAL_SUBMISSION");
    const attempt = cached?.attempt;
    if (requestSignal && attempt && cached.url === url && tabEvents.some((event) => isCurrentObservation(event, cached) && event.timestamp >= attempt.at && event.timestamp <= attempt.at + 3e3 && event.destinationUrl !== attempt.origin && requestSignal.evidence.destinations.includes(event.destinationUrl))) {
      requestSignal.title = "External request shortly after a sensitive form submission attempt";
      requestSignal.description = "Within 3 seconds, a request went to a different origin from the form target. It may be unrelated. Request contents were not inspected.";
    }
    const brandEvent = formMetadata && createPageBrandingEvent({
      tabId,
      url,
      title: formMetadata.pageTitle,
      formMetadata,
      headings: socialMeta?.visibleHeadingsSample,
      loginProviders: settings.loginProviders
    });
    if (brandEvent && cached?.url === url && !cached.brandEvent) {
      cached.brandEvent = brandEvent;
      globalEventStore.recordEvent(brandEvent);
    }
    const countRedirects = analysis.signals.some(
      (signal) => signal.id === "SIGNAL_LONG_REDIRECT_CHAIN"
    );
    const correlated = correlateSecurityEvents({
      tabId,
      url,
      domain: analysis.domain,
      events: [
        ...tabEvents.filter((event) => (countRedirects || event.type !== "REDIRECT_HOP_OBSERVED") && ![
          "CREDENTIAL_SUBMISSION_PATTERN",
          "BRAND_IDENTITY_DETECTED",
          "DOMAIN_MISMATCH_DETECTED",
          "FREE_HOSTING_DETECTED"
        ].includes(event.type)),
        ...brandEvent ? [brandEvent] : [],
        ...settings.enableDomAnalysis && cached?.url === url && (!navigation || cached.documentId === navigation.documentId) ? cached.formEvents ?? [] : []
      ],
      loginProviders: settings.loginProviders,
      ...analysis.features?.reputation
    });
    const correlationRaisedScore = settings.protectionEnabled && correlated.score > analysis.score;
    if (correlationRaisedScore) {
      analysis.score = correlated.score;
      analysis.verdict = correlated.verdict;
      analysis.severity = correlated.severity;
    }
    const sessionDismissed = await getSessionData("dismissed_domains") || [];
    const isDismissed = dismissedWarnings.has(analysis.domain) || sessionDismissed.includes(analysis.domain.toLowerCase());
    if (tabDocuments.get(tabId) !== navigation) return null;
    const hasUrlPhishingEvidence = analysis.features?.reputation?.isBlocklisted || analysis.signals.some(({ id }) => id === "SIGNAL_KNOWN_MALICIOUS_REPUTATION" || id === "SIGNAL_USERINFO_SPOOF" || id.startsWith("SIGNAL_HOMOGLYPH_") || id.startsWith("SIGNAL_TYPOSQUAT_D1_"));
    let timelineTabChange;
    if (settings.protectionEnabled && !isDismissed) {
      const change = await tabnabbing.read(tabId).catch(() => null);
      if (tabDocuments.get(tabId) !== navigation) return null;
      if (change?.url === url && (hasUrlPhishingEvidence || change.observedAway || change.clientRedirect)) {
        const message = `While you were away, this tab switched from ${change.from} to ${change.to}.`;
        analysis.tabnabbingReason = hasUrlPhishingEvidence ? `${message} The new address shows signs of phishing.` : `${message} Verify the new address before entering sensitive information.`;
        analysis.tabnabbingConfirmedRisk = Boolean(hasUrlPhishingEvidence);
        timelineTabChange = {
          timestamp: change.observedAt ?? Date.now(),
          description: analysis.tabnabbingReason,
          phishingEvidence: analysis.tabnabbingConfirmedRisk
        };
      }
    }
    const portal = portalCandidate(analysis);
    const managed = Boolean(portal && !correlationRaisedScore && !brandEvent && settings.enableDomAnalysis && !formMetadata?.observedDestinations?.length && await managedPortal(tabId, portal, navigation, cached));
    if (managed) {
      analysis.managedPortal = true;
      analysis.reasons.unshift("Administrator-approved portal and matching TLS certificate. The form is still monitored.");
    }
    const pass = portalReturns.get(tabId);
    const authorizedReturn = portal && pass && pass.until > Date.now() && pass.url === portal && pass.doc && pass.doc === navigation?.documentId && cached?.documentId === pass.doc && !correlationRaisedScore;
    if (pass && (pass.until <= Date.now() || pass.doc && formMetadata && !authorizedReturn)) {
      portalReturns.delete(tabId);
    }
    if (portal && !correlationRaisedScore) analysis.privateLoginCandidate = true;
    analysis.timeline = finalizeSecurityTimeline(
      analysis,
      correlationRaisedScore ? correlated.reasons[0] ?? "Related security evidence increased the assessment." : void 0,
      timelineTabChange
    );
    const priorLogin = await navigation?.previousLogin;
    if (tabDocuments.get(tabId) !== navigation) return null;
    if (settings.protectionEnabled && settings.enableDomAnalysis) {
      if (formMetadata?.hasPasswordInput && analysis.score >= 60 && navigation?.documentId && cached?.documentId === navigation.documentId && cached.url === url) {
        analysis.loginDocument = navigation.documentId;
      } else if (!formMetadata?.hasPasswordInput && priorLogin?.until > Date.now() && navigation.url === url) {
        analysis.previousLogin = priorLogin;
      }
    }
    tabScanResults.set(tabId, analysis);
    try {
      await chrome.tabs.sendMessage(tabId, { type: "LOGIN_PAGE_RISK", page: url, highRisk: analysis.score >= 60 });
    } catch {
    }
    await setSessionData(`tab_${tabId}`, analysis);
    updateBadge(tabId, analysis.verdict, analysis.score);
    await recordScanHistory(analysis);
    if (tabDocuments.get(tabId) !== navigation) return null;
    if ((analysis.tabnabbingReason || analysis.score >= settings.warningThreshold) && !isDismissed && settings.protectionEnabled) {
      await setSessionData(`warning_${tabId}`, { ...analysis, url });
      if (tabDocuments.get(tabId) !== navigation) return null;
      const warningUrl = chrome.runtime.getURL(
        `warning/warning.html?url=${encodeURIComponent(url)}&score=${analysis.score}&verdict=${analysis.verdict}&domain=${encodeURIComponent(analysis.domain)}`
      );
      try {
        chrome.tabs.sendMessage(tabId, {
          type: "PHISHGUARD_SHOW_BANNER",
          analysis
        }).catch(() => {
        });
      } catch {
      }
      if (analysis.score >= settings.blockThreshold && !authorizedReturn && !managed) {
        if (tabDocuments.get(tabId) === navigation) {
          try {
            await chrome.tabs.update(tabId, { url: warningUrl });
          } catch {
          }
        }
      }
    }
    return analysis;
  }
  async function recordScanHistory(analysis) {
    try {
      const data = await chrome.storage.local.get(["history", "settings"]);
      const history = data.history || [];
      const limit = data.settings?.scanHistoryLimit || 100;
      const topSignal = analysis.signals.length > 0 ? analysis.signals[0].title : "No risks detected";
      const newItem = {
        id: `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        timestamp: analysis.timestamp,
        url: analysis.url,
        domain: analysis.domain,
        score: analysis.score,
        severity: analysis.severity,
        verdict: analysis.verdict,
        topSignal,
        reasons: analysis.reasons.slice(0, 2)
      };
      const updated = [newItem, ...history.filter((h) => h.domain !== analysis.domain)].slice(0, limit);
      await chrome.storage.local.set({ history: updated });
    } catch (err) {
      console.error("[PhishGuard] Failed to update scan history:", err);
    }
  }
  if (chrome.webRequest && chrome.webRequest.onBeforeRequest) {
    chrome.webRequest.onBeforeRequest.addListener(
      async (details) => {
        if (details.tabId < 0 || details.frameId !== 0 || !details.documentId) return;
        if (!["POST", "PUT", "PATCH"].includes(details.method)) return;
        const context = tabDomMetadata.get(details.tabId);
        if (!context || context.documentId !== details.documentId || !hasSensitiveForm(context.formMetadata)) return;
        const page = parseHttpUrl(context.url);
        const destination = parseHttpUrl(details.url);
        if (!page || !destination || details.initiator !== page.origin) return;
        const settings = await getSettings();
        if (!settings.protectionEnabled || !settings.enableDomAnalysis || tabDomMetadata.get(details.tabId)?.scope !== context.scope) return;
        const event = createNetworkSecurityEvent({
          tabId: details.tabId,
          frameId: details.frameId,
          documentId: details.documentId,
          pageUrl: page.origin,
          requestUrl: destination.origin,
          method: details.method,
          type: details.type,
          timeStamp: details.timeStamp
        }, true, settings.loginProviders);
        if (event.type !== "CROSS_ORIGIN_REQUEST_OBSERVED" && !event.sensitiveSubmissionPattern) return;
        const alreadyObserved = globalEventStore.getTabEvents(details.tabId).some(
          (previous) => isCurrentObservation(previous, context) && previous.type === event.type && previous.destinationUrl === event.destinationUrl && previous.method === event.method && (!context.attempt || previous.timestamp >= context.attempt.at || event.timestamp > context.attempt.at + 3e3)
        );
        if (alreadyObserved) return;
        observationScopes.set(event, context.scope);
        globalEventStore.recordEvent(event);
        performTabScan(details.tabId, context.url).catch(() => {
        });
      },
      { urls: ["http://*/*", "https://*/*"], types: ["xmlhttprequest"] }
    );
  }
  chrome.webNavigation.onBeforeNavigate.addListener((details) => {
    if (details.frameId !== 0) return;
    const tabId = details.tabId;
    portalTLS.delete(tabId);
    tabDomMetadata.delete(tabId);
    const existingHistory = tabRedirectHistory.get(tabId);
    if (!existingHistory) {
      tabRedirectHistory.set(tabId, {
        initialUrl: details.url,
        finalUrl: details.url,
        hops: [{ url: details.url, timestamp: Date.now() }],
        hopCount: 1,
        lastUpdated: Date.now()
      });
    }
  });
  chrome.webNavigation.onCommitted.addListener((details) => {
    if (details.frameId !== 0) return;
    void chrome.storage.session.remove(focusKey(details.tabId)).catch(() => {
    });
    const tabId = details.tabId;
    const navigation = { url: details.url, documentId: details.documentId };
    const previous = tabScanResults.get(tabId);
    const previousDoc = tabDocuments.get(tabId);
    if (details.documentId && details.transitionType !== "reload" && !details.transitionQualifiers?.includes("forward_back")) {
      navigation.previousLogin = Promise.resolve(previous ?? getSessionData("tab_" + tabId)).then((last) => {
        if (!last?.loginDocument || last.loginDocument === details.documentId || previousDoc && previousDoc.documentId !== last.loginDocument) return;
        const from = parseHttpUrl(last.url), to = parseHttpUrl(details.url);
        if (!from || !to || from.origin !== to.origin || from.pathname === to.pathname && from.search === to.search) return;
        return { score: last.score, until: last.timestamp + 3e5 };
      });
    }
    const pending = portalReturns.get(tabId);
    if (pending) {
      if (!pending.doc && details.documentId && pending.until > Date.now() && privateLoginUrl(details.url) === pending.url) pending.doc = details.documentId;
      else portalReturns.delete(tabId);
    }
    tabDocuments.set(tabId, navigation);
    const trackedActive = activeTabsByWindow.get(tabWindows.get(tabId));
    const activity = trackedActive == null ? chrome.tabs.get(tabId).then((tab) => tab?.active !== false).catch(() => true) : Promise.resolve(trackedActive === tabId);
    const qualifiers = details.transitionQualifiers ?? [];
    const observation = activity.then((active) => {
      if (tabDocuments.get(tabId) !== navigation) return;
      return tabnabbing.observe(tabId, {
        url: details.url,
        active,
        clientRedirect: qualifiers.includes("client_redirect"),
        userNavigation: details.transitionType === "typed" || qualifiers.includes("from_address_bar") || qualifiers.includes("forward_back")
      });
    }).catch(() => {
    });
    navigation.observation = observation;
    const isRedirect = details.transitionQualifiers && (details.transitionQualifiers.includes("server_redirect") || details.transitionQualifiers.includes("client_redirect"));
    let history = tabRedirectHistory.get(tabId);
    if (isRedirect && history) {
      if (history.finalUrl !== details.url) {
        history.hops.push({ url: details.url, timestamp: Date.now() });
      }
      history.hopCount = history.hops.length;
      history.finalUrl = details.url;
      history.lastUpdated = Date.now();
    } else {
      history = {
        initialUrl: details.url,
        finalUrl: details.url,
        hops: [{ url: details.url, timestamp: Date.now() }],
        hopCount: 1,
        lastUpdated: Date.now()
      };
      tabRedirectHistory.set(tabId, history);
      globalEventStore.clearTab(tabId);
    }
    const navEvent = createNavigationSecurityEvent({ tabId, url: details.url }, history.hops.map((h) => h.url));
    if (navEvent) {
      globalEventStore.recordEvent(navEvent);
    }
    void observation.then(() => {
      if (tabDocuments.get(tabId) === navigation) return performTabScan(tabId, details.url);
    }).catch(() => {
    });
  });
  if (chrome.downloads && chrome.downloads.onCreated) {
    chrome.downloads.onCreated.addListener(async (downloadItem) => {
      try {
        const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (activeTab && activeTab.id) {
          const currentAnalysis = tabScanResults.get(activeTab.id);
          const originRiskScore = currentAnalysis ? currentAnalysis.score : 0;
          const originVerdict = currentAnalysis ? currentAnalysis.verdict : "SAFE";
          const filename = downloadItem.filename || downloadItem.url.split("/").pop() || "download";
          const fileExtension = filename.includes(".") ? filename.split(".").pop() : "";
          const downloadContext = {
            downloadId: downloadItem.id,
            url: downloadItem.url,
            filename,
            fileExtension,
            originUrl: activeTab.url || downloadItem.referrer || "",
            originRiskScore,
            originVerdict,
            isDangerousOrigin: originRiskScore >= 60,
            isExecutable: ["exe", "msi", "scr", "bat", "iso", "apk", "vbs", "ps1"].includes(fileExtension.toLowerCase()),
            timestamp: Date.now()
          };
          tabDownloadContexts.set(activeTab.id, downloadContext);
          const dlEvent = createDownloadSecurityEvent({ tabId: activeTab.id, ...downloadContext });
          if (dlEvent) {
            globalEventStore.recordEvent(dlEvent);
          }
          if (downloadContext.isDangerousOrigin && currentAnalysis) {
            performTabScan(activeTab.id, activeTab.url, currentAnalysis.features?.form, currentAnalysis.features?.social);
          }
        }
      } catch {
      }
    });
  }
  chrome.tabs.onActivated.addListener(({ tabId, windowId }) => {
    const previousTabId = activeTabsByWindow.get(windowId);
    if (previousTabId != null && previousTabId !== tabId) {
      void tabnabbing.leave(previousTabId).catch(() => {
      });
    }
    activeTabsByWindow.set(windowId, tabId);
    tabWindows.set(tabId, windowId);
    const scan = (async () => {
      const tab = await chrome.tabs.get(tabId);
      if (!tab?.url || activeTabsByWindow.get(windowId) !== tabId) return;
      await tabnabbing.returnTo(tabId, tab.url);
      return performTabScan(tabId, tab.url);
    })().catch(() => {
    });
    activationScans.set(tabId, scan);
    void scan.then(() => {
      if (activationScans.get(tabId) === scan) activationScans.delete(tabId);
    });
    return scan;
  });
  chrome.tabs.onRemoved.addListener((tabId) => {
    portalTLS.delete(tabId);
    portalReturns.delete(tabId);
    const windowId = tabWindows.get(tabId);
    if (activeTabsByWindow.get(windowId) === tabId) activeTabsByWindow.delete(windowId);
    tabWindows.delete(tabId);
    activationScans.delete(tabId);
    void tabnabbing.remove(tabId).catch(() => {
    });
    void chrome.storage.session.remove(`tab_${tabId}`).catch(() => {
    });
    void chrome.storage.session.remove(focusKey(tabId)).catch(() => {
    });
    tabScanResults.delete(tabId);
    tabRedirectHistory.delete(tabId);
    tabDownloadContexts.delete(tabId);
    tabDomMetadata.delete(tabId);
    tabDocuments.delete(tabId);
    globalEventStore.clearTab(tabId);
  });
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === "RETURN_TO_PRIVATE_LOGIN") {
      const id = sender.tab?.id;
      const fromWarning = sender.frameId === 0 && sender.url?.split("?")[0] === chrome.runtime.getURL("warning/warning.html");
      if (!fromWarning || !Number.isInteger(id)) {
        sendResponse(false);
        return false;
      }
      getSessionData("warning_" + id).then((record) => {
        const url = record?.privateLoginCandidate && portalCandidate(record);
        if (!url || record.url !== message.url || Date.now() - record.timestamp > 12e4) {
          sendResponse(false);
          return;
        }
        portalReturns.set(id, { url, until: Date.now() + 12e4 });
        sendResponse(true);
      }).catch(() => sendResponse(false));
      return true;
    }
    if (message.type === "PHISHGUARD_TAB_HIDDEN") {
      const tabId = sender.tab?.id;
      const page = parseHttpUrl(sender.url);
      if (tabId == null || sender.frameId !== 0 || !page) return false;
      if (sender.tab.windowId != null) tabWindows.set(tabId, sender.tab.windowId);
      void tabnabbing.leave(tabId, page.origin).then(() => sendResponse({ saved: true }), () => sendResponse({ saved: false }));
      return true;
    }
    if (message.type === "LOGIN_ATTEMPT") {
      const current = tabDomMetadata.get(sender.tab?.id);
      const origin2 = parseHttpUrl(message.origin)?.origin;
      const age = Date.now() - message.at;
      if (sender.frameId === 0 && sender.documentId && current?.documentId === sender.documentId && current.url === sender.url && hasSensitiveForm(current.formMetadata) && origin2 && origin2 === message.origin && Number.isFinite(message.at) && age >= 0 && age <= 3e3) {
        current.attempt = { origin: origin2, at: message.at };
        performTabScan(sender.tab.id, current.url).catch(() => {
        });
      }
      return false;
    }
    if (message.type === "LOGIN_CONTEXT" && sender.tab?.id != null) {
      getSettings().then(async (settings) => {
        const info = inspectFrame(sender, settings);
        const analysis = tabScanResults.get(sender.tab.id) ?? await getSessionData("tab_" + sender.tab.id);
        if (message.focused && info.enabled && sender.documentId) await setSessionData(focusKey(sender.tab.id), {
          frame: info.frame,
          top: info.top,
          status: info.status,
          page: sender.tab.url,
          frameId: sender.frameId,
          documentId: sender.documentId
        });
        sendResponse({ ...info, page: sender.tab.url, highRisk: analysis?.url === sender.tab.url && analysis.score >= 60 });
      }).catch(() => sendResponse(null));
      return true;
    }
    if (message.type === "LAST_LOGIN_FOCUS" && !sender.tab && sender.url === chrome.runtime.getURL("popup/popup.html")) {
      (async () => {
        const last = await getSessionData(focusKey(message.tabId));
        if (!last || !(await getSettings()).protectionEnabled) return null;
        const frame = await chrome.webNavigation.getFrame({ tabId: message.tabId, frameId: last.frameId });
        return frame?.documentId === last.documentId ? last : null;
      })().then(sendResponse).catch(() => sendResponse(null));
      return true;
    }
    if (message.type === "PHISHGUARD_DOM_METADATA") {
      const tabId = sender.tab?.id;
      const url = sender.url || message.url;
      if (tabId != null && url && sender.frameId === 0 && message.formMetadata) {
        if (sender.tab.windowId != null) {
          const windowId = sender.tab.windowId;
          tabWindows.set(tabId, windowId);
          if (sender.tab.active === true && !activeTabsByWindow.has(windowId)) {
            activeTabsByWindow.set(windowId, tabId);
          }
        }
        const { formMetadata, socialMeta } = message;
        const currentDocument = tabDocuments.get(tabId);
        if (currentDocument?.documentId && sender.documentId && currentDocument.documentId !== sender.documentId) {
          sendResponse({ success: false });
          return false;
        }
        if (!tabDocuments.has(tabId)) {
          const observation2 = sender.tab.active !== false ? tabnabbing.observe(tabId, { url, active: true }).catch(() => {
          }) : Promise.resolve();
          tabDocuments.set(tabId, { url, documentId: sender.documentId, observation: observation2 });
        }
        const observation = tabDocuments.get(tabId).observation;
        const formEvents = (formMetadata.suspiciousForms ?? []).filter(
          (form) => form.hasPasswordField || form.hasCreditCardField || form.has2FAField
        ).map((form) => createFormSecurityEvent({
          tabId,
          pageUrl: url,
          action: form.action ?? "",
          method: form.method,
          hasPasswordField: Boolean(form.hasPasswordField),
          hasCreditCardField: Boolean(form.hasCreditCardField),
          has2FAField: Boolean(form.has2FAField),
          hasEmailOrUserField: false,
          inputCount: form.inputCount,
          hiddenFieldCount: form.hiddenInputsCount,
          hasHttpDestination: form.hasHttpDestination
        }));
        const previousMetadata = tabDomMetadata.get(tabId);
        const signature = JSON.stringify((formMetadata.suspiciousForms ?? []).filter(
          (form) => hasSensitiveForm({ suspiciousForms: [form] })
        ).map((f) => [
          f.action,
          f.method,
          f.hasPasswordField,
          f.hasCreditCardField,
          f.has2FAField,
          f.hasSubmittableSensitiveField,
          f.inputCount
        ]));
        const unchanged = previousMetadata?.url === url && previousMetadata.documentId === sender.documentId && previousMetadata.signature === signature;
        const scope = unchanged ? previousMetadata.scope : {};
        const attempt = unchanged ? previousMetadata.attempt : void 0;
        tabDomMetadata.set(tabId, {
          url,
          documentId: sender.documentId,
          formMetadata,
          socialMeta,
          formEvents,
          attempt,
          scope,
          signature
        });
        Promise.resolve(observation).then(() => performTabScan(tabId, url, formMetadata, socialMeta)).then((result) => {
          sendResponse({ success: true, result });
        }).catch(() => sendResponse({ success: false }));
        return true;
      }
    }
    if (message.type === "GET_CURRENT_ANALYSIS") {
      const tabId = message.tabId;
      (async () => {
        await activationScans.get(tabId);
        const tab = await chrome.tabs.get(tabId);
        const cached = tabScanResults.get(tabId) ?? await getSessionData(`tab_${tabId}`);
        if (cached?.url === tab?.url || tab?.url?.startsWith(chrome.runtime.getURL("warning/warning.html"))) {
          return cached;
        }
        return tab?.url ? performTabScan(tabId, tab.url) : null;
      })().then((result) => sendResponse({ result }), () => sendResponse({ result: null }));
      return true;
    }
    if (message.type === "DISMISS_WARNING_FOR_DOMAIN") {
      if (message.domain) {
        const cleanDomain = message.domain.toLowerCase();
        dismissedWarnings.add(cleanDomain);
        (async () => {
          const currentList = await getSessionData("dismissed_domains") || [];
          if (!currentList.includes(cleanDomain)) {
            await setSessionData("dismissed_domains", [...currentList, cleanDomain]);
          }
          sendResponse({ success: true });
        })();
        return true;
      }
      sendResponse({ success: false });
      return false;
    }
    if (message.type === "FORCE_RESCAN") {
      if (message.tabId && message.url) {
        performTabScan(message.tabId, message.url).then((res) => {
          sendResponse({ success: true, result: res });
        });
        return true;
      }
    }
  });
})();
