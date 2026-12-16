import {test} from 'node:test';
import assert from 'node:assert/strict';
import {pull} from '../src/experience/magnetic.ts';
test('centre pointer gives zero pull',()=>{assert.deepEqual(pull(0,0,100,40),{x:0,y:0});});
test('pull is clamped to max',()=>{assert.deepEqual(pull(1000,-1000,100,40),{x:12,y:-12});assert.deepEqual(pull(1000,0,100,40,.35,5),{x:5,y:0});});
test('pull scales with strength',()=>{
 assert.equal(pull(10,0,100,40,.2).x,2);
 assert.equal(pull(10,0,100,40,.4).x,4);
 assert.equal(pull(10,-20,100,40).y,-7);
});
test('zero-size element gives zero',()=>{assert.deepEqual(pull(10,10,0,40),{x:0,y:0});assert.deepEqual(pull(10,10,40,0),{x:0,y:0});});
