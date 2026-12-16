import {test} from 'node:test';
import assert from 'node:assert/strict';
import {pageOf,pageModules} from '../src/experience/pages.ts';
test('pageOf defaults to home',()=>{assert.equal(pageOf({dataset:{}}),'home');});
test('pageOf reads visit',()=>{assert.equal(pageOf({dataset:{experiencePage:'visit'}}),'visit');});
test('pageOf ignores unknown values',()=>{assert.equal(pageOf({dataset:{experiencePage:'nope'}}),'home');});
test('pageModules.visit contains visit and fab',()=>{assert.deepEqual([...pageModules.visit],['visit','fab']);assert.deepEqual([...pageModules.home],['hero','chapters','collection','finale','fab']);});
