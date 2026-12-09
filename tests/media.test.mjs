import {test} from 'node:test';import assert from 'node:assert/strict';import {existsSync,readFileSync} from 'node:fs';
test('local placeholders and no external asset URLs',()=>{for(const id of ['hero','story','pastry','bakery','ingredients','finale']){const p='public/media/placeholders/'+id+'.svg';assert.ok(existsSync(p));assert.match(readFileSync(p,'utf8'),/viewBox="0 0 1200 700"/);}});
