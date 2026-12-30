const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const script=fs.readFileSync(require('node:path').join(__dirname, '../extension/extension.js'),'utf8');
const statesLog=[];
let focus=true;
class Media extends EventTarget {
  constructor(){super();this.currentSrc="local";this.currentTime=1;this.readyState=4;this.isConnected=true;this.paused=false;this.attrs=new Map();}
  closest(){return true}
  pause(){this.paused=true;this.dispatchEvent(new Event('pause'))}
  setAttribute(a,b){this.attrs.set(a,b)}
  removeAttribute(a){this.attrs.delete(a)}
  hasAttribute(a){return this.attrs.has(a)}
  getBoundingClientRect(){return {width:700,height:350,top:60,left:40,right:740,bottom:410}}
}
const v=new Media(),other=new Media();
let videos=[v];
const sandbox={
  window:new EventTarget(),innerWidth:1000,innerHeight:900,location:{origin:"https://discord.com",pathname:"/quest-home"},
  document:{querySelectorAll:()=>videos,querySelector:()=>v,hasFocus:()=>focus,hidden:false},
  chrome:{runtime:{onMessage:{addListener(){}},sendMessage:async m=>statesLog.push(m.state)},action:{onClicked:{addListener(){}}}},
  setInterval,clearInterval,AbortController,performance
};
vm.runInNewContext(script,sandbox);
const {togglePlayer:toggle,watchPlayback:watch}=sandbox;
videos.push(other);assert.equal(toggle(),"none");videos.pop();
assert.equal(toggle(),"armed");watch("armed");
assert.equal(statesLog.length,0);
v.currentTime+=.25;v.dispatchEvent(new Event("timeupdate"));assert.equal(statesLog.at(-1),"active");
focus=false;
for(let i=0;i<30;i++)v.pause();
assert(!v.paused);
other.pause();assert(other.paused);
focus=true;sandbox.document.hidden=true;v.pause();assert(!v.paused);
sandbox.document.hidden=false;v.pause();assert(v.paused);assert.equal(statesLog.at(-1),"pause");
assert.equal(toggle(),"off");watch("off");assert(!Object.hasOwn(v,"pause"));
assert.equal(toggle(),"pause");watch("pause");
v.ended=true;v.dispatchEvent(new Event("ended"));assert.equal(statesLog.at(-1),"off");assert(!Object.hasOwn(v,'pause'));
assert.equal(toggle(),"none");console.log("OK : ambiguïté, lecture mesurée, 30 pauses, autre vidéo, onglet masqué, pause manuelle, arrêt, réactivation et fin");
(async () => {
 v.ended=false;v.paused=false;
 for (const change of ['close','pathname','source','unload']) {
   v.isConnected=true;
   sandbox.location.pathname='/quest-home';
   v.currentSrc='local';
   assert.equal(toggle(),'armed');
   watch('armed');
   switch(change) {
     case 'close':v.isConnected=false;break;
     case 'pathname':sandbox.location.pathname='/channels/@me';break;
     case 'source':v.currentSrc='other';break;
     case 'unload':sandbox.window.dispatchEvent(new Event('pagehide'));break;
   }
   await new Promise(resolve=>setTimeout(resolve,1150));
   assert(!Object.hasOwn(v,'pause'),change);
   assert.equal(statesLog.at(-1),'off');
 }
 sandbox.location.pathname='/channels/@me';
 assert.equal(toggle(),'web');
 sandbox.location.pathname='/quest-home';
 sandbox.location.origin='https://example.org';
 assert.equal(toggle(),'web');
 sandbox.location.origin='https://discord.com';
 assert.equal(toggle(),'armed');watch('armed');
 v.currentTime+=.25;v.dispatchEvent(new Event('timeupdate'));
 assert.equal(statesLog.at(-1),'active');
 await new Promise(resolve=>setTimeout(resolve,3300));
 assert.equal(statesLog.at(-1),'armed');
 toggle();watch('off');
 console.log('OK : fermeture, navigation, remplacement, sortie de page, origine différente et blocage du compteur');
})();
