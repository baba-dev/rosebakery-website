import {test} from 'node:test';
import assert from 'node:assert/strict';
import {splitWords} from '../src/experience/split.ts';
test('splits English into words',()=>{assert.equal(splitWords("Muscat's most beautifully").length,3);});
test('keeps Arabic words whole',()=>{assert.deepEqual(splitWords('أجمل المخبوزات في مسقط'),['أجمل','المخبوزات','في','مسقط']);});
test('trims and collapses whitespace',()=>{assert.deepEqual(splitWords('  a   b '),['a','b']);});
test('empty gives empty',()=>{assert.deepEqual(splitWords(''),[]);});
