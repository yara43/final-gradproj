// A decision belongs to one native submit event, never to a site or session.
globalThis.PhishGuardLoginGate = (() => {
  function snapshot(form, button) {
    const attr=(override,base)=> button?.hasAttribute(override) ? button.getAttribute(override) : form.getAttribute(base);
    const raw=attr('formaction','action'), method=(attr('formmethod','method')||'get').toLowerCase();
    let url=null; try {url=new URL(raw || form.ownerDocument.URL, raw ? form.ownerDocument.baseURI : form.ownerDocument.URL)} catch {}
    return {url:url?.href,origin:url?.origin,https:url?.protocol==='https:',method};
  }
  function reasons(ctx,d,high) {
    if(ctx?.enabled===false || d.method==='dialog') return [];
    const out=[];
    if(high) out.push('This page already has a high risk assessment.');
    if(!ctx) out.push('Login verification is not available yet. This is not a phishing verdict.');
    if(ctx?.status==='unverified') out.push('The owner of this login field could not be verified.');
    if(ctx?.status==='unexpected-frame') out.push('The login field belongs to an unexpected embedded site.');
    if(!d.https) out.push('The destination is not verified HTTPS.');
    else if(d.origin!==ctx?.frame && !ctx?.providers?.includes(d.origin)) out.push('The destination differs from the form owner and its approved providers.');
    if(d.method!=='post') out.push('The login is not being submitted using POST.');
    return out;
  }
  function guard(e,ctx,high,ask) {
    const f=e.target;
    if(e.defaultPrevented || !f?.elements || !Array.from(f.elements).some(x=>x.matches('input[type=password],input[autocomplete=one-time-code],input[name*="otp" i]'))) return;
    const b=e.submitter, before=snapshot(f,b), why=reasons(ctx,before,high);
    if(!why.length) return;
    const approved=ask('PhishGuard login check\n'+why.join('\n')+'\nDestination: '+(before.origin||'Unknown')+'\nContinue this submission once?');
    const now=snapshot(f,b);
    if(!approved || now.url!==before.url || now.method!==before.method){e.preventDefault();e.stopImmediatePropagation();}
    // Approval allows the original event only. No resubmit and no bypass flag.
  }
  return {guard};
})();
