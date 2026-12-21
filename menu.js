const food=[['白玉米粥','Liphalishi','玉米粉加水慢煮，攪到細緻滑順。味道清淡，適合搭配烤肉。',80],['玉米燉豆','Umncushu','玉米粒和豆子一起燉到湯汁濃稠，每一口都嚐得到穀物的甜味。',150],['炭烤雞','Chicken Dust','雞肉在炭火上烤出焦香，外皮微脆，撕開後還留著肉汁。',220],['玉米麵包','Sikhwa Sembila','趁熱撕開，鬆軟的麵包帶著淡淡玉米香，適合沾著燉豆的湯汁吃。',90],
 ['玉米酸飲','Emahewu','玉米粥輕微發酵，微酸冰涼。',60],['馬魯拉果酒','Buganu','馬魯拉果釀的傳統果酒，果香帶微酸。',180]]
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
 ['Maize porridge','Finely ground maize simmered until silky smooth. Its mild flavour pairs well with grilled meat.'],
 ['Samp and beans','Maize and beans simmer together until the broth thickens and the grain tastes sweet.'],
 ['Charcoal chicken','Flame-grilled chicken with crisp, smoky skin and juicy meat.'],
 ['Maize bread','Tear this tender bread while warm and use it to soak up the bean broth.'],
 ['Maize drink','Lightly fermented, served cold.'],
 ['Marula wine','Traditional marula fruit wine, lightly tart.']
]
// the colours each dish turns into when it lands in the pixel cart
const palettes=[['#efe6d2','#d8ccb0','#f7f1e3'],['#c9a15a','#8a5a3a','#e0c070'],['#c0703a','#e09a50','#9a5226'],['#e8c77a','#c89a4a','#f3dfa6'],['#e9e2cf','#cfc3a4','#bfae86'],['#c9a24a','#e0bc5a','#9a7a32']]
// photos: 0–3.jpg are the dishes, 4.jpg is spare, so the drinks use 5.jpg and 6.jpg
const photo=i=>`${i<dishCount?i:i+1}.jpg`
const calm=matchMedia('(prefers-reduced-motion:reduce)')
const fine=matchMedia('(hover:hover) and (pointer:fine)')

// text: every [data-en] element keeps its Chinese markup and swaps to English
const zh=new Map($$('[data-en]').map(el=>[el,el.innerHTML]))
const zhLabel=new Map($$('[data-en-label]').map(el=>[el,el.getAttribute('aria-label')]))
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
const total=()=>quantities.reduce((a,b)=>a+b,0)
let confirmed=false
function sync(){
  document.documentElement.lang=lang.value
  document.title=t('Likholele｜史瓦帝尼餐桌','Likholele | A taste of Eswatini')
  for(const [el,html] of zh)el.innerHTML=t(html,el.dataset.en)
  for(const [el,label] of zhLabel)el.setAttribute('aria-label',t(label,el.dataset.enLabel))
  $('.bag').ariaLabel=t('開啟點餐袋','Open bag')
  $('#priceNote').textContent=t('示意價格','Sample prices')+' · '+currency.value
  $('#rate').hidden=!sz()
  $('#rate').innerHTML='1 TWD ≈ '+fx.rate.toFixed(5)+' SZL · '+fx.date+' · <a href="https://www.exchangerate-api.com/" target="_blank" rel="noopener">ExchangeRate-API</a>'
  $('#pairPrice').textContent=money(unit(0)+unit(2))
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
for(const input of $$('[name=language],[name=currency]'))input.onchange=()=>{
  try{localStorage.setItem('likholele:prefs',JSON.stringify({lang:lang.value,currency:currency.value}))}catch{}
  sync();refresh()
}
function controls(i){
  const n=quantities[i], name=nameOf(i)
  return n ? `<div class="qty"><button data-index="${i}" data-step="-1" aria-label="${t('減少','Remove ')}${name}">−</button><span>${n}</span><button data-index="${i}" data-step="1" aria-label="${t('增加','Add ')}${name}" ${n===99?'disabled':''}>＋</button></div>`
    : `<button class="add" data-index="${i}" data-step="1" aria-label="${t('加入','Add ')}${name}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>${t('加入','Add')}</button>`
}
function render(){
  const count=total()
  $('#count').textContent=count
  $('#checkout').hidden=!count
  $('#laneHint').hidden=!!count
  $('#checkoutCount').textContent=`${t('點餐袋','Bag')} · ${count} ${t('份','item'+(count===1?'':'s'))}`
  $('#checkoutTotal').textContent=money(sum())
  $('#checkout').ariaLabel=`${t('查看點餐袋','View bag')}，${count}，${money(sum())}`
  $('#pair').disabled=quantities[0]>=99||quantities[2]>=99
  $('#dishes').innerHTML=food.slice(0,dishCount).map(([,local,desc],i)=>`
    <article class="card"><div class="photo" data-photo="${i}"><img src="${photo(i)}" alt="${nameOf(i)}"></div>
    <span class="tag">${t(...tags[i])}</span>
    <div class="name"><h3>${nameOf(i)}</h3><span class="price">${money(unit(i))}</span></div>
    <span class="local" lang="ss">${local}</span>
    <p class="desc">${t(desc,english[i][1])}</p><div class="order">${controls(i)}</div></article>`).join('')
  $('#drinks').innerHTML=`<p class="drinks-head"><strong>${t('飲品','Drinks')}</strong><small>${t('禁止酒駕 · 飲酒過量，有害健康','No drink-driving · 18+ only')}</small></p>`+
    food.slice(dishCount).map(([,local,desc],k)=>{const i=dishCount+k;return `
    <div class="drink"><div class="photo" data-photo="${i}"><img src="${photo(i)}" alt="${nameOf(i)}"></div><div class="name"><h3>${nameOf(i)}</h3><span class="price">${money(unit(i))}</span></div>
    <p class="drink-sub">${t(...tags[i])} · <span lang="ss">${local}</span> · ${t(desc,english[i][1])}</p>
    <div class="order">${controls(i)}</div></div>`}).join('')
  lane.refill()
}
function review(done=false){
  confirmed=done
  $('#sheetTitle').textContent=done?t('我的點餐單','Order summary'):t('點餐袋','Your bag')
  const lines=food.map((_,i)=>quantities[i]?`
    <div class="line"><img src="${photo(i)}" alt=""><div>${nameOf(i)}<br><small>${money(unit(i)*quantities[i])}</small></div>
    ${done?'<span class="times">× '+quantities[i]+'</span>':controls(i)}</div>`:'').join('')
  $('#lines').innerHTML=lines?`${done?'<div class="receipt">'+lines+'</div>':lines}<div class="total">${t('合計','Total')}<strong>${money(sum())}</strong></div>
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
    for(const e of entries)if(e.isIntersecting)for(const a of links){if(a.hash==='#'+e.target.id)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')}
  },{threshold:.55})
  $$('.page').forEach(p=>io.observe(p))
}

/* ---------- the cart lane: a little cook in a red headwrap pushes a cart along the foot of the menu ---------- */
const lane={cells:[],shown:0,pending:0,flying:0,refill(){},point(){},bump(){},visible(){return false}}
{
  const cv=$('#lane'),g=cv.getContext('2d')
  const COL={r:'#b5262a',k:'#7a4a2c',h:'#1b1716',s:'#3e5eb9',y:'#f2c230',g:'#c9a45c',o:'#9e9483',w:'#f3ebdd'}
  const body=['..rrrrr....','.rrrrrrr...','.rkkkkk....','.kkkkhkk...','.kkkkkkk...','..kkkkk....','..sssss....','.sssssskkkk','.sssssss...','.ssyyyss...','.sssssss...','..rrrrr....','..rrrrr....']
  const legs=[['..rr.rr....','..kk..kk...','.kk....kk..','.hh....hh..'],['..rrrr.....','...kkk.....','...kkk.....','...hhhh....']]
  const cart=['gg............','..g...........','..gggggggggggg','..g.........g.','..g.........g.','...g.......g..','...ggggggggg..','....g.....g...','...ooo...ooo..','...ooo...ooo..']
  const CX=11,CY=7,GW=25 // the cart hangs off the cook's hand; the whole group is 25 pixels wide
  // pile slots in the basket, bottom row first, each row filled from the middle out
  const slots=[]
  for(const [row,a,b] of [[5,4,10],[4,3,11],[3,3,11],[2,4,10],[1,5,9],[0,6,8],[-1,7,7]]){
    const cols=[];for(let c=a;c<=b;c++)cols.push(c)
    cols.sort((m,n)=>Math.abs(m-(a+b)/2)-Math.abs(n-(a+b)/2))
    for(const c of cols)slots.push([CX+c,CY+row])
  }
  let W=0,H=0,dpr=1,p=3,x=12,dir=1,last=0,raf=0,seen=false,bumpAt=-1e4,clock=0
  function size(){
    W=cv.clientWidth;H=cv.clientHeight;dpr=Math.min(devicePixelRatio||1,2)
    cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)
    p=Math.max(2,Math.floor((H-4)/19))
    x=Math.min(x,Math.max(0,limit()))
    draw()
  }
  const limit=()=>{
    const hint=$('#laneHint')
    return W-GW*p-(hint.hidden?8:hint.offsetWidth+24)
  }
  const ground=()=>H-p*2
  const top=()=>ground()-17*p
  const lift=now=>{const k=(now-bumpAt)/260;return k>0&&k<1?Math.round(Math.sin(k*Math.PI)*p*1.5):0}
  function px(col,row,color,dy=0){
    const c=dir>0?col:GW-1-col
    g.fillStyle=color;g.fillRect(Math.round(x+c*p),Math.round(top()+row*p-dy),p,p)
  }
  function draw(now=performance.now()){
    g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H)
    // ground: a bead line in the flag's colours
    const beads=[COL.s,COL.y,COL.r,COL.y]
    g.globalAlpha=.5
    for(let i=0,gx=0;gx<W;gx+=p*3,i++){g.fillStyle=beads[i%4];g.fillRect(gx,ground()+p*.5,p,p)}
    g.globalAlpha=1
    const walking=!calm.matches&&raf
    const frame=walking?Math.floor(clock*6)%2:0
    const bob=walking&&frame?1:0, hop=lift(now)
    body.forEach((row,r)=>[...row].forEach((ch,c)=>ch!=='.'&&px(c,r,COL[ch],bob+hop*.5)))
    legs[frame].forEach((row,r)=>[...row].forEach((ch,c)=>ch!=='.'&&px(c,13+r,COL[ch])))
    cart.forEach((row,r)=>[...row].forEach((ch,c)=>ch!=='.'&&px(CX+c,CY+r,COL[ch],r<8?hop:0)))
    const n=Math.min(slots.length,lane.flying?Math.floor(lane.shown):lane.cells.length)
    for(let i=0;i<n;i++)px(slots[i][0],slots[i][1],lane.cells[i],hop)
  }
  function tick(now){
    raf=requestAnimationFrame(tick)
    const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;clock+=dt
    const max=limit()
    if(max>8){
      x+=dir*34*dt
      if(x>max){x=max;dir=-1}
      if(x<8){x=8;dir=1}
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
    if(!raf)draw()
  }
  // where pixels should land: the middle of the basket, wherever the cart is now
  lane.point=()=>{
    const r=cv.getBoundingClientRect(),col=CX+7.5
    return [r.left+x+(dir>0?col:GW-col)*p,r.top+top()+(CY+3)*p]
  }
  lane.visible=()=>{const r=cv.getBoundingClientRect();return r.width>0&&r.top<innerHeight&&r.bottom>0}
  lane.bump=()=>{bumpAt=performance.now();if(!raf)draw()}
  lane.size=()=>p
}

/* ---------- a dish breaks into pixels that arc down into the cart (or into the bag when the cart is off screen) ---------- */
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
// read a photo's place and colours before the menu is redrawn
function snap(img,item){
  const r=img?.getBoundingClientRect()
  if(!r||!r.width||r.bottom<0||r.top>innerHeight)return null
  const cols=7,rows=Math.max(5,Math.min(12,Math.round(cols*r.height/r.width)))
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
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)parts.push({
      x:r.left+(i+.5)*cw,y:r.top+(j+.5)*ch,w:Math.min(cw,ch)*.92,color:colors[j*cols+i],
      delay:.04*j+Math.random()*.28,dur:.62+Math.random()*.3,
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

// Home: Eswatini drawn in glass beads. Flag bands (blue, yellow, red) with a black and white zigzag in the red,
// as in Swazi beadwork. Beads drop in once, rise under the pointer, and Manzini is marked by the .pin link.
{
  const map=$('#beads'),pin=$('.pin'),ctx=map.getContext('2d')
  const SZ=[[31.15,-25.8],[31.42,-25.73],[31.86,-25.99],[31.98,-26.29],[32.07,-26.58],[32.13,-26.84],[32.08,-27.1],[31.97,-27.31],[31.55,-27.3],[31.16,-27.2],[30.9,-26.98],[30.69,-26.74],[30.68,-26.42],[30.8,-26.15],[30.98,-25.93]]
  const AF=[[-5.9,35.8],[-9.8,31.5],[-13.2,27.6],[-16.9,21.3],[-17.5,14.7],[-16.7,12.3],[-13.7,9.5],[-11.4,6.9],[-7.5,4.4],[-2,4.8],[1.2,6.1],[4.5,6.3],[8.5,4.5],[9.6,2.5],[9.3,-.5],[11.8,-4.8],[13.1,-8.8],[13.6,-12.4],[11.8,-17.5],[14.5,-22.9],[16.5,-28.6],[18.4,-33.9],[20,-34.8],[22.5,-34],[25.6,-33.9],[28,-32.6],[30.9,-29.9],[32.6,-26],[35.5,-24],[35.3,-21],[34.6,-19.7],[36.9,-17.3],[40.5,-15],[40.5,-10.5],[39.3,-6.8],[39.7,-4],[41.6,-1.6],[44,1.5],[47,4.5],[49,7.5],[51.2,10.4],[48.5,11.3],[44.5,10.4],[43.3,11.9],[41.7,14],[39.5,15.5],[38.5,18],[37.3,21],[35.6,23.9],[34,26.8],[32.6,29.9],[32.3,31.3],[29.9,31.2],[25.2,31.6],[20.1,32.1],[19.5,30.4],[16.6,31.2],[15.1,32.4],[13.2,32.9],[11.1,33.3],[10.2,36.8],[8.6,36.9],[3,36.8],[-1.9,35.1]]
  const inside=(x,y,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
  const disc=(size,paint)=>{const c=document.createElement('canvas');c.width=c.height=size;paint(c.getContext('2d'),size/2);return c}
  const bead=color=>disc(48,(g,h)=>{
    const rg=g.createRadialGradient(h-7,h-9,2,h,h,h-2)
    rg.addColorStop(0,'#fffffff2');rg.addColorStop(.18,color);rg.addColorStop(.75,color);rg.addColorStop(1,'#000000d9')
    g.fillStyle=rg;g.beginPath();g.arc(h,h,h-3,0,7);g.fill()
    g.fillStyle='#0000008c';g.beginPath();g.arc(h,h,5.5,0,7);g.fill()
  })
  const sprites={b:bead('#3e5eb9'),y:bead('#f2c230'),r:bead('#b5262a'),k:bead('#1b1716'),w:bead('#f1ece2')}
  const shadow=disc(48,(g,h)=>{const rg=g.createRadialGradient(h,h,0,h,h,h);rg.addColorStop(0,'#0009');rg.addColorStop(1,'#0000');g.fillStyle=rg;g.fillRect(0,0,48,48)})
  const LON=31.405,LAT=-26.52,COS=Math.cos(26.5*Math.PI/180)
  let W=0,H=0,dpr=1,S=0,pitch=0,beads=[],start=0,raf=0,seen=true
  const pointer={x:-1e4,y:-1e4}
  const xy=(lon,lat)=>[W/2+(lon-LON)*S*COS,H/2-(lat-LAT)*S]
  function layout(){
    W=map.clientWidth;H=map.clientHeight
    if(!W||!H)return
    dpr=Math.min(devicePixelRatio||1,2);map.width=W*dpr;map.height=H*dpr
    S=Math.min(H*.9/1.6,W*.86/1.298)
    pitch=Math.max(9,S*.034)
    const top=xy(0,-25.72)[1],bottom=xy(0,-27.32)[1],left=xy(30.6,0)[0],right=xy(32.2,0)[0]
    beads=[]
    for(let y=top,j=0;y<=bottom+pitch;y+=pitch*.87,j++)for(let x=left+(j%2)*pitch/2;x<=right;x+=pitch){
      if(!inside(LON+(x-W/2)/(S*COS),LAT-(y-H/2)/S,SZ))continue
      const f=(y-top)/(bottom-top)
      let c=f<.2||f>.8?'b':f<.27||f>.73?'y':'r'
      if(c==='r'){const z=(Math.abs(Math.round((x-W/2)/pitch))+j)%8;if(z===0)c='k';else if(z===1)c='w'}
      beads.push({x,y,c,lift:0,delay:(x-left)/(right-left)*.6+f*.8})
    }
    const [px,py]=xy(31.38,-26.49)
    pin.style.left=px+'px';pin.style.top=py+'px'
    if(!start)start=performance.now()
    kick()
  }
  function draw(now){
    raf=0
    const t=(now-start)/1000,still=calm.matches,reach=pitch*7
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H)
    let busy=false
    for(const b of beads){
      const d=Math.hypot(b.x-pointer.x,b.y-pointer.y),want=d<reach?(1-d/reach)**1.5:0
      b.lift+=still?want-b.lift:(want-b.lift)*.18
      if(Math.abs(want-b.lift)>.005)busy=true
      const k=still?1:Math.min(1,Math.max(0,(t-b.delay)/.6))
      if(k<1)busy=true
      if(!k)continue
      const e=1-(1-k)**3,L=b.lift,r=pitch*.5*(1+L*.35),y=b.y-(1-e)*60-L*6
      ctx.globalAlpha=.6*e;ctx.drawImage(shadow,b.x-r*1.1+L*4,b.y-r*1.1+3+L*6,r*2.2,r*2.2)
      ctx.globalAlpha=e;ctx.drawImage(sprites[b.c],b.x-r,y-r,r*2,r*2)
    }
    ctx.globalAlpha=1
    if(fine.matches&&!still){
      // a soft band of light passes over the beads now and then
      const p=(t*.12)%1.6-.3,left=W/2-S*.65,gx=left+p*S*1.3
      if(p>-.3&&p<1.3){
        const g=ctx.createLinearGradient(gx-80,0,gx+80,0)
        g.addColorStop(0,'#fff0d200');g.addColorStop(.5,'#fff0d21a');g.addColorStop(1,'#fff0d200')
        ctx.globalCompositeOperation='source-atop';ctx.fillStyle=g;ctx.fillRect(gx-80,0,160,H);ctx.globalCompositeOperation='source-over'
      }
      busy=true
    }
    // where Eswatini sits in Africa, bottom left
    const ak=Math.max(.5,S/420),ax=10+34.5*ak,ay=H-10-35.8*ak
    ctx.strokeStyle='#f3ebdd59';ctx.lineWidth=1;ctx.beginPath()
    AF.forEach(([lon,lat],i)=>ctx[i?'lineTo':'moveTo'](ax+(lon-17)*ak,ay-(lat-1)*ak));ctx.closePath();ctx.stroke()
    ctx.fillStyle='#f2c230';ctx.beginPath();ctx.arc(ax+14.4*ak,ay+27.5*ak,3,0,7);ctx.fill()
    if(busy&&seen)raf=requestAnimationFrame(draw)
  }
  function kick(){if(!raf&&seen&&W)raf=requestAnimationFrame(draw)}
  const aim=e=>{const r=map.getBoundingClientRect();pointer.x=e.clientX-r.left;pointer.y=e.clientY-r.top;kick()}
  map.addEventListener('pointermove',aim)
  map.addEventListener('pointerdown',aim)
  const away=()=>{pointer.x=pointer.y=-1e4;kick()}
  map.addEventListener('pointerleave',away)
  map.addEventListener('pointercancel',away)
  new IntersectionObserver(([entry])=>{seen=entry.isIntersecting;if(seen)kick();else{cancelAnimationFrame(raf);raf=0}}).observe(map)
  new ResizeObserver(layout).observe(map)
  calm.addEventListener('change',kick)
}
