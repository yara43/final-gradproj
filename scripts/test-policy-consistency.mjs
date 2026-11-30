import assert from 'node:assert/strict';
import {inspectFrame} from '../extension/background/loginFrameInspector.js';
import {evaluateFormSecurity} from '../extension/engine/formAnalysis.js';
import {analyzePageSecurity} from '../extension/engine/riskScoring.js';
import {createNetworkSecurityEvent} from '../extension/events/networkEvents.js';
import {readFileSync} from 'node:fs';
const page='https://college.example', provider='https://accounts.google.com';
const login={hasPasswordInput:true,suspiciousForms:[{hasPasswordField:true,action:provider+'/login',method:'POST'}]};
for(const approved of [false,true]){
 const pairs=approved?{[page]:[provider]}:{};
 assert.equal(inspectFrame({tab:{url:page},origin:provider},{loginProviders:pairs}).status,approved?'approved-provider':'unexpected-frame');
 assert.equal(evaluateFormSecurity(page,login,pairs).some(s=>s.type==='CROSS_ORIGIN_CREDENTIAL_HARVESTER'),!approved);
 assert.equal(createNetworkSecurityEvent({tabId:1,pageUrl:page,requestUrl:provider,method:'POST',type:'fetch'},true,pairs).sensitiveSubmissionPattern,!approved);
}
const a=analyzePageSecurity(page,login,null,{allowlist:['college.example'],blocklist:[]});
assert.ok(a.signals.some(s=>s.type==='CROSS_ORIGIN_CREDENTIAL_HARVESTER'));
const b=analyzePageSecurity('https://child.college.example',null,null,{allowlist:['college.example'],blocklist:['child.college.example']});assert.ok(b.features.reputation.isBlocklisted && b.score>=60);
assert.doesNotMatch(readFileSync(new URL('../extension/background/serviceWorker.js',import.meta.url),'utf8'),/dispatchTelemetryToVPS|telemetryEndpoint|\bfetch\s*\(/);
console.log('PASS local-only scan, site-specific approvals and allow/block precedence');
