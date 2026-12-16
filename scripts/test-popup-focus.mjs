import assert from 'node:assert/strict';
const url='https://store.example/';
for(const [i,tab,last,visible] of [
 [1,{id:1},null,false],[2,{id:2,url},null,false],[3,{id:3,url},{page:url,frame:url,status:'same-origin'},true],
 [4,{id:4,url},{page:url+'other',frame:url},false],[5,{id:5,url},new Error('Tab closed'),false],
 [6,{id:6,url:'chrome://extensions/'},null,false],[7,null,null,false]
]){
 let init,lookups=0;
 const nodes={};
 const element=()=>({style:{},hidden:true,addEventListener(){},appendChild(){},classList:{add(){},remove(){}}});
 globalThis.document={addEventListener(k,f){init=f},getElementById:k=>nodes[k]??=element(),querySelectorAll:()=>[],createElement:element};
 globalThis.chrome={storage:{local:{get:async()=>({})}},tabs:{query:async()=>tab?[tab]:[]},
 runtime:{sendMessage:async m=>{if(m.type==='LAST_LOGIN_FOCUS'){lookups++;if(last instanceof Error)throw last;return last}}}};
 await import('../extension/popup/popup.js?test='+i);
 await init();
 assert.equal(lookups,tab?.url===url?1:0);
 assert.equal(nodes.loginOwner?.hidden===false,visible);
 assert.notEqual(nodes.domainName?.textContent,'Unable to access current tab URL.');
 console.log('PASS popup',i);
}

