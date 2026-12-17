(() => {
  let latestRisk=null, context=null, notice=null, sequence=0;
  let retired=false;
  function retireIfInvalid(error){
    if(!/Extension context invalidated/i.test(error?.message ?? ''))return false;
    retired=true;
    sequence++;
    context=null;
    latestRisk=null;
    clear();
    return true;
  }
  function clear(){notice?.remove();notice=null;}
  async function refresh(target) {
    if(retired)return;
    const n=++sequence;
    try {
      const result=await chrome.runtime.sendMessage({type:'LOGIN_CONTEXT',focused:!!target});
      if(n!==sequence)return;
      context=result;
      if(context && latestRisk && latestRisk.page===context.page)context.highRisk=latestRisk.highRisk;
      clear();
      if(!target || !target.matches(':focus') || !context?.enabled || !['unexpected-frame','unverified'].includes(context.status))return;
      notice=document.createElement('div');
      const box=notice.attachShadow({mode:'closed'}), line=document.createElement('aside');
      line.setAttribute('role','alert');line.style.cssText='position:fixed;bottom:0;left:0;right:0;padding:10px;background:#fff3cd;color:#301d00;z-index:2147483647;font:14px sans-serif';
      line.textContent='PhishGuard: sensitive field owner: '+(context.frame||'unverified')+'. Top page: '+(context.top||'unverified')+'. Verify before typing.';
      box.append(line);document.documentElement.append(notice);
    } catch (error) {if(!retireIfInvalid(error) && n===sequence)context=null;}
  }
  try {
    chrome.runtime.onMessage.addListener(m=>{
      if(retired)return;
      if(m.type==='LOGIN_PAGE_RISK'){
        if(context && context.page!==m.page){latestRisk=null;context=null;refresh();return;}
        latestRisk=m;if(context)context.highRisk=m.highRisk;
      }
    });
    refresh();
    chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local' && changes.settings){latestRisk=null;context=null;refresh();}});
  } catch(error) {
    if(!retireIfInvalid(error))throw error;
    return;
  }
  document.addEventListener('focusin',e=>{
    const field=e.composedPath()[0];
    if(PhishGuardLoginGate.isSensitive(field))refresh(field); else clear();
  },true);
  document.addEventListener('focusout',clear,true);
  const checkSubmit=(e,early)=>PhishGuardLoginGate.guard(e,context,
    !!context?.highRisk || !!globalThis.PhishGuardPageHighRisk?.(),msg=>window.confirm(msg),early);
  async function reportAttempt(origin) {
    if(retired)return;
    try {
      await chrome.runtime.sendMessage({type:'LOGIN_ATTEMPT',origin,at:Date.now()});
    } catch (error) {
      if (!retireIfInvalid(error)) console.warn('Could not report form attempt', error);
    }
  }
  const pending = new WeakMap();
  window.addEventListener('submit',e=>{
    if(retired)return;
    checkSubmit(e,true);
    if(e.defaultPrevented || !e.target?.elements || context?.enabled===false) return;
    const form=e.target;
    pending.set(form,e);
    if(context?.enabled && window===window.top && Array.from(form.elements).some(
      field=>PhishGuardLoginGate.isSensitive(field) && !field.matches(':disabled'))) {
      const target=PhishGuardLoginGate.snapshot(form,e.submitter);
      if(target.origin && target.method!=='dialog'){
        reportAttempt(target.origin);
      }
    }
    setTimeout(()=>{if(pending.get(form)===e) pending.delete(form);},0);
  },true);
  // Synchronous bubble check still runs before the browser's default action.
  window.addEventListener('submit',e=>{
    if(retired)return;
    pending.delete(e.target);
    checkSubmit(e,false);
  });
  window.addEventListener('formdata',e=>{
    if(retired)return;
    const submit=pending.get(e.target);
    // Ignore FormData constructed by JS inside a submit handler.
    if(!submit || submit.eventPhase!==0 || submit.defaultPrevented) return;
    pending.delete(e.target);
    PhishGuardLoginGate.checkEntries(submit,e.formData,context,msg=>window.confirm(msg));
  },true);
})();
