import"./modulepreload-polyfill-B5Qt9EMX.js";import{o as F,b as U,e as l,l as W,g as x,s as z,r as K}from"./entity-card-B9j17iDr.js";import{l as _}from"./logo-Byqjgqpj.js";const X={},u=(e,a,s)=>`
  <div class="lp-head">
    <h2 class="lp-title" id="${e}-title">${l(a)}</h2>
    <p class="lp-lead">${l(s)}</p>
  </div>`,S=(e,a,s,t,n,o)=>`
  <div class="lp-step" style="left:${n}px;top:${o}px" data-flow-part="step-${e}">
    <p class="lp-step-title"><span class="lp-num">${e}</span>${l(a)}</p>
    <p class="lp-step-text">${l(s)}</p>
    <code class="lp-chip">${l(t)}</code>
  </div>`,$=(e,a,s)=>s==="down"?`<path class="lp-arrow" d="M${e-4} ${a-5}L${e} ${a}L${e+4} ${a-5}"/>`:s==="up"?`<path class="lp-arrow" d="M${e-4} ${a+5}L${e} ${a}L${e+4} ${a+5}"/>`:`<path class="lp-arrow" d="M${e-5} ${a-4}L${e} ${a}L${e-5} ${a+4}"/>`,Z=()=>`
<svg class="lp-edges" viewBox="0 0 1248 420" width="1248" height="420" aria-hidden="true" focusable="false">
  <g data-flow-edge="to-review"><path class="lp-line" d="M347 107H509V262"/>${$(509,263,"down")}</g>
  <g data-flow-edge="to-decision"><path class="lp-line" d="M607 309L684 308"/>${$(685,308,"right")}</g>
  <g data-flow-edge="looks-good"><path class="lp-line" d="M706 287V107H788"/>${$(789,107,"right")}</g>
  <g data-flow-edge="to-log"><path class="lp-line" d="M985 107H1028"/>${$(1029,107,"right")}</g>
  <g data-flow-edge="next-session"><path class="lp-line" d="M1127 62V25H250V60"/>${$(250,61,"down")}</g>
  <g data-flow-edge="send-back"><path class="lp-line lp-line-dashed" d="M706 330V392H250V154"/>${$(250,153,"up")}</g>
</svg>`,J=()=>`
<section class="lp-section" id="how-it-works" aria-labelledby="how-it-works-title" data-clip="M2">
  <div class="lp-wrap">
    ${u("how-it-works","The agent does the planning. You do the judging.","Two lanes, one loop. The agent works in files; you step in only to judge what changed.")}
    <div class="lp-scroll" tabindex="0" role="region" aria-label="The loop between your agent and you">
      <figure class="lp-lanes" aria-label="Your agent drafts the plan in plan.md. You review what changed. If it looks right, the agent builds the next task and writes progress to log.md, and the next session starts again. If not, you send it back with a note in review.md.">
        <div class="lp-lane-names" aria-hidden="true">
          <div class="lp-lane-name"><p class="lp-lane-who">${F("Your agent")}<strong>Your agent</strong></p><p class="lp-lane-sub">Claude Code, Codex, Cursor or any other</p></div>
          <div class="lp-lane-name"><p class="lp-lane-who">${U({name:"You",initials:"TZ"})}<strong>You</strong></p><p class="lp-lane-sub">In Syncrel, in your browser</p></div>
        </div>
        <div class="lp-stage" aria-hidden="true">
          ${Z()}
          ${S("01","Drafts the plan","Goals, features, scores, specs","plan.md",152,62)}
          ${S("02","Reviews what changed","Changed cards are marked","changed since you looked",412,264)}
          <div class="lp-decision" style="left:685px;top:287px" data-flow-part="decision"><span class="lp-diamond"></span><p><strong><span class="lp-num lp-num-ink">03</span>Looks right?</strong><span>Your call</span></p></div>
          ${S("04","Builds the next task","Top unblocked task first","npx syncrel next",790,62)}
          ${S("05","Writes progress back","Status, decisions, what is next","log.md",1030,62)}
          <span class="lp-edge-label" style="left:634px;top:25px" data-flow-part="label-next">Next session starts here</span>
          <span class="lp-edge-label lp-edge-label-plain" style="left:752px;top:198px" data-flow-part="label-good">Looks good</span>
          <span class="lp-edge-label" style="left:529px;top:392px" data-flow-part="label-back">Send back with a note <code class="lp-chip">review.md</code></span>
        </div>
      </figure>
    </div>
    <p class="lp-foot">The agent plans and builds. You judge what changed, in one place.</p>
  </div>
</section>`,Q=[{x:76,name:"Your agent",sub:"Claude Code, Codex…"},{x:348,name:".syncrel/ in your repo",sub:"plain files"},{x:625,name:"Syncrel",sub:"in your browser"},{x:862,name:"You",sub:"reviewing"},{x:1077,name:"GitHub Pages",sub:"serves the viewer",outside:!0}],M=[150,420,680,900,1138],D=[{n:1,text:"Sends the viewer once. Static files, no data.",from:4,to:2,y:134,dashed:!0},{n:2,text:"Writes plan.md",from:0,to:1,y:168},{n:3,text:"Change noticed by the folder watch",from:1,to:2,y:202},{n:4,text:"Marks what changed",from:2,to:3,y:236},{n:5,text:"Send back: “Link the survey”",from:3,to:2,y:270},{n:6,text:"Writes your note to review.md",from:2,to:1,y:304},{n:7,text:"Reads review.md before its next step",from:1,to:0,y:338},{n:8,text:"Updates plan.md and log.md",from:0,to:1,y:372},{n:9,text:"Shows the revision. You approve it.",from:1,to:2,y:406}],ee=e=>{const a=M[e.from],s=M[e.to],n=s>a?`M${s-6} ${e.y-4}L${s} ${e.y}L${s-6} ${e.y+4}`:`M${s+6} ${e.y-4}L${s} ${e.y}L${s+6} ${e.y+4}`;return`<g data-seq-step="${e.n}"><path class="lp-line${e.dashed?" lp-line-dashed":""}" d="M${a} ${e.y}H${s}"/><path class="lp-arrow" d="${n}"/></g>`},ae=e=>`<span class="lp-seq-label" style="left:${(M[e.from]+M[e.to])/2}px;top:${e.y-13}px" data-seq-label="${e.n}"><span class="lp-num">${e.n}</span>${l(e.text)}</span>`,se=()=>`
<section class="lp-section" id="free" aria-labelledby="free-title" data-clip="M6">
  <div class="lp-wrap">
    ${u("free","Free, and it stays free","There are no paid plans because there is nothing to charge for. Syncrel is static files on GitHub Pages, your plan lives in your repo, and the thinking is done by the agent you already use.")}
    <div class="lp-scroll" tabindex="0" role="region" aria-label="How one change travels">
      <figure class="lp-seq" aria-label="How one change travels. GitHub Pages sends the viewer once, with no data. On your computer, your agent writes plan.md, Syncrel notices the change and marks it, you send it back with a note, Syncrel writes the note to review.md, the agent reads it, updates plan.md and log.md, and Syncrel shows the revision for you to approve. Nothing is uploaded.">
        <div class="lp-seq-stage" aria-hidden="true">
          <div class="lp-seq-local"><p><strong>On your computer</strong><span>Nothing is uploaded. Your files never leave it.</span></p></div>
          <svg class="lp-edges" viewBox="0 0 1248 452" width="1248" height="452" focusable="false">
            ${M.map(e=>`<path class="lp-lifeline" d="M${e} 110V430"/>`).join("")}
            ${D.map(ee).join("")}
          </svg>
          ${Q.map(e=>`<div class="lp-actor${e.outside?" is-outside":""}" style="left:${e.x}px"><strong>${l(e.name)}</strong><span>${l(e.sub)}</span></div>`).join("")}
          ${D.map(ae).join("")}
        </div>
      </figure>
    </div>
    <p class="lp-foot lp-foot-small"><strong>Open source, MIT licensed.</strong> <span>Read every line, fork it, keep it.</span></p>
  </div>
</section>`,te=()=>`
<section class="lp-section" id="compare" aria-labelledby="compare-title">
  <div class="lp-wrap">
    ${u("compare","A free alternative to Eraser, built for plans","Eraser is excellent at architecture diagrams grounded in live systems. Syncrel does a narrower job: the plan your agent writes and works from. If that is the job you need done, it should not cost a seat.")}
  </div>
</section>`,R="https://github.com/tanzir71/syncrel",B="redesign",C=`${R}/blob/${B}/docs/agents.md`,le=`${C}#the-format-in-short`,ne=`${R}/blob/${B}/handoff/PROGRESS.md`,ie="https://tanziro.com",P="app/",oe="app/?example=trailmark",re=()=>`
<header class="lp-nav">
  <div class="lp-wrap lp-nav-inner">
    <a class="lp-brand" href="./" aria-label="Syncrel home">${_(24)}<span>Syncrel</span></a>
    <nav class="lp-nav-links" aria-label="On this page">
      <a href="#how-it-works">How it works</a>
      <a href="#why-not-markdown">Why not markdown</a>
      <a href="#lenses">Lenses</a>
      <a href="#compare">Compare</a>
      <a href="${C}">Docs</a>
    </nav>
    <div class="lp-nav-end">
      <a class="lp-nav-link" href="${R}">GitHub</a>
      <a class="btn btn-primary btn-text" href="${P}"><span>Open a plan</span></a>
    </div>
  </div>
</header>`,pe=e=>`<span class="lp-code-line" data-code-line>${e||" "}</span>`,v=e=>`<span class="c-muted">${l(e)}</span>`,V=e=>`<span class="c-key">${l(e)}</span>`,L=(e,a)=>`<span class="c-${e}">${l(a)}</span>`,ce=[v("---"),`${V("plan:")} Trailmark v2`,`${V("framework:")} rice`,v("---"),"## Map",v("```mermaid"),"flowchart TD",`  G1@{ shape: ${L("goal","circle")}, label: "Grow weekly hikers" }`,`  I1@{ shape: ${L("impact","tri")}, label: "Plan a trip in 5 min" }`,`  F1@{ shape: ${L("feature","rect")}, label: "Offline trail maps" }`,`  F2@{ shape: ${L("feature","rect")}, label: "Shareable trip plans" }`,`  G1 ${v("-->")} I1 ${v("-->")} F1 &amp; F2`,v("```"),"## Cards","| id | card               | reach | impact | effort |","| F1 | Offline trail maps |  9000 |      2 |      7 |","| F2 | Shareable trip ... |  4000 |      1 |      5 |"],de=[{part:"goal",x:273,y:41,card:{id:"G1",type:"goal",title:"Grow weekly active hikers",status:"active",metric:"Target 12k a week"}},{part:"impact",x:273,y:161,card:{id:"I1",type:"impact",title:"Plan a trip in five minutes",status:"active",metric:"From 18 min today"}},{part:"feedback",x:26,y:158,card:{id:"R1",type:"feedback",title:"Lost signal halfway up, the map went blank.",source:"App store review"}},{part:"f1",x:121,y:297,card:{id:"F1",type:"feature",title:"Offline trail maps",status:"active",metric:"7 person-weeks",score:{value:2057,level:5}}},{part:"f2",x:425,y:297,card:{id:"F2",type:"feature",title:"Shareable trip plans",status:"planned",metric:"5 person-weeks",score:{value:720,level:3}}}],E=(e,a)=>`<path class="lp-arrow" d="M${e-4} ${a-5}L${e} ${a}L${e+4} ${a-5}"/>`,he=()=>`
<svg class="lp-edges" viewBox="0 0 768 440" width="768" height="440" aria-hidden="true" focusable="false">
  <g data-hero-edge="goal"><path class="lp-line" d="M385 128V159"/>${E(385,159)}</g>
  <g data-hero-edge="features">
    <path class="lp-line" d="M385 249V275M232 275H536M232 275V295M536 275V295"/>${E(232,295)}${E(536,295)}
  </g>
  <g data-hero-edge="feedback"><path class="lp-line lp-line-signal" d="M136 268V289"/><circle class="lp-dot" cx="136" cy="292" r="3"/></g>
</svg>`,fe=()=>`
<div class="lp-hero-map" data-hero-map>
  <div class="lp-hero-stage">
    ${he()}
    ${de.map(({card:e,x:a,y:s,part:t})=>`<div class="lp-place" style="left:${a}px;top:${s}px" data-hero-card="${t}">${W(e)}</div>`).join("")}
    <span class="lp-new-tag" style="left:507px;top:266px" data-hero-part="new">${F("Your agent")}<span>New from your agent</span></span>
  </div>
  <p class="lp-sync-pill" data-hero-part="sync"><span class="lp-sync-dot" aria-hidden="true"></span><span data-sync-text>Watching .syncrel/ · updated 4s ago</span></p>
</div>`,ue=()=>`
<section class="lp-hero" aria-labelledby="hero-title" data-clip="M1">
  <div class="lp-wrap">
    <div class="lp-hero-top">
      <h1 class="lp-hero-title" id="hero-title">Your agent plans. <br />You watch <br />and steer.</h1>
      <div class="lp-hero-side">
        <p class="lp-lead">Syncrel is a free viewer for the plans your coding agent keeps. The agent writes goals, scores, specs and progress as plain files in your repo. You open them as a live map, tables and a roadmap instead of a wall of markdown, then approve or redirect.</p>
        <div class="lp-actions">
          <a class="btn btn-primary btn-text lp-btn-lg" href="${P}"><span>Open your repo folder</span></a>
          <a class="btn btn-secondary btn-text lp-btn-lg" href="${oe}"><span>See an example plan</span></a>
        </div>
        <ul class="lp-facts" aria-label="In short">
          <li>Free, no paid plans</li>
          <li>Runs on GitHub Pages</li>
          <li>Files stay in your repo</li>
          <li>Works with any coding agent</li>
        </ul>
      </div>
    </div>
    <figure class="lp-hero-demo" aria-label="Example: the plan.md file of the Trailmark plan beside the map Syncrel draws from it">
      <div class="lp-hero-code">
        <div class="lp-hero-code-head"><span class="t-mono-12">trailmark/.syncrel/plan.md</span><span class="lp-tag">Example</span></div>
        <pre class="lp-code" aria-hidden="true"><code>${ce.map(pe).join("")}</code></pre>
      </div>
      ${fe()}
    </figure>
  </div>
</section>`,me=(e,a)=>{if(e.length===0)return[];const t=[...e].sort((p,r)=>p.at-r.at).map(({at:p,...r})=>{const m={offset:Math.min(1,Math.max(0,p/a))};for(const[g,c]of Object.entries(r))c!==void 0&&(m[g]=c);return m}),n=p=>{const{offset:r,easing:m,...g}=p;return g};t[0].offset!==0&&t.unshift({...n(t[0]),offset:0});const o=t[t.length-1];return o.offset!==1&&t.push({...n(o),offset:1}),t},ge=(e,a)=>typeof a!="string"?[a]:a===":scope"?[e]:[...e.querySelectorAll(a)],$e=(e,a,s)=>{const t=[];for(const n of a){const o=me(n.frames,s);if(o.length!==0)for(const p of ge(e,n.target)){const r=p.animate(o,{duration:s,iterations:1/0,fill:"both"});r.pause(),r.currentTime=0,t.push(r)}}return{animations:t,restart(){for(const n of t)n.currentTime=0,n.play()},pause(){for(const n of t)n.pause()},cancel(){for(const n of t)n.cancel();t.length=0}}},ve=e=>{if(!e.isIntersecting)return!1;if(e.intersectionRatio>=.5)return!0;const a=e.rootBounds?.height??0;return a>0&&e.intersectionRect.height>=a*.5},we=()=>typeof window<"u"&&window.matchMedia?.("(prefers-reduced-motion: reduce)").matches===!0,be=(e,a)=>{if(typeof IntersectionObserver>"u"||typeof Element>"u"||!("animate"in Element.prototype))return()=>{};const s=[...e.querySelectorAll("[data-clip]")].filter(c=>a[c.dataset.clip??""]),t=new Map,n=new Set;let o;const p=()=>{o?.disconnect(),o=void 0;for(const c of t.values())c.cancel();t.clear(),n.clear()},r=()=>{if(!(we()||s.length===0)){o=new IntersectionObserver(c=>{for(const Y of c){const d=Y.target,N=ve(Y);if(N===n.has(d))continue;let w=t.get(d);if(N){if(n.add(d),!w){const j=a[d.dataset.clip??""];w=$e(d,j.tracks(d),j.duration),t.set(d,w)}w.restart()}else n.delete(d),w?.pause()}},{threshold:[0,.25,.5,.75,1]});for(const c of s)o.observe(c)}},m=typeof window<"u"?window.matchMedia?.("(prefers-reduced-motion: reduce)"):void 0,g=()=>{p(),r()};return m?.addEventListener?.("change",g),r(),()=>{m?.removeEventListener?.("change",g),p()}},k=(e,a)=>`<div class="lp-panel-head"><span class="lp-panel-title">${l(e)}</span><span class="lp-panel-note">${l(a)}</span></div>`,q=(e,a="")=>`<pre class="lp-code ${a}"><code>${e.map(s=>`<span class="lp-code-line" data-code-line>${s||" "}</span>`).join("")}</code></pre>`,ye=["## Status","Last done: 4.2 offline tile cache (a91c2e)","Current phase: 5   Blocked: none","","## Priorities","| feature        | reach | impact | conf | eff | score |","|----------------|-------|--------|------|-----|-------|","| offline maps   | 9000  | 2      | 0.8  | 7   | 2057  |","| trip sharing   | 4000  | 1      | 0.9  | 5   | 720   |","| elevation tips | 2500  | 1      | 0.5  | 3   | 417   |","","## Tasks","- [x] 4.1 tile download queue","- [x] 4.2 offline tile cache","- [ ] 4.3 cache eviction   (needs 4.2)","- [ ] 5.1 share link format","- [ ] 5.2 share preview card   (blocked?)"],H=(e,a,s,t)=>`
  <li class="lp-score-row" data-md-part="row">
    ${x("feature")}<span class="lp-score-name">${l(e)}</span>
    ${z(a)}
    <span class="lp-bar" aria-hidden="true"><span style="width:${t}%"></span></span>
    <span class="lp-score-value t-mono-12">${l(s)}</span>
  </li>`,ke=()=>`
  <div class="lp-panel lp-panel-strong" data-md-part="view">
    ${k("The same files in Syncrel","nothing extra to write")}
    <div class="lp-md-view">
      <div class="lp-phase-head" data-md-part="phase"><span>Phase 4 · Offline maps</span><span class="lp-muted">2 of 3 done</span></div>
      <div class="lp-segments" aria-hidden="true" data-md-part="phase"><span class="is-done"></span><span class="is-done"></span><span></span></div>
      <ul class="lp-score-rows" aria-label="Features by score">
        ${H("Offline trail maps","active","2,057",100)}
        ${H("Shareable trip plans","planned","720",35)}
        ${H("Elevation tips","planned","417",20)}
      </ul>
      <ul class="lp-task-rows" aria-label="What is next">
        <li data-md-part="task">${x("deliverable")}<span>4.3 Cache eviction</span><span class="lp-state-good">waits on 4.2, now done</span></li>
        <li data-md-part="task">${x("deliverable")}<span>5.2 Share preview card</span><span class="lp-state-bad">blocked by 5.1</span></li>
      </ul>
    </div>
  </div>`,T=(e,a)=>`<div class="lp-benefit"><h3>${l(e)}</h3><p>${l(a)}</p></div>`,xe=()=>`
<section class="lp-section" id="why-not-markdown" aria-labelledby="why-not-markdown-title" data-clip="M3">
  <div class="lp-wrap">
    ${u("why-not-markdown","Why not just a markdown file?","Markdown is great for prose. Plans are not prose: they are tables to sort, links to follow, scores to compare and progress to see at a glance.")}
    <div class="lp-two">
      <div class="lp-panel" data-md-part="file">
        ${k("PLAN.md today","what the agent leaves you")}
        ${q(ye.map(l),"lp-code-roomy")}
      </div>
      ${ke()}
    </div>
    <div class="lp-benefits">
      ${T("Tables that sort and score","Scores recompute from their inputs, and you can see why each one is what it is.")}
      ${T("Diagrams that draw themselves","Relations become a map, not a list of arrows in a code block.")}
      ${T("Progress at a glance","Phases, blockers and what is next, without reading the whole file.")}
      ${T("Still plain text","Every view is backed by files that diff cleanly in git and read fine on GitHub.")}
    </div>
  </div>
</section>`,Me=['<span class="c-muted">flowchart</span> TD','  G1@{ shape: <span class="c-goal">circle</span>, label: "Grow weekly hikers" }','  F1@{ shape: <span class="c-feature">rect</span>, label: "Offline trail maps" }','  T1@{ shape: <span class="c-deliverable">hex</span>, label: "Tile cache" }','  R1@{ shape: <span class="c-feedback">flag</span>, label: "Map went blank" }',"",'  G1 <span class="c-muted">--&gt;</span> F1','  F1 <span class="c-muted">==&gt;</span> T1','  R1 <span class="c-feedback">-.-&gt;</span> F1'],h=(e,a,s,t)=>`
  <li data-mermaid-part="legend"><code class="${a}">${l(e)}</code><span class="lp-legend-arrow" aria-hidden="true">→</span><span class="lp-legend-to">${t?x(t):""}${l(s)}</span></li>`,Se=[{part:"goal",x:12,y:16,card:{id:"G1",type:"goal",title:"Grow weekly hikers",status:"active",metric:"Target 12k a week"}},{part:"feature",x:12,y:128,card:{id:"F1",type:"feature",title:"Offline trail maps",status:"active",metric:"7 person-weeks",score:{value:2057,level:5}}},{part:"feedback",x:256,y:128,card:{id:"R1",type:"feedback",title:"Map went blank.",source:"App store review"}},{part:"deliverable",x:12,y:244,card:{id:"T1",type:"deliverable",title:"Tile cache",status:"done",metric:"Sprint 12"}}],Le=()=>`
<svg class="lp-edges" viewBox="0 0 498 340" width="498" height="340" aria-hidden="true" focusable="false">
  <g data-mermaid-edge="drives"><path class="lp-line" d="M124 105V125"/><path class="lp-arrow" d="M120 120L124 125L128 120"/></g>
  <g data-mermaid-edge="handoff"><path class="lp-line lp-line-handoff" d="M124 217V240"/><circle class="lp-dot lp-dot-ink" cx="124" cy="241" r="3"/></g>
  <g data-mermaid-edge="signal"><path class="lp-line lp-line-signal" d="M255 170H240"/><circle class="lp-dot" cx="238" cy="170" r="3"/></g>
</svg>`,Te=()=>`
<section class="lp-section" id="mermaid" aria-labelledby="mermaid-title" data-clip="M4">
  <div class="lp-wrap">
    ${u("mermaid","Diagrams written as plain text, with Mermaid","Mermaid is a free, open-source way to describe a diagram in text. GitHub, Notion and most AI models already read and write it, so your agent needs nothing new to draw your plan, and the file still renders on GitHub without Syncrel.")}
    <div class="lp-mermaid">
      <div class="lp-panel lp-panel-sunken" data-mermaid-part="text">
        ${k("What the agent writes","example")}
        ${q(Me)}
      </div>
      <div class="lp-panel">
        ${k("How text becomes cards","")}
        <ul class="lp-legend">
          ${h("circle","c-goal","Goal","goal")}
          ${h("rect","c-feature","Feature","feature")}
          ${h("hex","c-deliverable","Deliverable","deliverable")}
          ${h("flag","c-feedback","Feedback","feedback")}
          ${h("-->","c-key","drives")}
          ${h("==>","c-key","hands off to")}
          ${h("-.->","c-key","signal from")}
        </ul>
      </div>
      <figure class="lp-panel lp-panel-map" aria-label="The same graph as cards: the goal drives the feature, the feature hands off to the tile cache, and the feedback signals the feature">
        ${k("What you see in Syncrel","same graph")}
        <div class="lp-mermaid-map">
          <div class="lp-mermaid-stage">
            ${Le()}
            ${Se.map(({card:e,x:a,y:s,part:t})=>`<div class="lp-place" style="left:${a}px;top:${s}px" data-mermaid-card="${t}">${W(e)}</div>`).join("")}
          </div>
        </div>
      </figure>
    </div>
    <p class="lp-foot lp-foot-small lp-muted">Inside specs, the agent can also write sequence, state and Gantt diagrams. Syncrel loads the Mermaid renderer only when a spec uses one.</p>
  </div>
</section>`,i=(e,a="")=>`<span class="${e}"${a?` style="${a}"`:""}></span>`,b=e=>`<span class="lp-mini-card lp-mini-${e}">${i("lp-mini-glyph")}${i("lp-mini-line")}</span>`,G=e=>`<span class="lp-thumb-segs">${[0,1,2,3].map(a=>i(a<e?"is-done":"")).join("")}</span>`,f=(e,a=!1)=>i(a?"lp-line-w lp-line-ink":"lp-line-w",`width:${e}px`),Re={map:`<div class="lp-thumb-map">${b("goal")}${i("lp-mini-v")}${b("impact")}${i("lp-mini-fork")}<div class="lp-thumb-row">${b("feature")}${b("feature")}</div></div>`,fields:`<div class="lp-thumb-fields">${[100,70,45,25].map(e=>`<span class="lp-thumb-field">${i("lp-mini-glyph lp-mini-feature")}${i("lp-mini-line")}<span class="lp-bar">${i("",`width:${e}%`)}</span></span>`).join("")}</div>`,roadmap:`<div class="lp-thumb-roadmap">${[2,1,1].map(e=>`<span class="lp-thumb-col">${i("lp-thumb-col-head")}${b("feature").repeat(e)}</span>`).join("")}</div>`,spec:`<div class="lp-thumb-spec">${f(150)}${f(186)}${f(170)}<span class="lp-thumb-diagram"><span class="lp-thumb-blocks">${i("")}${i("")}${i("")}</span>${i("lp-thumb-arrow","margin-left:32px")}${i("lp-thumb-arrow","margin-left:102px")}</span></div>`,progress:`<div class="lp-thumb-progress">${f(90,!0)}${G(4)}${f(90,!0)}${G(2)}${f(90,!0)}${G(0)}<span class="lp-thumb-stuck">${i("lp-stuck-dot")}${f(70)}</span></div>`},y=(e,a,s)=>`
  <li class="lp-lens">
    <div class="lp-thumb" aria-hidden="true">${Re[e]}</div>
    <h3>${l(a)}</h3>
    <p>${l(s)}</p>
  </li>`,Ce=()=>`
<section class="lp-section" id="lenses" aria-labelledby="lenses-title">
  <div class="lp-wrap">
    ${u("lenses","Five ways to read the same plan","Every lens reads the same files. When the agent changes a score, the map, the roadmap and the progress view change with it.")}
    <ul class="lp-lenses">
      ${y("map","Map","Why each piece of work exists, from goal to what ships.")}
      ${y("fields","Fields","Scores with the math shown, sortable like a sheet.")}
      ${y("roadmap","Roadmap","Now, next and later, with blockers kept in order.")}
      ${y("spec","Spec","The decision in writing, with diagrams and reader polls.")}
      ${y("progress","Progress","What the agent did, what is next, and what is stuck.")}
    </ul>
  </div>
</section>`,A=(e,a,s,t)=>`
  <li class="lp-way">
    <h3><span class="lp-num">${e}</span>${l(a)}</h3>
    <p>${l(s)}</p>
    <code class="lp-code-box">${t}</code>
  </li>`,I=(e,a)=>`
  <li class="lp-change" data-review-part="row">
    ${x(e)}<span class="lp-change-text">${l(a)}</span>
    <span class="lp-change-actions"><span class="lp-change-good" data-review-part="good">Looks good</span><span class="lp-change-back">Send back</span></span>
  </li>`,Ee=()=>`
<section class="lp-section" id="agents" aria-labelledby="agents-title" data-clip="M5">
  <div class="lp-wrap">
    ${u("agents","Works with the agent you already use","Claude Code, Codex, Cursor, Gemini CLI or anything else that can edit files. Syncrel adds no AI of its own and no bill: the thinking runs on the agent and subscription you already have.")}
    <ol class="lp-ways">
      ${A("01","Plain files","No setup. The plan is markdown with a Mermaid map and tables, so any agent that edits files can keep it.",".syncrel/plan.md&nbsp;&nbsp;specs/&nbsp;&nbsp;log.md")}
      ${A("02","A small CLI, if you want it","Helpers the agent can call: set up the folder, pick the next task, check the plan, mark work done.","npx syncrel init · next · check")}
      ${A("03","MCP, for tool-first agents","The same helpers exposed as MCP tools, for agents that work better with tools than with files.","npx syncrel mcp")}
    </ol>
    <div class="lp-charge">
      <div class="lp-charge-text">
        <h3>You stay in charge</h3>
        <p>Syncrel marks everything that changed since you last looked. Approve it, or send it back with a note. Notes land in .syncrel/review.md, which the agent reads before its next step.</p>
        <p class="lp-muted">Every change is also kept as a version, so you can compare any two moments and restore one.</p>
      </div>
      <figure class="lp-panel lp-changes" aria-label="Example: three changes since you looked, each with Looks good and Send back">
        <div class="lp-changes-head">${F("Your agent")}<span>Changed since you looked · <span data-review-count>3</span></span><span class="lp-changes-all">Approve all</span></div>
        <ul>
          ${I("feature","New feature: Shareable trip plans")}
          ${I("feature","Score: Elevation tips 417 → 280")}
          ${I("deliverable","Status: Offline tile cache → Done")}
        </ul>
      </figure>
    </div>
  </div>
</section>`,He=()=>`
<section class="lp-cta" aria-labelledby="cta-title">
  <div class="lp-wrap lp-cta-inner">
    <div>
      <h2 class="lp-cta-title" id="cta-title">Give your agent a plan you can read.</h2>
      <p class="lp-cta-command"><code>npx syncrel init</code><span>adds .syncrel/ and a short note to AGENTS.md</span></p>
    </div>
    <div class="lp-cta-actions">
      <a class="btn lp-btn-lg lp-btn-light" href="${P}"><span>Open your repo folder</span></a>
      <a class="btn lp-btn-dark" href="${C}"><span>Read the docs</span></a>
    </div>
  </div>
</section>`,Ge=e=>`
<footer class="lp-footer">
  <div class="lp-wrap lp-footer-inner">
    <p class="lp-footer-brand">${_(18)}<strong>Syncrel</strong><span>Free and open source</span></p>
    <nav class="lp-footer-links" aria-label="Elsewhere">
      <a href="${R}">GitHub</a>
      <a href="${C}">Docs</a>
      <a href="${le}">File format</a>
      <a href="${ne}">Changelog</a>
      <span class="lp-muted">Built by <a class="lp-footer-author" href="${ie}">tanziro.com</a></span>
    </nav>
  </div>
  ${e}
</footer>`,Ae=(e=K())=>`${re()}<main id="main">${ue()}${J()}${xe()}${Te()}${Ce()}${Ee()}${te()}${se()}${He()}</main>${Ge(e)}`,O=document.getElementById("landing");O&&(O.innerHTML=Ae(),be(O,X));
//# sourceMappingURL=landing-DhCfXPGy.js.map
