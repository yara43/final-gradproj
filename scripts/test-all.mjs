import {spawnSync} from 'node:child_process';
const files=['scripts/test-policy-consistency.mjs','scripts/test-login-guards.mjs','scripts/test-domain-parser.mjs','scripts/test-hosting-boundaries.mjs','formInspection.test.mjs','scripts/test-brand-review.mjs','scripts/test-coverage.mjs','scripts/test-login-false-positives.mjs','scripts/test-dashboard-redirects.mjs','scripts/test-sensitive-network.mjs','scripts/test-context-lifecycle.mjs','scripts/test-popup-focus.mjs','scripts/test-closed-tab-badge.mjs'];
let failed=0;
for(const f of files){console.log('\n=== '+f+' ===');const r=spawnSync(process.execPath,[f],{cwd:new URL('../',import.meta.url),stdio:'inherit'});if(r.error||r.status!==0)failed++;}
console.log('Test files passed: '+(files.length-failed)+'/'+files.length);process.exitCode=failed?1:0;
