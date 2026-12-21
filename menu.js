const food=[['白玉米粥','Liphalishi','石磨玉米粉慢火煮到滑順。在史瓦帝尼，其他菜都擺在它旁邊。',45],['玉米燉豆','Umncushu','整顆玉米粒和豆子一起燉上幾個小時，燉到湯汁濃稠帶甜。',80],['炭烤雞','Chicken Dust','雞肉在炭火上烤出焦香，外皮微脆，撕開後還留著肉汁。',120],['玉米麵包','Sikhwa Sembila','趁熱撕開，鬆軟的麵包帶著淡淡玉米香，適合沾著燉豆的湯汁吃。',50],
 ['玉米酸飲','Emahewu','玉米粥輕微發酵，微酸冰涼。',30],['馬魯拉果酒','Buganu','馬魯拉果釀的傳統果酒，果香帶微酸。',95]]
const dishCount=4
const $ = selector => document.querySelector(selector)
const $$ = selector => [...document.querySelectorAll(selector)]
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
 ['Maize porridge','Stone-ground maize, simmered slow until silken. Everything else is served beside it.'],
 ['Samp and beans','Whole maize kernels and beans cooked down for hours, until the broth turns thick and sweet.'],
 ['Charcoal chicken','Flame-grilled chicken with crisp, smoky skin and juicy meat.'],
 ['Maize bread','Tear this tender bread while warm and use it to soak up the bean broth.'],
 ['Maize drink','Lightly fermented, served cold.'],
 ['Marula wine','Traditional marula fruit wine, lightly tart.']
]
// the colours each dish turns into when it lands in the pixel cart
const palettes=[['#efe6d2','#d8ccb0','#f7f1e3'],['#c9a15a','#8a5a3a','#e0c070'],['#c0703a','#e09a50','#9a5226'],['#e8c77a','#c89a4a','#f3dfa6'],['#e9e2cf','#cfc3a4','#bfae86'],['#c9a24a','#e0bc5a','#9a7a32']]
// photos: 0–3.jpg are the dishes, 4.jpg is spare, so the drinks use 5.jpg and 6.jpg
const photo=i=>`${i<dishCount?i:i+1}.jpg`
// ?deco in the address outlines the empty illustration slots, to line up artwork
if(/[?&]deco\b/.test(location.search))document.documentElement.classList.add('show-deco')
const calm=matchMedia('(prefers-reduced-motion:reduce)')
const fine=matchMedia('(hover:hover) and (pointer:fine)')

// text: every [data-en] element keeps its Chinese markup and swaps to English
const zh=new Map($$('[data-en]').map(el=>[el,el.innerHTML]))
const zhLabel=new Map($$('[data-en-label]').map(el=>[el,el.getAttribute('aria-label')]))
const radio=name=>({
  get value(){return document.querySelector(`[name=${name}]:checked`).value},
  set value(v){document.querySelector(`[name=${name}][value="${v}"]`).checked=true}
})
const zhTitle=new Map($$('[data-en-title]').map(el=>[el,el.title]))
// English first; Chinese is one tap away and remembered
const lang={value:'en'},currency=radio('currency')
const prefsKey='likholele:prefs:2'
let fx={rate:1.86755,date:'2026-12-21'} // prices are set in lilangeni; this is TWD per SZL
const t=(zh,en)=>lang.value==='en'?en:zh
const sz=()=>currency.value==='SZL'
const nameOf=i=>t(food[i][0],english[i][0])
const unit=i=>Math.round(food[i][3]*(sz()?1:fx.rate)*100)
const money=cents=>(sz()?'SZL ':'NT$ ')+(cents/100).toLocaleString('en-US',{minimumFractionDigits:sz()?0:2,maximumFractionDigits:2})
const sum=()=>quantities.reduce((a,n,i)=>a+n*unit(i),0)
const total=()=>quantities.reduce((a,b)=>a+b,0)
let confirmed=false
function sync(){
  document.documentElement.lang=lang.value
  document.title=t('Likholele｜史瓦帝尼餐桌','Likholele | A taste of Eswatini')
  for(const [el,html] of zh)el.innerHTML=t(html,el.dataset.en)
  for(const [el,label] of zhLabel)el.setAttribute('aria-label',t(label,el.dataset.enLabel))
  for(const [el,title] of zhTitle)el.title=t(title,el.dataset.enTitle)
  const here=sz()?'SZ':'TW'
  $('#regionName').textContent=sz()?'Eswatini':t('台灣','Taiwan')
  $('#regionCur').textContent=sz()?'E':'NT$'
  $('#region').setAttribute('aria-label',t('地區、語言與幣別：','Region, language and currency: ')+(sz()?t('史瓦帝尼 · 英文 · 里蘭吉尼','Eswatini · English · lilangeni'):t('台灣 · 中文 · 新台幣','Taiwan · Chinese · NT$')))
  for(const b of $$('.region-opt[data-region]'))if(b.dataset.region!=='auto')b.setAttribute('aria-pressed',b.dataset.region===here)
  $('#rate').innerHTML=t('示意價格','Sample prices')+(!sz()?' · 1 SZL ≈ '+fx.rate.toFixed(4)+' TWD · '+fx.date+' · <a href="https://www.exchangerate-api.com/" target="_blank" rel="noopener">ExchangeRate-API</a>':'')
  $('#pairPrice').textContent=money(unit(0)+unit(2))
  render()
  if(sheet.open)review(confirmed)
}
function valid(x){
  return x && Number.isFinite(x.rate)&&x.rate>0&&x.rate<100&&/^\d{4}-\d\d-\d\d$/.test(x.date)&&x.date>=fx.date&&x.date<=new Date().toISOString().slice(0,10)
}
try{
  const prefs=JSON.parse(localStorage.getItem(prefsKey)||'{}')
  // language and currency now move together; an older saved choice of either one picks Taiwan
  if(prefs.lang==='zh-Hant'||prefs.currency==='TWD'){lang.value='zh-Hant';currency.value='TWD'}
  const cached=JSON.parse(localStorage.getItem('likholele:fx:2'))
  if(valid(cached))fx=cached
}catch{}
async function refresh(){
  if(sz()||fx.date>=new Date().toISOString().slice(0,10))return
  try{
    const data=await (await fetch('https://open.er-api.com/v6/latest/SZL')).json()
    const next={rate:data.rates.TWD,date:new Date(data.time_last_update_unix*1000).toISOString().slice(0,10)}
    if(data.base_code!=='SZL'||!valid(next))return
    localStorage.setItem('likholele:fx:2',JSON.stringify(next))
    if(!sheet.open){fx=next;sync()}
  }catch{}
}
function savePrefs(){
  try{localStorage.setItem(prefsKey,JSON.stringify({lang:lang.value,currency:currency.value}))}catch{}
  sync();refresh()
}
// the region bubble: Eswatini = English + lilangeni, Taiwan = Chinese + NT$
{
  const btn=$('#region'),pop=$('#regionPop'),regions={SZ:['en','SZL'],TW:['zh-Hant','TWD']}
  // "my location" reads the time zone and browser languages; it never asks for GPS
  const guess=()=>{
    const tz=Intl.DateTimeFormat().resolvedOptions().timeZone||''
    const langs=navigator.languages||[navigator.language||'']
    return tz==='Asia/Taipei'||langs.some(l=>/^zh-(TW|Hant)/i.test(l))?'TW':'SZ'
  }
  const open=yes=>{pop.hidden=!yes;btn.setAttribute('aria-expanded',yes)}
  btn.onclick=()=>open(pop.hidden)
  pop.onclick=e=>{
    const b=e.target.closest('[data-region]');if(!b)return
    const [l,c]=regions[b.dataset.region==='auto'?guess():b.dataset.region]
    lang.value=l;currency.value=c;savePrefs()
    open(false);btn.focus()
  }
  document.addEventListener('click',e=>{if(!pop.hidden&&!e.target.closest('.region'))open(false)})
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!pop.hidden){open(false);btn.focus()}})
}
function controls(i){
  const n=quantities[i], name=nameOf(i)
  return n ? `<div class="qty"><button data-index="${i}" data-step="-1" aria-label="${t('減少','Remove ')}${name}">−</button><span>${n}</span><button data-index="${i}" data-step="1" aria-label="${t('增加','Add ')}${name}" ${n===99?'disabled':''}>＋</button></div>`
    : `<button class="add" data-index="${i}" data-step="1" aria-label="${t('加入','Add ')}${name}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span class="add-label">${t('加入','Add')}</span></button>`
}
function render(){
  const count=total()
  $('#count').textContent=count;$('#count').toggleAttribute('data-zero',!count)
  // the cook's speech bubble is the bag: a hint while it is empty, then the count and total
  $('#checkout').innerHTML=count
    ?`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l1 13H4zM9 11V7a3 3 0 016 0v4"/></svg>${count} · <strong>${money(sum())}</strong>`
    :t('餓了嗎？點 ＋','Hungry? Tap +')
  $('#checkout').ariaLabel=count?`${t('查看點餐袋','View bag')}, ${count}, ${money(sum())}`:t('點餐袋是空的','Your bag is empty')
  $('#pair').disabled=quantities[0]>=99||quantities[2]>=99
  // a text-first list: arch photo, then a small tag, the name and price on one line, the local name, a line or two, and the add button
  $('#dishes').innerHTML=food.slice(0,dishCount).map(([,local,desc],i)=>`
    <article class="dish">${i===2?'<img class="chilli" src="assets/raster/chilli.webp" width="225" height="300" alt="" aria-hidden="true">':''}<div class="photo" data-photo="${i}"><img src="${photo(i)}" alt="${nameOf(i)}"></div>
    <div class="dish-text"><span class="tag">${t(...tags[i])}</span>
    <div class="name"><h3>${nameOf(i)}</h3><span class="price">${money(unit(i))}</span></div>
    <span class="local" lang="ss">${local}</span>
    <p class="desc">${t(desc,english[i][1])}</p><div class="order">${controls(i)}</div></div></article>`).join('')
  // the drinks sit in their own framed box; the drinking warning stays under the heading on every screen size
  $('#drinks').innerHTML=`<div class="drinks-head"><h3 class="title">${t('飲品','Drinks')}</h3><small>${t('禁止酒駕 · 飲酒過量，有害健康','No drink-driving · 18+ only')}</small></div>`+
    food.slice(dishCount).map(([,local,desc],k)=>{const i=dishCount+k;return `
    <div class="drink"><div class="photo" data-photo="${i}"><img src="${photo(i)}" alt="${nameOf(i)}"></div><div class="name"><h3>${nameOf(i)}</h3><span class="price">${money(unit(i))}</span></div>
    <p class="drink-sub"><span lang="ss">${local}</span> · ${t(desc,english[i][1])}</p>
    <div class="order">${controls(i)}</div></div>`}).join('')
  lane.refill()
}
function review(done=false){
  confirmed=done
  $('#sheetTitle').textContent=done?t('我的點餐單','Order summary'):t('點餐袋','Your bag')
  const lines=food.map((_,i)=>quantities[i]?`
    <div class="line"><img src="${photo(i)}" alt=""><div>${nameOf(i)}<br><small>${money(unit(i)*quantities[i])}</small></div>
    ${done?'<span class="times">× '+quantities[i]+'</span>':controls(i)}</div>`:'').join('')
  $('#lines').innerHTML=lines?`${done?'<img class="swallowtail" src="assets/raster/citrus-swallowtail.webp" width="560" height="361" alt="" aria-hidden="true"><div class="receipt">'+lines+'</div>':lines}<div class="total">${t('合計','Total')}<strong>${money(sum())}</strong></div>
    <p>${done?t('請向店員出示此單。尚未送出訂單或付款。','Show this to staff. No order or payment has been sent.'):t('確認後可出示點餐單，不會自動傳送或扣款。','Review your order before showing it to staff. No payment will be taken.')}</p>
    <button class="confirm" data-action="${done?'edit':'finish'}">${done?t('修改餐點','Edit order'):t('確認並顯示點餐單','Show order summary')}</button>`
    :`<p>${t('還沒選餐，從菜單挑一道吧。','Your bag is empty. Choose a dish to get started.')}</p><button class="confirm" data-action="browse">${t('前往菜單','Browse menu')}</button>`
  if(!sheet.open)sheet.showModal()
}
function update(){
  try{localStorage.setItem(storageKey,JSON.stringify(quantities))}catch{}
  render()
  const el=$('#count');el.classList.remove('bump');void el.offsetWidth;el.classList.add('bump')
  if(sheet.open)review()
  $('#status').textContent= sum()?$('#checkout').ariaLabel:t('點餐袋已清空','Bag emptied')
}
document.addEventListener('click',e=>{
  const button=e.target.closest('button')
  if(!button)return
  const {index,step,action}=button.dataset
  if(index!==undefined){
    const i=Number(index),before=quantities[i]
    // read where the photo is before the menu is redrawn
    const shot=!sheet.open&&step==='1'?snap($(`[data-photo="${i}"] img`),i):null
    quantities[i]=Math.max(0,Math.min(99,before+Number(step)))
    update()
    if(shot&&quantities[i]>before)launch([shot])
    const root=sheet.open?sheet:$('#menu')
    const target=root.querySelector(`[data-index="${index}"][data-step="${step}"]`)||root.querySelector(`[data-index="${index}"]`)||root.querySelector('button')
    target?.focus({preventScroll:true})
  }else if(button.id==='pair'){
    const [a,b]=$$('.combo-photos img')
    const shots=[snap(a,0),snap(b,2)]
    quantities[0]++; quantities[2]++; update()
    launch(shots)
    button.textContent=t('已加入點餐袋','Added to bag')
    clearTimeout(button.timer)
    button.timer=setTimeout(()=>button.textContent=t('兩道都加入','Add both'),1800)
  }else if(button.hasAttribute('data-open')||action==='edit')review()
  else if(action==='finish')review(true)
  else if(button.id==='close'||action==='browse'){
    sheet.close()
    if(action==='browse')$('#menu').scrollIntoView()
  }
})

// header links and side dots follow the page on screen
{
  const links=$$('.links a,.dots a')
  const io=new IntersectionObserver(entries=>{
    for(const e of entries)if(e.isIntersecting){document.documentElement.dataset.page=e.target.id;for(const a of links){if(a.hash==='#'+e.target.id)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')}}
  },{threshold:.55})
  $$('.page').forEach(p=>io.observe(p))
}

/* ---------- the cart lane: a little cook in a tweed golf cap, bottle-green jacket and white trousers pushes a cart ---------- */
const lane={cells:[],shown:0,pending:0,flying:0,refill(){},point(){},bump(){},visible(){return false}}
{
  const cv=$('#lane'),g=cv.getContext('2d'),bubble=$('#checkout')
  const INK='#2b221b'
  const COL={c:'#c8b38a',d:'#8f7a55',k:'#7a4a2c',h:'#1b1716',e:'#2f6b4f',w:'#efe7da',n:'#6b4a2e',s:'#3e5eb9',y:'#f2c230',r:'#b5262a',g:'#c9a45c',o:'#9e9483'}
  const body=['..ccccc....','..cccccddd.','..kkkkk....','..kkkkhk...','..kkkkkk...','...kkkk....','..ewwwe....','.eeeeeeeekk','.eeeeeee...','.eeeeeee...','.eeeeeee...','..wwwww....','..wwwww....']
  const legs=[['..ww.ww....','..ww..ww...','.ww....ww..','.nn....nn..'],['..wwww.....','...www.....','...www.....','...nnnn....']]
  let bw=0 // bubble width, measured when its text changes
  const cart=['gg............','..g...........','..gggggggggggg','..g.........g.','..g.........g.','...g.......g..','...ggggggggg..','....g.....g...','...ooo...ooo..','...ooo...ooo..']
  const CX=11,CY=7,GW=25 // the cart hangs off the cook's hand; the whole group is 25 pixels wide
  // pile slots in the basket, bottom row first, each row filled from the middle out
  const slots=[]
  for(const [row,a,b] of [[5,4,10],[4,3,11],[3,3,11],[2,4,10],[1,5,9],[0,6,8],[-1,7,7]]){
    const cols=[];for(let c=a;c<=b;c++)cols.push(c)
    cols.sort((m,n)=>Math.abs(m-(a+b)/2)-Math.abs(n-(a+b)/2))
    for(const c of cols)slots.push([CX+c,CY+row])
  }
  let W=0,H=0,dpr=1,p=3,x=-1,dir=1,last=0,raf=0,seen=false,bumpAt=-1e4,clock=0
  // run: a dash to stand under a dish; rest: how long the cook waits there before strolling again
  let dash=null,restUntil=0,stride=6
  function size(){
    W=cv.clientWidth;H=cv.clientHeight;dpr=Math.min(devicePixelRatio||1,2)
    cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)
    // small enough to leave room for the speech bubble over the cook's head
    p=Math.max(2,Math.floor((H-36)/19))
    // start in the middle of the lane
    x=x<0?(W-GW*p)/2:Math.min(x,Math.max(0,limit()))
    draw()
  }
  const limit=()=>W-GW*p-8
  const ground=()=>H-p*2
  const top=()=>ground()-17*p
  const lift=now=>{const k=(now-bumpAt)/260;return k>0&&k<1?Math.round(Math.sin(k*Math.PI)*p*1.5):0}
  // o>0 draws the pixel grown by o on every side: the ink pass under the sprite leaves a hairline outline, so the light cap and trousers read on paper
  function px(col,row,color,dy=0,o=0){
    const c=dir>0?col:GW-1-col
    g.fillStyle=o?INK:color;g.fillRect(Math.round(x+c*p)-o,Math.round(top()+row*p-dy)-o,p+o*2,p+o*2)
  }
  function draw(now=performance.now()){
    g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H)
    // ground: a bead line in the flag's colours
    const beads=[COL.s,COL.y,COL.r,COL.y]
    g.globalAlpha=.8
    for(let i=0,gx=0;gx<W;gx+=p*3,i++){g.fillStyle=beads[i%4];g.fillRect(gx,ground()+p*.5,p,p)}
    g.globalAlpha=1
    const walking=!calm.matches&&raf&&stride
    const frame=walking?Math.floor(clock*stride)%2:0
    const bob=walking&&frame?1:0, hop=lift(now)
    const n=Math.min(slots.length,lane.flying?Math.floor(lane.shown):lane.cells.length)
    for(const o of [1,0]){
      body.forEach((row,r)=>[...row].forEach((ch,c)=>ch!=='.'&&px(c,r,COL[ch],bob+hop*.5,o)))
      legs[frame].forEach((row,r)=>[...row].forEach((ch,c)=>ch!=='.'&&px(c,13+r,COL[ch],0,o)))
      cart.forEach((row,r)=>[...row].forEach((ch,c)=>ch!=='.'&&px(CX+c,CY+r,COL[ch],r<8?hop:0,o)))
      for(let i=0;i<n;i++)px(slots[i][0],slots[i][1],lane.cells[i],hop,o)
    }
    // the bubble's tail points at the middle of the cap; the bubble slides to stay inside the lane
    const col=dir>0?4.5:GW-5.5,hx=x+col*p
    const left=Math.max(0,Math.min(W-bw,hx-22))
    bubble.style.transform=`translate(${Math.round(left)}px,${-Math.round(H-top()+8+bob+hop*.5)}px)`
    bubble.style.setProperty('--tail',Math.round(hx-left)+'px')
  }
  function tick(now){
    raf=requestAnimationFrame(tick)
    const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;clock+=dt
    const max=limit()
    if(dash){
      // run with an easy start and stop, timed to reach the spot as the first pixels land
      const k=Math.min(1,(now-dash.t0)/1000/dash.dur),e=k<.5?2*k*k:1-(-2*k+2)**2/2
      x=dash.from+(dash.to-dash.from)*e
      stride=Math.min(16,6+Math.abs(dash.to-dash.from)/dash.dur/40)
      if(k>=1){dash=null;restUntil=now+1100}
    }else if(now<restUntil){stride=0}
    else if(max>8){
      // stroll back and forth around the middle, so every dish is a short run away
      stride=6
      const mid=(W-GW*p)/2,span=Math.min(W*.12,160)
      x+=dir*34*dt
      if(x>Math.min(max,mid+span)&&dir>0)dir=-1
      if(x<Math.max(8,mid-span)&&dir<0)dir=1
    }
    draw(now)
  }
  function run(){
    if(raf||!seen||calm.matches){if(!raf)draw();return}
    last=performance.now();raf=requestAnimationFrame(tick)
  }
  function stop(){cancelAnimationFrame(raf);raf=0;draw()}
  new IntersectionObserver(([e])=>{seen=e.isIntersecting;seen?run():stop()}).observe(cv)
  new ResizeObserver(size).observe(cv)
  calm.addEventListener('change',()=>{stop();run()})
  cv.addEventListener('click',()=>review())
  lane.refill=()=>{
    lane.cells=[]
    quantities.forEach((n,i)=>{for(let k=0;k<n*4;k++)lane.cells.push(palettes[i][k%3])})
    lane.cells.length=Math.min(lane.cells.length,slots.length)
    if(!lane.flying)lane.shown=lane.pending=lane.cells.length
    bw=bubble.offsetWidth
    if(!raf)draw()
  }
  // where pixels should land: the middle of the basket, wherever the cart is now
  lane.point=()=>{
    const r=cv.getBoundingClientRect(),col=CX+7.5
    return [r.left+x+(dir>0?col:GW-col)*p,r.top+top()+(CY+3)*p]
  }
  lane.visible=()=>{const r=cv.getBoundingClientRect();return r.width>0&&r.top<innerHeight&&r.bottom>0}
  // the cook runs until the basket sits right under a point on screen, arriving after `dur` seconds
  lane.runTo=(clientX,dur)=>{
    if(!raf)return
    const target=clientX-cv.getBoundingClientRect().left
    const basket=d=>(d>0?CX+7.5:GW-CX-7.5)*p
    const next=target>=x+basket(dir)?1:-1
    // turning round mirrors the group, so shift it to keep the cook on the same spot
    if(next!==dir){x+=next>0?14*p:-14*p;dir=next}
    const to=Math.max(0,Math.min(limit(),target-basket(dir)))
    dash={from:x,to,t0:performance.now(),dur:Math.max(.2,dur)}
  }
  lane.bump=()=>{
    bumpAt=performance.now()
    bubble.classList.remove('pop');void bubble.offsetWidth;bubble.classList.add('pop')
    if(!raf)draw()
  }
  lane.size=()=>p
}

/* ---------- a dish breaks into pixels that drop straight into the cart (or arc into the bag when the cart is off screen) ---------- */
const flyCanvas=$('#fly'),fg=flyCanvas.getContext('2d')
let parts=[],flyRaf=0
const sampler=document.createElement('canvas').getContext('2d',{willReadFrequently:true})
function pixels(img,r,cols,rows,item){
  // object-fit: cover crop, then one colour per cell
  try{
    const iw=img.naturalWidth,ih=img.naturalHeight
    if(!iw)throw 0
    const s=Math.max(r.width/iw,r.height/ih),sw=r.width/s,sh=r.height/s
    sampler.canvas.width=cols;sampler.canvas.height=rows
    sampler.drawImage(img,(iw-sw)/2,(ih-sh)/2,sw,sh,0,0,cols,rows)
    const d=sampler.getImageData(0,0,cols,rows).data,out=[]
    for(let i=0;i<d.length;i+=4)out.push(`rgb(${d[i]},${d[i+1]},${d[i+2]})`)
    return out
  }catch{
    // opened from a file:// address the canvas may not read the photo, so use the dish's own colours
    return Array.from({length:cols*rows},(_,k)=>palettes[item][k%3])
  }
}
// a few falling pixels turn into tiny food on the way down: each dish's own, plus drumsticks and bread
const icons={
  drum:{px:['...bbb.','..bhbbb','..bbbbb','...bbb.','..w....','.ww....','w.w....'],c:{b:'#b8682e',h:'#e6a15c',w:'#f3ebdd'}},
  bread:{px:['.hhhhh.','hbhbhbh','bbbbbbb','bbbbbbb','.ddddd.'],c:{h:'#f3d68a',b:'#d9a548',d:'#a8732c'}},
  bowl:{px:['.wwwww.','wwwwwww','ccccccc','.ccccc.','..ccc..'],c:{w:'#f4ecd8',c:'#8a5a3a'}},
  beans:{px:['.ynyny.','nynynyn','ccccccc','.ccccc.','..ccc..'],c:{y:'#e6c35a',n:'#7a4a2c',c:'#8a5a3a'}},
  cup:{px:['ccccc','cwwwc','cwwwc','cwwwc','.ccc.'],c:{c:'#cfc3a4',w:'#f4ecd8'}},
  glass:{px:['ggggg','gyyyg','.gyg.','..g..','.ggg.'],c:{g:'#e9e2cf',y:'#e0bc5a'}}
}
const dishIcon=['bowl','beans','drum','bread','cup','glass']
const GRAVITY=1800 // px/s², slow enough to watch the pixels fall
// read a photo's place and colours before the menu is redrawn
function snap(img,item){
  const r=img?.getBoundingClientRect()
  if(!r||!r.width||r.bottom<0||r.top>innerHeight)return null
  const cols=14,rows=Math.max(8,Math.min(20,Math.round(cols*r.height/r.width)))
  return {r,cols,rows,item,colors:pixels(img,r,cols,rows,item)}
}
function launch(shots){
  if(calm.matches)return
  const toLane=lane.visible()
  const before=parts.length
  for(const shot of shots){
    if(!shot)continue
    const {r,cols,rows,item,colors}=shot,cw=r.width/cols,ch=r.height/rows
    $$(`[data-photo="${item}"]`).forEach(el=>el.classList.add('dissolve'))
    // with the cart on screen the pixels drop at once, bottom rows first, and the cook runs
    // under the dish so the cart gets there just as the first ones land
    if(toLane){
      const fall=Math.sqrt(2*Math.max(8,lane.point()[1]-(r.bottom-ch/2))/GRAVITY)
      lane.runTo(r.left+r.width/2,.15+fall)
    }
    const total=rows*cols,picks=new Set()
    while(picks.size<Math.min(7,total))picks.add(Math.floor(Math.random()*total))
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)parts.push({
      x:r.left+(i+.5)*cw,y:r.top+(j+.5)*ch,w:Math.min(cw,ch)*.9,color:colors[j*cols+i],
      icon:toLane&&picks.has(j*cols+i)?icons[Math.random()<.6?dishIcon[item]:Math.random()<.5?'drum':'bread']:null,
      delay:toLane?.15+(rows-1-j)*.028+Math.random()*.1:.04*j+Math.random()*.28,dur:.62+Math.random()*.3,
      lift:70+Math.random()*110,drift:(Math.random()-.5)*80,toLane,start:performance.now(),gain:0
    })
  }
  const added=parts.length-before
  if(!added)return
  // the pile grows a little with every pixel that lands
  if(toLane){
    const gain=(lane.cells.length-lane.pending)/added
    for(let k=before;k<parts.length;k++)parts[k].gain=gain
    lane.pending=lane.cells.length
    lane.flying++
  }
  setTimeout(()=>$$('.photo.dissolve').forEach(el=>el.classList.remove('dissolve')),950)
  if(!flyRaf)flyRaf=requestAnimationFrame(frame)
}
function frame(now){
  const dpr=Math.min(devicePixelRatio||1,2),W=innerWidth,H=innerHeight
  if(flyCanvas.width!==Math.round(W*dpr)||flyCanvas.height!==Math.round(H*dpr)){flyCanvas.width=Math.round(W*dpr);flyCanvas.height=Math.round(H*dpr)}
  fg.setTransform(dpr,0,0,dpr,0,0);fg.clearRect(0,0,W,H)
  const bag=$('.bag').getBoundingClientRect(),bagPoint=[bag.left+bag.width-22,bag.top+bag.height/2]
  const lanePoint=lane.point(),pixel=lane.size?.()||3
  let landedLane=false,landedBag=false
  parts=parts.filter(q=>{
    const k=(now-q.start)/1000-q.delay
    const [tx,ty]=q.toLane?lanePoint:bagPoint
    if(q.toLane){
      // straight down under gravity, gathering into the basket as it falls
      let px=q.x,py=q.y,w=q.w
      let s=0
      if(k>0){
        const D=Math.max(8,ty-q.y);s=Math.min(1,k/Math.sqrt(2*D/GRAVITY))
        if(s>=1){lane.shown+=q.gain;landedLane=true;return false}
        py=q.y+D*s*s
        px=q.x+(tx-q.x)*s*s*(3-2*s)
        w=q.w+(pixel-q.w)*s
      }
      if(q.icon&&s>.18){
        // this pixel has turned into a tiny drumstick, loaf, bowl or cup
        const u=Math.max(2,pixel),rows=q.icon.px,ox=Math.round(px-rows[0].length*u/2),oy=Math.round(py-rows.length*u/2)
        rows.forEach((row,r)=>[...row].forEach((ch,c)=>{if(ch!=='.'){fg.fillStyle=q.icon.c[ch];fg.fillRect(ox+c*u,oy+r*u,u,u)}}))
      }else{fg.fillStyle=q.color;fg.fillRect(Math.round(px-w/2),Math.round(py-w/2),Math.ceil(w),Math.ceil(w))}
      return true
    }
    if(k>=q.dur){
      if(q.toLane){lane.shown+=q.gain;landedLane=true}else landedBag=true
      return false
    }
    let px=q.x,py=q.y,w=q.w
    if(k>0){
      const s=k/q.dur,e=s<.5?2*s*s:1-(-2*s+2)**2/2
      const cx=q.x+(tx-q.x)*.25+q.drift,cy=Math.min(q.y,ty)-q.lift
      px=(1-e)**2*q.x+2*(1-e)*e*cx+e*e*tx
      py=(1-e)**2*q.y+2*(1-e)*e*cy+e*e*ty
      w=q.w+(pixel-q.w)*Math.min(1,e*1.3)
    }
    fg.fillStyle=q.color;fg.fillRect(Math.round(px-w/2),Math.round(py-w/2),Math.ceil(w),Math.ceil(w))
    return true
  })
  if(landedLane)lane.bump()
  if(landedBag){const el=$('#count');el.classList.remove('bump');void el.offsetWidth;el.classList.add('bump')}
  if(!parts.some(q=>q.toLane)&&lane.flying){lane.flying=0;lane.refill()}
  if(parts.length)flyRaf=requestAnimationFrame(frame)
  else{flyRaf=0;fg.clearRect(0,0,W,H)}
}

sync()
refresh()

// Home: Africa drawn as one fine white line that traces itself once; then Eswatini, in its real shape, lights up.
{
  const box=$('.hero-map'),svg=$('#africa'),coast=$('#coast'),dot=$('.dot'),place=$('#place'),hero=$('#home')
  const AF=[[-5.9,35.8],[-9.8,31.5],[-13.2,27.6],[-16.9,21.3],[-17.5,14.7],[-16.7,12.3],[-13.7,9.5],[-11.4,6.9],[-7.5,4.4],[-2,4.8],[1.2,6.1],[4.5,6.3],[8.5,4.5],[9.6,2.5],[9.3,-.5],[11.8,-4.8],[13.1,-8.8],[13.6,-12.4],[11.8,-17.5],[14.5,-22.9],[16.5,-28.6],[18.4,-33.9],[20,-34.8],[22.5,-34],[25.6,-33.9],[28,-32.6],[30.9,-29.9],[32.05,-28.8],[32.4,-28.2],[32.7,-27.4],[32.9,-26.85],[32.85,-26.3],[32.6,-26],[35.5,-24],[35.3,-21],[34.6,-19.7],[36.9,-17.3],[40.5,-15],[40.5,-10.5],[39.3,-6.8],[39.7,-4],[41.6,-1.6],[44,1.5],[47,4.5],[49,7.5],[51.2,10.4],[48.5,11.3],[44.5,10.4],[43.3,11.9],[41.7,14],[39.5,15.5],[38.5,18],[37.3,21],[35.6,23.9],[34,26.8],[32.6,29.9],[32.3,31.3],[29.9,31.2],[25.2,31.6],[20.1,32.1],[19.5,30.4],[16.6,31.2],[15.1,32.4],[13.2,32.9],[11.1,33.3],[10.2,36.8],[8.6,36.9],[3,36.8],[-1.9,35.1]]
  const MG=[[49.3,-12],[50.5,-15.5],[49.8,-17],[48.9,-20],[47.9,-23.5],[47.1,-25],[45.2,-25.5],[44,-24.5],[43.3,-22],[44.4,-19.5],[44,-17],[46.3,-15.8],[48,-14]]
  // Eswatini's border, west of Mozambique and wrapped by South Africa on the other three sides
  const SZ=[[31.15,-25.8],[31.42,-25.73],[31.86,-25.99],[31.98,-26.29],[32.07,-26.58],[32.13,-26.84],[32.08,-27.1],[31.97,-27.31],[31.55,-27.3],[31.16,-27.2],[30.9,-26.98],[30.69,-26.74],[30.68,-26.42],[30.8,-26.15],[30.98,-25.93]]
  const centre=[31.45,-26.5]
  const shape=s=>'M'+SZ.map(q=>at(q,s).map(v=>v.toFixed(1)).join(' ')).join('L')+'Z'
  // longitude/latitude to the 70 × 74 box that holds the continent
  const at=([lon,lat],s)=>[(lon+18)*s,(38-lat)*s]
  // a closed curve through every point (Catmull-Rom), so the coast reads as a drawn line, not a polygon
  const curve=(pts,s)=>{
    const p=pts.map(q=>at(q,s)),n=p.length,f=v=>v.toFixed(1)
    let d=`M${f(p[0][0])} ${f(p[0][1])}`
    for(let i=0;i<n;i++){
      const a=p[(i-1+n)%n],b=p[i],c=p[(i+1)%n],e=p[(i+2)%n]
      d+=`C${f(b[0]+(c[0]-a[0])/6)} ${f(b[1]+(c[1]-a[1])/6)} ${f(c[0]-(e[0]-b[0])/6)} ${f(c[1]-(e[1]-b[1])/6)} ${f(c[0])} ${f(c[1])}`
    }
    return d+'Z'
  }
  function layout(){
    const W=box.clientWidth,H=box.clientHeight
    if(!W||!H)return
    const s=W/70
    svg.setAttribute('viewBox',`0 0 ${W} ${H}`)
    coast.setAttribute('d',curve(AF,s)+curve(MG,s))
    const len=Math.ceil(coast.getTotalLength())
    // the faint second pen stroke follows the same coast
    for(const line of [coast,$('#sketch')]){
      line.setAttribute('d',coast.getAttribute('d'))
      line.style.strokeDasharray=len
      line.style.setProperty('--len',len)
    }
    $('#eswatini').setAttribute('d',shape(s))
    const [x,y]=at(centre,s)
    dot.style.left=x+'px';dot.style.top=y+'px'
    // the place name sits beside the dot, on whichever side has room
    const b=box.getBoundingClientRect(),h=hero.getBoundingClientRect()
    const left=b.left-h.left+x,top=b.top-h.top+y
    const room=h.width-left-40>place.offsetWidth+16
    place.style.top=top-place.offsetHeight/2+'px'
    place.style.left=room?left+32+'px':left-32-place.offsetWidth+'px'
    if(!box.classList.contains('drawn'))box.classList.add('drawn')
  }
  const watch=new ResizeObserver(layout);watch.observe(box);watch.observe(place)
  document.fonts?.ready.then(layout)
}

// Line illustrations draw themselves in, and the engraved pieces rise in, the first time their page comes into view
{
  const art=document.querySelectorAll('.deco.draw,.deco.pic,.art')
  if(!('IntersectionObserver' in window))art.forEach(el=>el.classList.add('on'))
  else{
    const seen=new IntersectionObserver(list=>{
      for(const e of list)if(e.isIntersecting){e.target.classList.add('on');seen.unobserve(e.target)}
    },{threshold:.35})
    art.forEach(el=>seen.observe(el))
  }
}

// ---------- the butterfly: rests on one thing per page, flies ahead when the page changes, and circles a dish when it is added ----------
// it lives in document coordinates, so at rest it simply scrolls with its page
{
  const el=$('#flyer'),body=el.firstElementChild
  // [what it sits on, how far across, how far down, narrowest screen for it]; the first one visible at this screen size is used
  const perches={
    home:[['.cover-flower',.16,.19],['#mark',.8,.22]],
    menu:[['.drinks-box',.14,0,861],['#menuTitle',1.22,1]],
    guide:[['.deco--pot',.14,.36]],
    about:[['.art--turaco',.82,.13],['.mission .eyebrow',.86,1.1]],
    visit:[['.deco--aloe',.98,.42]]
  }
  let x=0,y=0,raf=0,page='',shown=false
  const size=()=>el.offsetWidth
  const keep=v=>Math.max(size()*.5,Math.min(document.documentElement.clientWidth-size()*.8,v))
  const spot=(r,fx,fy)=>[keep(r.left+scrollX+r.width*fx),r.top+scrollY+r.height*fy]
  function perch(){
    for(const [sel,fx,fy,min=0] of perches[page]||[]){
      if(innerWidth<min)continue
      const r=$(sel)?.getBoundingClientRect()
      if(r?.width&&getComputedStyle($(sel)).visibility!=="hidden")return spot(r,fx,fy)
    }
    return null
  }
  const put=()=>{el.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`}
  function rest(){
    cancelAnimationFrame(raf);raf=0
    const p=perch();if(!p)return
    ;[x,y]=p;put();el.dataset.pose='rest';delete el.dataset.stroke;body.style.transform=''
  }
  // follow a path (k from 0 to 1 gives a point) for ms, then go on to the next leg
  function follow(path,ms,pose,next){
    cancelAnimationFrame(raf)
    const t0=performance.now()
    el.dataset.pose=pose
    const step=now=>{
      const k=Math.max(0,Math.min(1,(now-t0)/ms)),e=k<.5?2*k*k:1-(-2*k+2)**2/2
      const [nx,ny]=path(pose==='circle'?k:e),dx=nx-x,dy=ny-y
      // a butterfly never flies straight: it bobs, less near both ends
      const bob=Math.sin(now/95)*size()*.13*Math.sin(k*Math.PI)
      x=nx;y=ny
      el.style.transform=`translate(${x.toFixed(1)}px,${(y+bob).toFixed(1)}px)`
      // Register both poses at the thorax. Slow the wingbeat on approach.
      const phase=(now-t0)/175 + .09*Math.sin((now-t0)/130) - .32*k**6
      el.dataset.stroke=Math.cos(phase*2*Math.PI)>.12?'fold':'open'
      const tilt=Math.max(-30,Math.min(30,Math.atan2(dy,Math.abs(dx)+.2)*32))
      body.style.transform=`scaleX(${(pose==='circle'?dx<0:goingLeft)?-1:1}) rotate(${tilt}deg)`
      if(k<1)raf=requestAnimationFrame(step);else next()
    }
    raf=requestAnimationFrame(step)
  }
  let goingLeft=false
  function travel(target,next){
    const [ax,ay]=[x,y],[bx,by]=target,d=Math.hypot(bx-ax,by-ay)
    if(d<4)return next()
    goingLeft=bx<ax
    // swing out to one side, and come down onto the spot from above
    const side=keep((ax+bx)/2+(goingLeft?1:-1)*Math.min(180,innerWidth*.16))
    const over=by-Math.min(150,d*.35)
    const path=k=>{const u=1-k;return [u**3*ax+3*u*u*k*side+3*u*k*k*bx+k**3*bx,u**3*ay+3*u*u*k*(ay+(by-ay)*.4)+3*u*k*k*over+k**3*by]}
    follow(path,Math.max(700,Math.min(2100,d*1.7)),'travel',next)
  }
  const atlas=document.querySelector('.atlas')
  atlas.addEventListener('toggle',()=>{if(shown&&page==='home')calm.matches?rest():home()})
  const home=()=>{const p=perch();if(p)travel(p,rest)}
  function show(){
    if(shown)return
    shown=true;el.classList.add('on')
    if(calm.matches||page!=='home')return rest()
    // first arrival: in from beyond the top left corner
    x=-size();y=scrollY+innerHeight*.12;put();home()
  }
  function turn(){
    const now=document.documentElement.dataset.page
    if(!now||now===page){if(shown&&!raf)rest();return}
    page=now
    if(!shown)return
    calm.matches?rest():home()
  }
  new MutationObserver(turn).observe(document.documentElement,{attributes:true,attributeFilter:['data-page','lang']})
  addEventListener('resize',()=>{if(shown)rest()})
  document.fonts?.ready.then(()=>{if(shown&&!raf)rest()})
  // a dish is added: over to its photo, once around it, and back. Read the photo before the menu is redrawn
  document.addEventListener('click',e=>{
    const b=e.target.closest('#menu [data-step="1"]')
    if(!b||!shown||calm.matches)return
    const r=$(`[data-photo="${b.dataset.index}"]`)?.getBoundingClientRect();if(!r?.width)return
    const [cx,cy]=[r.left+scrollX+r.width/2,r.top+scrollY+r.height/2],rad=Math.max(r.width,r.height)*.56
    const a0=Math.atan2(y-cy,x-cx)
    const ring=k=>{const a=a0+k*Math.PI*2;return [keep(cx+Math.cos(a)*rad),cy+Math.sin(a)*rad]}
    travel(ring(0),()=>follow(ring,1300,'circle',home))
  },true)
  page=document.documentElement.dataset.page||''
  setTimeout(()=>{page=document.documentElement.dataset.page||'home';show()},calm.matches?0:1500)
}
