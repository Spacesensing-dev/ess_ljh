import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {inspect} from '../src/main/resources/static/assets/js/test-validation.mjs';
const specs=JSON.parse(readFileSync(new URL('../src/main/resources/static/assets/data/mqtt-spec.json',import.meta.url),'utf8'));
assert.equal(specs.length,14);
for(const s of specs) {
    assert.deepEqual(s.fields.map(f=>f.key).sort(),Object.keys(s.sample).sort());
    assert.ok(inspect(s,s.sample).every(r=>r.status==='형식 일치'),s.topic);
}
const pcs=specs[0];
const data={...pcs.sample,soc:101,soh:'98',fault_status:'000',charge_state:'bad',extra:1};
delete data.measured_at;
assert.equal(inspect(pcs,data).filter(r=>r.status!=='형식 일치').length,6);
assert.throws(()=>inspect(pcs,[]));
assert.throws(()=>inspect(pcs,null));
assert.equal(inspect(pcs,{...pcs.sample,soc:0}).find(r=>r.key==='soc').status,'형식 일치');
console.log('PASS: 14 original samples, schema coverage, missing/type/range/bit/enum/extra checks, zero and invalid objects');
