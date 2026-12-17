import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolveDemo} from '../scripts/demo-guard.mjs';
test('no flag: normal build into dist',()=>assert.deepEqual(resolveDemo({env:{},dotenv:{}}),{demo:false,outDir:'./dist'}));
test('flag on the command line: demo build is redirected away from dist',()=>assert.deepEqual(resolveDemo({env:{PUBLIC_CART_DEMO:'1'},dotenv:{}}),{demo:true,outDir:'./dist-cart-demo'}));
test('flag only in a .env file is refused',()=>assert.throws(()=>resolveDemo({env:{},dotenv:{PUBLIC_CART_DEMO:'1'}}),/command line/));
test('other values of the flag are not demo',()=>assert.equal(resolveDemo({env:{PUBLIC_CART_DEMO:'0'},dotenv:{}}).demo,false));
