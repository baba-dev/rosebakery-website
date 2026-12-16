import {test} from 'node:test';
import assert from 'node:assert/strict';
import {organizationContactPoint} from '../src/lib/seo.ts';
test('contactPoint telephone is +digits for a valid number',()=>{
 assert.equal(organizationContactPoint('96871718871').telephone,'+96871718871');
});
test('contactPoint omits telephone for null, undefined and malformed numbers',()=>{
 for(const bad of [null,'','+96871718871','968 7171','abc12345678','1234567'])assert.ok(!('telephone' in organizationContactPoint(bad)),String(bad));
 assert.equal(organizationContactPoint(null).email,'sales@rosebakery.co');
});
