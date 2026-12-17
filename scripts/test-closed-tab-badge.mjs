import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const source=readFileSync(new URL('../extension/background/serviceWorker.js',import.meta.url),'utf8');
const badge=source.match(/(?:async )?function updateBadge[^]*?\n\}/)[0];
const failures=[];
process.on('unhandledRejection',err=>failures.push(err.message));
for(const closed of [true,false]){
 const calls=[];
 const write=async opts=>{calls.push(opts); if(closed) throw Error('No tab with id: 1698305918.');};
 const update=vm.runInNewContext('('+badge+')',{chrome:{action:{setBadgeText:write,setBadgeBackgroundColor:write}},console});
 await update(1698305918,'SUSPICIOUS',48);
 await new Promise(resolve=>setImmediate(resolve));
 if(!closed){assert.equal(calls.length,2);assert.equal(calls[0].text,'48');assert.equal(calls[1].color,'#F59E0B');}
}
console.log('Unhandled badge rejections:',failures.length);
assert.equal(failures.length,0);
