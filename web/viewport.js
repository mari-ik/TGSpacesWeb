// A Telegram SDK object also exists in regular browsers: require an actual launch.
export function miniAppScale(telegram) {
  return telegram?.initData && telegram.platform==='android' ? 0.7 : 1;
}


function compactStableHeight(telegram) {
  return telegram?.initData && telegram.isExpanded===false ? telegram.viewportStableHeight : undefined;
}


export function chatViewportBounds(win,scale=1,nativeHeight) {
  const layoutHeight=Number(win.innerHeight);
  if(!Number.isFinite(layoutHeight)||layoutHeight<=0)return null;
  const viewport=win.visualViewport,visibleHeight=Number(viewport?.height);
  const heights=[layoutHeight,visibleHeight,Number(nativeHeight)].filter(n=>Number.isFinite(n)&&n>0);
  const height=Math.min(...heights);
  const offset=Number(viewport?.offsetTop);
  const visualHeight=Number.isFinite(visibleHeight)&&visibleHeight>0?Math.min(layoutHeight,visibleHeight):layoutHeight;

  const top=Number.isFinite(offset)?Math.max(0,Math.min(offset,layoutHeight-visualHeight)):0;
  return {layoutHeight:layoutHeight/scale,height:height/scale,top:top/scale,bottom:Math.max(0,layoutHeight-height-top)/scale};
}

export function observeViewport(scale,doc,win,telegram) {
  const listeners=new Set(),timers=new Set();
  let inactive=Boolean(telegram?.initData&&telegram.isActive===false);
  let nativeStable=true,resuming=false,last;
  const editable=()=>{
    const field=doc.activeElement;
    if(!field||field.readOnly||field.disabled)return false;
    return field.isContentEditable||field.tagName==='TEXTAREA'||
      (field.tagName==='INPUT'&&!['button','submit','reset','checkbox','radio','range','color','file','hidden'].includes(field.type));
  };
  const sync=()=>{
    if(inactive||doc.hidden===true)return last;
    const width=Number(win.innerWidth),height=Number(win.innerHeight),typing=editable();
    if(!Number.isFinite(height)||height<=0)return last;

    // Android can report a tiny positive height while the Mini App is minimized.
    if(last&&!typing&&width===last.width&&height<last.bounds.layoutHeight*scale*(resuming ? .6 : .35))return last;
    const visual=win.visualViewport;

    const useVisual=typing||Number(visual?.scale)>1||Number(visual?.height)>=height*.8;
    let nativeHeight=nativeStable?compactStableHeight(telegram):undefined;
    if(Number(nativeHeight)<height*.35)nativeHeight=undefined;
    const bounds=chatViewportBounds({innerHeight:height,visualViewport:useVisual?visual:undefined},scale,nativeHeight);
    if(!bounds)return last;
    last={width,bounds};resuming=false;
    for(const listener of listeners)listener(last);
    return last;
  };
  const clearRetries=()=>{for(const timer of timers)win.clearTimeout?.(timer);timers.clear();};
  const suspend=()=>{inactive=true;nativeStable=false;clearRetries();};
  const resume=()=>{
    if(doc.hidden===true)return;
    inactive=false;nativeStable=false;resuming=true;clearRetries();sync();
    // Some WebViews restore geometry after focus without another resize event.
    win.requestAnimationFrame?.(()=>sync());
    for(const delay of [80,250,600,1200])if(win.setTimeout){
      const timer=win.setTimeout(()=>{timers.delete(timer);sync();},delay);timers.add(timer);
    }
  };
  const visibility=()=>{if(doc.hidden===true)suspend();else resume();};
  win.addEventListener?.('resize',sync);
  win.addEventListener?.('pageshow',resume);
  win.addEventListener?.('focus',resume);
  win.visualViewport?.addEventListener('resize',sync);
  win.visualViewport?.addEventListener('scroll',sync);
  doc.addEventListener?.('visibilitychange',visibility);

  doc.addEventListener?.('focusout',()=>win.requestAnimationFrame?.(()=>sync()));
  try {
    telegram?.onEvent('deactivated',suspend);
    telegram?.onEvent('activated',resume);
    telegram?.onEvent('viewportChanged',event=>{
      if(event?.isStateStable===false){nativeStable=false;return;}
      nativeStable=true;sync();
    });
  } catch {}
  return {sync,subscribe(listener){listeners.add(listener);if(last)listener(last);else sync();}};
}

export function setupChatViewport(scale,doc=document,win=window,telegram,geometry=observeViewport(scale,doc,win,telegram)) {
  geometry.subscribe(({bounds})=>{
    for(const [key,value] of Object.entries(bounds))doc.documentElement.style.setProperty('--chat-'+key.replace(/[A-Z]/g,c=>'-'+c.toLowerCase()),`${value}px`);
  });
  return {sync:geometry.sync};
}

export function setupViewport(telegram,doc=document,win=window) {
  const scale=miniAppScale(telegram);
  const toCssPixels=value=>Number.isFinite(value)?value/scale:value;
  const toCssRect=rect=>Object.fromEntries(['top','right','bottom','left','width','height'].map(key=>[key,toCssPixels(rect[key])]));
  const root=doc.documentElement,geometry=observeViewport(scale,doc,win,telegram);
  if(root?.style){
    if(scale!==1){root.style.setProperty('--mini-app-scale',String(scale));root.style.zoom=String(scale);}
    geometry.subscribe(({width,bounds})=>{
      if(Number.isFinite(width)&&width>0){
        const frameWidth=width>=768?Math.min(width,640):width;
        const logicalWidth=frameWidth/scale;
        root.style.setProperty('--app-vw',`${logicalWidth/100}px`);
        root.style.setProperty('--app-width',`${logicalWidth}px`);
        root.style.setProperty('--app-frame-left',`${Math.max(0,(width/scale-logicalWidth)/2)}px`);
      }
      if(scale!==1){
        for(const key of ['--app-vh','--app-dvh'])root.style.setProperty(key,`${bounds.layoutHeight/100}px`);
      }

      root.style.setProperty('--app-stable-height',`${bounds.height}px`);
      root.style.setProperty('--viewport-offset',`${bounds.bottom}px`);
      root.style.setProperty('--short-viewport-height',`${Math.floor(bounds.height)}px`);
    });
  }
  return {scale,toCssPixels,toCssRect,sync:geometry.sync,geometry};
}
