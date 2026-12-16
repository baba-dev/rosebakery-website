import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fabState} from '../src/experience/fab.ts';
test('hidden until the intro is passed',()=>{
 assert.equal(fabState({pastIntro:false,reachInView:false}),'hidden');
 assert.equal(fabState({pastIntro:false,reachInView:true}),'hidden');
});
test('tucked while the reach section is in view',()=>{assert.equal(fabState({pastIntro:true,reachInView:true}),'tucked');});
test('shown otherwise',()=>{assert.equal(fabState({pastIntro:true,reachInView:false}),'shown');});
