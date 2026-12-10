import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('design tokens and reduced motion contract',()=>{const css=readFileSync('src/styles/tokens.css','utf8');for(const name of ['forest','green','ivory','espresso','gold','terracotta','flour'])assert.match(css,new RegExp('--'+name+': #[0-9a-f]{6}'));assert.match(css,/prefers-reduced-motion/);});
test('rose tokens and fonts',()=>{
 const css=readFileSync('src/styles/tokens.css','utf8');
 for(const [name,hex] of [['rose','d297a1'],['rose-bag','e9a3a9'],['cream','f2e8cf'],['ivory','f8f5ec'],['ink','1a1214']])assert.match(css,new RegExp('--'+name+': #'+hex));
 assert.match(css,/--foil:[^;]*linear-gradient/);
 const fonts=readFileSync('src/styles/fonts-en.css','utf8');
 assert.match(fonts,/bodoni-moda/);assert.match(fonts,/manrope/);
});
