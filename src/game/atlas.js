import { roads } from '../world/routes.js'
import { project, unproject } from '../world/geography.js'
import { G, $, clamp } from './session.js'
import { close } from './panels.js'
import { paused } from './front.js'
import { travelTo } from './travel.js'
import { burningHouses } from './house-life.js'
import { reading, clock } from '../world/clock.js'
import { toAtlas, bearing, regions } from '../world/atlas.js'
import { journeys } from '../world/journey.js'
import { mapBook } from '../world/map-book.js'
import { stops } from '../world/sites.js'
import { sheetFor } from '../world/survey.js'
import { engrave } from './engraving.js'
import { beyond } from '../country/lie.js'
import css from './atlas.css?raw'

const time = m => (m>=60 ? Math.floor(m/60)+' h ' : '') + (m%60 ? m%60+' min' : '')
const scale = (w,h,span,wide) => Math.min((w-50)/wide,(h-72)/span)
const sections = [
  ['Southwark','bank'],['City of London','city'],['Bishopsgate','helen','magpie'],
  ['Middlesex','edge','hamlet','village'],['Berkshire','windsor'],
]
const pen = '<svg viewBox="0 0 24 24"><path d="M2 22L17 7M5 19Q6 4 22 2L20 9L15 11H19Q14 18 5 19Z"/></svg>'
const north = '<svg viewBox="-44 -59 88 103"><circle r="34"/><circle r="31"/>'+
  Array.from({length:16},(_,i)=>'<g transform="rotate('+22.5*i+') scale('+(i%4===0?1:i%2===0?.67:.43)+')"><path d="M0 0L-5-6L0-41L5-6Z" fill="#f8e7bd"/><path d="M0 0V-41L5-6Z" fill="'+(i?'#634329':'#a22e1e')+'"/></g>').join('')+
  '<circle r="4" fill="#efd4a1"/><text y="-45" text-anchor="middle">N</text></svg>'
const button = (key,text,label='')=>'<button type="button" data-action="'+key+'"'+(label?' aria-label="'+label+'" title="'+label+'"':'')+'>'+text+'</button>'

export function createAtlas(where,errand) {
  let book, data, open=false, el, canvas, aside, stage, guide, hits=[], choice, oldFocus
  let view, dirty=false, noteMode=false, last=0, prev, step, heading
  const find = sel=>el.querySelector(sel)
  const clicks = new Map()
  const point = (x,y)=>[view.n-(y-view.h/2)/view.s,view.e+(x-view.w/2)/view.s]
  const absolute = () => {
    const {x,z}=where()
    return toAtlas(G.place.id,x,z)
  }
  function invalidate(){
    if(dirty) return
    dirty=true
    requestAnimationFrame(()=>{
      dirty=false
      if(!open)return
      hits=engrave(canvas,view,data)
      const metres=view.s>5?10:view.s>1.7?25:view.s>.7?50:view.s>.28?200:500
      const bar=find('.measure')
      bar.style.width=metres*view.s+'px'
      bar.textContent=metres+' m'
      find('.hint').hidden=!noteMode && (data.stop!=null||data.pin!=null||view.s<.95||view.w<860)
    })
  }
  // The sheet runs on as far as he has gone, and a good way farther.
  const least=()=>scale(view.w,view.h,5200,6900)
  function frame(n,e,s) {
    const [N,E]=data?project(...data.me):[0,0]
    view.s=clamp(s,least(),16)
    view.n=clamp(n,Math.min(-4500,N-4500),Math.max(4500,N+4500))
    view.e=clamp(e,Math.min(-4500,E-4500),Math.max(4500,E+4500))
    invalidate()
  }
  function zoom(ratio,x=view.w/2,y=view.h/2) {
    const [n,e]=point(x,y)
    const s=clamp(view.s*ratio,least(),16)
    frame(n+(y-view.h/2)/s,e-(x-view.w/2)/s,s)
  }
  function overview(){ frame(-108,-135,scale(view.w,view.h,1310,1740)) }
  function london(){ frame(-106,-64,scale(view.w,view.h,1020,1310)) }
  // Out in the fields a wider view shows the roads and the next village.
  const abroad=()=>(G.place.id==='city'||G.place.id==='bank')&&beyond(...data.me)>0
  function me(){frame(...project(...data.me),abroad()?clamp(view.s||.8,.8,1.6):Math.max(view.s,3.5))}
  function fit(list,limit=6) {
    list=list.map(p=>project(...p))
    const vertical=list.map(p=>p[0]), horizontal=list.map(p=>p[1])
    const lo=Math.min(...vertical),hi=Math.max(...vertical),a=Math.min(...horizontal),b=Math.max(...horizontal)
    frame((lo+hi)/2,(a+b)/2,Math.min(limit,scale(view.w,view.h-48,hi-lo+32,b-a+50)))
  }
  function size() {
    if(!open)return
    const {width:w,height:h} = stage.getBoundingClientRect()
    view={...view,w,h}
    if(view.s)frame(view.n,view.e,view.s)
  }
  function top(title,subtitle) {
    aside.innerHTML=button('list','‹ &nbsp; All places')+'<h3></h3><p class="byline"></p><div class="leaf"></div>'
    find('h3').textContent=title
    find('.byline').textContent=subtitle
    return find('.leaf')
  }
  function penMode(on) {
    noteMode=on
    for (const b of el.querySelectorAll('[data-action=pen]')) b.setAttribute('aria-pressed',on)
    invalidate()
    canvas.classList.toggle('writing',on)
    find('.hint').textContent=on?'Touch the map to write a note':'Drag to move · Scroll or pinch to zoom'
  }
  function clear() {
    data.stop=data.trip=data.pin=data.street=choice=null
    penMode(false)
    invalidate()
  }
  function sources() {
    clear()
    const leaf=top('About the map','London and Southwark')
    leaf.innerHTML=`
      <p>Distances are in game metres. The streets follow
      <a target="_blank" rel="noopener" href="https://commons.wikimedia.org/wiki/File:Maps_Of_Old_London_Norden_London.jpg">John Norden’s plan of 1593</a>,
      the Agas woodcut and <a target="_blank" rel="noopener" href="https://mapoflondon.uvic.ca/stow_1598_BRID4.htm">John Stow’s survey of 1598</a>.</p>
      <p>The surviving Agas print includes later changes. Many yards, paths and houses are conjectural.
      The journey north to Stoke Newington is especially shortened. Windsor is on a separate sheet.</p>
      <p>The villages near London are real, at about a third of their true distance. Their plans, the fields
      round them and every village farther off are invented.</p>
      <h4>Street data</h4>
      <p><a target="_blank" rel="noopener" href="https://mapoflondon.uvic.ca/download_data.htm">The Map of Early Modern London</a>,
      ed. Janelle Jenstad, University of Victoria, rev. 20565.
      We reprojected, simplified and joined selected streets. The adapted data are shared under
      <a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</p>`
  }
  function directory() {
    clear()
    aside.innerHTML='<div class="index-head"><h3>Places</h3><span>'+book.seen.size+' of '+stops.length+' visited</span></div>'+
      '<input type="search" aria-label="Find a street, place or note" placeholder="Find a street, place or note…" maxlength="64"><div class="leaf"></div>'
    const list=find('.leaf')
    function render(filter=''){
      const normal=s=>s.toLowerCase().replace(/[’']/g,'')
      const test=s=>normal(s).includes(normal(filter.trim()))
      list.replaceChildren()
      function row(title,fn,state='',suffix=''){
        const b=document.createElement('button')
        b.className='destination '+state
        b.textContent=title
        b.onclick=fn
        if(suffix)b.dataset.stopId=suffix
        list.append(b)
      }
      function group(name) {
        const h=document.createElement('h4')
        h.textContent=name
        list.append(h)
      }
      if(book.target) {
        group('Following')
        row(book.target.name,()=>select(book.target),'seen')
      }
      const notes=book.notes.filter(n=>test(n.text))
      if(notes.length)group('In my hand')
      for(const n of notes)row(n.text,()=>{annotate(n.point,n);frame(...project(...n.point),4)},'written')
      for(const [groupName,...ids] of sections){
        const matches=stops.filter(q=>ids.includes(q.id) && (test(q.name)||test(groupName)))
        if(!matches.length)continue
        group(groupName)
        for(const q of matches)row(q.name,()=>select(q),book.seen.has(q.uid)?'seen':'',q.uid)
      }
      if(filter.trim()){
        const names=new Map()
        for(const r of roads){
          if(!test(r.name) || stops.some(q=>q.name===r.name))continue
          const key=r.district+'|'+r.name
          if(names.has(key)){ names.get(key).push(...r.points); continue }
          if(!names.size)group('Streets and alleys')
          const points=[...r.points]
          names.set(key,points)
          row(r.name,()=>{
            clear()
            data.street=r
            data.pin=r.points[Math.floor((r.points.length-1)/2)]
            fit(points,5)
          })
        }
      }
      if(test('Map sources'))row('Map sources',sources)
      if(!list.childElementCount) list.textContent='No such place in this survey.'
    }
    find('input').oninput=e=>render(e.target.value)
    render()
  }
  function annotate(p,note=null){
    clear()
    find('.hint').hidden=true
    data.pin=p
    const leaf=top('In my hand','A note in the margin')
    leaf.innerHTML='<form><textarea rows="4" maxlength="90" required aria-label="Map note" placeholder="Write here…"></textarea><button class="commit">Keep note</button></form>'+
      (note?button('erase','Remove note'):'')+'<p role="status"></p>'
    const box=find('textarea')
    box.value=note?.text||''
    box.focus({preventScroll:true})
    function keep(text){
      const ok=book.mark(p,text,note)
      if(!ok) { find('[role=status]').textContent='Could not save this note.'; return }
      directory()
    }
    find('form').onsubmit=e=>{e.preventDefault();if(box.value.trim())keep(box.value)}
    if(note)find('[data-action=erase]').onclick=()=>keep('')
  }
  function property(q) {
    clear()
    find('.hint').hidden=true
    data.pin=q.door
    const leaf=top(q.name||'House',q.opens==null?'Doorway':q.opens===0?'Private dwelling':'Open '+q.opens+' to '+q.closes+' h')
    const details = [q.levels>1 && q.levels+' storeys',q.rear && 'A door to the yard',q.balcony && 'Balcony'].filter(Boolean)
    leaf.textContent=details.join(' · ')
    leaf.insertAdjacentHTML('beforeend',button('note','Write here'))
    frame(...project(...q.door),Math.max(7,view.s))
  }
  function select(q,option=0) {
    clear()
    const paths=journeys(G.place.id,data.me,q)
    const trip=paths[option]
    const here=G.place.id===q.id && Math.hypot(q.point[0]-data.me[0],q.point[1]-data.me[1])<3
    const found=book.seen.has(q.uid)
    find('.hint').hidden=true
    data.stop=q
    data.trip=here?null:trip
    choice=q
    const leaf=top(q.name,regions[q.id].name+' · '+(here?'Here now':found?'Visited':'Unvisited'))
    const legs = trip?.names || []
    const arrival=trip && (clock.minutes + trip.minutes)%1440
    const blocked = G.ride || G.thief?.busy || G.place.heist?.locked
    leaf.innerHTML=(trip && !here ?
      (paths.length>1?'<div class="modes">'+paths.map((p,i)=>'<button data-choice="'+i+'" aria-pressed="'+(i===option)+'">'+p.mode+'</button>').join('')+'</div>':'')+
      '<p class="duration">'+time(trip.minutes)+'<span>'+(trip.distance?trip.distance+' m · ':'')+trip.mode.toLowerCase()+'</span></p>'+
      '<p class="arrival">Arrive at '+Math.floor(arrival/60)+':'+String(arrival%60).padStart(2,'0')+(arrival<clock.minutes%1440?' tomorrow':'')+'</p>'+
      (blocked?'<p>Finish the crossing or encounter first.</p>':'<button data-action="go" class="commit">Fast travel</button>')+
      (!trip.boatAt && trip.points.length?button('follow',book.target===q?'Clear directions':'Follow on foot'):'')+
      (G.thief?.count?'<p>Travelling leaves the stolen goods behind.</p>':'')+
      (G.props?.held||document.body.dataset.hold?'<p>Will sets down what he carries.</p>':'')+
      '<h4>Way by '+(trip.boatAt?'water':trip.points.length?'street':'road')+'</h4><ol></ol>':'<p>Will is here.</p>')+
      button('look','Look closer')+button('note','Write here')
    for(const name of legs){
      const li=document.createElement('li')
      li.textContent=name
      find('ol').append(li)
    }
    for(const b of leaf.querySelectorAll('[data-choice]'))b.onclick=()=>select(q,+b.dataset.choice)
    if(here||!trip?.points.length)frame(...project(...q.point),q.id==='windsor'?3.5:4)
    else fit([data.me,...trip.points,q.point])
  }
  function pick(x,y){
    const p=unproject(...point(x,y))
    if(noteMode)return annotate(p)
    const hit=hits.find(o=>Math.abs(o.x-x)<=o.b && Math.abs(o.y-y)<=o.d)
    if(hit?.q)return select(hit.q)
    if(hit?.note)return annotate(hit.note.point,hit.note)
    const home=data.houses.find(({door,box:[a,b,c,d]})=>door&&p[0]>a&&p[0]<b&&p[1]>c&&p[1]<d)
    if(home && view.s>=2.5)return property(home)
    if (choice||data.pin)directory()
    else zoom(1.7,x,y)
  }
  function wire() {
    const coords=e=>{
      const box=canvas.getBoundingClientRect()
      return [e.clientX-box.left,e.clientY-box.top]
    }
    const gap=()=>{const [a,b]=clicks.values();return Math.hypot(a.x-b.x,a.y-b.y)}
    canvas.onpointerdown=e=>{
      canvas.setPointerCapture(e.pointerId)
      const [x,y]=coords(e)
      clicks.set(e.pointerId,{x,y,drag:0})
      if(clicks.size>1)for(const c of clicks.values())c.drag=99
    }
    canvas.onpointermove=e=>{
      const u=clicks.get(e.pointerId)
      if(!u)return
      const [x,y]=coords(e),dx=x-u.x,dy=y-u.y
      const pinch=clicks.size===2?gap():0
      u.drag+=Math.hypot(dx,dy)
      u.x=x; u.y=y
      if(pinch){
        const [a,b]=clicks.values()
        zoom(gap()/pinch,(a.x+b.x)/2,(a.y+b.y)/2)
      }
      frame(view.n+dy/view.s,view.e-dx/view.s,view.s)
    }
    canvas.onpointerup=e=>{
      const u=clicks.get(e.pointerId)
      clicks.delete(e.pointerId)
      if(u && u.drag<6)pick(...coords(e))
    }
    canvas.onpointercancel=canvas.onlostpointercapture=e=>clicks.delete(e.pointerId)
    canvas.addEventListener('wheel',e=>{
      e.preventDefault()
      zoom(Math.exp(-e.deltaY*.002),...coords(e))
    },{passive:false})
    el.onclick=e=>{
      const action=e.target.closest('[data-action]')?.dataset.action
      if(action==='close')close()
      if(action==='all')overview()
      if(action==='london')london()
      if(action==='me')me()
      if(action==='in')zoom(1.65)
      if(action==='out')zoom(1/1.65)
      if(action==='list')directory()
      if(action==='look')frame(...project(...choice.point),6)
      if(action==='pen')penMode(!noteMode)
      if(action==='note')annotate(choice?.point||data.pin)
      if(action==='follow'||action==='go'){
        book.follow(action==='follow' && book.target!==choice ? choice : null)
        close()
        if(action==='go'){
          open=false
          clicks.clear()
          el.hidden=true
          el.classList.remove('open')
          document.body.classList.remove('surveying')
          travelTo(choice.uid,data.trip,()=>book.visit(G.place.id,absolute()))
        }
      }
    }
    window.addEventListener('resize',size)
    window.addEventListener('keydown',e=>{
      if(!open||e.metaKey||e.altKey||e.ctrlKey)return
      if(e.key==='Tab'){
        const keys=[...el.querySelectorAll('button,input,textarea,a[href]')].filter(b=>b.getClientRects().length)
        if(!el.contains(e.target)||e.target===el){
          e.preventDefault()
          keys[e.shiftKey?keys.length-1:0].focus()
          return
        }
        if(e.shiftKey && e.target===keys[0]){e.preventDefault();keys.at(-1).focus()}
        else if(!e.shiftKey && e.target===keys.at(-1)){e.preventDefault();keys[0].focus()}
        return
      }
      if(e.target.matches('input,textarea'))return
      if(e.code==='KeyW')me()
      if(e.key==='+'||e.key==='=')zoom(1.5)
      if(e.key==='-')zoom(1/1.5)
      if(e.key==='ArrowLeft')frame(view.n,view.e-55/view.s,view.s)
      if(e.key==='ArrowRight')frame(view.n,view.e+55/view.s,view.s)
      if(e.key==='ArrowUp')frame(view.n+55/view.s,view.e,view.s)
      if(e.key==='ArrowDown')frame(view.n-55/view.s,view.e,view.s)
    })
  }
  function build(){
    el=document.createElement('section')
    el.id='survey'
    el.tabIndex=-1
    el.setAttribute('role','dialog')
    el.setAttribute('aria-modal','true')
    el.setAttribute('aria-label','Map of London and its environs')
    el.innerHTML='<div class="engraving"><canvas aria-label="Map of the streets"></canvas><div class="rose">'+north+'</div>'+
      '<div class="extent">'+button('london','London')+button('all','Full map')+'</div>'+
      '<div class="tools">'+button('in','+','Zoom in')+button('out','−','Zoom out')+button('me','➤','Find Will (W)')+button('pen',pen,'Write a note')+'</div>'+
      '<div class="measure"></div><div class="hint"></div></div>'+
      '<div class="binding"><div class="heading"><small>October 1593 · <span></span></small><h2>London <i>&amp; environs</i></h2>'+button('close','×','Close the map')+'</div>'+
      '<aside></aside><div class="foot">'+button('me','Find Will')+button('pen',pen+' Note')+'</div></div>'
    document.body.append(el)
    canvas=find('canvas')
    stage=find('.engraving')
    aside=find('aside')
    wire()
  }
  function openMap(){
    if(open||G.mode||paused()||G.writing?.active())return
    if(!el)build()
    close()
    G.mode='map'
    oldFocus=document.activeElement
    open=true
    el.hidden=false
    el.classList.add('open')
    document.body.classList.add('surveying')
    view=null
    size()
    updateBook()
    const task=errand()
    data={...sheetFor(G.seed),me:absolute(),angle:bearing(G.place.id,G.yaw),seen:book.seen,notes:book.notes,
      quest:task?toAtlas(G.place.id,task.x,task.z):null,
      fires:burningHouses().map(f=>toAtlas(f.place,f.x,f.z))}
    book.visit(G.place.id,data.me)
    find('.heading span').textContent=reading()
    if(book.target)select(book.target)
    else {
      directory()
      if(G.place.id==='windsor'||abroad())me()
      else if(data.me[0]>360 || data.me[0]<-540 || Math.abs(data.me[1])>548)overview()
      else london()
    }
    el.focus({preventScroll:true})
    document.fonts.ready.then(invalidate)
    requestAnimationFrame(guard)
  }
  function guard(){
    if(G.mode==='map' && !G.writing?.active() && !paused()){
      requestAnimationFrame(guard)
      return
    }
    if(G.mode==='map')G.mode=''
    open=false
    clicks.clear()
    el.hidden=true
    el.classList.remove('open')
    document.body.classList.remove('surveying')
    if(!G.mode)oldFocus?.focus?.({preventScroll:true})
    last=0
  }
  function updateBook(){
    if(book?.seed!==G.seed)book=mapBook(G.seed)
  }
  // Route guidance uses the next corner. Pathfinding runs at most four
  // times a second and only while following a destination.
  function tick(){
    if(G.mode||G.ride||G.inspecting){guide.hidden=true;step=null;return}
    if(last<=G.t){
      last=G.t+.25
      updateBook()
      const here=absolute()
      book.visit(G.place.id,here)
      const dest=book.target
      step=null
      if(dest){
        const path=journeys(G.place.id,here,dest)[0]
        if(path?.points.length){
          step=path.points.find(p=>Math.hypot(p[0]-here[0],p[1]-here[1])>3) || dest.point
          heading=Math.atan2(step[1]-here[1],step[0]-here[0])
          const label=dest.name+' · '+path.distance+' m'
          if(prev!==label)guide.lastChild.textContent=prev=label
        }
      }
      guide.hidden=!step
    }
    if(!guide.hidden)guide.firstChild.style.transform='rotate('+(heading-bearing(G.place.id,G.yaw))+'rad)'
  }
  const style=document.createElement('style')
  style.textContent=css
  document.head.append(style)
  guide=document.createElement('button')
  guide.id='leading'
  guide.hidden=true
  guide.innerHTML='<b>↑</b><span></span>'
  guide.onclick=openMap
  $('hud').append(guide)
  return {openMap,tick,direction:()=>step && book.target ? {x:step[0],z:step[1],name:book.target.name} : null}
}
