import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {placeholderFields} from '../src/content/home.ts';
import {menuItems} from '../src/content/menu.ts';
const run=out=>execFileSync(process.execPath,['--experimental-strip-types','scripts/content-brief.mjs','--out',out],{stdio:'pipe'});
test('generated brief lists every placeholder id and every menu item',()=>{
 const out=join(mkdtempSync(join(tmpdir(),'brief-')),'brief.md');run(out);
 const text=readFileSync(out,'utf8');
 for(const f of placeholderFields())assert.ok(text.includes('`'+f.id+'`'),'missing id '+f.id);
 for(const item of menuItems){assert.ok(text.includes(item.name.en),'missing '+item.name.en);assert.ok(text.includes(item.name.ar),'missing '+item.name.ar)}
 assert.match(text,/Photography shot list/);assert.match(text,/Open items/);
});
test('committed docs/content-brief.md equals a fresh generation',()=>{
 const out=join(mkdtempSync(join(tmpdir(),'brief-')),'brief.md');run(out);
 assert.equal(readFileSync('docs/content-brief.md','utf8'),readFileSync(out,'utf8'));
});
