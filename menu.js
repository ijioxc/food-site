const food=[['白玉米粥','Liphalishi','玉米粉加水慢煮，攪到細緻滑順。味道清淡，適合搭配烤肉。',80],['玉米燉豆','Umncushu','玉米粒和豆子一起燉到湯汁濃稠，每一口都嚐得到穀物的甜味。',150],['炭烤雞','Chicken Dust','雞肉在炭火上烤出焦香，外皮微脆，撕開後還留著肉汁。',220],['玉米麵包','Sikhwa Sembila','趁熱撕開，鬆軟的麵包帶著淡淡玉米香，適合沾著燉豆的湯汁吃。',90]]
const $ = selector => document.querySelector(selector)
const sheet = $('dialog')
const storageKey = 'likholele:bag:1'
let quantities = food.map(()=>0)
try {
  const saved = JSON.parse(localStorage.getItem(storageKey))
  if (Array.isArray(saved) && saved.length===food.length && saved.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=99)) quantities=saved
} catch {}
const money = n => 'NT$ '+n.toLocaleString('en-US')
const sum = () => quantities.reduce((a,n,i)=>a+n*food[i][3],0)
function controls(i){
  const n=quantities[i], name=food[i][0]
  return n ? `<div class="qty"><button data-index="${i}" data-step="-1" aria-label="減少${name}">−</button><span>${n}</span><button data-index="${i}" data-step="1" aria-label="增加${name}" ${n===99?'disabled':''}>＋</button></div>`
    : `<button class="add" data-index="${i}" data-step="1" aria-label="加入${name}">＋ 加入</button>`
}
function render(){
  const count=quantities.reduce((a,b)=>a+b,0)
  $('#count').textContent=count
  $('#checkout').hidden=!count
  $('#checkout').textContent=`查看點餐袋　${count} 份　｜　${money(sum())}`
  $('#pair').disabled=quantities[0]>=99||quantities[2]>=99
  $('#dishes').innerHTML=food.map(([name,en,desc,price],i)=>`
    <article><img src="${i}.jpg" alt="${name}"><h3>${name}</h3><em lang="en">${en}</em>
    <p>${desc}</p><div class="order"><strong>${money(price)}</strong>${controls(i)}</div></article>`).join('')
}
function review(done=false){
  $('#sheetTitle').textContent=done?'我的點餐單':'點餐袋'
  const lines=food.map(([name,,,price],i)=>quantities[i]?`
    <div class="line"><img src="${i}.jpg" alt=""><div>${name}<br><small>${money(price*quantities[i])}</small></div>
    ${done?'× '+quantities[i]:controls(i)}</div>`:'').join('')
  $('#lines').innerHTML=lines?`${lines}<div class="total">合計<strong>${money(sum())}</strong></div>
    <p>${done?'請向店員出示此單。尚未送出訂單或付款。':'確認後可出示點餐單，不會自動傳送或扣款。'}</p>
    <button class="confirm" data-action="${done?'edit':'finish'}">${done?'修改餐點':'確認並顯示點餐單'}</button>`
    :'<p>還沒選餐，從四道家常料理中挑一道吧。</p><button class="confirm" data-action="browse">前往菜單</button>'
  if(!sheet.open)sheet.showModal()
}
function update(){
  try{localStorage.setItem(storageKey,JSON.stringify(quantities))}catch{}
  render()
  if(sheet.open)review()
  $('#status').textContent= sum()?$('#checkout').textContent:'點餐袋已清空'
}
document.addEventListener('click',e=>{
  const button=e.target.closest('button')
  if(!button)return
  const {index,step,action}=button.dataset
  if(index!==undefined){
    quantities[index]=Math.max(0,Math.min(99,quantities[index]+Number(step)))
    update()
    const root=sheet.open?sheet:$('#dishes')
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
render()
