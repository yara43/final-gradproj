// A decision belongs to one native submit event, never to a site or session.
globalThis.PhishGuardLoginGate = (() => {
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
    if(!ctx) out.push('Login verification is not available yet. This is not a phishing verdict.');
    if(ctx?.status==='unverified') out.push('The owner of this login field could not be verified.');
    if(ctx?.status==='unexpected-frame') out.push('The login field belongs to an unexpected embedded site.');
    if(!d.https) out.push('The destination is not verified HTTPS.');
    else if(d.origin!==ctx?.frame && !ctx?.providers?.includes(d.origin)) out.push('The destination differs from the form owner and its approved providers.');
    if(d.method!=='post' && named) out.push('Native GET submission could expose a login field in the URL.');
    return out;
  }
  const approvals = new WeakMap();
  function guard(e,ctx,high,ask,early=false) {
    const f=e.target;
    if(e.defaultPrevented || !f?.elements || !Array.from(f.elements).some(x=>x.matches('input[type=password],input[autocomplete=one-time-code],input[name*="otp" i]'))) return;
    const named = Array.from(f.elements).some(x => x.name && !x.matches(':disabled') &&
      x.matches('input[type=password],input[autocomplete=one-time-code],input[name*="otp" i]'));
    const b=e.submitter, before=snapshot(f,b), why=reasons(ctx,before,high,named);
    // Let page handlers cancel native GET. Keep independent risks in capture.
    if(early && !reasons(ctx,before,high,false).length) return;
    const prior=approvals.get(e);
    approvals.delete(e);
    if(!early && prior && prior.url===before.url && prior.method===before.method &&
       why.every(reason=>prior.why.includes(reason))) return;
    if(!why.length) return;
    const approved=ask('PhishGuard login check\n'+why.join('\n')+'\nDestination: '+(before.origin||'Unknown')+'\nContinue this submission once?');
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
      if(field.name && field.matches('input[type=password],input[autocomplete=one-time-code],input[name*="otp" i]') &&
         !field.matches(':disabled') && data.has(field.name)) names.add(field.name);
    }
    if(!names.size) return;
    const why=reasons(ctx,dest,false,true);
    if(!why.length) return;
    // formdata cannot be canceled. Delete by key only, without accessing values.
    if(!ask('PhishGuard login check\n'+why.join('\n')+'\nDestination: '+(dest.origin||'Unknown')+
        '\nInclude these login fields once? Cancel removes them, but navigation may continue.')) {
      for(const name of names) data.delete(name);
    }
  }
  return {guard,checkEntries};
})();
