(() => {
  'use strict';
  const views = window.S63_VIEWS || [];
  const byId = id => document.getElementById(id);
  const stage = byId('stage');
  const layer = byId('image-layer');
  const photo = byId('engine-image');
  const markers = byId('parts-layer');
  const viewer = byId('engine-viewer');
  const zoomRange = byId('zoom-range');
  const zoomValue = byId('zoom-value');
  const detailPanel = byId('part-details');
  const gallery = byId('thumbnail-grid');
  const pointers = new Map();
  let current = 0, scale = 1, panX = 0, panY = 0, fitW = 1, fitH = 1;
  let pinchDistance = 0, pinchMidpoint = null, gestureMoved = false;
  let selectedPart = null, pendingFocusPart = null;
  const clamp = (n,min,max) => Math.max(min,Math.min(max,n));

  function draw() {
    const width = stage.clientWidth, height = stage.clientHeight;
    const ratio = (photo.naturalWidth || 4) / (photo.naturalHeight || 3);
    fitW = Math.min(width, height * ratio);
    fitH = fitW / ratio;
    panX = clamp(panX,-Math.max(0,(fitW*scale-width)/2),Math.max(0,(fitW*scale-width)/2));
    panY = clamp(panY,-Math.max(0,(fitH*scale-height)/2),Math.max(0,(fitH*scale-height)/2));
    layer.style.width = `${fitW}px`;
    layer.style.height = `${fitH}px`;
    layer.style.transform = `translate(calc(-50% + ${panX}px),calc(-50% + ${panY}px)) scale(${scale})`;
    layer.style.setProperty('--marker-scale',1/scale);
    zoomRange.value = String(scale);
    zoomValue.value = `${scale.toFixed(1)}×`;
    byId('zoom-out').disabled = scale <= 1;
    byId('zoom-in').disabled = scale >= 5;
  }
  function setZoom(next, anchor) {
    const previous = scale;
    scale = clamp(next,1,5);
    if(anchor) {
      panX = anchor.x - (anchor.x-panX)*(scale/previous);
      panY = anchor.y - (anchor.y-panY)*(scale/previous);
    }
    draw();
  }
  function fit() { scale=1;panX=0;panY=0;draw(); }
  function showPart(part, button) {
    selectedPart=part.id;
    markers.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    byId('part-name').textContent=part.label;
    byId('part-description').textContent=part.description;
    byId('part-visibility').textContent=({'visible':'Visible component','partly-visible':'Partly visible','location-only':'Joint location · gasket concealed'})[part.visibility] || 'Component information';
    detailPanel.hidden=false;
    if(document.fullscreenElement===viewer && detailPanel.parentNode!==viewer) viewer.append(detailPanel);
  }
  function closePart() {
    selectedPart=null;detailPanel.hidden=true;
    markers.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed','false'));
  }
  function populateParts(view) {
    markers.replaceChildren();closePart();
    (view.parts||[]).forEach((part,i)=>{
      const button=document.createElement('button');
      button.type='button';button.className='part-marker';button.style.left=`${part.x}%`;button.style.top=`${part.y}%`;
      button.dataset.part=part.id;
      button.setAttribute('aria-label',`${i+1}: ${part.label}`);button.setAttribute('aria-pressed','false');
      const num=document.createElement('span');num.textContent=String(i+1);num.setAttribute('aria-hidden','true');button.append(num);
      button.addEventListener('click',()=>showPart(part,button));markers.append(button);
    });
    const toggle=byId('show-parts');toggle.disabled=!(view.parts||[]).length;
    markers.hidden=!toggle.checked;
  }
  function focusPart(part) {
    scale=2.2;draw();
    panX=-(part.x/100-.5)*fitW*scale;
    panY=-(part.y/100-.5)*fitH*scale;
    draw();pendingFocusPart=null;
  }
  function chooseView(index,{focus=false,partId=null}={}) {
    if(!views.length) return;
    current=(index+views.length)%views.length;
    const view=views[current];
    pendingFocusPart=null;
    fit();photo.alt=`BMW original S63: ${view.label}`;photo.src=view.image;
    byId('view-title').textContent=view.label;
    byId('view-counter').textContent=`${String(current+1).padStart(2,'0')} / ${String(views.length).padStart(2,'0')}`;
    byId('original-link').href=view.full;
    gallery.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===current)));
    populateParts(view);
    if(partId) {
      const part=(view.parts||[]).find(item=>item.id===partId);
      const button=[...markers.querySelectorAll('button')].find(item=>item.dataset.part===partId);
      if(part&&button) {
        byId('show-parts').checked=true;markers.hidden=false;
        showPart(part,button);pendingFocusPart=part;
        if(photo.complete&&photo.naturalWidth)focusPart(part);
      }
    }
    if(focus) stage.focus({preventScroll:true});
  }
  views.forEach((view,index)=>{
    const button=document.createElement('button');button.type='button';button.className='thumbnail';button.setAttribute('aria-pressed',String(index===0));button.setAttribute('aria-label',`View ${index+1}: ${view.label}`);
    const img=document.createElement('img');img.src=view.image;img.alt='';img.loading=index>3?'lazy':'eager';img.decoding='async';
    const text=document.createElement('span');text.className='thumbnail-text';
    const number=document.createElement('span');number.className='thumbnail-number';number.textContent=String(index+1).padStart(2,'0');
    text.append(number,document.createTextNode(view.shortLabel||view.label));button.append(img,text);button.addEventListener('click',()=>chooseView(index));gallery.append(button);
  });
  byId('gallery-count').textContent=`${views.length} factory views`;
  byId('previous-view').addEventListener('click',()=>chooseView(current-1));
  byId('next-view').addEventListener('click',()=>chooseView(current+1));
  byId('zoom-in').addEventListener('click',()=>setZoom(scale+.4));
  byId('zoom-out').addEventListener('click',()=>setZoom(scale-.4));
  byId('fit-view').addEventListener('click',fit);
  byId('close-part').addEventListener('click',closePart);
  byId('show-parts').addEventListener('change',event=>{markers.hidden=!event.target.checked;if(markers.hidden)closePart();});
  byId('find-part').addEventListener('change',event=>{
    if(!event.target.value)return;
    const [viewId,partId]=event.target.value.split(':');
    const index=views.findIndex(view=>view.id===viewId);
    if(index>=0) {
      chooseView(index,{partId});
      viewer.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    }
    event.target.value='';
  });
  zoomRange.addEventListener('input',()=>setZoom(Number(zoomRange.value)));
  photo.addEventListener('load',()=>{byId('load-message').hidden=true;draw();if(pendingFocusPart)focusPart(pendingFocusPart);});
  photo.addEventListener('error',()=>{byId('load-message').textContent='This image could not load. Try another view.';byId('load-message').hidden=false;});
  function getPinch() {
    const p=[...pointers.values()];if(p.length<2)return null;
    return {distance:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y),x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2};
  }
  stage.addEventListener('pointerdown',event=>{
    if(event.button && event.button!==0)return;
    if(!pointers.size)gestureMoved=false;
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY,startX:event.clientX,startY:event.clientY,marker:Boolean(event.target.closest('.part-marker'))});
    if(!event.target.closest('.part-marker'))stage.setPointerCapture(event.pointerId);
    const pinch=getPinch();pinchDistance=pinch?.distance||0;pinchMidpoint=pinch;
    if(pinch)gestureMoved=true;
  });
  stage.addEventListener('pointermove',event=>{
    const old=pointers.get(event.pointerId);if(!old)return;
    const dx=event.clientX-old.x,dy=event.clientY-old.y;
    if(Math.hypot(event.clientX-old.startX,event.clientY-old.startY)>4){gestureMoved=true;if(!stage.hasPointerCapture(event.pointerId))stage.setPointerCapture(event.pointerId);}
    pointers.set(event.pointerId,{...old,x:event.clientX,y:event.clientY});
    const pinch=getPinch();
    if(pinch && pinchDistance>0) {
      const rect=stage.getBoundingClientRect();
      const anchor={x:pinch.x-rect.left-rect.width/2,y:pinch.y-rect.top-rect.height/2};
      if(pinchMidpoint){panX+=pinch.x-pinchMidpoint.x;panY+=pinch.y-pinchMidpoint.y;}
      setZoom(scale*pinch.distance/pinchDistance,anchor);pinchDistance=pinch.distance;pinchMidpoint=pinch;gestureMoved=true;
    } else if(gestureMoved) {panX+=dx;panY+=dy;draw();stage.classList.add('is-dragging');}
  });
  function endPointer(event){pointers.delete(event.pointerId);const p=getPinch();pinchDistance=p?.distance||0;pinchMidpoint=p;if(!pointers.size)stage.classList.remove('is-dragging');}
  stage.addEventListener('pointerup',endPointer);
  stage.addEventListener('pointercancel',event=>{gestureMoved=true;endPointer(event);});
  stage.addEventListener('lostpointercapture',event=>{if(event.target===stage)endPointer(event);});
  stage.addEventListener('click',event=>{if(gestureMoved&&event.detail!==0){event.preventDefault();event.stopPropagation();}},true);
  stage.addEventListener('wheel',event=>{event.preventDefault();const rect=stage.getBoundingClientRect();setZoom(scale*Math.exp(-event.deltaY*.002),{x:event.clientX-rect.left-rect.width/2,y:event.clientY-rect.top-rect.height/2});},{passive:false});
  stage.addEventListener('dblclick',event=>{if(event.target.closest('.part-marker'))return;const rect=stage.getBoundingClientRect();if(scale>1.1)fit();else setZoom(2.5,{x:event.clientX-rect.left-rect.width/2,y:event.clientY-rect.top-rect.height/2});});
  stage.addEventListener('keydown',event=>{
    if(event.target.closest('.part-marker'))return;
    const actions={ArrowLeft:()=>chooseView(current-1),ArrowRight:()=>chooseView(current+1),'+':()=>setZoom(scale+.4),'=':()=>setZoom(scale+.4),'-':()=>setZoom(scale-.4),'0':fit,Escape:closePart};
    if(actions[event.key]){event.preventDefault();actions[event.key]();}
  });
  byId('fullscreen').addEventListener('click',async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else if(viewer.requestFullscreen)await viewer.requestFullscreen();else window.scrollTo({top:viewer.offsetTop,behavior:'smooth'});}catch{stage.focus();}
  });
  document.addEventListener('fullscreenchange',()=>{
    const active=document.fullscreenElement===viewer;byId('fullscreen').textContent=active?'Exit full screen':'Full screen';
    if(active&&!detailPanel.hidden)viewer.append(detailPanel);
    else if(!active)viewer.after(detailPanel);
    draw();
  });
  new ResizeObserver(draw).observe(stage);
  chooseView(0);
})();
