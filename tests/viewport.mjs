import assert from 'node:assert/strict';
import {miniAppScale,setupViewport,chatViewportBounds,setupChatViewport} from '../web/viewport.js';

// Loading the SDK in a browser must not shrink that browser a second time.
for(const telegram of [undefined,{platform:'unknown',initData:''},{platform:'android',initData:''},{platform:'tdesktop',initData:'fixture'},{platform:'ios',initData:'fixture'}]) {
  assert.equal(miniAppScale(telegram),1);
  const view=setupViewport(telegram,{},{});
  assert.equal(view.toCssPixels(742),742);
}

const values=new Map(),events=new Map(),windowEvents=new Map();
const doc={documentElement:{style:{setProperty:(key,value)=>values.set(key,value)}}};
const win={innerWidth:411.43,innerHeight:742.57,addEventListener:(key,fn)=>windowEvents.set(key,fn)};
const telegram={platform:'android',initData:'fixture',viewportStableHeight:742.57,onEvent:(key,fn)=>events.set(key,fn)};
const view=setupViewport(telegram,doc,win);
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<.01,`${actual} != ${expected}`);
assert.equal(doc.documentElement.style.zoom,'0.7');
near(parseFloat(values.get('--app-vw'))*100,587.757);
near(parseFloat(values.get('--app-dvh'))*100,1060.814);
near(parseFloat(values.get('--app-stable-height'))*.7,742.57);
// Equal physical size: browser 2.45 device pixels/CSS px vs Telegram 3.5 × .7.
near(88*2.45,88*3.5*view.scale);
near(64*2.45,64*3.5*view.scale);
const rect=view.toCssRect({top:70,right:280,bottom:140,left:140,width:140,height:70});
near(rect.left,200);near(rect.top,100);near(rect.width,200);
// A resized window and new native stable height retain the same bottom edge.
win.innerWidth=883;win.innerHeight=412;telegram.viewportStableHeight=412;
windowEvents.get('resize')();events.get('viewportChanged')();
near(parseFloat(values.get('--app-stable-height'))*.7,412);
near(parseFloat(values.get('--app-vw'))*100*.7,640);
near(parseFloat(values.get('--app-width'))*.7,640);
near(parseFloat(values.get('--app-frame-left'))*.7,(883-640)/2);
near(parseFloat(values.get('--app-dvh'))*100*.7,412);
assert.equal(view.toCssPixels(undefined),undefined);

for(const sdk of [undefined,{platform:'android',initData:'fixture'}]){
 const values=new Map(),listeners=new Map();
 const doc={documentElement:{style:{setProperty:(key,value)=>values.set(key,value)}}};
 const win={innerWidth:393,innerHeight:852,addEventListener:(name,fn)=>listeners.set(name,fn)};
 const sizing=setupViewport(sdk,doc,win),scale=sizing.scale;
 for(const width of [393,480,540,600,720,767,768,834,1280,360]){
   win.innerWidth=width;listeners.get('resize')();
   const physicalWidth=width>=768?Math.min(width,640):width;
   near(parseFloat(values.get('--app-vw'))*100*scale,physicalWidth);
   near(parseFloat(values.get('--app-width'))*scale,physicalWidth);
   near(parseFloat(values.get('--app-frame-left'))*scale,(width-physicalWidth)/2);
   near(sizing.toCssPixels(width)*scale,width);
   near(parseFloat(values.get('--app-stable-height'))*scale,852);
 }
}

// Conversation geometry ignores stale SDK stable heights. A short conversation
// must still cover the full window and keep its composer at the visible bottom.
for(const scale of [1,.7]){
 const screen={innerHeight:742.57,visualViewport:{height:742.57,offsetTop:0}};
 let bounds=chatViewportBounds(screen,scale);
 near(bounds.layoutHeight*scale,742.57);near(bounds.height*scale,742.57);assert.equal(bounds.bottom,0);
  const partial=chatViewportBounds(screen,scale,420);
  near(partial.height*scale,420);near(partial.bottom*scale,322.57);
 screen.visualViewport.height=410;
 bounds=chatViewportBounds(screen,scale);
 near((bounds.height+bounds.bottom)*scale,742.57);
 screen.visualViewport.offsetTop=110;
 bounds=chatViewportBounds(screen,scale);
 near((bounds.top+bounds.height+bounds.bottom)*scale,742.57);
 // Keyboard closing and panning finish independently: clamp transient old offsets.
 screen.visualViewport.height=742.57;
 bounds=chatViewportBounds(screen,scale);assert.equal(bounds.top,0);assert.equal(bounds.bottom,0);
 screen.innerHeight=410;screen.visualViewport.height=742.57;
 bounds=chatViewportBounds(screen,scale);near(bounds.height*scale,410);assert.equal(bounds.bottom,0);
 assert.equal(chatViewportBounds({innerHeight:0},scale),null);
 near(chatViewportBounds({innerHeight:800},scale).height*scale,800);
}
const chatValues=new Map(),chatEvents=new Map(),visualEvents=new Map();
const chatDoc={activeElement:{tagName:'INPUT',type:'text'},documentElement:{style:{setProperty:(key,value)=>chatValues.set(key,value)}}};
const chatWindow={innerHeight:800,visualViewport:{height:800,offsetTop:0,addEventListener:(name,fn)=>visualEvents.set(name,fn)},addEventListener:(name,fn)=>chatEvents.set(name,fn)};
const chatNativeEvents=new Map(),chatTelegram={initData:'fixture',viewportHeight:800,viewportStableHeight:400,onEvent:(name,fn)=>chatNativeEvents.set(name,fn)};
const chat=setupChatViewport(.7,chatDoc,chatWindow,chatTelegram);
near(parseFloat(chatValues.get('--chat-height'))*.7,800);assert.equal(chatValues.get('--chat-bottom'),'0px');
chatWindow.visualViewport.height=450;visualEvents.get('resize')();
near(parseFloat(chatValues.get('--chat-bottom'))*.7,350);
chatWindow.visualViewport.offsetTop=50;visualEvents.get('scroll')();
near(parseFloat(chatValues.get('--chat-top'))*.7,50);near(parseFloat(chatValues.get('--chat-bottom'))*.7,300);
chatWindow.visualViewport.height=800;chat.sync();assert.equal(chatValues.get('--chat-bottom'),'0px');
chatWindow.innerHeight=400;chatEvents.get('resize')();near(parseFloat(chatValues.get('--chat-layout-height'))*.7,400);
// A delayed current-height event must not lift the composer above an expanded
// WebView whose actual window and visual viewport are already full height.
chatWindow.innerHeight=800;chatTelegram.viewportHeight=420;chatNativeEvents.get('viewportChanged')();
near(parseFloat(chatValues.get('--chat-height'))*.7,800);assert.equal(chatValues.get('--chat-bottom'),'0px');
chatTelegram.viewportHeight=800;chatNativeEvents.get('viewportChanged')();near(parseFloat(chatValues.get('--chat-height'))*.7,800);
assert.equal(chatTelegram.viewportStableHeight,400);
assert.ok([...chatValues.keys()].every(key=>key.startsWith('--chat-')));

// Preserve compact launches: stable native clipping matters only while the
// actual Mini App is explicitly collapsed, not as a residual expanded offset.
chatTelegram.isExpanded=false;chatTelegram.viewportStableHeight=420;
chatNativeEvents.get('viewportChanged')();
near(parseFloat(chatValues.get('--chat-height'))*.7,420);near(parseFloat(chatValues.get('--chat-bottom'))*.7,380);
chatTelegram.viewportHeight=600;chatNativeEvents.get('viewportChanged')();
near(parseFloat(chatValues.get('--chat-height'))*.7,420);
chatTelegram.isExpanded=true;chatNativeEvents.get('viewportChanged')();
assert.equal(chatValues.get('--chat-bottom'),'0px');near(parseFloat(chatValues.get('--chat-height'))*.7,800);

// The application dock has the same actual bottom edge. Old stable heights,
// keyboard closure, page restoration and browser SDK stubs cannot strand it up.
for(const scale of [1,.7]){
 const values=new Map(),listeners=new Map(),visual=new Map(),native=new Map();
 const doc={activeElement:{tagName:'INPUT',type:'text'},documentElement:{style:{setProperty:(key,value)=>values.set(key,value)}}};
 const win={innerWidth:412,innerHeight:800,visualViewport:{height:800,offsetTop:0,addEventListener:(name,fn)=>visual.set(name,fn)},addEventListener:(name,fn)=>listeners.set(name,fn)};
 const sdk={platform:scale===.7?'android':'ios',initData:'fixture',isExpanded:true,viewportHeight:400,viewportStableHeight:400,onEvent:(name,fn)=>native.set(name,fn)};
 const sizing=setupViewport(sdk,doc,win);
 assert.equal(values.get('--viewport-offset'),'0px');
 native.get('viewportChanged')();assert.equal(values.get('--viewport-offset'),'0px');
 win.visualViewport.height=450;visual.get('resize')();near(parseFloat(values.get('--viewport-offset'))*scale,350);
 win.visualViewport.offsetTop=50;visual.get('scroll')();near(parseFloat(values.get('--viewport-offset'))*scale,300);
 // Some WebViews resize both coordinate spaces; do not compensate twice.
 win.innerHeight=450;win.visualViewport.offsetTop=0;listeners.get('resize')();assert.equal(values.get('--viewport-offset'),'0px');
 win.innerHeight=800;win.visualViewport.height=800;win.visualViewport.offsetTop=50;
 listeners.get('pageshow')();assert.equal(values.get('--viewport-offset'),'0px');
 sdk.isExpanded=false;sdk.viewportStableHeight=420;native.get('viewportChanged')({isStateStable:true});near(parseFloat(values.get('--viewport-offset'))*scale,380);
 sdk.isExpanded=true;listeners.get('focus')();assert.equal(values.get('--viewport-offset'),'0px');
 // Browser pages may load the same SDK with empty launch data.
 sdk.initData='';sdk.isExpanded=false;sizing.sync();assert.equal(values.get('--viewport-offset'),'0px');
}
// Android background/resume can emit a tiny, nonzero visual/native height.
// Both controllers share listeners and must keep the wallpaper, composer, dock
// and Live on the same bottom edge, even if no final resize notification arrives.
for(const scale of [1,.7]){
 const values=new Map(),windowEvents=new Map(),visualEvents=new Map(),docEvents=new Map(),native=new Map(),timers=new Map();
 let timerId=0;
 const doc={hidden:false,activeElement:{tagName:'BODY'},documentElement:{style:{setProperty:(key,value)=>values.set(key,value)}},addEventListener:(name,fn)=>docEvents.set(name,fn)};
 const win={innerWidth:412,innerHeight:800,visualViewport:{height:800,offsetTop:0,scale:1,addEventListener:(name,fn)=>visualEvents.set(name,fn)},addEventListener:(name,fn)=>windowEvents.set(name,fn),setTimeout:(fn)=>{timers.set(++timerId,fn);return timerId;},clearTimeout:id=>timers.delete(id),requestAnimationFrame:fn=>win.setTimeout(fn)};
 const sdk={platform:scale===.7?'android':'ios',initData:'fixture',isActive:true,isExpanded:true,viewportHeight:800,viewportStableHeight:800,onEvent:(name,fn)=>{assert.equal(native.has(name),false,'one shared native listener');native.set(name,fn);}};
 const sizing=setupViewport(sdk,doc,win);
 setupChatViewport(scale,doc,win,sdk,sizing.geometry);
 const full=()=>{
   near(parseFloat(values.get('--chat-height'))*scale,800);
   assert.equal(values.get('--chat-bottom'),'0px');assert.equal(values.get('--chat-top'),'0px');
   assert.equal(values.get('--viewport-offset'),'0px');
   near(parseFloat(values.get('--app-stable-height'))*scale,800);
   assert.ok(Math.abs(parseFloat(values.get('--short-viewport-height'))*scale-800)<1);
 };
 full();
 // Native deactivation may arrive even when the document remains visible.
 native.get('deactivated')();
 win.innerHeight=100;win.visualViewport.height=80;win.visualViewport.offsetTop=30;
 sdk.isExpanded=false;sdk.viewportHeight=80;sdk.viewportStableHeight=80;
 windowEvents.get('resize')();native.get('viewportChanged')({isStateStable:false});sizing.sync();full();
 native.get('activated')();full(); // keep last layout until restored
 win.innerHeight=800;
 // Restore layout but leave both visual and native metrics stale indefinitely.
 for(const [id,fn] of [...timers]){timers.delete(id);fn();}
 full();native.get('viewportChanged')({isStateStable:true});full();
 // Readonly prototype composers cannot be a reason to keep a keyboard offset.
 doc.activeElement={tagName:'INPUT',type:'text',readOnly:true};visualEvents.get('resize')();full();
 // Browser visibility fallback works without Telegram lifecycle notifications.
 doc.hidden=true;docEvents.get('visibilitychange')();
 win.innerHeight=70;win.visualViewport.height=60;windowEvents.get('resize')();full();
 doc.hidden=false;docEvents.get('visibilitychange')();full();
 win.innerHeight=800;win.visualViewport.height=800;win.visualViewport.offsetTop=0;
 windowEvents.get('pageshow')();full();
 // A real editable form must retain keyboard and pan geometry.
 doc.activeElement={tagName:'TEXTAREA'};win.visualViewport.height=400;win.visualViewport.offsetTop=50;visualEvents.get('resize')();
 near(parseFloat(values.get('--chat-height'))*scale,400);near(parseFloat(values.get('--viewport-offset'))*scale,350);
 doc.activeElement={tagName:'BODY'};docEvents.get('focusout')();
 for(const [id,fn] of [...timers]){timers.delete(id);fn();}
 full();
 // A final stable event may legitimately return to a compact launch.
 sdk.viewportStableHeight=420;sdk.viewportHeight=420;native.get('viewportChanged')({isStateStable:true});
 near(parseFloat(values.get('--chat-height'))*scale,420);near(parseFloat(values.get('--viewport-offset'))*scale,380);
 sdk.isExpanded=true;win.innerWidth=900;win.innerHeight=412;win.visualViewport.height=412;windowEvents.get('resize')();
 near(parseFloat(values.get('--chat-height'))*scale,412);assert.equal(values.get('--viewport-offset'),'0px');
}
console.log('Viewport: shared geometry, Android scale, compact launch, keyboard, rotation and background/resume recovery passed.');
