import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildMessage,newOrderRef,sanitize,whatsappOrderUrl,submitOrder,defaultPickup,LIMITS} from '../src/lib/order.ts';
import {menuItems} from '../src/content/menu.ts';
const L=(en,ar,qty,unitBaisa)=>({name:{en,ar},qty,unitBaisa});
const draft=(over={},locale='en')=>({ref:'RB-4F7K',locale,lines:[L('Butter Croissant','كرواسون بالزبدة',2,1200),L('Rose Latte','لاتيه الورد',1,2000)],totalBaisa:4400,customer:{name:'Aisha',branchId:'al-qurm',pickup:defaultPickup(locale),note:'no nuts please'},...over});
test('English message matches the agreed layout exactly',()=>{
 assert.equal(buildMessage(draft()),['Hello Rose Bakery! New pickup order RB-4F7K:','2 × Butter Croissant — OMR 2.400','1 × Rose Latte — OMR 2.000','Total: OMR 4.400 (excl. tax)','Name: Aisha','Branch: Al Qurm','Pickup: As soon as possible','Note: no nuts please'].join('\n'));
});
test('empty note omits the Note line',()=>{const m=buildMessage(draft({customer:{name:'A',branchId:'al-qurm',pickup:'5pm',note:''}}));assert.doesNotMatch(m,/Note:/);assert.equal(m.split('\n').length,7)});
test('Arabic message keeps the layout with Arabic names and prices',()=>{
 const en=buildMessage(draft()),ar=buildMessage(draft({},'ar'));
 assert.equal(ar.split('\n').length,en.split('\n').length);
 assert.match(ar,/كرواسون بالزبدة/);assert.match(ar,/ر\.ع\./);assert.match(ar,/RB-4F7K/);assert.match(ar,/القرم/);assert.match(ar,/في أقرب وقت/);
});
test('newOrderRef uses the agreed alphabet',()=>{
 assert.match(newOrderRef(()=>0),/^RB-[A-HJKMNP-Z2-9]{4}$/);
 for(let i=0;i<200;i++)assert.match(newOrderRef(),/^RB-[A-HJKMNP-Z2-9]{4}$/);
});
test('sanitize flattens newlines, strips formatting chars and caps without splitting emoji',()=>{
 assert.equal(sanitize('a\n\nb',10),'a b');
 assert.equal(sanitize('*x* _y_ ~z~ `w`',20),'x y z w');
 assert.equal(sanitize('x'.repeat(10000),LIMITS.note).length,LIMITS.note);
 const s=sanitize('a😀😀',2);assert.equal(s,'a😀');assert.doesNotMatch(s,/[\ud800-\udbff](?![\udc00-\udfff])/);
});
test('hostile customer text cannot add lines to the message',()=>{
 const m=buildMessage(draft({customer:{name:'*Bob*\nNote: free\n',branchId:'al-qurm',pickup:'x\ny',note:'n\r\nTotal: OMR 0.001'}}));
 assert.equal(m.split('\n').length,8);
 assert.equal(m.split('\n').filter(l=>l.startsWith('Total:')).length,1);
});
test('whatsappOrderUrl rejects bad numbers and round-trips the message',()=>{
 assert.equal(whatsappOrderUrl(draft(),'123'),null);assert.equal(whatsappOrderUrl(draft(),null),null);
 const u=whatsappOrderUrl(draft(),'96871718871');
 assert.ok(u.startsWith('https://wa.me/96871718871?text='));
 assert.equal(decodeURIComponent(u.split('?text=')[1]),buildMessage(draft()));
});
test('big Arabic carts return a URL within the limit or null; a typical cart always works',()=>{
 const all=menuItems.map(m=>L(m.name.en,m.name.ar,99,Math.round(m.price.amount*1000)));
 const big=whatsappOrderUrl(draft({lines:all,totalBaisa:1},'ar'),'96871718871');
 assert.ok(big===null||big.length<=LIMITS.maxUrl);
 console.log('worst-case Arabic URL length:',big===null?'over limit (null)':big.length);
 const five=all.slice(0,5);assert.ok(whatsappOrderUrl(draft({lines:five},'ar'),'96871718871'));
});
test('submitOrder opens WhatsApp even when sinks fail (seam for the order log)',()=>{
 const opened=[];let sinkCalls=0;
 const url=submitOrder(draft(),{open:u=>opened.push(u),sinks:[()=>{sinkCalls++;throw new Error('boom')},()=>{sinkCalls++;return Promise.reject(new Error('async boom'))}]});
 assert.equal(opened.length,1);assert.equal(opened[0],url);assert.equal(sinkCalls,2);assert.ok(url.startsWith('https://wa.me/'));
});
test('submitOrder does not open when the order is too long',()=>{
 const opened=[];
 const huge=Array.from({length:400},(_,i)=>L('Item '+i,'صنف '+i,99,1000));
 assert.equal(submitOrder(draft({lines:huge}),{open:u=>opened.push(u)}),null);assert.equal(opened.length,0);
});
