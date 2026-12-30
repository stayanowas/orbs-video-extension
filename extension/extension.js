"use strict";

const states = {
  off: ["", "orbs video • Activer sur cette vidéo de quête"],
  web: ["WEB", "Ouvre la page Quêtes sur discord.com dans Chrome"],
  none: ["?", "Ouvre une seule vidéo de quête et relance le relais"],
  armed: ["…", "En attente de lecture • Clique pour désactiver"],
  active: ["ON", "La vidéo avance • Clique pour désactiver le relais"],
  pause: ["II", "Vidéo en pause • Relance depuis le lecteur ou clique pour désactiver"],
  error: ["!", "Impossible d'activer le relais • Recharge l'onglet Discord"]
};
async function badge(tabId, state) {
  const [text,title] = states[state] || states.error;
  await chrome.action.setBadgeBackgroundColor({tabId, color: state === "active" ? "#14735D" : "#994122"});
  await chrome.action.setBadgeText({tabId,text});
  await chrome.action.setTitle({tabId,title});
}

chrome.runtime.onMessage.addListener((message, sender) => {
  if (sender.tab && sender.frameId === 0 && Object.hasOwn(states, message?.state)) {
    badge(sender.tab.id, message.state).catch(()=>{});
  }
});

chrome.action.onClicked.addListener(async tab => {
  const target = {tabId:tab.id};
  try {
    const url = new URL(tab.url);
    if (url.origin !== "https://discord.com" || !/^\/(quest-home|quests)(\/|$)/.test(url.pathname)) {
      return await badge(tab.id, "web");
    }
    const [result] = await chrome.scripting.executeScript({target,world:"MAIN",func:togglePlayer});
    const state = result?.result || "error";
    await badge(tab.id,state);
    await chrome.scripting.executeScript({target,func:watchPlayback,args:[state]});
  } catch {
    await badge(tab.id,"error").catch(()=>{});
  }
});

// N'intervient que sur la vidéo sélectionnée. Aucun changement de focus,
// de visibilité, de position, de vitesse ou des requêtes réseau.
function togglePlayer() {
  const attr = "data-relais-video-12";
  const key = Symbol.for("relais-video.stop.12");
  if (typeof window[key] === "function") {
    window[key]();
    return "off";
  }
  const path = location.pathname;
  if (location.origin !== "https://discord.com" || !/^\/(quest-home|quests)(\/|$)/.test(path)) return "web";
  const visible = [...document.querySelectorAll("video")].filter(v => {
    const r = v.getBoundingClientRect();
    return !v.loop && !v.ended && v.readyState >= 1 && r.width>120 && r.height>80 &&
      r.bottom>0 && r.right>0 && r.top<innerHeight && r.left<innerWidth;
  });
  const panels = visible.filter(v => v.closest('[role="dialog"],[aria-modal="true"]'));
  const candidates = panels.length ? panels : visible;
  if (candidates.length !== 1) return "none";
  const v = candidates[0];
  const src = v.currentSrc;
  const descriptor = Object.getOwnPropertyDescriptor(v,"pause");
  if (descriptor && !descriptor.configurable) return "error";
  const nativePause = v.pause;
  const ctrl = new AbortController();
  const options = {signal:ctrl.signal};
  function valid() {
    return v.isConnected && !v.ended && location.pathname === path && v.currentSrc === src;
  }
  function stop() {
    if (ctrl.signal.aborted) return;
    ctrl.abort();
    clearInterval(check);
    if (v.pause === pause) {
      if (descriptor) Object.defineProperty(v,"pause",descriptor);
      else delete v.pause;
    }
    v.removeAttribute(attr);
    delete window[key];
  }
  function pause(...args) {
    // Une pause en premier plan et les commandes multimédias natives restent disponibles.
    if (this === v && valid() && !ctrl.signal.aborted && !v.paused &&
        (document.hidden || !document.hasFocus())) return;
    return Reflect.apply(nativePause,this,args);
  }
  Object.defineProperty(v,"pause",{configurable:true,writable:true,value:pause});
  const check = setInterval(()=>{if (!valid()) stop();},1000);
  window[key] = stop;
  v.setAttribute(attr,"on");
  for (const event of ["ended","emptied","error"]) v.addEventListener(event,stop,options);
  window.addEventListener("pagehide",stop,options);
  return v.paused ? "pause" : "armed";
}

// Le badge ON n'apparaît qu'après une avance mesurée du lecteur local.
function watchPlayback(initial) {
  globalThis.relaisCleanup?.();
  if (initial !== "armed" && initial !== "pause") return;
  const attr = "data-relais-video-12";
  const v = document.querySelector("video["+attr+"]");
  if (!v) return;
  let previous = v.currentTime;
  let last = performance.now();
  let state = initial;
  const ctrl = new AbortController();
  const send = next => {
    if (state === next) return;
    state = next;
    try { chrome.runtime.sendMessage({state:next}).catch(()=>{}); } catch { cleanup(); }
  };
  function cleanup() {
    clearInterval(timer);
    ctrl.abort();
    delete globalThis.relaisCleanup;
  }
  function sample() {
    if (!v.isConnected || !v.hasAttribute(attr) || v.ended) {
      cleanup();
      return send("off");
    }
    const now = performance.now();
    if (v.paused) send("pause");
    else if (!v.seeking && v.currentTime > previous + 0.1) {
      last = now;
      send("active");
    } else if (now-last > 2500) send("armed");
    previous = v.currentTime;
  }
  const timer = setInterval(sample,1000);
  globalThis.relaisCleanup = cleanup;
  for (const event of ["timeupdate","pause","ended"]) v.addEventListener(event,sample,{signal:ctrl.signal});
}
