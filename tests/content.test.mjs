import {test} from 'node:test';
import assert from 'node:assert/strict';
import {homeContent,placeholderFields} from '../src/content/home.ts';
import {menuItems,formatOmr} from '../src/content/menu.ts';
import {whatsappOrder} from '../src/content/catalogue.ts';
import {whatsappContactUrl} from '../src/content/site.ts';
const deepKeys=(o,p='')=>Object.entries(o).flatMap(([k,v])=>v&&typeof v==='object'&&!('text' in v&&'status' in v)?deepKeys(v,p+k+'.'):[p+k]);
const leaves=(o)=>Object.values(o).flatMap(v=>v&&typeof v==='object'&&!('text' in v&&'status' in v)?leaves(v):[v]);
test('en and ar share identical content keys',()=>{assert.deepEqual(deepKeys(homeContent.en),deepKeys(homeContent.ar));});
test('every content leaf is flagged and has no URL',()=>{for(const loc of ['en','ar'])for(const f of leaves(homeContent[loc])){assert.ok(['placeholder','approved'].includes(f.status));assert.ok(f.text.length>0);assert.doesNotMatch(f.text,/http/);}});
test('placeholderFields lists every placeholder',()=>{const all=placeholderFields();assert.ok(all.length>40);assert.equal(all.filter(f=>f.locale==='en').length,all.filter(f=>f.locale==='ar').length);assert.ok(all.some(f=>f.id==='hero.eyebrow'));});
test('menu has 15 items and formats OMR',()=>{assert.equal(menuItems.length,15);assert.equal(formatOmr(1.2,'en'),'OMR 1.200');assert.equal(formatOmr(0.45,'en'),'OMR 0.450');assert.equal(formatOmr(1.2,'ar'),'١٫٢٠٠ ر.ع.');});
test('whatsapp link is null until a number and approval exist',()=>{assert.equal(whatsappOrder(menuItems[0],1,'en'),null);assert.equal(whatsappOrder(menuItems[0],0,'en'),null);assert.equal(whatsappOrder(menuItems[0],100,'en'),null);});
test('whatsappContactUrl returns null for null, short and non-digit numbers',()=>{assert.equal(whatsappContactUrl(null),null);assert.equal(whatsappContactUrl('1234'),null);assert.equal(whatsappContactUrl('+968 7171 8871'),null);});
test('whatsappContactUrl returns https://wa.me/96871718871 for the client number',()=>{assert.equal(whatsappContactUrl('96871718871'),'https://wa.me/96871718871');assert.equal(whatsappContactUrl(),'https://wa.me/96871718871');});
test('visit content exists in both locales with two-line headline',()=>{
 for(const loc of ['en','ar']){
  const v=homeContent[loc].visit;
  assert.ok(v,loc+' visit missing');
  assert.equal(v.threshold.headline.length,2);
  for(const f of [v.threshold.eyebrow,...v.threshold.headline,v.threshold.lede,v.threshold.cue,v.doorOne.kicker,v.doorOne.body,v.doorTwo.kicker,v.doorTwo.body,v.reach.title,v.reach.lede]){assert.equal(f.status,'placeholder');assert.ok(f.text.length>0);}
 }
 assert.ok(placeholderFields().some(f=>f.id==='visit.threshold.headline.0'));
});
import {cartCopy} from '../src/content/cart.ts';
test('cart copy has identical keys in both locales and no empty strings',()=>{
 assert.deepEqual(Object.keys(cartCopy.en).sort(),Object.keys(cartCopy.ar).sort());
 for(const loc of ['en','ar'])for(const [k,v] of Object.entries(cartCopy[loc])){
  const s=typeof v==='function'?(k==='items'?v(2):v('X')):v;
  assert.ok(typeof s==='string'&&s.length>0,loc+'.'+k);
 }
 for(const [k,v] of Object.entries(cartCopy.ar)){const s=typeof v==='function'?(k==='items'?v(2):v('X')):v;assert.match(s,/[\u0600-\u06FF]/,'ar.'+k)}
});
test('collection copy describes adding to an order, not a single-item WhatsApp link',()=>{
 assert.equal(homeContent.en.collection.cta.text,'Add to order');
 assert.doesNotMatch(homeContent.en.collection.lede.text,/three taps/i);
 assert.doesNotMatch(homeContent.ar.collection.lede.text,/ثلاث نقرات/);
 assert.equal(homeContent.ar.collection.cta.text,'أضف إلى الطلب');
});
