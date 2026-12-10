import {test} from 'node:test';
import assert from 'node:assert/strict';
import {settleWithin} from '../src/experience/settle.ts';
test('resolves complete when all tasks settle',async()=>{assert.equal(await settleWithin([Promise.resolve(1)],50),'complete');});
test('rejected tasks count as settled',async()=>{assert.equal(await settleWithin([Promise.reject(new Error('x'))],50),'complete');});
test('times out on a task that never settles',async()=>{const t=Date.now();assert.equal(await settleWithin([new Promise(()=>{})],50),'timeout');assert.ok(Date.now()-t<250);});
test('no tasks completes',async()=>{assert.equal(await settleWithin([],50),'complete');});
