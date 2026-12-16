
import type { FormAnalysisMetadata } from '../types';
import { parseHttpUrl } from './formDestinations';

function extractDomMetadataFromDocument(
  doc: Document,
  pageUrl: string,
  query: (selector: string) => Iterable<Element> = (selector) => doc.querySelectorAll(selector),
  includeExternalScripts = true
): FormAnalysisMetadata {

  const passwordInputs = Array.from(query('input[type="password"]'));
  const hasPasswordInput = passwordInputs.length > 0;

  const emailOrUserInputs = Array.from(query(
    'input[type="email"], input[name*="user" i], input[name*="login" i], input[id*="user" i], input[id*="login" i], input[autocomplete="username"], input[autocomplete="email"]'
  ));

  const hasEmailOrUserInput = emailOrUserInputs.length > 0;

  const ccInputs = Array.from(query([
    'input[autocomplete^="cc-" i]',
    'input[autocomplete~="cc-number" i]',
    'input[autocomplete~="cc-csc" i]',
    'input[autocomplete~="cc-exp" i]',
    'input[name*="cardnumber" i]',
    'input[name*="card_number" i]',
    'input[name*="card-number" i]',
    'input[name*="creditcard" i]',
    'input[name*="credit_card" i]',
    'input[name*="cc-number" i]',
    'input[name*="cc_number" i]',
    'input[name*="cvv" i]',
    'input[name*="cvc" i]',
    'input[id*="cardnumber" i]',
    'input[id*="card_number" i]',
    'input[id*="card-number" i]',
    'input[id*="cvv" i]',
    'input[id*="cvc" i]'
  ].join(", ")));

  const hasCreditCardInput = ccInputs.length > 0;

  const ssnInputs = Array.from(query([
    'input[name="ssn" i]',
    'input[id="ssn" i]',
    'input[name*="social_security" i]',
    'input[id*="social_security" i]',
    'input[name*="social-security" i]',
    'input[id*="social-security" i]',
    'input[autocomplete="off"][name*="ssn" i]'
  ].join(", ")));

  const hasSsnInput = ssnInputs.length > 0;

  const twoFaInputs = Array.from(query([
    'autocomplete~="one-time-code"',
    'name$="otp"', 'name^="otpInput"', 'name^="otpField"', 'name^="otpToken"', 'name^="otp0"', 'name^="otp1"', 'name^="otp2"', 'name^="otp3"', 'name^="otp4"', 'name^="otp5"', 'name^="otp6"', 'name^="otp7"', 'name^="otp8"', 'name^="otp9"', 'name^="otp_"', 'name^="otp-"', 'name^="otpcode"', 'name$="_otp"', 'name$="-otp"', 'name$="otpCode"', 'name*="_otp_"', 'name*="-otp-"',
    'name*="2fa"',
    'id$="otp"', 'id^="otpInput"', 'id^="otpField"', 'id^="otpToken"', 'id^="otp0"', 'id^="otp1"', 'id^="otp2"', 'id^="otp3"', 'id^="otp4"', 'id^="otp5"', 'id^="otp6"', 'id^="otp7"', 'id^="otp8"', 'id^="otp9"', 'id^="otp_"', 'id^="otp-"', 'id^="otpcode"', 'id$="_otp"', 'id$="-otp"', 'id$="otpCode"', 'id*="_otp_"', 'id*="-otp-"',
    'id*="2fa"',
    'name*="one_time_code"',
    'name*="verification_code"',
    'name*="recovery_code"',
    'name*="recovery-code"',
    'name*="backup_code"',
    'name="seed"', 'name^="seed_"', 'name^="seed-"', 'name$="_seed"', 'name*="seedPhrase"',
    'name*="mnemonic"'
  ].map((attribute) =>
    `input:not([type="hidden" i])[${attribute} i]`
  ).join(", ")));

  const forms = Array.from(query("form")) as HTMLFormElement[];

  const page = parseHttpUrl(pageUrl);

  const base = doc.URL === "about:blank"
    ? parseHttpUrl(
        doc.querySelector("base[href]")?.getAttribute("href") ?? "",
        pageUrl
      )?.href
    : doc.baseURI;

  let hasHiddenCredentialFields = false;

  const suspiciousForms = forms.flatMap((form) => {
    const controls = Array.from(form.elements);

    const inputs = controls.filter(
      (control): control is HTMLInputElement =>
        control.tagName === "INPUT"
    );

    const hasPasswordField = inputs.some(
      (input) => input.type === "password"
    );
    const hasSubmittablePasswordField = inputs.some(input =>
      input.type === "password" && !!input.name && !input.matches(":disabled"));
    const hasSubmittableSensitiveField = inputs.some(input =>
      !!input.name && !input.matches(":disabled") &&
      (input.type === "password" || ccInputs.includes(input) ||
       ssnInputs.includes(input) || twoFaInputs.includes(input)));
    const hasSensitiveField = hasPasswordField || inputs.some(input =>
      ccInputs.includes(input) || ssnInputs.includes(input) || twoFaInputs.includes(input));

    const hiddenInputsCount = inputs.filter(
      (input) => input.type === "hidden"
    ).length;

    hasHiddenCredentialFields ||=
      hasPasswordField && hiddenInputsCount > 5;

    const destinations = [{
      action: form.getAttribute("action"),
      method: form.method.toUpperCase()
    }];

    for (const control of controls) {
      const submitter = control as HTMLInputElement | HTMLButtonElement;

      if (
        (submitter.type === "submit" || submitter.type === "image") &&
        (
          submitter.hasAttribute("formaction") ||
          submitter.hasAttribute("formmethod")
        )
      ) {
        destinations.push({
          action:
            submitter.getAttribute("formaction") ??
            destinations[0].action,

          method: submitter.hasAttribute("formmethod")
            ? submitter.formMethod.toUpperCase()
            : destinations[0].method
        });
      }
    }

    const entries = destinations.map(({ action, method }) => {
      const destination = method === "DIALOG"
        ? null
        : action?.trim()
          ? parseHttpUrl(action, base)
          : page;

      return {
        action: destination?.origin ?? "",
        method,

        isCrossOrigin:
          !!page &&
          !!destination &&
          page.origin !== destination.origin,

        isInsecureHttp: destination?.protocol === "http:",

        hasPasswordField, hasSensitiveField, hasSubmittablePasswordField, hasSubmittableSensitiveField,

        hasCreditCardField: inputs.some(
          input => ccInputs.includes(input)
        ),

        has2FAField: inputs.some(
          input => twoFaInputs.includes(input)
        ),

        identityLabels: hasPasswordField
          ? Array.from(
              form.querySelectorAll("legend,h1,h2,h3,button,label")
            )
              .filter(el => !el.closest("[contenteditable]"))
              .slice(0, 12)
              .map(el => Array.from(el.childNodes)
                .filter(n => n.nodeType === 3)
                .map(n => n.textContent)
                .join(" ")
                .trim()
                .slice(0, 100))
              .filter(Boolean)
          : [],

        inputCount: controls.filter(
          (control) => control.matches("input, select, textarea")
        ).length,

        hiddenInputsCount,

        hasHttpDestination: !!destination
      };
    });

    return [
      ...new Map(
        entries.map((entry) => [JSON.stringify(entry), entry])
      ).values()
    ];
  });

  const externalScripts: string[] = [];

  try {
    const scriptTags = includeExternalScripts
      ? Array.from(query("script[src]"))
      : [];

    for (const script of scriptTags.slice(0, 10)) {
      const src = script.getAttribute("src");

      if (!src) continue;

      const scriptUrl = parseHttpUrl(
        src,
        doc.baseURI || pageUrl
      );

      if (scriptUrl) {
        externalScripts.push(scriptUrl.href);
      }
    }
  } catch {
    // Ignore invalid script metadata
  }

  return {
    hasPasswordInput,
    hasCreditCardInput,
    hasSsnInput,
    hasEmailOrUserInput,
    has2FAInput: twoFaInputs.length > 0,
    formsCount: forms.length,
    suspiciousForms,
    hasHiddenCredentialFields,
    hasExternalScriptSources: externalScripts,
    pageTitle: doc.title
  };
}

export {
  extractDomMetadataFromDocument
};
