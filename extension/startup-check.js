const output = document.querySelector('#log');
const statusBox = document.querySelector('#status');
document.querySelector('#again').onclick = () => location.reload();
async function run() {
  const manifest = chrome.runtime.getManifest();
  output.textContent = 'Version ' + manifest.version + '\n' + chrome.runtime.id + '\n';
  let ok = true;
  const files = [manifest.background.service_worker, ...manifest.content_scripts.flatMap(c => c.js)];
  for (const name of files) {
    try {
      const response = await fetch(chrome.runtime.getURL(name), {cache:'no-store'});
      if (!response.ok || !(await response.text()).trim()) throw Error('File unavailable');
      output.textContent += '\nREAD OK   ' + name;
    } catch (err) {
      ok = false;
      output.textContent += '\nREAD FAIL ' + name + ' ' + err.message;
    }
  }
  const reply = await Promise.race([
    chrome.runtime.sendMessage({type:'LOGIN_CONTEXT', focused:false}),
    new Promise((_,reject)=>setTimeout(()=>reject(Error('No reply within 8 seconds')),8000))
  ]);
  if (typeof reply?.enabled !== 'boolean') throw Error('Missing worker response');
  output.textContent += '\n\nWORKER OK\nProtection: ' + (reply.enabled ? 'ON' : 'OFF');
  statusBox.textContent = !ok ? 'بعض الملفات مش متاحة' : reply.enabled ? 'ملفات التشغيل متاحة والـWorker ردّ والحماية مفعّلة' : 'الـWorker ردّ لكن الحماية مقفولة';
}
run().catch(err=>{
  output.textContent += '\n\nCHECK FAILED: ' + err.message;
  statusBox.textContent = 'الفحص ما اكتملش';
});
