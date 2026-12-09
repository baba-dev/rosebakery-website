import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('design tokens and reduced motion contract',()=>{const css=readFileSync('src/styles/tokens.css','utf8');for(const name of ['forest','green','ivory','espresso','gold','terracotta','flour'])assert.match(css,new RegExp('--'+name+': #[0-9a-f]{6}'));assert.match(css,/prefers-reduced-motion/);});
