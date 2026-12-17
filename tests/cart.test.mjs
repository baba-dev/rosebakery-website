import {test} from 'node:test';
import assert from 'node:assert/strict';
import {addItem,setQty,removeItem,count,resolve,totalBaisa,baisaToOmr,loadLines,saveLines,MAX_QTY,CART_KEY} from '../src/lib/cart.ts';
import {isOrderable} from '../src/content/catalogue.ts';
import {menuItems} from '../src/content/menu.ts';
const p=(slug,amount,status='approved')=>({slug,category:'pastries',name:{en:slug,ar:slug},status,price:{amount,currency:'OMR'}});
const cat=[p('a',0.3),p('b',1.2),p('c',0.45,'placeholder')];
const NUM='96871718871';
test('addItem accumulates, clamps at 99 and never mutates',()=>{const l={};const l2=addItem(addItem(l,'a'),'a');assert.deepEqual(l,{});assert.equal(l2.a,2);assert.equal(addItem({},'a',200).a,MAX_QTY);assert.equal(MAX_QTY,99)});
test('setQty removes on zero or NaN and clamps high',()=>{assert.deepEqual(setQty({a:2},'a',0),{});assert.deepEqual(setQty({a:2},'a',NaN),{});assert.equal(setQty({a:2},'a',150).a,99);assert.deepEqual(removeItem({a:2,b:1},'a'),{b:1});assert.equal(count({a:2,b:3}),5)});
test('resolve drops unknown and unapproved slugs (ghost lines)',()=>{const r=resolve({a:1,gone:2,c:3},cat,NUM);assert.deepEqual(r.map(x=>x.product.slug),['a']);assert.deepEqual(resolve({a:1},cat,null),[])});
test('resolve keeps catalogue order',()=>{assert.deepEqual(resolve({b:1,a:1},cat,NUM).map(x=>x.product.slug),['a','b'])});
test('totalBaisa is exact in thousandths',()=>{const r=resolve({a:3,b:1},cat,NUM);assert.equal(totalBaisa(r),2100);assert.equal(baisaToOmr(2100),2.1)});
test('loadLines never throws and drops bad entries',()=>{
 const st=v=>({getItem:()=>v});
 assert.deepEqual(loadLines(null),{});
 assert.deepEqual(loadLines({getItem:()=>{throw new Error('blocked')}}),{});
 for(const bad of ['{bad json','[1,2]','"x"','null',null])assert.deepEqual(loadLines(st(bad)),{});
 assert.deepEqual(loadLines(st(JSON.stringify({a:0,b:1.5,c:'2',d:100,e:3}))),{e:3});
});
test('saveLines never throws and clears on empty',()=>{
 assert.doesNotThrow(()=>saveLines({setItem(){throw new Error('quota')},removeItem(){}},{a:1}));
 assert.doesNotThrow(()=>saveLines(null,{a:1}));
 let removed=null,set=null;
 saveLines({setItem:(k,v)=>{set=[k,v]},removeItem:k=>{removed=k}},{});assert.equal(removed,CART_KEY);
 saveLines({setItem:(k,v)=>{set=[k,v]},removeItem:()=>{}},{a:1});assert.deepEqual(set,[CART_KEY,'{"a":1}']);
});
test('isOrderable needs approval, a price and a valid number',()=>{
 assert.equal(isOrderable(menuItems[0]),false);
 assert.equal(isOrderable(p('a',1),'123'),false);
 assert.equal(isOrderable(p('a',1),null),false);
 assert.equal(isOrderable(p('a',1),NUM),true);
 assert.equal(isOrderable({...p('a',1),price:undefined},NUM),false);
});
