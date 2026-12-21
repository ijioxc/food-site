const food=[['白玉米粥','Liphalishi','玉米粉加水慢煮，攪到細緻滑順。味道清淡，適合搭配烤肉。',80],['玉米燉豆','Umncushu','玉米粒和豆子一起燉到湯汁濃稠，每一口都嚐得到穀物的甜味。',150],['炭烤雞','Chicken Dust','雞肉在炭火上烤出焦香，外皮微脆，撕開後還留著肉汁。',220],['玉米麵包','Sikhwa Sembila','趁熱撕開，鬆軟的麵包帶著淡淡玉米香，適合沾著燉豆的湯汁吃。',90],
 ['玉米酸飲','Emahewu','玉米粥輕微發酵，微酸冰涼。',60],['馬魯拉果酒','Buganu','馬魯拉果釀的傳統果酒，果香帶微酸。',180]]
const dishCount=4
const $ = selector => document.querySelector(selector)
const sheet = $('dialog')
const storageKey = 'likholele:bag:1'
let quantities = food.map(()=>0)
try {
  const saved = JSON.parse(localStorage.getItem(storageKey))
  // bags saved before the drinks were added hold four dishes: keep them and start the drinks at zero
  if (Array.isArray(saved) && saved.length<=food.length && saved.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=99)) quantities=food.map((_,i)=>saved[i]||0)
} catch {}
const tags=[['主食','Staple'],['適合分食','For sharing'],['炭火現烤','Charcoal-grilled'],['沾湯汁','For dipping'],['無酒精','Alcohol-free'],['水果酒','Fruit wine']]
const english=[
 ['Maize porridge','Finely ground maize simmered until silky smooth. Its mild flavour pairs well with grilled meat.'],
 ['Samp and beans','Maize and beans simmer together until the broth thickens and the grain tastes sweet.'],
 ['Charcoal chicken','Flame-grilled chicken with crisp, smoky skin and juicy meat.'],
 ['Maize bread','Tear this tender bread while warm and use it to soak up the bean broth.'],
 ['Maize drink','Lightly fermented, served cold.'],
 ['Marula fruit wine','Traditional marula wine, lightly tart.']
]
const glass='<svg viewBox="0 0 24 32" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 2h14l-1 9a6 6 0 0 1-12 0zM12 17v11M7 30h10"/></svg>'
const copy={
 'nav a:nth-child(1)':'Menu','nav a:nth-child(2)':'Pairings','nav a:nth-child(3)':'Visit','#bagLabel':'Bag',
 '#langLegend':'Language','#curLegend':'Currency',
 'label:has([value=TWD]) span':'TWD','label:has([value=SZL]) span':'SZL',
 '#address':'Bhunu Mall, Manzini, Eswatini','#footAddress':'Bhunu Mall, Manzini, Eswatini','#mapLink':'View on map','#footTag':'A taste of Eswatini',
 'h1':'A taste of Eswatini','.hero .lead':'Maize is a staple in Eswatini, in southern Africa. Start with smooth maize porridge and smoky grilled chicken.',
 '.primary':'Start your order','.more':'What goes together?', '#menu h2':'Four local dishes',
 '#guide h2':'What goes together?', '.steps li:nth-child(1) h3':'Porridge and chicken',
 '.steps li:nth-child(1) p':'Follow a bite of crisp chicken skin with a spoonful of warm porridge. The mild maize brings out the smoky flavour.',
 '.steps li:nth-child(2) h3':'Share the samp and beans',
 '.steps li:nth-child(2) p':'Pass a bowl around the table. The beans soften as they cook, while the maize keeps a little bite.',
 '.steps li:nth-child(3) h3':'Finish with maize bread',
 '.steps li:nth-child(3) p':'Tear off a warm piece of bread and soak up the last of the rich bean broth.',
 '#pairTitle':'Porridge + chicken','#toTop':'Back to top'
}
const original=Object.fromEntries(Object.keys(copy).map(k=>[k,$(k).innerHTML]))
const radio=name=>({
  get value(){return document.querySelector(`[name=${name}]:checked`).value},
  set value(v){document.querySelector(`[name=${name}][value="${v}"]`).checked=true}
})
const lang=radio('language'),currency=radio('currency')
let fx={rate:0.53546,date:'2026-12-21'}
const t=(zh,en)=>lang.value==='en'?en:zh
const sz=()=>currency.value==='SZL'
const nameOf=i=>t(food[i][0],english[i][0])
const unit=i=>Math.round(food[i][3]*(sz()?fx.rate:1)*100)
const money=cents=>(sz()?'SZL ':'NT$ ')+(cents/100).toLocaleString('en-US',{minimumFractionDigits:sz()?2:0,maximumFractionDigits:2})
const sum=()=>quantities.reduce((a,n,i)=>a+n*unit(i),0)
let confirmed=false
function sync(){
  document.documentElement.lang=lang.value
  document.title=t('Likholele｜史瓦帝尼餐桌','Likholele | A taste of Eswatini')
  for(const k in copy)$(k).innerHTML=t(original[k],copy[k])
  $('#prefsLabel').textContent=t('繁中','English')
  $('.prefs-toggle').ariaLabel=t('語言：繁體中文','Language: English')
  $('.hero-photo img').alt=t('把玉米粉撒進炭火上的大鍋','Maize meal poured into a pot over a fire')
  $('#close').ariaLabel=t('關閉','Close')
  $('.bag').ariaLabel=t('開啟點餐袋','Open bag')
  $('#menu small').textContent=t('示意價格','Sample prices')+' · '+currency.value
  $('#rate').hidden=!sz()
  $('#rate').innerHTML=t('史瓦帝尼里蘭吉尼','Swazi lilangeni')+' · 1 TWD ≈ '+fx.rate.toFixed(5)+' SZL · '+fx.date+' UTC · <a href="https://www.exchangerate-api.com/" target="_blank" rel="noopener">ExchangeRate-API</a>'
  $('#heroTag').textContent=t(`白玉米粥 · ${money(unit(0))} 起`,`Maize porridge · from ${money(unit(0))}`)
  $('#pairPrice').textContent=money(unit(0)+unit(2))
  $('#pair').textContent=t('加入這兩道','Add both')
  render()
  if(sheet.open)review(confirmed)
}
function valid(x){
  return x && Number.isFinite(x.rate)&&x.rate>0&&x.rate<100&&/^\d{4}-\d\d-\d\d$/.test(x.date)&&x.date>=fx.date&&x.date<=new Date().toISOString().slice(0,10)
}
try{
  const prefs=JSON.parse(localStorage.getItem('likholele:prefs')||'{}')
  if(prefs.lang==='en')lang.value='en'
  if(prefs.currency==='SZL')currency.value='SZL'
  const cached=JSON.parse(localStorage.getItem('likholele:fx'))
  if(valid(cached))fx=cached
}catch{}
async function refresh(){
  if(!sz()||fx.date>=new Date().toISOString().slice(0,10))return
  try{
    const data=await (await fetch('https://open.er-api.com/v6/latest/TWD')).json()
    const next={rate:data.rates.SZL,date:new Date(data.time_last_update_unix*1000).toISOString().slice(0,10)}
    if(data.base_code!=='TWD'||!valid(next))return
    localStorage.setItem('likholele:fx',JSON.stringify(next))
    if(!sheet.open){fx=next;sync()}
  }catch{}
}
for(const input of document.querySelectorAll('[name=language],[name=currency]'))input.onchange=()=>{
  try{localStorage.setItem('likholele:prefs',JSON.stringify({lang:lang.value,currency:currency.value}))}catch{}
  sync();refresh()
}
function controls(i){
  const n=quantities[i], name=nameOf(i)
  return n ? `<div class="qty"><button data-index="${i}" data-step="-1" aria-label="${t('減少','Remove ')}${name}">−</button><span>${n}</span><button data-index="${i}" data-step="1" aria-label="${t('增加','Add ')}${name}" ${n===99?'disabled':''}>＋</button></div>`
    : `<button class="add" data-index="${i}" data-step="1" aria-label="${t('加入','Add ')}${name}">${t('加入點餐袋','Add to bag')}</button>`
}
function render(){
  const count=quantities.reduce((a,b)=>a+b,0)
  $('#count').textContent=count
  $('#checkout').hidden=!count
  $('#checkoutCount').textContent=`${t('查看點餐袋','View bag')} · ${count} ${t('份','item'+(count===1?'':'s'))}`
  $('#checkoutTotal').textContent=money(sum())
  $('#checkout').ariaLabel=`${t('查看點餐袋','View bag')}，${count}，${money(sum())}`
  $('#pair').disabled=quantities[0]>=99||quantities[2]>=99
  $('#dishes').innerHTML=food.slice(0,dishCount).map(([name,en,desc,price],i)=>`
    <article><div class="photo"><img src="${i}.jpg" alt="${nameOf(i)}" loading="lazy"></div><div class="dish">
    <span class="meta">${['I','II','III','IV'][i]} · ${t(...tags[i])}</span>
    <div class="name"><h3>${nameOf(i)}</h3><span class="price">${money(unit(i))}</span></div><div class="local" lang="ss">${en}</div>
    <p>${t(desc,english[i][1])}</p><div class="order">${controls(i)}</div></div></article>`).join('')
  $('#drinks').innerHTML=`<p class="drinks-head"><strong><span>Boissons</span> ${t('飲品','Drinks')}</strong><small>${t('禁止酒駕 · 飲酒過量，有害健康','No drink-driving · 18+ only')}</small></p>`+
    food.slice(dishCount).map(([name,en,desc],k)=>{const i=dishCount+k;return `
    <div class="drink"><div class="name"><h3>${nameOf(i)}</h3><span class="price">${money(unit(i))}</span></div>
    <p class="drink-sub"><span class="tag">${t(...tags[i])}</span> · <span lang="ss">${en}</span> · ${t(desc,english[i][1])}</p>
    <div class="order">${controls(i)}</div></div>`}).join('')
}
function review(done=false){
  confirmed=done
  $('#sheetTitle').textContent=done?t('我的點餐單','Order summary'):t('點餐袋','Your bag')
  const lines=food.map(([name,,,price],i)=>quantities[i]?`
    <div class="line">${i<dishCount?`<img src="${i}.jpg" alt="">`:`<span class="glass">${glass}</span>`}<div>${nameOf(i)}<br><small>${money(unit(i)*quantities[i])}</small></div>
    ${done?'<span class="times">× '+quantities[i]+'</span>':controls(i)}</div>`:'').join('')
  $('#lines').innerHTML=lines?`${done?'<div class="receipt">'+lines+'</div>':lines}<div class="total">${t('合計','Total')}<strong>${money(sum())}</strong></div>
    <p>${done?t('請向店員出示此單。尚未送出訂單或付款。','Show this to staff. No order or payment has been sent.'):t('確認後可出示點餐單，不會自動傳送或扣款。','Review your order before showing it to staff. No payment will be taken.')}</p>
    <button class="confirm" data-action="${done?'edit':'finish'}">${done?t('修改餐點','Edit order'):t('確認並顯示點餐單','Show order summary')}</button>`
    :`<p>${t('還沒選餐，從四道家常料理中挑一道吧。','Your bag is empty. Choose a dish to get started.')}</p><button class="confirm" data-action="browse">${t('前往菜單','Browse menu')}</button>`
  if(!sheet.open)sheet.showModal()
}
function update(){
  try{localStorage.setItem(storageKey,JSON.stringify(quantities))}catch{}
  render()
  if(sheet.open)review()
  $('#status').textContent= sum()?$('#checkout').ariaLabel:t('點餐袋已清空','Bag emptied')
}
document.addEventListener('click',e=>{
  const button=e.target.closest('button')
  if(!button)return
  const {index,step,action}=button.dataset
  if(index!==undefined){
    quantities[index]=Math.max(0,Math.min(99,quantities[index]+Number(step)))
    update()
    const root=sheet.open?sheet:$('#menu')
    const target=root.querySelector(`[data-index="${index}"][data-step="${step}"]`)||root.querySelector(`[data-index="${index}"]`)||root.querySelector('button')
    target?.focus({preventScroll:true})
  }else if(button.id==='pair'){
    quantities[0]++; quantities[2]++; update(); review()
  }else if(button.hasAttribute('data-open')||action==='edit')review()
  else if(action==='finish')review(true)
  else if(button.id==='close'||action==='browse'){
    sheet.close()
    if(action==='browse')location.hash='menu'
  }
})
sync()
refresh()

// Mouse wheel moves one page at a time: home → menu → guide.
// A page taller than the screen scrolls normally until its edge, then the next wheel step changes page.
const pageWheel=matchMedia('(hover:hover) and (pointer:fine)')
const calm=matchMedia('(prefers-reduced-motion:reduce)')
let wheelLock=0
addEventListener('wheel',e=>{
  if(!pageWheel.matches||e.ctrlKey||sheet.open||e.target.closest?.('#prefs'))return
  if(Math.abs(e.deltaY)<=Math.abs(e.deltaX))return
  if(Date.now()<wheelLock){e.preventDefault();return}
  const head=$('header').offsetHeight,view=innerHeight-head,y=scrollY
  const max=document.documentElement.scrollHeight-innerHeight
  const tops=[...document.querySelectorAll('.hero,.menu,#guide')].map(p=>Math.min(max,Math.round(p.getBoundingClientRect().top+y-head)))
  let cur=0
  tops.forEach((t,i)=>{if(t<=y+2)cur=i})
  let target
  if(e.deltaY>0){
    const last=cur===tops.length-1?max:tops[cur+1]-view
    if(y<last-2||cur===tops.length-1)return
    target=tops[cur+1]
  }else{
    if(y>tops[cur]+2||cur===0)return
    target=tops[cur-1]
  }
  e.preventDefault()
  wheelLock=Date.now()+(calm.matches?250:750)
  scrollTo({top:target,behavior:calm.matches?'instant':'smooth'})
},{passive:false})
