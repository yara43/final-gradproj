// A decision belongs to one native submit event, never to a site or session.
globalThis.PhishGuardLoginGate = (() => {
  // Mirror the collector's field metadata without inspecting any entered values.
  const selector = [
    'input[type=password]',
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
    'input[id*="cvc" i]',
    'input[name="ssn" i]',
    'input[id="ssn" i]',
    'input[name*="social_security" i]',
    'input[id*="social_security" i]',
    'input[name*="social-security" i]',
    'input[id*="social-security" i]',
    'input[autocomplete="off"][name*="ssn" i]',
    'input:not([type="hidden" i])[autocomplete~="one-time-code" i]',
    'input:not([type="hidden" i])[name$="otp" i]',
    'input:not([type="hidden" i])[name^="otpInput" i]',
    'input:not([type="hidden" i])[name^="otpField" i]',
    'input:not([type="hidden" i])[name^="otpToken" i]',
    'input:not([type="hidden" i])[name^="otp0" i]',
    'input:not([type="hidden" i])[name^="otp1" i]',
    'input:not([type="hidden" i])[name^="otp2" i]',
    'input:not([type="hidden" i])[name^="otp3" i]',
    'input:not([type="hidden" i])[name^="otp4" i]',
    'input:not([type="hidden" i])[name^="otp5" i]',
    'input:not([type="hidden" i])[name^="otp6" i]',
    'input:not([type="hidden" i])[name^="otp7" i]',
    'input:not([type="hidden" i])[name^="otp8" i]',
    'input:not([type="hidden" i])[name^="otp9" i]',
    'input:not([type="hidden" i])[name^="otp_" i]',
    'input:not([type="hidden" i])[name^="otp-" i]',
    'input:not([type="hidden" i])[name^="otpcode" i]',
    'input:not([type="hidden" i])[name$="_otp" i]',
    'input:not([type="hidden" i])[name$="-otp" i]',
    'input:not([type="hidden" i])[name$="otpCode" i]',
    'input:not([type="hidden" i])[name*="_otp_" i]',
    'input:not([type="hidden" i])[name*="-otp-" i]',
    'input:not([type="hidden" i])[name*="2fa" i]',
    'input:not([type="hidden" i])[id$="otp" i]',
    'input:not([type="hidden" i])[id^="otpInput" i]',
    'input:not([type="hidden" i])[id^="otpField" i]',
    'input:not([type="hidden" i])[id^="otpToken" i]',
    'input:not([type="hidden" i])[id^="otp0" i]',
    'input:not([type="hidden" i])[id^="otp1" i]',
    'input:not([type="hidden" i])[id^="otp2" i]',
    'input:not([type="hidden" i])[id^="otp3" i]',
    'input:not([type="hidden" i])[id^="otp4" i]',
    'input:not([type="hidden" i])[id^="otp5" i]',
    'input:not([type="hidden" i])[id^="otp6" i]',
    'input:not([type="hidden" i])[id^="otp7" i]',
    'input:not([type="hidden" i])[id^="otp8" i]',
    'input:not([type="hidden" i])[id^="otp9" i]',
    'input:not([type="hidden" i])[id^="otp_" i]',
    'input:not([type="hidden" i])[id^="otp-" i]',
    'input:not([type="hidden" i])[id^="otpcode" i]',
    'input:not([type="hidden" i])[id$="_otp" i]',
    'input:not([type="hidden" i])[id$="-otp" i]',
    'input:not([type="hidden" i])[id$="otpCode" i]',
    'input:not([type="hidden" i])[id*="_otp_" i]',
    'input:not([type="hidden" i])[id*="-otp-" i]',
    'input:not([type="hidden" i])[id*="2fa" i]',
    'input:not([type="hidden" i])[name*="one_time_code" i]',
    'input:not([type="hidden" i])[name*="verification_code" i]',
    'input:not([type="hidden" i])[name*="recovery_code" i]',
    'input:not([type="hidden" i])[name*="recovery-code" i]',
    'input:not([type="hidden" i])[name*="backup_code" i]',
    'input:not([type="hidden" i])[name="seed" i]',
    'input:not([type="hidden" i])[name^="seed_" i]',
    'input:not([type="hidden" i])[name^="seed-" i]',
    'input:not([type="hidden" i])[name$="_seed" i]',
    'input:not([type="hidden" i])[name*="seedPhrase" i]',
    'input:not([type="hidden" i])[name*="mnemonic" i]'
  ].join(', ');
  const isSensitive = field => !!field?.matches?.(selector);
  function snapshot(form, button) {
    const attr=(override,base)=> button?.hasAttribute(override) ? button.getAttribute(override) : form.getAttribute(base);
    const raw=attr('formaction','action'), method=(attr('formmethod','method')||'get').toLowerCase();
    let url=null; try {url=new URL(raw || form.ownerDocument.URL, raw ? form.ownerDocument.baseURI : form.ownerDocument.URL)} catch {}
    return {url:url?.href,origin:url?.origin,https:url?.protocol==='https:',method};
  }
  function reasons(ctx,d,high,named) {
    if(ctx?.enabled===false || d.method==='dialog') return [];
    const out=[];
    if(high) out.push('This page already has a high risk assessment.');
    if(!ctx) out.push('Form verification is not available yet. This is not a phishing verdict.');
    if(ctx?.status==='unverified') out.push('The owner of this sensitive field could not be verified.');
    if(ctx?.status==='unexpected-frame') out.push('The sensitive field belongs to an unexpected embedded site.');
    if(!d.https) out.push('The destination is not verified HTTPS.');
    else if(d.origin!==ctx?.frame && !ctx?.providers?.includes(d.origin)) out.push('The destination differs from the form owner and its approved providers.');
    if(d.method!=='post' && named) out.push('Native GET submission could expose a sensitive field in the URL.');
    return out;
  }
  const approvals = new WeakMap();
  function guard(e,ctx,high,ask,early=false) {
    const f=e.target;
    if(e.defaultPrevented || !f?.elements || !Array.from(f.elements).some(x=>isSensitive(x) && !(x.tagName && x.matches(":disabled")))) return;
    const named = Array.from(f.elements).some(x => x.name && !x.matches(':disabled') &&
      isSensitive(x));
    const b=e.submitter, before=snapshot(f,b), why=reasons(ctx,before,high,named);
    // Let page handlers cancel native GET. Keep independent risks in capture.
    if(early && !reasons(ctx,before,high,false).length) return;
    const prior=approvals.get(e);
    approvals.delete(e);
    if(!early && prior && prior.url===before.url && prior.method===before.method &&
       why.every(reason=>prior.why.includes(reason))) return;
    if(!why.length) return;
    const approved=ask('PhishGuard sensitive form check\n'+why.join('\n')+'\nDestination: '+(before.origin||'Unknown')+'\nContinue this submission once?');
    const now=snapshot(f,b);
    if(!approved || now.url!==before.url || now.method!==before.method){e.preventDefault();e.stopImmediatePropagation();}
    else if(early) approvals.set(e,{...before,why});
    // Approval allows the original event only. No resubmit and no bypass flag.
  }
  function checkEntries(e,data,ctx,ask) {
    if(ctx?.enabled===false) return;
    const dest=snapshot(e.target,e.submitter);
    const prior=approvals.get(e);
    approvals.delete(e);
    if(prior && prior.url===dest.url && prior.method===dest.method) return;
    const names=new Set();
    for(const field of e.target.elements) {
      if(field.name && isSensitive(field) &&
         !field.matches(':disabled') && data.has(field.name)) names.add(field.name);
    }
    if(!names.size) return;
    const why=reasons(ctx,dest,false,true);
    if(!why.length) return;
    // formdata cannot be canceled. Delete by key only, without accessing values.
    if(!ask('PhishGuard sensitive form check\n'+why.join('\n')+'\nDestination: '+(dest.origin||'Unknown')+
        '\nInclude these sensitive fields once? Cancel removes them, but navigation may continue.')) {
      for(const name of names) data.delete(name);
    }
  }
  return {isSensitive,guard,checkEntries,snapshot};
})();
