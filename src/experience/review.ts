interface Item {id:string;text:string}
export function mountReview():void{
 const data=document.getElementById('review-data');
 if(!data||document.querySelector('[data-review-panel]'))return;
 const items:Item[]=JSON.parse(data.textContent||'[]');
 document.documentElement.classList.add('review-on');
 const ar=document.documentElement.lang==='ar';
 const panel=document.createElement('aside');
 panel.setAttribute('data-review-panel','');
 panel.setAttribute('aria-label','Content review');
 panel.dir='ltr';
 const head=document.createElement('div');head.className='review-head';
 const title=document.createElement('strong');title.textContent=`Content review · ${items.length} items (${ar?'AR':'EN'})`;
 const copy=document.createElement('button');copy.type='button';copy.textContent='Copy list';
 copy.addEventListener('click',()=>{
  const text=items.map(i=>`${i.id}\t${i.text}`).join('\n');
  void navigator.clipboard?.writeText(text).then(()=>{copy.textContent='Copied';setTimeout(()=>{copy.textContent='Copy list'},1500)},()=>{copy.textContent='Copy failed'});
 });
 head.append(title,copy);
 const list=document.createElement('ol');
 for(const item of items){
  const li=document.createElement('li');
  const jump=document.createElement('button');jump.type='button';jump.textContent=item.id;
  const target=document.querySelector(`[data-content-id="${item.id}"]`);
  if(target){jump.dataset.jump=item.id;jump.addEventListener('click',()=>target.scrollIntoView({block:'center',behavior:'smooth'}))}
  else{jump.disabled=true;jump.title='Not on the page yet (appears once the related feature is enabled)'}
  const text=document.createElement('span');text.textContent=item.text;
  li.append(jump,text);list.append(li);
 }
 panel.append(head,list);
 document.body.append(panel);
}
