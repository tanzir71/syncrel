import{dayLabel as w,versionLabel as $,countsText as g,clockLabel as v}from"./history-DoQl5ukc.js";import{i as f}from"./viewer-C_J_0WlH.js";import{e as d,c as k,a as u,b as m,i as S}from"./entity-card-DS6ikA6R.js";import"./modulepreload-polyfill-B5Qt9EMX.js";import"./framework-manager-DA3YRgzu.js";import"./logo-Byqjgqpj.js";const b=s=>s.toLowerCase()==="you"?m({name:"You",initials:"Y",className:"history-avatar"}):/\b(code|codex|agent|claude|gpt|copilot|cursor|gemini|aider)\b/i.test(s)?`<span class="agent-avatar history-avatar" aria-hidden="true">${S("sparkle",{size:12})}</span>`:m({name:s,className:"history-avatar"}),L=(s,i,e,a)=>{const r=i.compare,l=r?(r.viewing??e)===s.id:s.id===e,n=r?.base===s.id,c=$(s.ts,a),h=g(s.counts),t=l?"Viewing":n?"Compared with":"",o=`${c}, ${s.author}: ${s.words}`;return`<li class="${k("history-row",l&&"is-viewing",n&&"is-base")}" data-version="${s.id}">
      ${b(s.author)}
      <div class="history-text">
        <div class="history-line">
          <time class="history-time" datetime="${new Date(s.ts).toISOString()}">${v(s.ts)}</time>
          <span class="history-author">${d(s.author)}</span>
          ${t?`<span class="history-mark">${t}</span>`:""}
          ${l?"":`<button${u({type:"button",class:"history-view","data-view-version":s.id,"aria-label":`View ${o}`})}>View</button>`}
        </div>
        ${l?`<p class="history-words">${d(s.words)}</p>`:`<button${u({type:"button",class:"history-words history-compare","data-compare-version":s.id,"aria-pressed":String(n),"aria-label":`Compare with ${o}`})}>${d(s.words)}</button>`}
        <p class="history-meta"><span class="history-kind">snapshot</span>${h?` <span class="history-counts">${d(h)}</span>`:""}</p>
      </div>
    </li>`},C=s=>{const i=s.hash.slice(0,7),e=s.url?`<a class="history-kind history-link" href="${d(s.url)}" target="_blank" rel="noopener noreferrer" aria-label="Commit ${i} on GitHub">commit ${i}</a>`:`<span class="history-kind">commit ${i}</span>`;return`<li class="history-row is-commit">
      ${b(s.author)}
      <div class="history-text">
        <div class="history-line">
          <time class="history-time" datetime="${new Date(s.ts).toISOString()}">${v(s.ts)}</time>
          <span class="history-author">${d(s.author)}</span>
        </div>
        <p class="history-words">${d(s.message)}</p>
        <p class="history-meta">${e}</p>
      </div>
    </li>`},E=(s,i)=>{const e=s.versions;if(!e)return'<p class="history-empty">Loading history…</p>';const a=[...e.snapshots.map(t=>({kind:"snapshot",ts:t.ts,snapshot:t})),...e.commits.map(t=>({kind:"commit",ts:t.ts,commit:t}))].sort((t,o)=>o.ts-t.ts);if(a.length===0)return'<p class="history-empty">Versions show up here as the plan changes. Syncrel saves one each time a file in .syncrel/ changes.</p>';const r=e.snapshots[0]?.id??null,l=[];let n="",c=[];const h=()=>{c.length&&l.push(`<h3 class="history-day">${d(n)}</h3><ul class="history-list" aria-label="${d(n)}">${c.join("")}</ul>`),c=[]};for(const t of a){const o=w(t.ts,i);o!==n&&(h(),n=o),c.push(t.kind==="snapshot"?L(t.snapshot,s,r,i):C(t.commit))}return h(),l.join("")},H=s=>{if(!(s instanceof HTMLElement))return null;for(const i of["data-compare-version","data-view-version","data-history-action"]){const e=s.getAttribute(i);if(e)return`[${i}="${CSS.escape(e)}"]`}return null},M=(s,i={})=>{const e=i.now??Date.now,a=document.createElement("section");a.className="history-panel",a.setAttribute("aria-labelledby","history-title"),a.innerHTML=`<header class="history-head">
      <h2 class="history-title" id="history-title">History</h2>
      <p class="history-sub">git commits and agent writes</p>
    </header>
    <ul class="history-legend" aria-label="Marks on the map">
      <li><span class="history-key is-added" aria-hidden="true"></span>added</li>
      <li><span class="history-key is-changed" aria-hidden="true"></span>changed</li>
      <li><span class="history-key is-removed" aria-hidden="true"></span>removed</li>
    </ul>
    <div class="history-body" data-history-body></div>
    <footer class="history-foot"><p class="history-status" role="status"></p><p class="history-note"></p></footer>`;const r=a.querySelector("[data-history-body]"),l=a.querySelector(".history-note"),n=a.querySelector(".history-status");let c=null,h=null;return a.addEventListener("click",t=>{const o=t.target,y=o.closest("[data-compare-version]")?.dataset.compareVersion;if(y){s.compareWith(Number(y));return}const p=o.closest("[data-view-version]")?.dataset.viewVersion;p&&s.view(Number(p))}),a.addEventListener("keydown",t=>{t.key==="Escape"&&!t.defaultPrevented&&(t.preventDefault(),s.close())}),{element:a,update(t){t.source!==h&&(h=t.source,n.textContent=""),c?.compare&&!t.compare&&t.versions?.snapshots[0]?.words.startsWith("Restored ")&&(n.textContent=`${t.versions.snapshots[0].words}. It is now the newest version.`),c=t;const o=E(t,e());if(r.dataset.html!==o){const y=document.activeElement,p=y&&r.contains(y)?H(y):null;r.dataset.html=o,r.innerHTML=o,p&&(r.querySelector(p)??r.querySelector("[data-compare-version]"))?.focus()}l.textContent=f(t)?t.source?.kind==="example"?"Restoring puts the old version back as a new change. Changes to an example stay in this tab.":"Restoring writes the old version back to .syncrel/ as a new change. Git keeps both, so nothing is lost.":"This plan is read-only here, so versions can be compared but not restored."}}};export{M as createHistoryPanel,E as historyListHtml};
//# sourceMappingURL=history-panel-DgTdB1d6.js.map
