(() => {
  let context=null, notice=null, sequence=0;
  function clear(){notice?.remove();notice=null;}
  async function refresh(target) {
    const n=++sequence;
    try {
      const result=await chrome.runtime.sendMessage({type:'LOGIN_CONTEXT',focused:!!target});
      if(n!==sequence)return;
      context=result;
      clear();
      if(!target || !target.matches(':focus') || !context?.enabled || !['unexpected-frame','unverified'].includes(context.status))return;
      notice=document.createElement('div');
      const box=notice.attachShadow({mode:'closed'}), line=document.createElement('aside');
      line.setAttribute('role','alert');line.style.cssText='position:fixed;bottom:0;left:0;right:0;padding:10px;background:#fff3cd;color:#301d00;z-index:2147483647;font:14px sans-serif';
      line.textContent='PhishGuard: login field owner: '+(context.frame||'unverified')+'. Top page: '+(context.top||'unverified')+'. Verify before typing.';
      box.append(line);document.documentElement.append(notice);
    } catch {if(n===sequence)context=null;}
  }
  refresh();
  chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local' && changes.settings)refresh();});
  document.addEventListener('focusin',e=>{
    const field=e.composedPath()[0];
    if(field?.matches?.('input[type=password],input[autocomplete=one-time-code],input[name*="otp" i]'))refresh(field); else clear();
  },true);
  document.addEventListener('focusout',clear,true);
  document.addEventListener('submit',e=>PhishGuardLoginGate.guard(e,context,globalThis.PhishGuardPageHighRisk?.() ?? !!context?.highRisk,msg=>window.confirm(msg)),true);
})();
