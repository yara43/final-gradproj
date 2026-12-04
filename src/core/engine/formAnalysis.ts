import { DetectionSignal, FormAnalysisMetadata } from '../types';
import {approvedProviders} from '../config/loginPolicy';

/**
 * Evaluates extracted DOM form metadata for credential harvesting, insecure HTTP, and rogue cross-origin endpoints
 */
export function evaluateFormSecurity(
  pageUrl: string,
  formMeta?: FormAnalysisMetadata | null, loginProviders: Record<string,string[]> = {}
): DetectionSignal[] {
  const signals: DetectionSignal[] = [];
  if (!formMeta) return signals;

  const httpUrl = (value: string, base?: string) => {
    try {
      const url = new URL(value, base);
      return ['http:', 'https:'].includes(url.protocol) ? url : null;
    } catch { return null; }
  };
  const page = httpUrl(pageUrl) ?? httpUrl('https://' + pageUrl);
  const approved=approvedProviders(page?.href,loginProviders);
  const pageHost = page?.hostname ?? '';
  const submissions = (formMeta.suspiciousForms || []).flatMap(form => {
    if (!form.hasPasswordField || form.hasHttpDestination === false || form.method.toUpperCase() === 'DIALOG') return [];
    const destination = httpUrl(form.action, page?.href);
    return destination ? [{form, destination}] : [];
  });
  if (formMeta.hasPasswordInput) {
    signals.push({
      id: 'SIGNAL_PASSWORD_INPUT_PRESENT',
      category: 'DOM_SECURITY',
      type: 'CREDENTIAL_INPUT_FIELD',
      severity: 'LOW',
      weight: 15,
      title: 'Credential / Password Entry Field Present',
      description: 'The webpage presents a password or credential entry field, indicating an active authentication surface.',
      confidence: 0.95
    });
  }

  // 2. Financial / Identity Data Collection
  if (formMeta.hasCreditCardInput || formMeta.hasSsnInput) {
    signals.push({
      id: 'SIGNAL_FINANCIAL_INPUT_PRESENT',
      category: 'DOM_SECURITY',
      type: 'FINANCIAL_DATA_COLLECTION',
      severity: 'MEDIUM',
      weight: 25,
      title: 'Payment or Identity Data Input Field Present',
      description: 'Page contains input fields explicitly requesting credit card numbers, CVVs, or Social Security numbers.',
      confidence: 0.90
    });
  }

  // 3. Insecure Form Action (Submitting to unencrypted HTTP)
  const insecureForms = submissions.filter(({destination}) => destination.protocol === "http:");
  if (insecureForms.length > 0) {
    signals.push({
      id: 'SIGNAL_INSECURE_FORM_ACTION',
      category: 'DOM_SECURITY',
      type: 'INSECURE_HTTP_FORM_SUBMISSION',
      severity: 'HIGH',
      weight: 40,
      title: 'Form Submits Credentials Over Insecure HTTP',
      description: 'Form submission endpoint uses unencrypted HTTP protocol. Entered data can be intercepted by network eavesdroppers.',
      confidence: 0.95,
      evidence: { insecureFormsCount: insecureForms.length }
    });
  }

  // 4. Cross-Origin Form Action with Password Field (Credential Exfiltration Dropper)
  // Distinguish legitimate federated login (OAuth/SSO/Stripe) vs rogue cross-origin drop point
  const rogueCrossOriginForms = submissions.filter(({destination}) =>
    page && destination.origin !== page.origin &&
    !(destination.protocol === 'https:' && approved.includes(destination.origin)));
  if (rogueCrossOriginForms.length > 0) {
    signals.push({
      id: 'CROSS_ORIGIN_CREDENTIAL_HARVESTER',
      category: 'DOM_SECURITY',
      type: 'CROSS_ORIGIN_CREDENTIAL_HARVESTER',
      severity: 'CRITICAL',
      weight: 60,
      title: 'Cross-Origin Credential Form Action (Data Drop)',
      description: 'The form targets a different origin that is not approved for this page. Verify the destination before submitting.',
      confidence: 0.96,
      evidence: {
        pageHost,
        crossOriginActions: [...new Set(rogueCrossOriginForms.map(({destination}) => destination.origin))]
      }
    });
  }

  // 5. Excessive Hidden Input Fields on Login Form
  if (submissions.some(({form}) => form.method.toUpperCase() === 'GET')) {
    signals.push({id:'SIGNAL_PASSWORD_FORM_GET', category:'DOM_SECURITY', type:'PASSWORD_FORM_GET_SUBMISSION',
      severity:'MEDIUM', weight:25, title:'Password form uses GET',
      description:'Credentials may enter URL history or logs.', confidence:0.95});
  }
  const observed = new Set<string>();
  if (page && formMeta.hasPasswordInput) {
    for (const raw of formMeta.observedDestinations ?? []) {
      const dest = httpUrl(raw);
      if (dest && (dest.protocol === 'http:' || (dest.origin !== page.origin && !approved.includes(dest.origin)))) observed.add(dest.origin);
    }
  }
  if (observed.size) {
    const insecure = [...observed].some(o => o.startsWith('http:'));
    signals.push({id:'SIGNAL_POTENTIAL_JS_CREDENTIAL_SUBMISSION', category:'DOM_SECURITY', type:'POTENTIAL_JS_CREDENTIAL_SUBMISSION',
      severity:insecure?'HIGH':'MEDIUM', weight:insecure?40:35, confidence:0.55,
      title:'Unexpected request while a password form was present',
      description:'This request may be unrelated to the form; its contents were not inspected.',
      evidence:{destinations:[...observed]}});
  }
  if (formMeta.hasHiddenCredentialFields) {
    signals.push({
      id: 'SIGNAL_EXCESSIVE_HIDDEN_FIELDS',
      category: 'DOM_SECURITY',
      type: 'SUSPICIOUS_HIDDEN_FORM_FIELDS',
      severity: 'LOW',
      weight: 12,
      title: 'Excessive Hidden State Fields in Auth Form',
      description: 'Authentication form includes numerous hidden fields, often utilized by phishing kits to pass stolen session and campaign tracker tags.',
      confidence: 0.70
    });
  }

  // 6. Cryptographic / 2FA Token Input
  if (formMeta.has2FAInput) {
    signals.push({
      id: 'SIGNAL_2FA_INTERCEPTION',
      category: 'DOM_SECURITY',
      type: '2FA_OTP_INTERCEPTION_FIELD',
      severity: 'MEDIUM',
      weight: 20,
      title: 'Two-Factor / Passcode Request Field',
      description: 'Page requests OTP authentication tokens, 2FA codes, or cryptocurrency seed phrases.',
      confidence: 0.85
    });
  }

  return signals;
}

function collectCredentialIdentityLabels(doc: Document, fields: Iterable<HTMLInputElement>) {
  const labels = new Set<string>();
  function add(element: Element | null | undefined) {
    if (!element || typeof element.closest !== 'function' ||
        element.closest('[contenteditable], [hidden], [aria-hidden="true"]')) return;
    const text = Array.from(element.childNodes).filter(node => node.nodeType === 3)
      .map(node => node.textContent).join(' ').trim();
    if (text && text.length <= 100) labels.add(text);
  }
  for (const field of Array.from(fields).slice(0, 12)) {
    if (typeof field.closest !== 'function') continue;
    const form = field.form;
    const dialog = field.closest('dialog, [role="dialog"]');
    const container = form ?? dialog;
    for (const element of Array.from(field.labels ?? [])) add(element);
    for (const element of [field, form, dialog]) {
      const ids = element?.getAttribute?.('aria-labelledby')?.trim().split(/\s+/) ?? [];
      for (const id of ids.slice(0, 4)) {
        const root = element?.getRootNode() as Document | ShadowRoot | undefined;
        add(root?.getElementById?.(id) ?? doc.getElementById?.(id));
      }
    }
    const headingScope = dialog && dialog.querySelectorAll('form').length <= 1 ? dialog : container;
    for (const heading of Array.from(headingScope?.querySelectorAll('legend, h1, h2, h3, [role="heading"]') ?? []).slice(0, 6)) add(heading);
  }
  return [...labels].slice(0, 12);
}

/**
 * Utility for content scripts or client-side simulator to safely extract DOM form features
 * WITHOUT capturing user input values, passwords, cookies, or secrets
 */
export function extractDomMetadataFromDocument(doc: Document, windowOrigin: string): FormAnalysisMetadata {
  const passwordInputs = doc.querySelectorAll('input[type="password"]');
  const hasPasswordInput = passwordInputs.length > 0;

  const emailOrUserInputs = doc.querySelectorAll(
    'input[type="email"], input[name*="user" i], input[name*="login" i], input[id*="user" i], input[id*="login" i], input[autocomplete="username"], input[autocomplete="email"]'
  );
  const hasEmailOrUserInput = emailOrUserInputs.length > 0;

  const ccInputs = doc.querySelectorAll(
    'input[name*="card" i], input[name*="cc-" i], input[name*="cvv" i], input[id*="card" i], input[autocomplete*="cc-" i]'
  );
  const hasCreditCardInput = ccInputs.length > 0;

  const ssnInputs = doc.querySelectorAll(
    'input[name*="ssn" i], input[name*="social-security" i], input[id*="ssn" i]'
  );
  const hasSsnInput = ssnInputs.length > 0;

  const twoFaInputs = doc.querySelectorAll(
    'input[name*="otp" i], input[name*="2fa" i], input[name*="token" i], input[id*="otp" i], input[id*="2fa" i], input[name*="seed" i], input[name*="mnemonic" i]'
  );
  const has2FAInput = twoFaInputs.length > 0;

  const forms = Array.from(doc.querySelectorAll('form'));
  let hasHiddenCredentialFields = false;

  let currentHost = '';
  try {
    currentHost = new URL(windowOrigin).hostname.toLowerCase();
  } catch {
    currentHost = windowOrigin.toLowerCase();
  }

  const suspiciousForms = forms.map(form => {
    const rawAction = form.getAttribute('action') || '';
    let isCrossOrigin = false;
    let isInsecureHttp = false;

    if (rawAction && !rawAction.startsWith('javascript:') && !rawAction.startsWith('#')) {
      try {
        const actionUrl = new URL(rawAction, windowOrigin);
        const actionHost = actionUrl.hostname.toLowerCase();
        isCrossOrigin = actionHost !== currentHost && !actionHost.endsWith('.' + currentHost);
        isInsecureHttp = actionUrl.protocol === 'http:';
      } catch {
        // relative action or malformed
      }
    }

    const formPasswordFields = form.querySelectorAll('input[type="password"]');
    const hiddenInputs = form.querySelectorAll('input[type="hidden"]');
    if (formPasswordFields.length > 0 && hiddenInputs.length > 5) {
      hasHiddenCredentialFields = true;
    }

    return {
      action: rawAction,
      method: (form.getAttribute('method') || 'GET').toUpperCase(),
      isCrossOrigin,
      isInsecureHttp,
      hasCreditCardField: !!form.querySelector('input[autocomplete^="cc-"],input[name*="card" i]'),
          has2FAField: !!form.querySelector('input[autocomplete="one-time-code"], input[name*="otp" i], input[name*="2fa" i]'),
          identityLabels: Array.from(form.querySelectorAll('legend,h1,h2,h3,button,label')).slice(0,12).filter(el => !el.closest('[contenteditable]')).map(el => Array.from(el.childNodes).filter(n => n.nodeType === 3).map(n => n.textContent).join(' ').trim().slice(0,100)).filter(Boolean),
          hasPasswordField: formPasswordFields.length > 0,
      inputCount: form.querySelectorAll('input, select, textarea').length,
      hiddenInputsCount: hiddenInputs.length
    };
  });

  const externalScripts: string[] = [];
  try {
    const scriptTags = Array.from(doc.querySelectorAll('script[src]'));
    for (const s of scriptTags.slice(0, 10)) {
      const src = s.getAttribute('src');
      if (src && src.startsWith('http')) {
        externalScripts.push(src);
      }
    }
  } catch {
    // ignore
  }

  return {
    hasPasswordInput,
    hasCreditCardInput,
    hasSsnInput,
    hasEmailOrUserInput,
    has2FAInput,
    formsCount: forms.length,
    credentialIdentityLabels: collectCredentialIdentityLabels(doc,
      doc.querySelectorAll<HTMLInputElement>('input[type="password"], input[autocomplete~="one-time-code"], input[name*="otp" i], input[name*="2fa" i]')),
    suspiciousForms,
    hasHiddenCredentialFields,
    hasExternalScriptSources: externalScripts,
    pageTitle: doc.title
  };
}
