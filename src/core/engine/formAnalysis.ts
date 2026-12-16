
import { DetectionSignal, FormAnalysisMetadata } from '../types';
import { approvedProviders } from '../config/loginPolicy';
import { extractDomMetadataFromDocument } from './formMetadata';

export { extractDomMetadataFromDocument };

/**
 * Evaluates extracted DOM form metadata for credential harvesting,
 * insecure HTTP, and rogue cross-origin endpoints.
 */
export function evaluateFormSecurity(
  pageUrl: string,
  formMeta?: FormAnalysisMetadata | null,
  loginProviders: Record<string, string[]> = {}
): DetectionSignal[] {

  const signals: DetectionSignal[] = [];

  if (!formMeta) return signals;

  const httpUrl = (value: string, base?: string) => {
    try {
      const url = new URL(value, base);
      return ['http:', 'https:'].includes(url.protocol)
        ? url
        : null;
    } catch {
      return null;
    }
  };

  const page = httpUrl(pageUrl) ?? httpUrl('https://' + pageUrl);

  const approved = approvedProviders(page?.href, loginProviders);

  const pageHost = page?.hostname ?? '';

  const submissions = (formMeta.suspiciousForms || []).flatMap(form => {

    if (
      !(form.hasSensitiveField ?? form.hasPasswordField) ||
      form.hasHttpDestination === false ||
      form.method.toUpperCase() === 'DIALOG'
    ) return [];

    const destination = httpUrl(form.action, page?.href);

    return destination ? [{ form, destination }] : [];
  });

  // 1. Credential / Password Entry Field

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

  // 3. Insecure Form Action

  const insecureForms = submissions.filter(
    ({ destination }) => destination.protocol === 'http:'
  );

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
      evidence: {
        insecureFormsCount: insecureForms.length
      }
    });
  }

  // 4. Cross-Origin Credential Form Action

  const rogueCrossOriginForms = submissions.filter(
    ({ destination }) =>
      page &&
      destination.origin !== page.origin &&
      !(
        destination.protocol === 'https:' &&
        approved.includes(destination.origin)
      )
  );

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

  // 5. Password Form Using GET

  if (
    submissions.some(
      ({ form }) => form.method.toUpperCase() === 'GET' &&
        (form.hasSubmittableSensitiveField === true ||
         (form.hasSubmittableSensitiveField === undefined && form.hasSubmittablePasswordField !== false))
    )
  ) {
    signals.push({
      id: 'SIGNAL_PASSWORD_FORM_GET',
      category: 'DOM_SECURITY',
      type: 'PASSWORD_FORM_GET_SUBMISSION',
      severity: 'MEDIUM',
      weight: 25,
      title: 'Sensitive form is configured for GET',
      description: 'Native submission could put a named sensitive field in the URL. JavaScript may override submission; transmission has not been confirmed.',
      confidence: 0.7
    });
  }

  // 6. Potential JavaScript Credential Submission

  const observed = new Set<string>();

  if (page && (formMeta.hasPasswordInput || formMeta.hasCreditCardInput || formMeta.hasSsnInput || formMeta.has2FAInput)) {

    for (const raw of formMeta.observedDestinations ?? []) {

      const dest = httpUrl(raw);

      if (
        dest &&
        (
          dest.protocol === 'http:' ||
          (
            dest.origin !== page.origin &&
            !approved.includes(dest.origin)
          )
        )
      ) {
        observed.add(dest.origin);
      }
    }
  }

  if (observed.size) {



    signals.push({
      id: 'SIGNAL_POTENTIAL_JS_CREDENTIAL_SUBMISSION',
      category: 'DOM_SECURITY',
      type: 'POTENTIAL_JS_CREDENTIAL_SUBMISSION',
      severity: "LOW",
      weight: 0,
      confidence: 0.55,
      title: 'External request observed on a page with a sensitive form',
      description: 'This request may be unrelated to the form; its contents were not inspected.',
      evidence: {
        destinations: [...observed]
      }
    });
  }

  // 7. Excessive Hidden Input Fields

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

  // 8. Cryptographic / 2FA Token Input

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
