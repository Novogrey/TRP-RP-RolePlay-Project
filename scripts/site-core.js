(function loadSiteAnnouncements() {
  'use strict';

  const FALLBACK_API_URL = 'https://script.google.com/macros/s/AKfycbxvVIH5tTUNYTlDWHVNv26FQggpRNm-ac4GBmwhrqn_8KcqD2_AGOUt3W6c4v2zPbk9/exec';
  // Keep the spreadsheet endpoints independent. Never replay a failed write
  // through the other gateway: the bot may already have processed it.
  const useCloudflare = false;
  if (useCloudflare && window.location?.origin === 'https://novogrey.github.io' &&
      window.location.pathname.startsWith('/TRP-RP-RolePlay-Project/')) {
    window.TRP_SHEETS_API_URL = window.TRP_SHEETS_API_URL || window.TRP_APPLICATIONS_API_URL ||
      window.TRP_TRAINING_APPLICATIONS_API_URL || FALLBACK_API_URL;
    window.TRP_RELAY_API_URL = 'https://trp-rp-api.trprpofficial.workers.dev/api';
    window.TRP_APPLICATIONS_API_URL = window.TRP_RELAY_API_URL;
    window.TRP_TRAINING_APPLICATIONS_API_URL = window.TRP_RELAY_API_URL;
  }
  const REFRESH_INTERVAL_MS = 10 * 60 * 1000;
  const cacheKey = 'trp-public-announcements-v1';
  let loading = false;
  let nextCheck = 0, timer;
  const home = () => Boolean(document.getElementById?.('server-button'));
  const withStatus = () => window.TRP_RELAY_API_URL && home();

  window.TRP_SITE_ANNOUNCEMENTS = [];

  function endpoint() {
    return window.TRP_APPLICATIONS_API_URL
      || window.TRP_TRAINING_APPLICATIONS_API_URL
      || FALLBACK_API_URL;
  }

  async function refresh() {
    if (loading) return;
    loading = true;
    nextCheck = home() ? Infinity : Date.now() + REFRESH_INTERVAL_MS;
    try {
      const url = new URL(endpoint());
      url.searchParams.set('action', 'site-announcements');
      if (withStatus()) {
        url.searchParams.set('includeStatus', '1');
        let language = 'ru';
        try { if (localStorage.getItem('language') === 'en') language = 'en'; } catch { /* Optional. */ }
        url.searchParams.set('language', language);
      }
      url.searchParams.set('_', String(Date.now()));
      const response = await fetch(url.toString(), { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result?.ok || !Array.isArray(result.announcements)) {
        throw new Error(result?.error || 'Announcement API returned an invalid response.');
      }
      window.TRP_SITE_ANNOUNCEMENTS = result.announcements;
      if (result.serverTime) window.dispatchEvent(new CustomEvent('trp-server-time', { detail: result.serverTime }));
      if (result.status && withStatus()) {
        window.TRP_SERVER_STATUS = result.status;
        window.dispatchEvent(new CustomEvent('trp-server-status'));
      }
      try {
        sessionStorage.setItem(cacheKey, JSON.stringify({
          endpoint: endpoint(), time: Date.now(), announcements: result.announcements
        }));
      } catch { /* Optional, including when storage is disabled. */ }
      if (Array.isArray(result.news)) {
        window.dispatchEvent(new CustomEvent('trp-news-index', { detail: result.news }));
      }
      window.dispatchEvent(new CustomEvent('trp-site-announcements-updated'));
    } catch (error) {
      console.warn('[TRP Site Announcements] Failed to load announcements:', error?.message || error);
    } finally {
      loading = false;
      schedule();
    }
  }

  function schedule() {
    window.clearTimeout?.(timer);
    if (document.hidden || loading || nextCheck === Infinity) return;
    const remaining = nextCheck - Date.now();
    if (remaining > 0) timer = window.setTimeout(schedule, remaining);
    else refresh();
  }

  function start() {
    // Keep the original poll deadline across navigation. The news page itself
    // needs a fresh index, and manual refreshes after edits always bypass this.
    document.addEventListener?.('visibilitychange', schedule);
    try {
      const saved = JSON.parse(sessionStorage.getItem(cacheKey));
      const age = Date.now() - saved?.time;
      if (!home() && saved?.endpoint === endpoint() && age >= 0 && age < REFRESH_INTERVAL_MS &&
          Array.isArray(saved.announcements) && !location.pathname.includes('/news/')) {
        window.TRP_SITE_ANNOUNCEMENTS = saved.announcements;
        window.dispatchEvent(new CustomEvent('trp-site-announcements-updated'));
        nextCheck = saved.time + REFRESH_INTERVAL_MS;
      }
    } catch { /* Fetch normally if the cache cannot be read. */ }
    schedule();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }

  window.TRP_REFRESH_SITE_ANNOUNCEMENTS = refresh;
})();;
"undefined"==typeof window||window.__TRP_INTERACTION_GUARD__||(window.__TRP_INTERACTION_GUARD__=!0,document.addEventListener("contextmenu",(function(e){e.preventDefault()}),!0),document.addEventListener("keydown",(function(e){var t="F12"===e.key||"F12"===e.code||123===e.keyCode,n="ContextMenu"===e.key||"ContextMenu"===e.code||e.shiftKey&&"F10"===e.key,o=e.ctrlKey&&("s"===e.key||"S"===e.key||"KeyS"===e.code||83===e.keyCode);(t||n||o)&&(e.preventDefault(),e.stopPropagation())}),!0)),(()=>{"use strict";const e="trp-site-announcements",t="trp-site-announcements-view",n={root:null,signature:"",renderQueued:!1,renderForce:!1,layoutQueued:!1,syncTimer:0,lifecycleBound:!1,serverEpochMs:null,serverPerfMs:0,serverSyncPerfMs:0,serverSyncPromise:null,scheduleWarnings:Object.create(null)};function o(){!function(){if(document.getElementById("trp-site-announcements-dynamic-styles"))return;const e=document.createElement("style");e.id="trp-site-announcements-dynamic-styles",e.textContent=[".trp-site-announcements .trp-site-announcements__dock-count--unseen{background:#d13d3d!important;color:#fff!important;box-shadow:0 8px 18px rgba(209,61,61,.32)}",".trp-site-announcements .trp-site-announcements__dock-count--seen{background:#2d6fc5!important;color:#fff!important;box-shadow:0 8px 18px rgba(45,111,197,.28)}",".trp-site-announcement.is-unseen{box-shadow:0 18px 40px rgba(209,61,61,.14)}"].join(""),document.head.appendChild(e)}(),function(){if(n.lifecycleBound)return;n.lifecycleBound=!0;const e=()=>{y(!1),O(!0)};window.addEventListener("hashchange",e),window.addEventListener("popstate",e),window.addEventListener("pageshow",e),window.addEventListener("focus",e),window.addEventListener("storage",e),window.addEventListener("resize",F),window.addEventListener("orientationchange",F),document.addEventListener("visibilitychange",(()=>{document.hidden||e()})),B("pushState"),B("replaceState"),n.syncTimer||(n.syncTimer=window.setInterval((()=>{y(!1),I(!1)}),900))}(),y(!0).finally((()=>{I(!0)}))}function r(e){try{return window.localStorage.getItem(e)}catch(e){return null}}function a(e,t){try{window.localStorage.setItem(e,t)}catch(e){}}function i(e){return String(null==e?"":e).replace(/[&<>"']/g,(e=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[e])))}function s(){const e=String(r("language")||"").toLowerCase(),t=String(document.documentElement.getAttribute("lang")||"").toLowerCase();return 0===e.indexOf("en")||0===t.indexOf("en")?"en":"ru"}function c(e,t){if(null==e)return"";if("string"==typeof e)return e;if("object"==typeof e){if("string"==typeof e[t])return e[t];if("string"==typeof e.ru)return e.ru;if("string"==typeof e.en)return e.en}return""}function u(){let e=String(window.location.pathname||"/").replace(/\\/g,"/");const t=e.toLowerCase(),n=["/documentation/","/events/","/forms/","/other/","/team/","/index.html","/404.html"];let o=-1;for(let e=0;e<n.length;e+=1){const r=t.indexOf(n[e]);-1!==r&&(-1===o||r<o)&&(o=r)}return-1!==o&&(e=e.slice(o)),e=e.replace(/\/index\.html$/i,"/").replace(/\/{2,}/g,"/"),e||(e="/"),"/"!==e.charAt(0)&&(e=`/${e}`),e}function l(e,t){const n=function(e){let t=String(e||"").trim().replace(/\\/g,"/");if(!t)return"";if(/^[a-z]+:\/\//i.test(t))try{t=new URL(t).pathname}catch(e){}return t=t.replace(/\/index\.html$/i,"/").replace(/\/{2,}/g,"/"),"all"!==t&&"/"!==t.charAt(0)&&(t=`/${t}`),t}(e).toLowerCase(),o=String(t||"").toLowerCase();return!!n&&("all"===n||("*"===n.slice(-1)?0===o.indexOf(n.slice(0,-1)):"/"===n.slice(-1)?o===n||0===o.indexOf(n):o===n))}function d(){return/^https?:$/i.test(String(window.location.protocol||""))}function p(){return"undefined"!=typeof performance&&"function"==typeof performance.now?performance.now():Date.now()}function m(){return Array.isArray(window.TRP_SITE_ANNOUNCEMENTS)?window.TRP_SITE_ANNOUNCEMENTS:[]}function f(e,t){for(let n=0;n<t.length;n+=1){const o=t[n];if(Object.prototype.hasOwnProperty.call(e||{},o)&&null!=e[o]&&""!==e[o])return{key:o,value:e[o]}}return{key:"",value:null}}function g(e){return null!=f(e,["startsAtUtc","startAtUtc","showFromUtc","visibleFromUtc"]).value||null!=f(e,["endsAtUtc","endAtUtc","showUntilUtc","visibleUntilUtc"]).value}
window.addEventListener("trp-server-time", event => { if (h(event.detail)) O(true); });
// Older gateways do not return the server time. Sync once, then use the
// monotonic clock for scheduled banners, including when a HEAD request fails.
function y() {
  if (n.serverEpochMs != null) return Promise.resolve(true);
  if (document.hidden || !d() || !m().some(g)) return Promise.resolve(false);
  if (!n.serverSyncPromise) {
    const url = new URL(window.location.href);
    url.searchParams.set("__trpAnnouncementsTime", Date.now());
    n.serverSyncPromise = fetch(url, {method:"HEAD", cache:"no-store", credentials:"same-origin"})
      .then(response => h(response.headers.get("date")))
      .catch(() => false)
      .then(synced => {
        if (!synced && n.serverEpochMs == null) h(new Date().toISOString());
        O(true);
        return synced;
      });
  }
  return n.serverSyncPromise;
}
function h(e){const t=Date.parse(String(e||"").trim());if(!Number.isFinite(t))return!1;const o=p();return n.serverEpochMs=t,n.serverPerfMs=o,n.serverSyncPerfMs=o,!0}function b(e,t,o,r){const a=`${e}::${t}::${r}`;n.scheduleWarnings[a]||(n.scheduleWarnings[a]=!0,"undefined"!=typeof console&&console.warn)}function v(e,t,n){if(null==e||""===e)return{valid:!0,timestamp:null};let o=String(e).trim();if(!o)return{valid:!0,timestamp:null};o=/^\d{4}-\d{2}-\d{2}$/.test(o)?`${o}T00:00:00Z`:/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}$/.test(o)?`${o.replace(" ","T")}:00Z`:/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}$/.test(o)||/^\d{4}-\d{2}-\d{2}[ T]/.test(o)&&!/(?:[zZ]|[+-]\d{2}:\d{2}|[+-]\d{4})$/.test(o)?`${o.replace(" ","T")}Z`:o.replace(" ","T");const r=Date.parse(o);return Number.isFinite(r)?{valid:!0,timestamp:r}:(b(t,n,0,'Use UTC like "2026-03-26 18:30".'),{valid:!1,timestamp:null})}function w(e){return`trp-site-announcement-content-expand:${e}`}function _(e){return`trp-site-announcement-collapse:${e}`}function A(e,t){return`trp-site-announcement-seen:${e}:${t}`}function x(e,t){return"true"===r(A(e,t))}function S(e){let t=!1;return e.forEach((e=>{e.seen||(a(A(e.id,e.revision),"true"),t=!0)})),t}function E(e){const t=r(_(e.id));return"true"===t||"false"!==t&&!!e.startCollapsed}function U(e,t){return m().filter((t=>function(e,t){return!(!e||!e.enabled)&&!!function(e,t){return null==e||"all"===e||("string"==typeof e?l(e,t):!!Array.isArray(e)&&e.some((e=>l(e,t))))}(e.paths,t)&&(!Array.isArray(e.excludePaths)||!e.excludePaths.some((e=>l(e,t))))&&function(e){const t=f(e,["startsAtUtc","startAtUtc","showFromUtc","visibleFromUtc"]),o=f(e,["endsAtUtc","endAtUtc","showUntilUtc","visibleUntilUtc"]);if(null==t.value&&null==o.value)return!0;const r=null!=n.serverEpochMs?n.serverEpochMs+(p()-n.serverPerfMs):d()?null:Date.now();if(null==r)return!1;const a=String(e.id||"unknown-announcement"),i=v(t.value,a,t.key||"startsAtUtc"),s=v(o.value,a,o.key||"endsAtUtc");return!(!i.valid||!s.valid||(null!=i.timestamp&&null!=s.timestamp&&s.timestamp<i.timestamp?(b(a,`${t.key||"startsAtUtc"} / ${o.key||"endsAtUtc"}`,(t.value,o.value),"The end time must not be earlier than the start time."),1):null!=i.timestamp&&r<i.timestamp||null!=s.timestamp&&r>s.timestamp))}(e)}(t,e))).map((e=>{const n=function(e,t){let n=String(e||"info").toLowerCase();return"attention"===n?n="warning":"error"===n||"critical"===n||"important"===n?n="danger":"info"!==n&&"success"!==n&&"warning"!==n&&"danger"!==n&&(n="info"),{key:n,label:{info:{ru:"Информация",en:"Information"},success:{ru:"Готово",en:"Success"},warning:{ru:"Внимание",en:"Attention"},danger:{ru:"Важно",en:"Important"}}[n][t]}}(e.type,t),o=function(e){return e&&null!=e.version&&""!==e.version?String(e.version):function(e){let t=2166136261;for(let n=0;n<e.length;n+=1)t^=e.charCodeAt(n),t=Math.imul(t,16777619);return(t>>>0).toString(36)}(JSON.stringify({type:e&&e.type,paths:e&&e.paths,excludePaths:e&&e.excludePaths,title:e&&e.title,body:e&&e.body,actions:e&&e.actions,startsAtUtc:e&&e.startsAtUtc,endsAtUtc:e&&e.endsAtUtc,startAtUtc:e&&e.startAtUtc,endAtUtc:e&&e.endAtUtc,showFromUtc:e&&e.showFromUtc,showUntilUtc:e&&e.showUntilUtc,visibleFromUtc:e&&e.visibleFromUtc,visibleUntilUtc:e&&e.visibleUntilUtc}))}(e),a=String(e.id||"");return{id:a,revision:o,seen:x(a,o),typeKey:n.key,typeLabel:n.label,title:c(e.title,t),body:c(e.body,t),collapsible:!1!==e.collapsible,collapsed:!1!==e.collapsible&&E(e),contentExpanded:"true"===r(w(a)),actions:(Array.isArray(e.actions)?e.actions:[]).map((e=>function(e,t){const n=function(e){const t=String(e||"").trim();return t?"#"===t.charAt(0)||/^[a-z]+:/i.test(t)||0===t.indexOf("//")||"/"!==t.charAt(0)||"file:"===window.location.protocol?t:`${function(){const e=u();if("/"===e||"/404.html"===e)return"";const t=e.split("/").filter(Boolean),n=t[t.length-1]||"",o=/\.[a-z0-9]+$/i.test(n)?t.length-1:t.length;let r="";for(let e=0;e<o;e+=1)r+="../";return r}()}${t.replace(/^\/+/,"")}`:""}(e&&e.href);let o=String(e&&e.style||"secondary").toLowerCase();return n?("primary"!==o&&(o="secondary"),{href:n,label:c(e&&e.label,t)||n,style:o}):null}(e,t))).filter(Boolean)}}))}function k(){const e=u(),n=s(),o=U(e,n),a=o.filter((e=>!e.seen)).length;return{path:e,language:n,docked:"docked"===r(t),entries:o,totalCount:o.length,unseenCount:a}}function C(e,t){return"en"===e?{label:t?"Show less":"Show full text",aria:t?"Collapse full announcement text":"Expand full announcement text"}:{label:t?"Свернуть текст":"Показать полностью",aria:t?"Свернуть полный текст объявления":"Показать полный текст объявления"}}function P(e,t){return"en"===e?{aria:t?"Expand announcement":"Collapse announcement",iconHtml:t?"+":"&#8722;"}:{aria:t?"Развернуть объявление":"Свернуть объявление",iconHtml:t?"+":"&#8722;"}}function L(e){return"en"===e?"Site announcements":"Объявления сайта"}function T(e){return['<a class="trp-site-announcement__action trp-site-announcement__action--',i(e.style),'" href="',i(e.href),'">',i(e.label),"</a>"].join("")}function $(e,t,n){if(!e)return;const o=C(n,t);e.textContent=o.label,e.setAttribute("aria-expanded",t?"true":"false"),e.setAttribute("aria-label",o.aria)}function N(e,t){const n=e.querySelector('[data-announcement-content="true"]'),o=e.querySelector('[data-announcement-content-toggle="true"]');if(!n||!o)return;const r=Math.max(150,Math.min(260,Math.round(.24*window.innerHeight))),a=Math.max(r+40,Math.min(500,Math.round(.48*window.innerHeight))),i=n.scrollHeight>r+12,s="true"===e.getAttribute("data-content-expanded");e.style.setProperty("--trp-announcement-preview-height",`${r}px`),e.style.setProperty("--trp-announcement-expanded-height",`${a}px`),e.classList.toggle("is-long-content",i),e.classList.toggle("is-content-expanded",i&&s),o.hidden=!i,o.disabled=!i,o.setAttribute("aria-hidden",i?"false":"true"),$(o,i&&s,t)}function M(e,t){Array.prototype.forEach.call(e.querySelectorAll(".trp-site-announcement"),(e=>{N(e,t)}))}function I(t){if(!document.body)return;const o=k();if(!o.entries.length)return void function(){const t=n.root||document.getElementById(e);t&&t.parentNode&&t.parentNode.removeChild(t),n.root=null,n.signature=""}();const r=function(e){return JSON.stringify({path:e.path,language:e.language,docked:e.docked,totalCount:e.totalCount,unseenCount:e.unseenCount,entries:e.entries.map((e=>({id:e.id,revision:e.revision,seen:e.seen,typeKey:e.typeKey,typeLabel:e.typeLabel,title:e.title,body:e.body,collapsible:e.collapsible,collapsed:e.collapsed,contentExpanded:e.contentExpanded,actions:e.actions})))})}(o),a=function(t){let o=n.root&&document.body.contains(n.root)?n.root:document.getElementById(e);return o||(o=document.createElement("section"),o.id=e,o.className="trp-site-announcements",o.setAttribute("aria-label",L(t)),document.body.appendChild(o)),o.__trpAnnouncementsBound||(o.__trpAnnouncementsBound=!0,o.addEventListener("click",D,!0)),n.root=o,o}(o.language);t||n.signature!==r||a.__trpAnnouncementsRenderSignature!==r?(a.className=o.docked?"trp-site-announcements is-view-docked":"trp-site-announcements",a.setAttribute("data-path",o.path),a.setAttribute("data-lang",o.language),a.setAttribute("data-view",o.docked?"docked":"stack"),a.setAttribute("aria-label",L(o.language)),a.innerHTML=function(e){const t=function(e,t,n,o){const r=o>0,a=r?`+${o}`:String(n);return"en"===e?{label:t?"Announcements":"Collapse",aria:t?"Expand site announcements":"Collapse site announcements",countValue:a,countClassName:r?"trp-site-announcements__dock-count--unseen":"trp-site-announcements__dock-count--seen",countLabel:r?`${o} new announcement${1===o?"":"s"}`:`${n} active announcement${1===n?"":"s"}`}:{label:t?"Уведомления":"Свернуть",aria:t?"Развернуть объявления сайта":"Свернуть объявления сайта",countValue:a,countClassName:r?"trp-site-announcements__dock-count--unseen":"trp-site-announcements__dock-count--seen",countLabel:r?`${o} новых объявлений`:`${n} активных объявлений`}}(e.language,e.docked,e.totalCount,e.unseenCount);return['<div class="trp-site-announcements__stack">',e.entries.map((t=>function(e,t){const n=C(t,e.contentExpanded),o=P(t,e.collapsed),r=e.actions.map(T).join("");return['<article class="trp-site-announcement trp-site-announcement--',i(e.typeKey),e.collapsed?" is-collapsed":"",e.seen?"":" is-unseen",'" data-announcement-id="',i(e.id),'" data-announcement-revision="',i(e.revision),'" data-collapsed="',e.collapsed?"true":"false",'" data-collapsible="',e.collapsible?"true":"false",'" data-content-expanded="',e.contentExpanded?"true":"false",'">','<div class="trp-site-announcement__head">','<div class="trp-site-announcement__head-copy">','<span class="trp-site-announcement__badge">',i(e.typeLabel),"</span>",'<h2 class="trp-site-announcement__title">',i(e.title),"</h2>","</div>",e.collapsible?['<button class="trp-site-announcement__toggle" type="button" data-announcement-toggle="true" aria-label="',i(o.aria),'" aria-expanded="',e.collapsed?"false":"true",'">','<span class="trp-site-announcement__toggle-text" aria-hidden="true">',o.iconHtml,"</span>","</button>"].join(""):"","</div>",'<div class="trp-site-announcement__body">','<div class="trp-site-announcement__content-shell">','<div class="trp-site-announcement__content" data-announcement-content="true">',e.body||"","</div>","</div>","</div>",'<div class="trp-site-announcement__footer">','<button class="trp-site-announcement__content-toggle" type="button" hidden data-announcement-content-toggle="true" aria-label="',i(n.aria),'" aria-expanded="',e.contentExpanded?"true":"false",'">',i(n.label),"</button>",r?`<div class="trp-site-announcement__actions">${r}</div>`:"","</div>","</article>"].join("")}(t,e.language))).join(""),"</div>",'<button class="trp-site-announcements__dock" type="button" data-announcements-dock-toggle="true" aria-label="',i(t.aria),'" title="',i(t.aria),'">','<span class="trp-site-announcements__dock-icon" aria-hidden="true">&#128276;</span>','<span class="trp-site-announcements__dock-label">',i(t.label),"</span>",'<span class="trp-site-announcements__dock-count ',i(t.countClassName),'" aria-label="',i(t.countLabel),'">',i(t.countValue),"</span>","</button>"].join("")}(o),a.__trpAnnouncementsRenderSignature=r,n.signature=r,o.docked||document.hidden||!S(o.entries)?o.docked||M(a,o.language):O(!0)):F()}function O(e){n.renderForce=n.renderForce||!!e,n.renderQueued||(n.renderQueued=!0,window.requestAnimationFrame((()=>{const e=n.renderForce;n.renderQueued=!1,n.renderForce=!1,I(e)})))}function F(){n.layoutQueued||(n.layoutQueued=!0,window.requestAnimationFrame((()=>{const t=n.root&&document.body.contains(n.root)?n.root:document.getElementById(e);n.layoutQueued=!1,t&&!t.classList.contains("is-view-docked")&&M(t,s())})))}function D(o){const r=n.root&&document.body.contains(n.root)?n.root:document.getElementById(e),i=o.target;if(!r||!i||"function"!=typeof i.closest)return;const c=s(),u=i.closest('[data-announcements-dock-toggle="true"]');if(u&&r.contains(u)){o.preventDefault(),o.stopPropagation(),"function"==typeof o.stopImmediatePropagation&&o.stopImmediatePropagation();const e="docked"!==r.getAttribute("data-view"),n=k();return e||S(n.entries),a(t,e?"docked":"stack"),void O(!0)}const l=i.closest('[data-announcement-content-toggle="true"]');if(l&&r.contains(l)){const e=l.closest(".trp-site-announcement");if(!e)return;o.preventDefault(),o.stopPropagation(),"function"==typeof o.stopImmediatePropagation&&o.stopImmediatePropagation();const t=e.getAttribute("data-announcement-id")||"",n="true"!==e.getAttribute("data-content-expanded");return a(w(t),n?"true":"false"),e.classList.toggle("is-content-expanded",n),e.setAttribute("data-content-expanded",n?"true":"false"),$(e.querySelector('[data-announcement-content-toggle="true"]'),n,c),void N(e,c)}const d=i.closest('[data-announcement-toggle="true"]');if(d&&r.contains(d)){const e=d.closest(".trp-site-announcement");if(!e)return;o.preventDefault(),o.stopPropagation(),"function"==typeof o.stopImmediatePropagation&&o.stopImmediatePropagation();const t=e.getAttribute("data-announcement-id")||"",n="true"!==e.getAttribute("data-collapsed");a(_(t),n?"true":"false"),function(e,t,n){e&&(e.classList.toggle("is-collapsed",t),e.setAttribute("data-collapsed",t?"true":"false"),function(e,t,n){if(!e)return;const o=P(n,t),r=e.querySelector(".trp-site-announcement__toggle-text");e.setAttribute("aria-expanded",t?"false":"true"),e.setAttribute("aria-label",o.aria),r&&(r.innerHTML=o.iconHtml)}(e.querySelector('[data-announcement-toggle="true"]'),t,n))}(e,n,c),N(e,c)}}function B(e){const t=window.history&&window.history[e];if("function"!=typeof t||t.__trpWrapped)return;const n=function(){const e=t.apply(this,arguments);return y(!1),O(!0),e};n.__trpWrapped=!0,window.history[e]=n}window.__TRP_SITE_ANNOUNCEMENTS_BOOTED__||(window.__TRP_SITE_ANNOUNCEMENTS_BOOTED__=!0,"loading"===document.readyState?document.addEventListener("DOMContentLoaded",o,{once:!0}):o())})();;
(function () {
  "use strict";

  function isBlockedShortcut(event) {
    if (!event || !event.ctrlKey) return false;

    var key = String(event.key || "").toLowerCase();
    var code = String(event.code || "");

    var ctrlU = !event.shiftKey && (key === "u" || code === "KeyU");
    var ctrlShiftI = event.shiftKey && (key === "i" || code === "KeyI");
    var ctrlShiftJ = event.shiftKey && (key === "j" || code === "KeyJ");

    return ctrlU || ctrlShiftI || ctrlShiftJ;
  }

  function blockShortcut(event) {
    if (!isBlockedShortcut(event)) return;

    event.preventDefault();
    event.stopPropagation();
    if (typeof event.stopImmediatePropagation === "function") {
      event.stopImmediatePropagation();
    }
  }

  window.addEventListener("keydown", blockShortcut, true);
})();;
(function () {
  'use strict';

  const MENU_ID = 'trp-install-menu';
  const SITE_ROOT = new URL('../', document.currentScript?.src || location.href);
  const assetLoads = new Map();

  function currentLanguage() {
    try {
      return localStorage.getItem('language') === 'en' ? 'en' : 'ru';
    } catch (error) {
      return 'ru';
    }
  }

  function createMenu() {
    const nav = document.getElementById('nav-menu');
    if (!nav || document.getElementById(MENU_ID)) return;

    const item = document.createElement('li');
    item.id = MENU_ID;
    item.className = 'nav-item';

    const link = document.createElement('a');
    link.className = 'nav-link';
    link.href = siteUrl('added/');
    if (/\/added\/(?:index\.html)?$/i.test(window.location.pathname)) link.classList.add('active');
    item.append(link);

    const insertionPoint = nav.querySelector('.language-selector, .theme-selector, .settings-selector');
    nav.insertBefore(item, insertionPoint || null);
    syncLabels();
  }

  function syncLabels() {
    const admin = document.querySelectorAll('a[data-trp-admin-link]');
    for (const link of admin) {
      const label = currentLanguage() === 'en' ? 'Administration' : 'Администрация';
      if (link.textContent !== label) link.textContent = label;
    }
    const item = document.getElementById(MENU_ID);
    if (!item) return;
    const language = currentLanguage();
    const link = item.querySelector('.nav-link');
    if (link) link.textContent = language === 'en' ? 'Add bot' : 'Добавить бота';
  }

  function siteUrl(path) {
    return new URL(path, SITE_ROOT).href;
  }

  // Each form keeps its own eligibility check. The account supplies the signed-in identity.
  function bindAccount(button, check, form) {
    const connect = () => window.TrpAccount.bind(button, check, form);
    if (window.TrpAccount) connect();
    else document.addEventListener('trp-account-ready', connect, { once: true });
  }

  function installAdministrationLink() {
    for (const link of document.querySelectorAll('a[data-trp-admin-link], a[href*="sites.google.com/view/trp-rp-control"]')) {
      link.href = siteUrl('admin/');
      link.removeAttribute('target');
      link.dataset.trpAdminLink = 'true';
      (link.closest('li') || link).hidden = !document.documentElement.hasAttribute('data-trp-admin');
      link.classList.toggle('active', /\/admin\/(?:index\.html)?$/i.test(location.pathname));
    }
  }

  function injectCurrentWebsiteUpdate() {
    if (!/\/other\/website_updates\//i.test(window.location.pathname)) return;
    const container = document.querySelector('.updates-section .container');
    if (!container || document.getElementById('update-2026-08-08')) return;
    const article = document.createElement('article');
    article.id = 'update-2026-08-08';
    article.className = 'update-entry';
    article.innerHTML = `
      <h2 class="update-date">Большое обновление от 08.08.2026</h2>
      <p class="update-label">Список изменений:</p>
      <ul class="update-list">
        <li>Исправлены множественные ошибки навигации, форм и интерактивных элементов сайта.</li>
        <li>Обновлена система идентификаторов работников и добавлено локальное сохранение между всеми заявлениями.</li>
        <li>Обновлены заявления и теоретический экзамен на водителя 1-го класса.</li>
        <li>Административные инструменты перенесены на сайт проекта.</li>
        <li>Обновлена система событий, смен и РП-сессий.</li>
        <li>Добавлена автоматическая регистрация на смены через интерактивный календарь.</li>
        <li>Обновлена работа списка автотранспорта и управления его записями.</li>
        <li>Добавлены новые кадровые заявления и единая панель заявлений в Discord.</li>
        <li>Добавлен дополнительный способ Roblox-верификации через специальный плейс.</li>
        <li>Улучшена работа редакторов транспорта и исправлены настройки моделей ZiU.</li>
      </ul>`;
    container.prepend(article);
  }

  function loadAsset(tagName, attributes) {
    const urlAttribute = tagName === 'script' ? 'src' : 'href';
    const url = new URL(attributes[urlAttribute]);
    const key = url.origin + url.pathname;
    if (assetLoads.has(key)) return assetLoads.get(key);
    // The shared navigation starts after the page's deferred scripts.
    const present = [...document.querySelectorAll(`${tagName}[${urlAttribute}]`)].some(element => {
      const current = new URL(element[urlAttribute]);
      return current.origin === url.origin && current.pathname === url.pathname;
    });
    if (present) return Promise.resolve();

    const loaded = new Promise((resolve, reject) => {
      const element = document.createElement(tagName);
      Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
      element.addEventListener('load', () => {
        element.dataset.loaded = 'true';
        resolve();
      }, { once: true });
      element.addEventListener('error', reject, { once: true });
      document.head.append(element);
    });
    assetLoads.set(key, loaded);
    return loaded;
  }

  async function loadPersonnelApplicationPage() {
    if (!/\/forms\/personnel\/(?:tc|hrdpc|dtc|tsd|dfs|dhuta|fad|dtdmi_&_dtdhi)\//i.test(window.location.pathname)) return;
    await Promise.all([
      loadAsset('link', { rel: 'stylesheet', href: siteUrl('css/form-exam-styles.css?v=20260808') }),
      loadAsset('link', { rel: 'stylesheet', href: siteUrl('css/personnel-applications.css?v=20260808') })
    ]);
    if (!window.TRP_APPLICATIONS_API_URL) {
      await loadAsset('script', { src: siteUrl('scripts/training-applications-config.js?v=20260808c') });
    }
    await loadAsset('script', { src: siteUrl('scripts/form-application-access.js?v=account2') });
    await loadAsset('script', { src: siteUrl('scripts/personnel-applications.js?v=account2') });
  }

  async function loadFirstClassExamPage() {
    if (!/\/forms\/tests\/(?:index\.html)?$/i.test(window.location.pathname)) return;
    await Promise.all([
      loadAsset('link', { rel: 'stylesheet', href: siteUrl('css/form-exam-styles.css?v=20260808') }),
      loadAsset('link', { rel: 'stylesheet', href: siteUrl('css/personnel-applications.css?v=20260808') }),
      loadAsset('link', { rel: 'stylesheet', href: siteUrl('css/first-class-exam.css?v=20260811a') })
    ]);
    if (!window.TRP_APPLICATIONS_API_URL) {
      await loadAsset('script', { src: siteUrl('scripts/training-applications-config.js?v=20260808c') });
    }
    await loadAsset('script', { src: siteUrl('scripts/form-application-access.js?v=account2') });
    await loadAsset('script', { src: siteUrl('scripts/first-class-exam.js?v=account2') });
  }

  async function loadShiftCalendarPage() {
    if (!/\/events\/(?:index\.html)?$/i.test(window.location.pathname)) return;
    await loadAsset('link', { rel: 'stylesheet', href: siteUrl('css/shift-calendar.css?v=20260808b') });
    if (!window.TRP_APPLICATIONS_API_URL) {
      await loadAsset('script', { src: siteUrl('scripts/training-applications-config.js?v=20260808c') });
    }
    await loadAsset('script', { src: siteUrl('scripts/shift-calendar.js?v=account2') });
  }

  async function loadServerStatusIndicator() {
    if (!document.getElementById('server-button')) return;
    if (!window.TRP_APPLICATIONS_API_URL) {
      await loadAsset('script', { src: siteUrl('scripts/training-applications-config.js?v=20260808c') });
    }
    await loadAsset('script', { src: siteUrl('scripts/site-server-status.js?v=relay1') });
  }

  async function loadVehicleDatabasePage() {
    if (!/\/other\/vehicle_list\/(?:index\.html)?$/i.test(window.location.pathname)) return;
    if (!window.TRP_APPLICATIONS_API_URL) {
      await loadAsset('script', { src: siteUrl('scripts/training-applications-config.js?v=20260808c') });
    }
    await loadAsset('script', { src: siteUrl('scripts/vehicle-list-database.js?v=relay1') });
  }

  function boot() {
    createMenu();
    installAdministrationLink();
    injectCurrentWebsiteUpdate();
    loadPersonnelApplicationPage().catch(error => console.error('Personnel application page failed:', error));
    loadFirstClassExamPage().catch(error => console.error('First-class exam page failed:', error));
    loadShiftCalendarPage().catch(error => console.error('Shift calendar page failed:', error));
    loadServerStatusIndicator().catch(error => console.error('Server status indicator failed:', error));
    loadVehicleDatabasePage().catch(error => console.error('Vehicle database page failed:', error));
    syncLabels();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }

  window.addEventListener('storage', syncLabels);
  window.addEventListener('trp-site-settings-change', syncLabels);
  document.addEventListener('click', (event) => {
    if (!event.target.closest('#lang-btn')) return;
    window.setTimeout(syncLabels, 0);
    window.setTimeout(syncLabels, 500);
  });
  window.TrpInstallNavigation = { sync: syncLabels, boot, bindAccount };
  Promise.all([
    loadAsset('link', { rel: 'stylesheet', href: siteUrl('css/site-controls.css?v=1') }),
    loadAsset('script', { src: siteUrl('scripts/site-controls.js?v=1') })
  ]).then(() => window.TrpSiteControls?.install())
    .catch(() => console.warn('Using native form controls.'));
  loadAsset('link', { rel: 'stylesheet', href: siteUrl('css/site-account.css?v=3') });
  loadAsset('script', { src: siteUrl('scripts/site-account.js?v=5') })
    .catch(() => console.error('Site account unavailable'));
}());;
(function () {
  'use strict';

  const storageKey = 'trp-site-settings-state';
  const fields = ['background', 'surface', 'text', 'accent', 'navigation'];
  const presets = [
    ['obsidian', 'dark', 'Обсидиан', 'Obsidian', '#08090b', '#15171c', '#f0f1f3', '#a8bfff', '#0b0c10'],
    ['dark', 'dark', 'Классическая тёмная', 'Classic dark', '#0a0a0a', '#1f1f1f', '#d0d0d0', '#5a9fff', '#1a1a1a'],
    ['midnight', 'dark', 'Полночь', 'Midnight', '#101827', '#1d2b42', '#edf4ff', '#93b7ff', '#0d1421'],
    ['pine', 'dark', 'Хвоя', 'Pine', '#101b17', '#1c332a', '#e7f4ec', '#85d8b0', '#0d2019'],
    ['slate', 'medium', 'Сланец', 'Slate', '#4b5668', '#374252', '#f6f8fc', '#a8ceff', '#273142'],
    ['clay', 'medium', 'Глина', 'Clay', '#c4a89e', '#e5cdc3', '#302121', '#8e3846', '#493135'],
    ['sage', 'medium', 'Шалфей', 'Sage', '#a7b0a2', '#d2dbcc', '#25372f', '#275d48', '#34493e'],
    ['light', 'light', 'Классическая светлая', 'Classic light', '#f1f3f8', '#ffffff', '#182335', '#0967ce', '#f8f9fd'],
    ['paper', 'light', 'Бумага', 'Paper', '#f6efe3', '#fffbf3', '#372a22', '#9c4a28', '#372a22'],
    ['frost', 'light', 'Иней', 'Frost', '#eaf2f8', '#fafcff', '#1b3249', '#1d5da3', '#213b54']
  ].map(([id, group, ru, en, ...values]) => ({
    id, group, ru, en, colors: Object.fromEntries(fields.map((field, index) => [field, values[index]]))
  }));
  if (typeof module === 'object' && module.exports) {
    module.exports = { presets };
    return;
  }
  const byId = new Map(presets.map(preset => [preset.id, preset]));
  let appliedColors;
  let appliedId;
  let switchFrame;

  function previewRequested(feature) {
    const previewKey = 'trp-' + feature + '-preview';
    const mode = new URLSearchParams(window.location.search).get(feature);
    let preview = mode === 'preview';
    try {
      if (preview) window.sessionStorage.setItem(previewKey, '1');
      else if (mode === 'off') window.sessionStorage.removeItem(previewKey);
      else preview = window.sessionStorage.getItem(previewKey) === '1';
    } catch {
      // The explicit preview link also works when session storage is blocked.
    }
    return preview;
  }

  function applyLiquidGlass(scriptUrl) {
    const root = document.documentElement;
    const preview = previewRequested('liquid-glass');
    const { userAgent, platform, userAgentData } = window.navigator;
    const reportedPlatform = userAgentData?.platform || platform;
    const otherDevice = /Android|Windows|CrOS|Linux/i.test(`${reportedPlatform} ${userAgent}`);
    const appleDevice = !otherDevice && /\b(?:iPhone|iPad|iPod|Macintosh|MacIntel|MacPPC|macOS|visionOS)\b/i.test(`${reportedPlatform} ${userAgent}`);
    if (!appleDevice && !preview) {
      delete root.dataset.trpLiquidGlass;
      return;
    }

    if (!document.getElementById('trp-liquid-glass-style')) {
      const stylesheet = document.createElement('link');
      stylesheet.id = 'trp-liquid-glass-style';
      stylesheet.rel = 'stylesheet';
      stylesheet.href = new URL('../css/site-liquid-glass.css?v=3', scriptUrl).href;
      const animation = document.createElement('script');
      animation.src = new URL('./site-liquid-glass.js?v=2', scriptUrl).href;
      document.head.append(stylesheet, animation);
    }
    root.dataset.trpLiquidGlass = preview ? 'preview' : 'apple';
  }

  function normalizeCustom(value, fallbackId) {
    if (!value || typeof value !== 'object') return null;
    const fallback = (byId.get(fallbackId) || byId.get('light')).colors;
    return Object.fromEntries(fields.map(field => {
      const color = value[field];
      return [field, typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color) ? color.toLowerCase() : fallback[field]];
    }));
  }

  function normalizeId(id, customColors, fallback) {
    if (byId.has(id) || (id === 'custom' && customColors)) return id;
    return fallback === 'dark' ? 'dark' : 'light';
  }

  function resolve(id, customColors) {
    return id === 'custom' && customColors ? customColors : (byId.get(id) || byId.get('light')).colors;
  }

  function luminance(hex) {
    const channels = hex.slice(1).match(/../g).map(channel => {
      const value = Number.parseInt(channel, 16) / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  }

  function contrast(first, second) {
    const a = luminance(first) + 0.05;
    const b = luminance(second) + 0.05;
    return Math.max(a, b) / Math.min(a, b);
  }

  function readableText(background) {
    return luminance(background) > 0.179 ? '#000000' : '#ffffff';
  }

  function mode(id, customColors) {
    return readableText(resolve(id, customColors).background) === '#ffffff' ? 'dark' : 'light';
  }

  function paint(element, colors) {
    for (const field of fields) element.style.setProperty(`--trp-scheme-${field}`, colors[field]);
    element.style.setProperty('--trp-scheme-on-accent', readableText(colors.accent));
    element.style.setProperty('--trp-scheme-on-nav', readableText(colors.navigation));
    element.style.setProperty('--trp-scheme-nav-highlight',
      contrast(colors.accent, colors.navigation) >= 4.5 ? colors.accent : readableText(colors.navigation));
    element.style.setProperty('--trp-scheme-accent-ink',
      contrast(colors.accent, colors.surface) >= 4.5 ? colors.accent : colors.text);
  }

  function apply(preferences) {
    const root = document.documentElement;
    const dark = preferences.theme === 'dark';
    const id = preferences.colorScheme;
    const usesPalette = root.hasAttribute('data-trp-classic-palette') || (id !== 'light' && id !== 'dark');
    const colors = resolve(id, preferences.customColors);
    const changed = appliedId !== id || fields.some(field => colors[field] !== appliedColors?.[field]);
    if (changed) {
      // Paint the palette before restoring transitions, including during rapid switches.
      root.classList.add('trp-palette-switch');
      window.cancelAnimationFrame(switchFrame);
      switchFrame = window.requestAnimationFrame(() => {
        switchFrame = window.requestAnimationFrame(() => root.classList.remove('trp-palette-switch'));
      });
    }

    root.classList.toggle('trp-theme-dark', dark);
    document.body?.classList.toggle('dark-mode', dark);
    const button = document.getElementById('theme-btn');
    const icon = dark ? '☀️' : '🌙';
    if (button && button.textContent !== icon) button.textContent = icon;
    if (!changed) return;
    if (usesPalette) {
      paint(root, colors);
      root.dataset.trpPalette = id;
      root.style.colorScheme = preferences.theme;
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colors.navigation);
    } else {
      delete root.dataset.trpPalette;
      root.style.removeProperty('color-scheme');
    }
    appliedColors = colors;
    appliedId = id;
  }

  function restoreStandalone() {
    let preferences;
    let fallback;
    try {
      preferences = JSON.parse(window.localStorage.getItem(storageKey) || '{}')?.preferences;
      fallback = preferences?.theme || window.localStorage.getItem('theme');
    } catch {
      return;
    }
    const customColors = normalizeCustom(preferences?.customColors, fallback);
    const colorScheme = normalizeId(preferences?.colorScheme, customColors, fallback);
    apply({ theme: mode(colorScheme, customColors), colorScheme, customColors });
  }

  // Only one seasonal preview can be active in a tab. Liquid Glass is independent.
  function seasonPreview() {
    const params = new URLSearchParams(window.location.search);
    const key = 'trp-season-preview';
    const selected = ['halloween', 'new-year'].find(name => params.get(name) === 'preview');
    try {
      if (selected) window.sessionStorage.setItem(key, selected);
      else {
        const saved = window.sessionStorage.getItem(key);
        if (saved !== 'halloween' && saved !== 'new-year') return;
        if (params.get(saved) !== 'off') return saved;
        window.sessionStorage.removeItem(key);
      }
    } catch {
      // Explicit links still work without session storage.
    }
    return selected;
  }

  // Follow local calendar days, including tabs left open overnight.
  function watchSeasons(scriptUrl) {
    let timer;
    let active;
    let sheets = [];

    function stylesheet(file) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.media = 'screen';
      link.href = new URL('../css/' + file, scriptUrl).href;
      document.head.append(link);
      return link;
    }

    function sync() {
      window.clearTimeout(timer);
      const now = new Date();
      const month = now.getMonth();
      const day = now.getDate();
      let season = seasonPreview();
      if (!season && ((month === 9 && day >= 28) || (month === 10 && day === 1))) season = 'halloween';
      if (!season && ((month === 11 && day >= 20) || (month === 0 && day <= 10))) season = 'new-year';

      if (active !== season) {
        sheets.forEach(link => link.remove());
        sheets = season ? [
          stylesheet('seasonal.css?v=1'),
          stylesheet(season === 'halloween' ? 'halloween.css?v=1' : 'new-year.css?v=2')
        ] : [];
        active = season;
      }

      const root = document.documentElement.dataset;
      if (season === 'new-year') root.trpNewYear = month === 0 ? 'january' : 'december';
      else delete root.trpNewYear;
      if (season === 'halloween') root.trpHalloween = 'on';
      else delete root.trpHalloween;

      const midnight = new Date(now.getFullYear(), month, day + 1);
      timer = window.setTimeout(sync, midnight - now);
    }

    sync();
    window.addEventListener('pageshow', event => { if (event.persisted) sync(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  }

  window.TrpColorSchemes = { storageKey, fields, presets, normalizeCustom, normalizeId, resolve, contrast, mode, paint, apply };
  const scriptUrl = document.currentScript?.src;
  if (scriptUrl) {
    // Hide the browsing caret after a pointer click, but keep keyboard navigation visible.
    const root = document.documentElement;
    document.addEventListener('pointerdown', () => root.toggleAttribute('data-trp-pointer', true), true);
    document.addEventListener('keydown', event => {
      if (event.key.startsWith('Arrow') || ['Tab', 'Home', 'End', 'PageUp', 'PageDown', 'F7'].includes(event.key)) {
        root.removeAttribute('data-trp-pointer');
      }
    }, true);
    watchSeasons(scriptUrl);
    applyLiquidGlass(scriptUrl);
    window.addEventListener('pageshow', event => {
      if (event.persisted) applyLiquidGlass(scriptUrl);
    });
  }
  if (document.currentScript?.hasAttribute('data-restore-palette')) {
    restoreStandalone();
    window.addEventListener('pageshow', event => {
      if (event.persisted) restoreStandalone();
    });
    window.addEventListener('storage', event => {
      if (event.key === storageKey || event.key === 'theme' || event.key === null) restoreStandalone();
    });
  }
})();;
("undefined"==typeof window||window.__TRP_INTERACTION_GUARD__||((window.__TRP_INTERACTION_GUARD__=!0),document.addEventListener("contextmenu",function(e){e.preventDefault();},!0,),document.addEventListener("keydown",function(e){var t="F12"===e.key||"F12"===e.code||123===e.keyCode,n="ContextMenu"===e.key||"ContextMenu"===e.code||(e.shiftKey&&"F10"===e.key),o=e.ctrlKey&&("s"===e.key||"S"===e.key||"KeyS"===e.code||83===e.keyCode);(t||n||o)&&(e.preventDefault(),e.stopPropagation());},!0,)),(function(){"use strict";var e=null,t=!1,n=0,h=null,g=null,C=null,L=null,O=null,S=null,A=null,D=null,N=!1,H=null,P="",M=0,I=0;function o(){return document.getElementById("nav-menu");}function s(){return document.getElementById("menu-toggle");}function r(){return window.innerWidth<=1440;}function w(){return(!r()&&(!window.matchMedia||window.matchMedia("(hover: hover) and (pointer: fine)").matches));}function y(){var e=document.querySelector(".navbar");if(e){var t=Math.ceil(e.getBoundingClientRect().height);t>0&&document.documentElement.style.setProperty("--trp-nav-offset",t+"px");}}function x(){var e="";try{e=localStorage.getItem("language")||"";}catch(t){}if("ru"!==e&&"en"!==e){var n=(document.documentElement.getAttribute("lang")||"ru").toLowerCase();e=0===n.indexOf("en")?"en":"ru";}return"en"===e?"en":"ru";}function B(){return"en"===x()?{kicker:"Page preview",hint:"Release Shift to hide",}:{kicker:"Предпросмотр страницы",hint:"Отпустите Shift, чтобы скрыть",};}function j(){if(!document.body)return null;(C&&document.body.contains(C))||((C=document.querySelector(".trp-link-preview")),C||(((C=document.createElement("div")).className="trp-link-preview"),C.setAttribute("aria-hidden","true"),(C.innerHTML='<div class="trp-link-preview-card"><div class="trp-link-preview-meta"><div class="trp-link-preview-kicker"></div><div class="trp-link-preview-title"></div><div class="trp-link-preview-path"></div></div><div class="trp-link-preview-stage"><div class="trp-link-preview-viewport"><iframe class="trp-link-preview-frame" loading="lazy" tabindex="-1"></iframe></div><div class="trp-link-preview-note"></div></div></div>'),document.body.appendChild(C)),(L=C.querySelector(".trp-link-preview-kicker")),(O=C.querySelector(".trp-link-preview-title")),(S=C.querySelector(".trp-link-preview-path")),(A=C.querySelector(".trp-link-preview-note")),(D=C.querySelector(".trp-link-preview-frame")),(P=""));return C;}function F(e){if(!e||!e.closest)return null;var t=e.closest(".nav-menu a[href]");if(!t||t.classList.contains("submenu-toggle"))return null;var n=(t.getAttribute("href")||"").trim();if(!n||"#"===n.charAt(0)||/^(?:javascript:|mailto:|tel:)/i.test(n))return null;try{var o=new URL(t.href,window.location.href);return o.origin!==window.location.origin?null:{link:t,url:o};}catch(e){return null;}}function G(e){return(e.textContent||"").replace(/\s+/g," ").trim();}function J(e){var t=e.pathname.replace(/\/index\.html$/i,"/");return(t||"/")+e.search+e.hash;}function K(){if(H&&H.closest){var e=F(H);if(e)return e.link;}if("function"==typeof document.elementFromPoint){var t=document.elementFromPoint(M,I),n=F(t);if(n)return n.link;}return null;}function Q(){document.body&&document.body.classList.remove("trp-nav-preview-mode");C&&(C.classList.remove("is-visible"),C.setAttribute("aria-hidden","true"));}function R(e){var t=F(e);if(!N||!w()||!t||!j())return void Q();var n=B(),o=G(t.link)||n.kicker,a=J(t.url),i=t.url.href;document.body&&document.body.classList.add("trp-nav-preview-mode"),C.classList.add("is-visible"),C.setAttribute("aria-hidden","false"),L&&(L.textContent=n.kicker),O&&(O.textContent=o),S&&(S.textContent=a),A&&(A.textContent=n.hint),D&&(D.setAttribute("title",n.kicker+": "+o),P!==i&&((D.src=i),(P=i)));}function b(){var e=document.querySelector(".navbar");e&&(y(),"undefined"!=typeof ResizeObserver&&g!==e&&(h&&h.disconnect(),(h=new ResizeObserver(function(){y();})),h.observe(e),(g=e)));}function a(e,t){return!e||e.id?e?e.id:"":((n+=1),(e.id=t+"-"+n),e.id);}function i(e,t){e&&e.setAttribute("aria-expanded",t?"true":"false");}function u(e){e&&e.querySelectorAll(".open").forEach(function(e){e.classList.remove("open");});}function k(e){e&&e.parentElement&&Array.prototype.forEach.call(e.parentElement.children,function(t){t!==e&&t.classList&&t.classList.contains("open")&&(t.classList.remove("open"),u(t));});}function q(e){e&&e.__trpHoverTimer&&(window.clearTimeout(e.__trpHoverTimer),(e.__trpHoverTimer=null));}function E(e){e&&(q(e),(e.__trpHoverTimer=window.setTimeout(function(){w()&&(e.classList.remove("open"),u(e),c()),(e.__trpHoverTimer=null);},180)));}function T(e){e&&"true"!==e.dataset.trpHoverBound&&((e.dataset.trpHoverBound="true"),e.addEventListener("mouseenter",function(){w()&&(q(e),k(e),e.classList.add("open"),c());}),e.addEventListener("mouseleave",function(){w()&&E(e);}));}function c(){var e=o(),t=s(),n=document.getElementById("menu-back-btn");e&&t&&(t.setAttribute("type","button"),t.setAttribute("aria-controls",a(e,"trp-main-menu")),i(t,e.classList.contains("active")),n&&n.setAttribute("type","button"),(function(e){e&&(e.querySelectorAll(".nav-item.has-dropdown").forEach(function(e){var t=e.querySelector(":scope > .dropdown-toggle"),n=e.querySelector(":scope > .dropdown-menu");t&&n&&(i(t,e.classList.contains("open")),t.setAttribute("aria-haspopup","true"),t.setAttribute("aria-controls",a(n,"trp-dropdown")),t.setAttribute("type","button"),T(e));}),e.querySelectorAll(".dropdown-submenu").forEach(function(e){var t=e.querySelector(":scope > .submenu-toggle"),n=e.querySelector(":scope > .dropdown-submenu-list");t&&n&&(i(t,e.classList.contains("open")),t.setAttribute("aria-haspopup","true"),t.setAttribute("aria-controls",a(n,"trp-submenu")),t.setAttribute("role","button"),T(e));}));})(e),b());}function d(){var e=o(),t=s();e&&t&&(e.classList.remove("active"),t.classList.remove("active"),document.body.classList.remove("menu-open"),u(e),c());}function l(){var e=o(),t=s();e&&t&&(e.classList.add("active"),t.classList.add("active"),document.body.classList.add("menu-open"),c());}function p(e){if(e){var t=e.classList.contains("open");(q(e),k(e),t?(e.classList.remove("open"),u(e)):e.classList.add("open"),c());}}function m(e){var t=o(),n=s(),a=e.target.closest("#menu-toggle"),i=e.target.closest("#menu-back-btn"),m=e.target.closest(".nav-item.has-dropdown > .dropdown-toggle"),v=e.target.closest(".dropdown-submenu > .submenu-toggle"),f=e.target.closest("a[href]");if(a)return(e.preventDefault(),e.stopPropagation(),void(function(){var e=o();e&&(e.classList.contains("active")?d():l());})());if(i)return(e.preventDefault(),e.stopPropagation(),void d());if(m)return(e.preventDefault(),e.stopPropagation(),void(w()?(function(e){e&&(q(e),k(e),e.classList.add("open"),c());})(m.closest(".nav-item.has-dropdown")):p(m.closest(".nav-item.has-dropdown"))));if(v)return(e.preventDefault(),e.stopPropagation(),void(w()?(function(e){e&&(q(e),k(e),e.classList.add("open"),c());})(v.closest(".dropdown-submenu")):p(v.closest(".dropdown-submenu"))));if(e.defaultPrevented)return;if(f&&t&&t.contains(f)&&!f.classList.contains("submenu-toggle"))r()?d():f.closest(".dropdown-menu")||f.closest(".dropdown-submenu-list")||(u(t),c());else if(t&&n){var y=t.contains(e.target),b=n.contains(e.target);y||b||d();}}function v(){document.body&&((e&&document.body.contains(e))||(e=document.querySelector(".trp-menu-overlay"))||(((e=document.createElement("div")).className="trp-menu-overlay"),document.body.appendChild(e)),j(),e&&"true"!==e.dataset.trpSharedMenuBound&&((e.dataset.trpSharedMenuBound="true"),e.addEventListener("click",function(){d();})),t||((t=!0),document.addEventListener("click",m,!0),document.addEventListener("keydown",function(e){"Escape"===e.key&&(d(),Q()),("Shift"!==e.key&&16!==e.keyCode)||N||(function(){var e=K();(N=!0),e&&R(e);})();}),document.addEventListener("keyup",function(e){("Shift"===e.key||16===e.keyCode)&&((N=!1),Q());}),document.addEventListener("mouseover",function(e){(H=e.target),(M=e.clientX||0),(I=e.clientY||0),w()&&N?(F(e.target)?R(e.target):Q()):Q();},!0,),document.addEventListener("mousemove",function(e){(H=e.target),(M=e.clientX||0),(I=e.clientY||0);},!0,),window.addEventListener("blur",function(){(N=!1),Q();}),document.addEventListener("visibilitychange",function(){document.hidden&&((N=!1),Q());}),window.addEventListener("load",b),window.addEventListener("resize",function(){(r()||document.body.classList.remove("menu-open"),d(),Q());})),c());}((window.TrpSharedMenu={init:v,close:d,open:l}),"loading"===document.readyState?document.addEventListener("DOMContentLoaded",v,{once:!0}):v());})());(function(){"use strict";var schemes=window.TrpColorSchemes;var STORAGE_KEY=schemes.storageKey;var STATE_VERSION=1;var RECENT_LIMIT=24;var SETTINGS_LINK_ID="trp-settings-link";var MOTION_STYLE_ID="trp-site-settings-motion-style";var KNOWN_SECTIONS=["documentation","events","forms","other","team","settings","added","admin","news","oauth",];var COLLAPSE_KEYS=["launchVideoBannerCollapsed"];var cachedState=null;function safeGet(key){try{return window.localStorage.getItem(key);}catch(error){return null;}}function safeSet(key,value){try{window.localStorage.setItem(key,value);return!0;}catch(error){return!1;}}function cloneValue(value){return JSON.parse(JSON.stringify(value));}function normalizeLanguage(value){return"en"===String(value||"").toLowerCase()?"en":"ru";}function normalizeTheme(value){return"dark"===String(value||"").toLowerCase()?"dark":"light";}function normalizeAnimations(value){return"off"===String(value||"").toLowerCase()?"off":"on";}function normalizeLaunchPlayer(value){return"alt"===String(value||"").toLowerCase()?"alt":"youtube";}function normalizeModeSwitcherExpanded(value){return!("false"===value||value===!1||"0"===String(value||""));}function normalizeModeSwitcherVisible(value){return!("false"===value||value===!1||"0"===String(value||""));}function getCurrentLanguage(){var saved=safeGet("language")||document.documentElement.getAttribute("lang")||"ru";return 0===String(saved).toLowerCase().indexOf("en")?"en":"ru";}function getSettingsLabel(){return"en"===getCurrentLanguage()?"Settings":"\u041d\u0430\u0441\u0442\u0440\u043e\u0439\u043a\u0438";}function getPathSegments(){return window.location.pathname.replace(/\\/g,"/").split("/").filter(Boolean);}function getFirstKnownSectionIndex(segments){var index=-1;segments.some(function(segment,currentIndex){if(-1!==KNOWN_SECTIONS.indexOf(String(segment).toLowerCase())){index=currentIndex;return!0;}return!1;});return index;}function getRootPrefix(){var segments=getPathSegments();var knownIndex=getFirstKnownSectionIndex(segments);var lastSegment=segments[segments.length-1]||"";var hasFile=/\.[a-z0-9]+$/i.test(lastSegment);if(-1===knownIndex)return"./";return"../".repeat(Math.max(0,segments.length-knownIndex-(hasFile?1:0)));}function normalizeSitePath(path){var value=String(path||"").trim().replace(/\\/g,"/");if(!value)return"";if(/^https?:/i.test(value)){try{var parsedUrl=new URL(value,window.location.href);value=parsedUrl.pathname.replace(/\\/g,"/")+(parsedUrl.search||"")+(parsedUrl.hash||"");}catch(error){}}value=value.replace(/^\/+/,"");var match=value.match(/^([^?#]*)(.*)$/);var mainPath=match?match[1]:value;var suffix=match?match[2]:"";if("index.html"===mainPath.toLowerCase())return suffix||"";if(!/\.[a-z0-9]+$/i.test(mainPath)&&mainPath&&!/\/$/.test(mainPath)){mainPath+="/";}return mainPath+suffix;}function getCurrentSitePath(){var segments=getPathSegments();var knownIndex=getFirstKnownSectionIndex(segments);var lastSegment=segments[segments.length-1]||"";var hasFile=/\.[a-z0-9]+$/i.test(lastSegment);if(-1!==knownIndex){return normalizeSitePath(segments.slice(knownIndex).join("/")+(hasFile?"":"/"),);}if(!segments.length)return"";if(hasFile)return normalizeSitePath(lastSegment);return"";}function resolveSiteHref(path){var normalized=normalizeSitePath(path);var prefix=getRootPrefix();return normalized?prefix+normalized:prefix;}function getPageTitle(){var title=String(document.title||"").replace(/\s+/g," ").trim();return title||"TRP RP";}function createDefaultState(){var prefersReducedMotion=!!window.matchMedia&&!!window.matchMedia("(prefers-reduced-motion: reduce)").matches;var expanded=!COLLAPSE_KEYS.some(function(key){return"true"===safeGet(key);});return{version:STATE_VERSION,updatedAt:"",preferences:{language:normalizeLanguage(safeGet("language")),theme:normalizeTheme(safeGet("theme")),animations:prefersReducedMotion?"off":"on",launchPlayer:normalizeLaunchPlayer(safeGet("launchVideoMode")),modeSwitcherVisible:!0,modeSwitcherExpanded:expanded,},favorites:[],recentPages:[],};}function normalizePageEntry(entry){if(!entry||"object"!=typeof entry)return null;var path=normalizeSitePath(entry.path);var title=String(entry.title||"").replace(/\s+/g," ").trim()||path||"TRP RP";if(!path&&""!==path)return null;return{path:path,title:title.slice(0,160),visitedAt:String(entry.visitedAt||new Date().toISOString()),addedAt:String(entry.addedAt||new Date().toISOString()),};}function uniqueEntries(entries,limit){var seen=Object.create(null);var result=[];(entries||[]).forEach(function(entry){var normalized=normalizePageEntry(entry);if(!normalized)return;var key="__root__"===normalized.path?normalized.path:normalized.path||"__root__";if(seen[key])return;seen[key]=!0;result.push(normalized);});return result.slice(0,limit||result.length);}function normalizeState(raw){var fallback=createDefaultState();var source=raw&&"object"==typeof raw?raw:{};var preferences=source.preferences&&"object"==typeof source.preferences?source.preferences:{};var theme=normalizeTheme(preferences.theme||fallback.preferences.theme);var customColors=schemes.normalizeCustom(preferences.customColors,theme);var colorScheme=schemes.normalizeId(preferences.colorScheme,customColors,theme);return{version:STATE_VERSION,updatedAt:String(source.updatedAt||""),preferences:{language:normalizeLanguage(preferences.language||fallback.preferences.language),theme:schemes.mode(colorScheme,customColors),colorScheme:colorScheme,customColors:customColors,interfaceStyle:preferences.interfaceStyle==="classic"?"classic":"modern",animations:normalizeAnimations(preferences.animations||fallback.preferences.animations),launchPlayer:normalizeLaunchPlayer(preferences.launchPlayer||fallback.preferences.launchPlayer,),modeSwitcherVisible:normalizeModeSwitcherVisible(Object.prototype.hasOwnProperty.call(preferences,"modeSwitcherVisible")?preferences.modeSwitcherVisible:fallback.preferences.modeSwitcherVisible,),modeSwitcherExpanded:normalizeModeSwitcherExpanded(Object.prototype.hasOwnProperty.call(preferences,"modeSwitcherExpanded")?preferences.modeSwitcherExpanded:fallback.preferences.modeSwitcherExpanded,),},favorites:uniqueEntries(source.favorites||[],32),recentPages:uniqueEntries(source.recentPages||[],RECENT_LIMIT),};}function loadState(){if(cachedState)return cachedState;var parsed=null;var saved=safeGet(STORAGE_KEY);if(saved){try{parsed=JSON.parse(saved);}catch(error){}}cachedState=normalizeState(parsed);return cachedState;}function ensureMotionStyle(){if(document.getElementById(MOTION_STYLE_ID))return;var style=document.createElement("style");style.id=MOTION_STYLE_ID;style.textContent=".trp-motion-disabled,.trp-motion-disabled *,.trp-motion-disabled *::before,.trp-motion-disabled *::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}.trp-motion-disabled .trp-scroll-reveal,.trp-motion-disabled .trp-hero-block,.trp-motion-disabled .trp-banner-reveal,.trp-motion-disabled .trp-nav-animate{opacity:1!important;transform:none!important;filter:none!important}";document.head.appendChild(style);}function applyMotionPreference(state){ensureMotionStyle();var disabled="off"===state.preferences.animations;document.documentElement.classList.toggle("trp-motion-disabled",disabled);document.body&&document.body.classList.toggle("trp-motion-disabled",disabled);}function applyModeSwitcherVisibility(state){var hidden=!state.preferences.modeSwitcherVisible;document.documentElement.classList.toggle("trp-mode-switchers-hidden",hidden);document.body&&document.body.classList.toggle("trp-mode-switchers-hidden",hidden);}function syncLegacyPreferences(state){var preferences=state.preferences;safeSet("language",preferences.language);safeSet("theme",preferences.theme);schemes.apply(preferences);document.documentElement.dataset.trpInterface=preferences.interfaceStyle;safeSet("launchVideoMode",preferences.launchPlayer);COLLAPSE_KEYS.forEach(function(key){safeSet(key,preferences.modeSwitcherExpanded?"false":"true");});}function dispatchStateChange(){try{window.dispatchEvent(new CustomEvent("trp-site-settings-change",{detail:cloneValue(loadState()),}),);}catch(error){}}function persistState(state){state.updatedAt=new Date().toISOString();cachedState=normalizeState(state);safeSet(STORAGE_KEY,JSON.stringify(cachedState));syncLegacyPreferences(cachedState);applyMotionPreference(cachedState);applyModeSwitcherVisibility(cachedState);dispatchStateChange();return cachedState;}function updateState(mutator){var draft=cloneValue(loadState());mutator(draft);return persistState(draft);}function setPreferences(partial){return updateState(function(draft){var preferences=draft.preferences||{};if(Object.prototype.hasOwnProperty.call(partial,"language")){preferences.language=normalizeLanguage(partial.language);}if(Object.prototype.hasOwnProperty.call(partial,"theme")){preferences.theme=normalizeTheme(partial.theme);preferences.colorScheme=preferences.theme;}if(Object.prototype.hasOwnProperty.call(partial,"colorScheme")){preferences.colorScheme=partial.colorScheme;}if(Object.prototype.hasOwnProperty.call(partial,"customColors")){preferences.customColors=partial.customColors;}if(Object.prototype.hasOwnProperty.call(partial,"interfaceStyle")){preferences.interfaceStyle=partial.interfaceStyle;}if(Object.prototype.hasOwnProperty.call(partial,"animations")){preferences.animations=normalizeAnimations(partial.animations);}if(Object.prototype.hasOwnProperty.call(partial,"launchPlayer")){preferences.launchPlayer=normalizeLaunchPlayer(partial.launchPlayer);}if(Object.prototype.hasOwnProperty.call(partial,"modeSwitcherVisible")){preferences.modeSwitcherVisible=normalizeModeSwitcherVisible(partial.modeSwitcherVisible,);}if(Object.prototype.hasOwnProperty.call(partial,"modeSwitcherExpanded")){preferences.modeSwitcherExpanded=normalizeModeSwitcherExpanded(partial.modeSwitcherExpanded,);}draft.preferences=preferences;});}function findEntryIndex(collection,path){var normalized=normalizeSitePath(path);return(collection||[]).findIndex(function(entry){return normalizeSitePath(entry.path)===normalized;});}function recordCurrentPageVisit(){return updateState(function(draft){var path=getCurrentSitePath();var title=getPageTitle();var entry={path:path,title:title,visitedAt:new Date().toISOString(),};var favoritesIndex=findEntryIndex(draft.favorites,path);if(-1!==favoritesIndex){draft.favorites[favoritesIndex].title=title;}draft.recentPages=uniqueEntries([entry].concat((draft.recentPages||[]).filter(function(item){return normalizeSitePath(item.path)!==path;}),),RECENT_LIMIT,);});}function addFavorite(entry){return updateState(function(draft){var normalized=normalizePageEntry(entry);if(!normalized)return;normalized.addedAt=new Date().toISOString();draft.favorites=uniqueEntries([normalized].concat(draft.favorites||[]),32);});}function removeFavorite(path){return updateState(function(draft){draft.favorites=(draft.favorites||[]).filter(function(entry){return normalizeSitePath(entry.path)!==normalizeSitePath(path);});});}function replaceFavorites(entries){return updateState(function(draft){draft.favorites=uniqueEntries(entries||[],32);});}function clearRecentPages(){return updateState(function(draft){draft.recentPages=[];});}function exportStateText(){return JSON.stringify(loadState(),null,2);}function importStateText(text){var parsed=JSON.parse(String(text||""));cachedState=normalizeState(parsed);return persistState(cachedState);}function syncPreferenceFromInteraction(targetId){if("lang-btn"===targetId){setPreferences({language:normalizeLanguage(safeGet("language"))});return;}if("theme-btn"===targetId){var theme=normalizeTheme(safeGet("theme"));if(theme!==loadState().preferences.theme)setPreferences({theme:theme});return;}if("switch-alt-btn"===targetId||"switch-youtube-btn"===targetId){setPreferences({launchPlayer:"switch-alt-btn"===targetId?"alt":"youtube",});return;}if("error-banner-toggle"===targetId){var banner=document.getElementById("error-banner");if(!banner)return;setPreferences({modeSwitcherExpanded:!banner.classList.contains("collapsed"),});}}function buildSettingsLink(themeButton){var copy=getSettingsLabel();var link=document.createElement("a");link.id=SETTINGS_LINK_ID;link.href=resolveSiteHref("settings/");link.className=(themeButton.className||"theme-btn")+" trp-settings-btn";link.setAttribute("aria-label",copy);link.setAttribute("title",copy);link.innerHTML="&#9881;";link.classList.toggle("is-active","settings/"===getCurrentSitePath());return link;}function ensureSettingsShortcut(){var existing=document.getElementById(SETTINGS_LINK_ID);var themeButton=document.getElementById("theme-btn");var label=getSettingsLabel();if(existing){existing.href=resolveSiteHref("settings/");existing.setAttribute("aria-label",label);existing.setAttribute("title",label);existing.classList.toggle("is-active","settings/"===getCurrentSitePath());return;}if(!themeButton||!themeButton.parentNode)return;var shortcut=buildSettingsLink(themeButton);var listItem=themeButton.closest("li");if(listItem&&listItem.parentNode&&"UL"===listItem.parentNode.tagName){var wrapper=document.createElement("li");wrapper.className="settings-selector";wrapper.appendChild(shortcut);listItem.insertAdjacentElement("afterend",wrapper);return;}themeButton.insertAdjacentElement("afterend",shortcut);}function wrapSharedMenuInit(){if(!window.TrpSharedMenu||window.TrpSharedMenu.__settingsWrapped)return;var originalInit=window.TrpSharedMenu.init;window.TrpSharedMenu.init=function(){var result=originalInit?originalInit.apply(this,arguments):void 0;ensureSettingsShortcut();applyMotionPreference(loadState());applyModeSwitcherVisibility(loadState());return result;};window.TrpSharedMenu.__settingsWrapped=!0;}function refreshSettingsFromStorage() {
  cachedState = null;
  var state = loadState();
  syncLegacyPreferences(state);
  applyMotionPreference(state);
  applyModeSwitcherVisibility(state);
  dispatchStateChange();
}
function attachInteractionListeners(){if(window.__trpSiteSettingsUiBound)return;window.__trpSiteSettingsUiBound=!0;window.addEventListener("storage",function(event){if(event.key===STORAGE_KEY||event.key===null)refreshSettingsFromStorage();});window.addEventListener("pageshow",function(event){if(event.persisted)refreshSettingsFromStorage();});window.addEventListener("trp-site-settings-change",function(){ensureSettingsShortcut();});document.addEventListener("click",function(event){var target=event.target.closest("#lang-btn,#theme-btn,#switch-alt-btn,#switch-youtube-btn,#error-banner-toggle",);if(!target)return;window.setTimeout(function(){syncPreferenceFromInteraction(target.id);},0);},!0,);}function initSettingsCore(){loadState();syncLegacyPreferences(cachedState);applyMotionPreference(cachedState);applyModeSwitcherVisibility(cachedState);wrapSharedMenuInit();ensureSettingsShortcut();recordCurrentPageVisit();attachInteractionListeners();}window.TrpSiteSettings={storageKey:STORAGE_KEY,getState:function(){return cloneValue(loadState());},getPreferences:function(){return cloneValue(loadState().preferences);},setPreferences:setPreferences,addFavorite:addFavorite,removeFavorite:removeFavorite,replaceFavorites:replaceFavorites,clearRecentPages:clearRecentPages,exportStateText:exportStateText,importStateText:importStateText,resolveSiteHref:resolveSiteHref,getCurrentSitePath:getCurrentSitePath,getSettingsUrl:function(){return resolveSiteHref("settings/");},init:initSettingsCore,};if("loading"===document.readyState){syncLegacyPreferences(loadState());document.addEventListener("DOMContentLoaded",initSettingsCore,{once:!0});}else{initSettingsCore();}})();;(function(){"use strict";var ID="trp-service-status-link",RU=String.fromCharCode(1057,1090,1072,1090,1091,1089,32,1089,1077,1088,1074,1080,1089,1086,1074);function lang(){var e="";try{e=localStorage.getItem("language")||""}catch(t){}return"en"===String(e||document.documentElement.getAttribute("lang")||"ru").toLowerCase().slice(0,2)?"en":"ru"}function sync(){var e=document.getElementById(ID);e&&(e.textContent="en"===lang()?"Service Status":RU,e.href="https://stats.uptimerobot.com/Gg038pSy2B",e.target="_blank",e.rel="noopener noreferrer")}function boot(){sync();if(window.TrpSharedMenu&&"function"==typeof window.TrpSharedMenu.init&&!window.TrpSharedMenu.__serviceStatusLabelWrapped){var e=window.TrpSharedMenu.init;window.TrpSharedMenu.init=function(){var t=e.apply(this,arguments);sync();return t};window.TrpSharedMenu.__serviceStatusLabelWrapped=!0}}"loading"===document.readyState?document.addEventListener("DOMContentLoaded",boot,{once:!0}):boot();window.addEventListener("storage",sync);window.addEventListener("trp-site-settings-change",sync);window.__trpServiceStatusLabelSync=sync;})();;
(window.TRP_CONSENT_CONFIG = Object.assign({}, window.TRP_CONSENT_CONFIG, {
  revision: "2025-03-16",
  storageKey: "trp-consent-state",
  uiLangKey: "trp-consent-ui-lang",
}));;
"undefined"==typeof window||window.__TRP_INTERACTION_GUARD__||(window.__TRP_INTERACTION_GUARD__=!0,document.addEventListener("contextmenu",(function(e){e.preventDefault()}),!0),document.addEventListener("keydown",(function(e){var t="F12"===e.key||"F12"===e.code||123===e.keyCode,n="ContextMenu"===e.key||"ContextMenu"===e.code||e.shiftKey&&"F10"===e.key,o=e.ctrlKey&&("s"===e.key||"S"===e.key||"KeyS"===e.code||83===e.keyCode);(t||n||o)&&(e.preventDefault(),e.stopPropagation())}),!0)),function(){if(!window.__TRP_CONSENT_MANAGER__){window.__TRP_CONSENT_MANAGER__=!0;var e={revision:"2026-03-16",storageKey:"trp-consent-state",uiLangKey:"trp-consent-ui-lang"},t="trp-consent-style",n="trp-consent-root",o={root:null,panel:null,cleanup:[],observer:null,queued:!1,softMode:!1,mobileCollapsed:!1},r={ru:{kicker:"Доступ к сайту",title:"Подтвердите принятие документов",description:"Перед использованием сайта нужно ознакомиться с юридическими документами и подтвердить согласие.",termsText:"Я ознакомился(-а) и принимаю",termsLink:"пользовательское соглашение",privacyText:"Я ознакомился(-а) и принимаю",privacyLink:"политику конфиденциальности",note:"Без принятия сайт остается заблокирован для переходов.",accept:"Принять и войти",reject:"Отклонить",langButton:"EN",compactTitle:"Юридические документы",collapseLabel:"Свернуть панель",expandLabel:"Развернуть панель"},en:{kicker:"Site Access",title:"Confirm acceptance of the documents",description:"Before using the site, review the legal documents and confirm your acceptance.",termsText:"I have read and accept the",termsLink:"terms of use",privacyText:"I have read and accept the",privacyLink:"privacy policy",note:"Until acceptance is confirmed, the site stays locked for navigation.",accept:"Accept and continue",reject:"Decline",langButton:"RU",compactTitle:"Legal documents",collapseLabel:"Collapse panel",expandLabel:"Expand panel"}};"loading"===document.readyState?document.addEventListener("DOMContentLoaded",C):C()}function a(){return Object.assign({},e,window.TRP_CONSENT_CONFIG||{})}function c(e){try{return window.localStorage.getItem(e)}catch(e){return null}}function i(e,t){try{window.localStorage.setItem(e,t)}catch(e){}}function s(){var e=c(a().uiLangKey);return"en"===e||"ru"===e?e:0===String(c("language")||c("lang")||document.documentElement.getAttribute("lang")||"ru").toLowerCase().indexOf("en")?"en":"ru"}function l(){try{var e=c(a().storageKey);if(!e)return!1;var t=JSON.parse(e);return!(!t||!t.accepted||t.revision!==a().revision)}catch(e){return!1}}function p(){return-1!==window.location.pathname.replace(/\\/g,"/").toLowerCase().indexOf("/official_documentation/")||!!document.querySelector(".docs-content-section")&&!!document.getElementById("privacy")&&!!document.getElementById("terms")}function d(e){var t,n=["documentation","events","forms","other","team"],o=window.location.pathname.replace(/\\/g,"/").split("/").filter(Boolean),r=-1;for(t=0;t<o.length;t+=1)if(-1!==n.indexOf(String(o[t]).toLowerCase())){r=t;break}if(-1===r)return"other/official_documentation/#"+e;var a=o.slice(r),c=a[a.length-1]||"",i=/\.[a-z0-9]+$/i.test(c),s=Math.max(0,a.length-(i?1:0)),l="";for(t=0;t<s;t+=1)l+="../";return l+"other/official_documentation/#"+e}function u(){Array.prototype.slice.call(document.querySelectorAll("a.doc-btn")).forEach((function(e){var t=String(e.getAttribute("href")||"").trim(),n=String(e.textContent||"").toLowerCase(),o=t;/#policy$/i.test(o)&&(o=o.replace(/#policy$/i,"#privacy")),o&&"#"!==o||(-1!==n.indexOf("конфид")||-1!==n.indexOf("privacy")?o=d("privacy"):-1===n.indexOf("соглаш")&&-1===n.indexOf("terms")||(o=d("terms"))),o&&o!==t&&e.setAttribute("href",o)}))}function b(){if(o.panel){var e=o.panel.querySelector("button, input, a[href]");if(e)try{e.focus({preventScroll:!0})}catch(t){e.focus()}}}function f(e,t,n,r){var a=!(!r||!r.capture);e.addEventListener(t,n,r),o.cleanup.push((function(){e.removeEventListener(t,n,a)}))}function g(e){var t=document.getElementById(n);return!!(t&&e&&t.contains(e))}function m(){if(y(),o.softMode=p(),document.body.classList.toggle("trp-consent-soft-lock",o.softMode),o.softMode)return f(document,"click",(function(e){!g(e.target)&&(e.preventDefault(),e.stopPropagation())}),!0),void f(document,"keydown",(function(e){g(e.target)||"Enter"!==e.key&&" "!==e.key&&"Spacebar"!==e.key||(e.preventDefault(),e.stopPropagation())}),!0);document.documentElement.classList.add("trp-consent-locked"),document.body.classList.add("trp-consent-locked"),f(document,"wheel",(function(e){!g(e.target)&&(e.preventDefault(),e.stopPropagation())}),{capture:!0,passive:!1}),f(document,"touchmove",(function(e){!g(e.target)&&(e.preventDefault(),e.stopPropagation())}),{capture:!0,passive:!1}),f(document,"keydown",(function(e){!g(e.target)&&{" ":!0,Spacebar:!0,PageUp:!0,PageDown:!0,End:!0,Home:!0,ArrowUp:!0,ArrowDown:!0,ArrowLeft:!0,ArrowRight:!0}[e.key]&&(e.preventDefault(),e.stopPropagation())}),!0),f(document,"focusin",(function(e){!g(e.target)&&b()}),!0)}function y(){for(document.documentElement.classList.remove("trp-consent-locked"),document.body.classList.remove("trp-consent-locked"),document.body.classList.remove("trp-consent-soft-lock"),o.softMode=!1;o.cleanup.length;)o.cleanup.pop()()}function v(){var e=document.getElementById(n);e&&e.parentNode&&e.parentNode.removeChild(e),o.root=null,o.panel=null,o.mobileCollapsed=!1,y()}function h(){return p()&&!!window.matchMedia&&window.matchMedia("(max-width: 768px)").matches}function x(e){var t,n=e?e.querySelector(".trp-consent-panel"):null,r=e?e.querySelector('[data-role="toggle-collapse"]'):null;n&&(h()||(o.mobileCollapsed=!1),n.classList.toggle("is-collapsed",!!o.mobileCollapsed),r&&(r.setAttribute("aria-expanded",o.mobileCollapsed?"false":"true"),r.setAttribute("aria-label",o.mobileCollapsed?r.getAttribute("data-expand-label")||"":r.getAttribute("data-collapse-label")||""),(t=r.querySelector(".trp-consent-collapse-text"))&&(t.textContent=o.mobileCollapsed?"+":"−")))}function k(e){var t=e.querySelector('[data-consent="terms"]'),n=e.querySelector('[data-consent="privacy"]'),o=e.querySelector('[data-role="accept"]');t&&n&&o&&(o.disabled=!(t.checked&&n.checked))}function w(e){if(!e.__trpConsentBound){e.__trpConsentBound=!0,Array.prototype.slice.call(e.querySelectorAll("[data-consent]")).forEach((function(t){t.addEventListener("change",(function(){k(e)}))}));var t=e.querySelector('[data-role="accept"]');t&&t.addEventListener("click",(function(){t.disabled||(i(a().storageKey,JSON.stringify({accepted:!0,revision:a().revision,timestamp:(new Date).toISOString()})),v())}));var n=e.querySelector('[data-role="reject"]');n&&n.addEventListener("click",(function(){!function(e){try{window.localStorage.removeItem(e)}catch(e){}}(a().storageKey),function(){try{if(document.referrer){var e=new URL(document.referrer,window.location.href);if(e.origin&&e.origin!==window.location.origin&&window.history.length>1)return void window.history.back()}}catch(e){}window.location.replace("about:blank")}()}));var r=e.querySelector('[data-role="toggle-lang"]');r&&r.addEventListener("click",(function(){var t,n="ru"===s()?"en":"ru",r=!!e.querySelector('[data-consent="terms"]:checked'),c=!!e.querySelector('[data-consent="privacy"]:checked');t=n,i(a().uiLangKey,"en"===t?"en":"ru"),L(!0,{terms:r,privacy:c,collapsed:o.mobileCollapsed})}));var c=e.querySelector('[data-role="toggle-collapse"]');c&&c.addEventListener("click",(function(){o.mobileCollapsed=!o.mobileCollapsed,x(e)}))}}function L(e,t){if(document.body)if(l())v();else{var a=r[s()]||r.ru,c=function(){u();var e=Array.prototype.slice.call(document.querySelectorAll("a.doc-btn")),t="",n="";return e.forEach((function(e){var o=String(e.getAttribute("href")||"").trim();!t&&/#privacy$/i.test(o)&&(t=o),!n&&/#terms$/i.test(o)&&(n=o)})),{privacy:t||d("privacy"),terms:n||d("terms")}}(),i=document.getElementById(n),p=h();if(i&&!e){if(o.root=i,o.panel=i.querySelector(".trp-consent-panel"),o.panel){if(!!i.querySelector('[data-role="toggle-collapse"]')===p)return w(i),k(i),m(),void x(i);i.parentNode&&i.parentNode.removeChild(i)}i.parentNode&&i.parentNode.removeChild(i)}i&&i.parentNode&&i.parentNode.removeChild(i),(i=document.createElement("div")).id=n,i.innerHTML=['<div class="trp-consent-backdrop" aria-hidden="true"></div>','<aside class="trp-consent-panel" role="dialog" aria-modal="true" aria-labelledby="trp-consent-title" tabindex="-1">','<div class="trp-consent-head">','<div class="trp-consent-head-copy">','<div class="trp-consent-kicker">'+a.kicker+"</div>",'<div class="trp-consent-mini-title">'+a.compactTitle+"</div>","</div>",'<div class="trp-consent-head-actions">','<button type="button" class="trp-consent-lang" data-role="toggle-lang">'+a.langButton+"</button>",p?'<button type="button" class="trp-consent-collapse" data-role="toggle-collapse" data-collapse-label="'+a.collapseLabel+'" data-expand-label="'+a.expandLabel+'" aria-label="'+a.collapseLabel+'" aria-expanded="true"><span class="trp-consent-collapse-text">−</span></button>':"","</div>","</div>",'<div class="trp-consent-body">','<h2 class="trp-consent-title" id="trp-consent-title">'+a.title+"</h2>",'<p class="trp-consent-description">'+a.description+"</p>",'<div class="trp-consent-checks">','<div class="trp-consent-check">','<input type="checkbox" id="trp-consent-terms" data-consent="terms">','<div class="trp-consent-copy">','<label for="trp-consent-terms">'+a.termsText+"</label>",'<a href="'+c.terms+'" target="_blank" rel="noopener noreferrer">'+a.termsLink+"</a>","</div>","</div>",'<div class="trp-consent-check">','<input type="checkbox" id="trp-consent-privacy" data-consent="privacy">','<div class="trp-consent-copy">','<label for="trp-consent-privacy">'+a.privacyText+"</label>",'<a href="'+c.privacy+'" target="_blank" rel="noopener noreferrer">'+a.privacyLink+"</a>","</div>","</div>","</div>",'<p class="trp-consent-note">'+a.note+"</p>",'<div class="trp-consent-actions">','<button type="button" class="trp-consent-accept" data-role="accept" disabled>'+a.accept+"</button>",'<button type="button" class="trp-consent-reject" data-role="reject">'+a.reject+"</button>","</div>","</div>","</aside>"].join(""),document.body.appendChild(i),o.root=i,o.panel=i.querySelector(".trp-consent-panel"),t?(t.terms&&(i.querySelector('[data-consent="terms"]').checked=!0),t.privacy&&(i.querySelector('[data-consent="privacy"]').checked=!0),p&&(o.mobileCollapsed=!!t.collapsed)):p||(o.mobileCollapsed=!1),w(i),k(i),m(),x(i),b()}}function S(){o.queued||(o.queued=!0,(window.requestAnimationFrame||window.setTimeout)((function(){o.queued=!1,l()?v():L(!1)}),16))}function C(){!function(){if(!document.getElementById(t)){var e=document.createElement("style");e.id=t,e.textContent=["html.trp-consent-locked,","body.trp-consent-locked {","  overflow: hidden !important;","  overscroll-behavior: none;","}","body.trp-consent-soft-lock .navbar,","body.trp-consent-soft-lock .menu-toggle,","body.trp-consent-soft-lock .nav-menu {","  pointer-events: none !important;","  user-select: none;","  opacity: 0.78;","  filter: saturate(0.85);","}","#"+n+" {","  position: fixed;","  inset: 0;","  z-index: 2147483647;","  pointer-events: none;","  font-family: inherit;","}","#"+n+" * {","  box-sizing: border-box;","}","#"+n+" .trp-consent-backdrop {","  position: absolute;","  inset: 0;","  background: rgba(6, 10, 16, 0.6);","  backdrop-filter: blur(4px);","  pointer-events: auto;","}","body.trp-consent-soft-lock #"+n+" .trp-consent-backdrop {","  background: transparent;","  backdrop-filter: none;","  pointer-events: none;","}","#"+n+" .trp-consent-panel {","  position: absolute;","  right: 24px;","  bottom: 24px;","  width: min(430px, calc(100vw - 32px));","  padding: 18px 18px 16px;","  border-radius: 20px;","  background: linear-gradient(180deg, rgba(246, 248, 250, 0.98), rgba(230, 235, 239, 0.96));","  color: var(--text-color, #1f252c);","  border: 1px solid rgba(255, 255, 255, 0.46);","  box-shadow: 0 28px 70px rgba(0, 0, 0, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.5);","  pointer-events: auto;","  transform-origin: top right;","  animation: trpConsentReveal 0.34s cubic-bezier(0.22, 1, 0.36, 1) both;","}","body.dark-mode #"+n+" .trp-consent-panel,","body.dark #"+n+" .trp-consent-panel {","  background: linear-gradient(180deg, rgba(19, 24, 30, 0.98), rgba(10, 14, 19, 0.96));","  color: #edf3f8;","  border-color: rgba(90, 159, 255, 0.2);","  box-shadow: 0 28px 70px rgba(0, 0, 0, 0.58), inset 0 1px 0 rgba(255, 255, 255, 0.06);","}","#"+n+" .trp-consent-panel::before {",'  content: "";',"  position: absolute;","  top: 0;","  left: 0;","  right: 0;","  height: 4px;","  border-radius: 20px 20px 0 0;","  background: linear-gradient(90deg, var(--accent-color, #4a90e2), #8ec5ff);","}","#"+n+" .trp-consent-head {","  display: flex;","  align-items: flex-start;","  justify-content: space-between;","  gap: 12px;","  margin-bottom: 10px;","}","#"+n+" .trp-consent-head-copy {","  min-width: 0;","}","#"+n+" .trp-consent-mini-title {","  display: none;","  margin-top: 4px;","  font-size: 13px;","  font-weight: 700;","  line-height: 1.3;","}","#"+n+" .trp-consent-head-actions {","  display: flex;","  align-items: center;","  gap: 8px;","}","#"+n+" .trp-consent-kicker {","  font-size: 11px;","  font-weight: 700;","  letter-spacing: 0.12em;","  text-transform: uppercase;","  color: var(--accent-color, #4a90e2);","}","#"+n+" .trp-consent-lang {","  min-width: 48px;","  height: 34px;","  border: 1px solid rgba(17, 24, 32, 0.12);","  border-radius: 999px;","  background: rgba(255, 255, 255, 0.72);","  color: inherit;","  font: inherit;","  font-size: 12px;","  font-weight: 800;","  letter-spacing: 0.08em;","  cursor: pointer;","  transition: transform 0.2s ease, background-color 0.2s ease;","}","body.dark-mode #"+n+" .trp-consent-lang,","body.dark #"+n+" .trp-consent-lang {","  background: rgba(255, 255, 255, 0.06);","  border-color: rgba(255, 255, 255, 0.12);","}","#"+n+" .trp-consent-lang:hover {","  transform: translateY(-1px);","}","#"+n+" .trp-consent-collapse {","  display: none;","  width: 34px;","  height: 34px;","  border: 1px solid rgba(17, 24, 32, 0.12);","  border-radius: 10px;","  background: rgba(255, 255, 255, 0.72);","  color: inherit;","  cursor: pointer;","  transition: transform 0.2s ease, background-color 0.2s ease;","}","body.dark-mode #"+n+" .trp-consent-collapse,","body.dark #"+n+" .trp-consent-collapse {","  background: rgba(255, 255, 255, 0.06);","  border-color: rgba(255, 255, 255, 0.12);","}","#"+n+" .trp-consent-collapse:hover {","  transform: translateY(-1px);","}","#"+n+" .trp-consent-collapse-text {","  display: inline-block;","  font-size: 18px;","  line-height: 1;","  font-weight: 700;","}","#"+n+" .trp-consent-body {","  display: block;","}","#"+n+" .trp-consent-title {","  margin: 0 0 10px;","  font-size: 24px;","  line-height: 1.14;","}","#"+n+" .trp-consent-description {","  margin: 0 0 16px;","  font-size: 14px;","  line-height: 1.55;","  opacity: 0.88;","}","#"+n+" .trp-consent-checks {","  display: grid;","  gap: 12px;","}","#"+n+" .trp-consent-check {","  display: grid;","  grid-template-columns: 18px 1fr;","  gap: 12px;","  align-items: start;","  padding: 12px 14px;","  border-radius: 14px;","  background: rgba(255, 255, 255, 0.58);","  border: 1px solid rgba(17, 24, 32, 0.08);","}","body.dark-mode #"+n+" .trp-consent-check,","body.dark #"+n+" .trp-consent-check {","  background: rgba(255, 255, 255, 0.04);","  border-color: rgba(255, 255, 255, 0.08);","}","#"+n+" .trp-consent-check input {","  width: 18px;","  height: 18px;","  margin: 2px 0 0;","  accent-color: var(--accent-color, #4a90e2);","}","#"+n+" .trp-consent-copy label {","  display: block;","  cursor: pointer;","  font-size: 14px;","  font-weight: 600;","  line-height: 1.45;","}","#"+n+" .trp-consent-copy a {","  display: inline-block;","  margin-top: 4px;","  color: var(--accent-color, #4a90e2);","  font-size: 14px;","  font-weight: 700;","  text-decoration: none;","}","#"+n+" .trp-consent-copy a:hover {","  text-decoration: underline;","}","#"+n+" .trp-consent-note {","  margin: 14px 0 0;","  font-size: 12px;","  line-height: 1.5;","  opacity: 0.8;","}","#"+n+" .trp-consent-actions {","  display: flex;","  gap: 10px;","  margin-top: 16px;","}","#"+n+" .trp-consent-actions button {","  flex: 1 1 0;","  min-height: 46px;","  border-radius: 12px;","  border: 1px solid transparent;","  font: inherit;","  font-weight: 700;","  cursor: pointer;","  transition: transform 0.2s ease, opacity 0.2s ease, background-color 0.2s ease, border-color 0.2s ease;","}","#"+n+" .trp-consent-actions button:hover {","  transform: translateY(-1px);","}","#"+n+" .trp-consent-accept {","  color: #ffffff;","  background: linear-gradient(135deg, var(--accent-color, #4a90e2), #2672d8);","  box-shadow: 0 14px 28px rgba(38, 114, 216, 0.28);","}","#"+n+" .trp-consent-accept:disabled {","  opacity: 0.48;","  cursor: not-allowed;","  transform: none;","  box-shadow: none;","}","#"+n+" .trp-consent-reject {","  color: inherit;","  background: transparent;","  border-color: rgba(17, 24, 32, 0.14);","}","body.dark-mode #"+n+" .trp-consent-reject,","body.dark #"+n+" .trp-consent-reject {","  border-color: rgba(255, 255, 255, 0.12);","}","@keyframes trpConsentReveal {","  from {","    opacity: 0;","    transform: translateY(-18px) scaleY(0.82);","  }","  to {","    opacity: 1;","    transform: translateY(0) scaleY(1);","  }","}","@media (max-width: 640px) {","  #"+n+" .trp-consent-panel {","    left: 16px;","    right: 16px;","    bottom: 16px;","    width: auto;","  }","  #"+n+" .trp-consent-title {","    font-size: 21px;","  }","  #"+n+" .trp-consent-actions {","    flex-direction: column;","  }","  body.trp-consent-soft-lock #"+n+" .trp-consent-collapse {","    display: inline-flex;","    align-items: center;","    justify-content: center;","  }","  body.trp-consent-soft-lock #"+n+" .trp-consent-panel {","    right: 12px;","    bottom: 12px;","    left: auto;","    width: min(330px, calc(100vw - 24px));","  }","  body.trp-consent-soft-lock #"+n+" .trp-consent-panel.is-collapsed {","    width: min(232px, calc(100vw - 24px));","    padding: 12px 14px;","    border-radius: 16px;","  }","  body.trp-consent-soft-lock #"+n+" .trp-consent-panel.is-collapsed::before {","    height: 3px;","    border-radius: 16px 16px 0 0;","  }","  body.trp-consent-soft-lock #"+n+" .trp-consent-panel.is-collapsed .trp-consent-head {","    margin-bottom: 0;","    align-items: center;","  }","  body.trp-consent-soft-lock #"+n+" .trp-consent-panel.is-collapsed .trp-consent-mini-title {","    display: block;","  }","  body.trp-consent-soft-lock #"+n+" .trp-consent-panel.is-collapsed .trp-consent-body {","    display: none;","  }","}"].join("\n"),document.head.appendChild(e)}}(),u(),l()?v():L(!1),window.addEventListener("resize",S),!o.observer&&document.body&&(o.observer=new MutationObserver((function(){S()})),o.observer.observe(document.body,{childList:!0,subtree:!0}))}}();