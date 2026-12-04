
/**
 * PhishGuard Form Security Event Analyzer
 *
 * Constructs structured form interaction events.
 *
 * STRICT PRIVACY MANDATE:
 * Only inspects structural HTML tags and attributes.
 * NEVER captures or stores user input values, passwords,
 * credit card numbers, or OTP codes.
 */

import { FormSecurityEvent, ThreatSeverity } from './eventTypes';
import { parseHttpUrl } from '../engine/formDestinations';

export interface RawFormObservation {
  tabId: number;
  pageUrl: string;
  action: string;
  method: string;
  hasPasswordField: boolean;
  hasCreditCardField: boolean;
  has2FAField: boolean;
  hasEmailOrUserField: boolean;
  inputCount: number;
  hiddenFieldCount: number;
  hasHttpDestination?: boolean;
}

export function createFormSecurityEvent(
  form: RawFormObservation
): FormSecurityEvent {

  const page =
    parseHttpUrl(form.pageUrl) ??
    parseHttpUrl('https://' + form.pageUrl);

  const destination =
    form.hasHttpDestination === false ||
    form.method.toUpperCase() === 'DIALOG'
      ? null
      : form.action?.trim()
        ? parseHttpUrl(form.action, page?.href)
        : page;

  const pageHostname = page?.hostname ?? '';
  const pageOrigin = page?.origin ?? '';
  const actionHostname = destination?.hostname ?? '';

  const actionIsCrossOrigin =
    !!page &&
    !!destination &&
    destination.origin !== page.origin;

  const actionIsInsecure =
    destination?.protocol === 'http:';

  let formType: FormSecurityEvent['formType'] = 'GENERIC';

  if (form.has2FAField) {
    formType = 'VERIFICATION_2FA';
  } else if (form.hasCreditCardField) {
    formType = 'PAYMENT';
  } else if (form.hasPasswordField) {
    formType = 'LOGIN';
  } else if (form.hasEmailOrUserField) {
    formType = 'REGISTRATION';
  }

  let severity: ThreatSeverity = 'LOW';

  let eventType: FormSecurityEvent['type'] =
    'CREDENTIAL_FORM_DETECTED';

  let title = 'Form Detected';

  let description = `Standard ${formType} form present.`;

  if (
    actionIsCrossOrigin &&
    (
      form.hasPasswordField ||
      form.hasCreditCardField ||
      form.has2FAField
    )
  ) {
    severity = 'CRITICAL';
    eventType = 'CROSS_ORIGIN_FORM_ACTION';
    title = 'Cross-Origin Credential Exfiltration Target';

    description =
      `Form collects sensitive credentials and targets a different origin (${destination?.origin}) from the page origin (${pageOrigin}).`;

  } else if (
    actionIsInsecure &&
    (
      form.hasPasswordField ||
      form.hasCreditCardField
    )
  ) {
    severity = 'HIGH';
    eventType = 'INSECURE_FORM_DETECTED';
    title = 'Insecure Unencrypted Credential Submission';

    description =
      'Form targets an unencrypted HTTP endpoint.';

  } else if (form.has2FAField) {

    severity = 'MEDIUM';
    eventType = 'VERIFICATION_CODE_FORM_DETECTED';
    title = 'Two-Factor Verification Code Form';

    description =
      'Form requests one-time verification passcode (2FA / OTP).';

  } else if (form.hasCreditCardField) {

    severity = 'MEDIUM';
    eventType = 'PAYMENT_FORM_DETECTED';
    title = 'Financial Payment Collection Form';

    description =
      'Form requests credit card or banking information.';

  } else if (form.hasPasswordField) {

    severity = 'LOW';
    eventType = 'CREDENTIAL_FORM_DETECTED';
    title = 'Authentication Credential Form';

    description =
      'Form contains password input fields.';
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

    actionUrl: destination?.origin ?? '',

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
