import assert from 'node:assert/strict';
import {analyzePageSecurity as scan} from '../extension/engine/riskScoring.js';
import {inferBrandIdentity as identity, sharedHost} from '../extension/engine/brandIdentity.js';
for(const h of ['teams.cloud.microsoft','github.io','xyz.github.io']){
 const result=scan('https://'+h);console.log(h,result.score,result.signals.map(s=>s.type));assert.equal(result.score,0);
}
assert.equal(identity('teams.cloud.microsoft','Microsoft Teams').domainOwnerId,'microsoft');
assert.notEqual(identity('teams.cloud.microsoft.example','Microsoft')?.domainOwnerId,'microsoft');
assert.equal(identity('github.io','GitHub').domainOwnerId,'github');
assert.equal(sharedHost('xyz.github.io'),'github.io');
assert.equal(identity('xyz.github.io','GitHub')?.domainOwnerId,undefined);
assert.equal(sharedHost('xyz-github.io'),undefined);
assert.equal(sharedHost('teams.cloud.microsoft'),undefined);
assert.equal(identity('xyz.github.io','Microsoft')?.knownBrandId,'microsoft');
