import"./modulepreload-polyfill-B5Qt9EMX.js";import{o as T,b as I,e as l,l as G,g as m,s as Y,r as N}from"./entity-card-BgMHCfZ4.js";import{l as A}from"./logo-Byqjgqpj.js";const p=(a,e,s)=>`
  <div class="lp-head">
    <h2 class="lp-title" id="${a}-title">${l(e)}</h2>
    <p class="lp-lead">${l(s)}</p>
  </div>`,$=(a,e,s,n,y,P)=>`
  <div class="lp-step" style="left:${y}px;top:${P}px" data-flow-part="step-${a}">
    <p class="lp-step-title"><span class="lp-num">${a}</span>${l(e)}</p>
    <p class="lp-step-text">${l(s)}</p>
    <code class="lp-chip">${l(n)}</code>
  </div>`,r=(a,e,s)=>s==="down"?`<path class="lp-arrow" d="M${a-4} ${e-5}L${a} ${e}L${a+4} ${e-5}"/>`:s==="up"?`<path class="lp-arrow" d="M${a-4} ${e+5}L${a} ${e}L${a+4} ${e+5}"/>`:`<path class="lp-arrow" d="M${a-5} ${e-4}L${a} ${e}L${a-5} ${e+4}"/>`,j=()=>`
<svg class="lp-edges" viewBox="0 0 1248 420" width="1248" height="420" aria-hidden="true" focusable="false">
  <g data-flow-edge="to-review"><path class="lp-line" d="M347 107H509V262"/>${r(509,263,"down")}</g>
  <g data-flow-edge="to-decision"><path class="lp-line" d="M607 309L684 308"/>${r(685,308,"right")}</g>
  <g data-flow-edge="looks-good"><path class="lp-line" d="M706 287V107H788"/>${r(789,107,"right")}</g>
  <g data-flow-edge="to-log"><path class="lp-line" d="M985 107H1028"/>${r(1029,107,"right")}</g>
  <g data-flow-edge="next-session"><path class="lp-line" d="M1127 62V25H250V60"/>${r(250,61,"down")}</g>
  <g data-flow-edge="send-back"><path class="lp-line lp-line-dashed" d="M706 330V392H250V154"/>${r(250,153,"up")}</g>
</svg>`,D=()=>`
<section class="lp-section" id="how-it-works" aria-labelledby="how-it-works-title" data-clip="M2">
  <div class="lp-wrap">
    ${p("how-it-works","The agent does the planning. You do the judging.","Two lanes, one loop. The agent works in files; you step in only to judge what changed.")}
    <div class="lp-scroll" tabindex="0" role="region" aria-label="The loop between your agent and you">
      <figure class="lp-lanes" aria-label="Your agent drafts the plan in plan.md. You review what changed. If it looks right, the agent builds the next task and writes progress to log.md, and the next session starts again. If not, you send it back with a note in review.md.">
        <div class="lp-lane-names" aria-hidden="true">
          <div class="lp-lane-name"><p class="lp-lane-who">${T("Your agent")}<strong>Your agent</strong></p><p class="lp-lane-sub">Claude Code, Codex, Cursor or any other</p></div>
          <div class="lp-lane-name"><p class="lp-lane-who">${I({name:"You",initials:"TZ"})}<strong>You</strong></p><p class="lp-lane-sub">In Syncrel, in your browser</p></div>
        </div>
        <div class="lp-stage" aria-hidden="true">
          ${j()}
          ${$("01","Drafts the plan","Goals, features, scores, specs","plan.md",152,62)}
          ${$("02","Reviews what changed","Changed cards are marked","changed since you looked",412,264)}
          <div class="lp-decision" style="left:685px;top:287px" data-flow-part="decision"><span class="lp-diamond"></span><p><strong><span class="lp-num lp-num-ink">03</span>Looks right?</strong><span>Your call</span></p></div>
          ${$("04","Builds the next task","Top unblocked task first","npx syncrel next",790,62)}
          ${$("05","Writes progress back","Status, decisions, what is next","log.md",1030,62)}
          <span class="lp-edge-label" style="left:634px;top:25px" data-flow-part="label-next">Next session starts here</span>
          <span class="lp-edge-label lp-edge-label-plain" style="left:752px;top:198px" data-flow-part="label-good">Looks good</span>
          <span class="lp-edge-label" style="left:529px;top:392px" data-flow-part="label-back">Send back with a note <code class="lp-chip">review.md</code></span>
        </div>
      </figure>
    </div>
    <p class="lp-foot">The agent plans and builds. You judge what changed, in one place.</p>
  </div>
</section>`,V=[{x:76,name:"Your agent",sub:"Claude Code, Codex…"},{x:348,name:".syncrel/ in your repo",sub:"plain files"},{x:625,name:"Syncrel",sub:"in your browser"},{x:862,name:"You",sub:"reviewing"},{x:1077,name:"GitHub Pages",sub:"serves the viewer",outside:!0}],u=[150,420,680,900,1138],R=[{n:1,text:"Sends the viewer once. Static files, no data.",from:4,to:2,y:134,dashed:!0},{n:2,text:"Writes plan.md",from:0,to:1,y:168},{n:3,text:"Change noticed by the folder watch",from:1,to:2,y:202},{n:4,text:"Marks what changed",from:2,to:3,y:236},{n:5,text:"Send back: “Link the survey”",from:3,to:2,y:270},{n:6,text:"Writes your note to review.md",from:2,to:1,y:304},{n:7,text:"Reads review.md before its next step",from:1,to:0,y:338},{n:8,text:"Updates plan.md and log.md",from:0,to:1,y:372},{n:9,text:"Shows the revision. You approve it.",from:1,to:2,y:406}],W=a=>{const e=u[a.from],s=u[a.to],y=s>e?`M${s-6} ${a.y-4}L${s} ${a.y}L${s-6} ${a.y+4}`:`M${s+6} ${a.y-4}L${s} ${a.y}L${s+6} ${a.y+4}`;return`<g data-seq-step="${a.n}"><path class="lp-line${a.dashed?" lp-line-dashed":""}" d="M${e} ${a.y}H${s}"/><path class="lp-arrow" d="${y}"/></g>`},B=a=>`<span class="lp-seq-label" style="left:${(u[a.from]+u[a.to])/2}px;top:${a.y-13}px" data-seq-label="${a.n}"><span class="lp-num">${a.n}</span>${l(a.text)}</span>`,_=()=>`
<section class="lp-section" id="free" aria-labelledby="free-title" data-clip="M6">
  <div class="lp-wrap">
    ${p("free","Free, and it stays free","There are no paid plans because there is nothing to charge for. Syncrel is static files on GitHub Pages, your plan lives in your repo, and the thinking is done by the agent you already use.")}
    <div class="lp-scroll" tabindex="0" role="region" aria-label="How one change travels">
      <figure class="lp-seq" aria-label="How one change travels. GitHub Pages sends the viewer once, with no data. On your computer, your agent writes plan.md, Syncrel notices the change and marks it, you send it back with a note, Syncrel writes the note to review.md, the agent reads it, updates plan.md and log.md, and Syncrel shows the revision for you to approve. Nothing is uploaded.">
        <div class="lp-seq-stage" aria-hidden="true">
          <div class="lp-seq-local"><p><strong>On your computer</strong><span>Nothing is uploaded. Your files never leave it.</span></p></div>
          <svg class="lp-edges" viewBox="0 0 1248 452" width="1248" height="452" focusable="false">
            ${u.map(a=>`<path class="lp-lifeline" d="M${a} 110V430"/>`).join("")}
            ${R.map(W).join("")}
          </svg>
          ${V.map(a=>`<div class="lp-actor${a.outside?" is-outside":""}" style="left:${a.x}px"><strong>${l(a.name)}</strong><span>${l(a.sub)}</span></div>`).join("")}
          ${R.map(B).join("")}
        </div>
      </figure>
    </div>
    <p class="lp-foot lp-foot-small"><strong>Open source, MIT licensed.</strong> <span>Read every line, fork it, keep it.</span></p>
  </div>
</section>`,U=()=>`
<section class="lp-section" id="compare" aria-labelledby="compare-title">
  <div class="lp-wrap">
    ${p("compare","A free alternative to Eraser, built for plans","Eraser is excellent at architecture diagrams grounded in live systems. Syncrel does a narrower job: the plan your agent writes and works from. If that is the job you need done, it should not cost a seat.")}
  </div>
</section>`,w="https://github.com/tanzir71/syncrel",F="redesign",b=`${w}/blob/${F}/docs/agents.md`,q=`${b}#the-format-in-short`,z=`${w}/blob/${F}/handoff/PROGRESS.md`,X="https://tanziro.com",C="app/",Z="app/?example=trailmark",J=()=>`
<header class="lp-nav">
  <div class="lp-wrap lp-nav-inner">
    <a class="lp-brand" href="./" aria-label="Syncrel home">${A(24)}<span>Syncrel</span></a>
    <nav class="lp-nav-links" aria-label="On this page">
      <a href="#how-it-works">How it works</a>
      <a href="#why-not-markdown">Why not markdown</a>
      <a href="#lenses">Lenses</a>
      <a href="#compare">Compare</a>
      <a href="${b}">Docs</a>
    </nav>
    <div class="lp-nav-end">
      <a class="lp-nav-link" href="${w}">GitHub</a>
      <a class="btn btn-primary btn-text" href="${C}"><span>Open a plan</span></a>
    </div>
  </div>
</header>`,K=a=>`<span class="lp-code-line" data-code-line>${a||" "}</span>`,d=a=>`<span class="c-muted">${l(a)}</span>`,H=a=>`<span class="c-key">${l(a)}</span>`,f=(a,e)=>`<span class="c-${a}">${l(e)}</span>`,Q=[d("---"),`${H("plan:")} Trailmark v2`,`${H("framework:")} rice`,d("---"),"## Map",d("```mermaid"),"flowchart TD",`  G1@{ shape: ${f("goal","circle")}, label: "Grow weekly hikers" }`,`  I1@{ shape: ${f("impact","tri")}, label: "Plan a trip in 5 min" }`,`  F1@{ shape: ${f("feature","rect")}, label: "Offline trail maps" }`,`  F2@{ shape: ${f("feature","rect")}, label: "Shareable trip plans" }`,`  G1 ${d("-->")} I1 ${d("-->")} F1 &amp; F2`,d("```"),"## Cards","| id | card               | reach | impact | effort |","| F1 | Offline trail maps |  9000 |      2 |      7 |","| F2 | Shareable trip ... |  4000 |      1 |      5 |"],aa=[{part:"goal",x:273,y:41,card:{id:"G1",type:"goal",title:"Grow weekly active hikers",status:"active",metric:"Target 12k a week"}},{part:"impact",x:273,y:161,card:{id:"I1",type:"impact",title:"Plan a trip in five minutes",status:"active",metric:"From 18 min today"}},{part:"feedback",x:26,y:158,card:{id:"R1",type:"feedback",title:"Lost signal halfway up, the map went blank.",source:"App store review"}},{part:"f1",x:121,y:297,card:{id:"F1",type:"feature",title:"Offline trail maps",status:"active",metric:"7 person-weeks",score:{value:2057,level:5}}},{part:"f2",x:425,y:297,card:{id:"F2",type:"feature",title:"Shareable trip plans",status:"planned",metric:"5 person-weeks",score:{value:720,level:3}}}],k=(a,e)=>`<path class="lp-arrow" d="M${a-4} ${e-5}L${a} ${e}L${a+4} ${e-5}"/>`,ea=()=>`
<svg class="lp-edges" viewBox="0 0 768 440" width="768" height="440" aria-hidden="true" focusable="false">
  <g data-hero-edge="goal"><path class="lp-line" d="M385 128V159"/>${k(385,159)}</g>
  <g data-hero-edge="features">
    <path class="lp-line" d="M385 249V275M232 275H536M232 275V295M536 275V295"/>${k(232,295)}${k(536,295)}
  </g>
  <g data-hero-edge="feedback"><path class="lp-line lp-line-signal" d="M136 268V289"/><circle class="lp-dot" cx="136" cy="292" r="3"/></g>
</svg>`,sa=()=>`
<div class="lp-hero-map" data-hero-map>
  <div class="lp-hero-stage">
    ${ea()}
    ${aa.map(({card:a,x:e,y:s,part:n})=>`<div class="lp-place" style="left:${e}px;top:${s}px" data-hero-card="${n}">${G(a)}</div>`).join("")}
    <span class="lp-new-tag" style="left:507px;top:266px" data-hero-part="new">${T("Your agent")}<span>New from your agent</span></span>
  </div>
  <p class="lp-sync-pill" data-hero-part="sync"><span class="lp-sync-dot" aria-hidden="true"></span><span data-sync-text>Watching .syncrel/ · updated 4s ago</span></p>
</div>`,la=()=>`
<section class="lp-hero" aria-labelledby="hero-title" data-clip="M1">
  <div class="lp-wrap">
    <div class="lp-hero-top">
      <h1 class="lp-hero-title" id="hero-title">Your agent plans. <br />You watch <br />and steer.</h1>
      <div class="lp-hero-side">
        <p class="lp-lead">Syncrel is a free viewer for the plans your coding agent keeps. The agent writes goals, scores, specs and progress as plain files in your repo. You open them as a live map, tables and a roadmap instead of a wall of markdown, then approve or redirect.</p>
        <div class="lp-actions">
          <a class="btn btn-primary btn-text lp-btn-lg" href="${C}"><span>Open your repo folder</span></a>
          <a class="btn btn-secondary btn-text lp-btn-lg" href="${Z}"><span>See an example plan</span></a>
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
        <pre class="lp-code" aria-hidden="true"><code>${Q.map(K).join("")}</code></pre>
      </div>
      ${sa()}
    </figure>
  </div>
</section>`,g=(a,e)=>`<div class="lp-panel-head"><span class="lp-panel-title">${l(a)}</span><span class="lp-panel-note">${l(e)}</span></div>`,O=(a,e="")=>`<pre class="lp-code ${e}"><code>${a.map(s=>`<span class="lp-code-line" data-code-line>${s||" "}</span>`).join("")}</code></pre>`,ta=["## Status","Last done: 4.2 offline tile cache (a91c2e)","Current phase: 5   Blocked: none","","## Priorities","| feature        | reach | impact | conf | eff | score |","|----------------|-------|--------|------|-----|-------|","| offline maps   | 9000  | 2      | 0.8  | 7   | 2057  |","| trip sharing   | 4000  | 1      | 0.9  | 5   | 720   |","| elevation tips | 2500  | 1      | 0.5  | 3   | 417   |","","## Tasks","- [x] 4.1 tile download queue","- [x] 4.2 offline tile cache","- [ ] 4.3 cache eviction   (needs 4.2)","- [ ] 5.1 share link format","- [ ] 5.2 share preview card   (blocked?)"],x=(a,e,s,n)=>`
  <li class="lp-score-row" data-md-part="row">
    ${m("feature")}<span class="lp-score-name">${l(a)}</span>
    ${Y(e)}
    <span class="lp-bar" aria-hidden="true"><span style="width:${n}%"></span></span>
    <span class="lp-score-value t-mono-12">${l(s)}</span>
  </li>`,na=()=>`
  <div class="lp-panel lp-panel-strong" data-md-part="view">
    ${g("The same files in Syncrel","nothing extra to write")}
    <div class="lp-md-view">
      <div class="lp-phase-head" data-md-part="phase"><span>Phase 4 · Offline maps</span><span class="lp-muted">2 of 3 done</span></div>
      <div class="lp-segments" aria-hidden="true" data-md-part="phase"><span class="is-done"></span><span class="is-done"></span><span></span></div>
      <ul class="lp-score-rows" aria-label="Features by score">
        ${x("Offline trail maps","active","2,057",100)}
        ${x("Shareable trip plans","planned","720",35)}
        ${x("Elevation tips","planned","417",20)}
      </ul>
      <ul class="lp-task-rows" aria-label="What is next">
        <li data-md-part="task">${m("deliverable")}<span>4.3 Cache eviction</span><span class="lp-state-good">waits on 4.2, now done</span></li>
        <li data-md-part="task">${m("deliverable")}<span>5.2 Share preview card</span><span class="lp-state-bad">blocked by 5.1</span></li>
      </ul>
    </div>
  </div>`,v=(a,e)=>`<div class="lp-benefit"><h3>${l(a)}</h3><p>${l(e)}</p></div>`,ia=()=>`
<section class="lp-section" id="why-not-markdown" aria-labelledby="why-not-markdown-title" data-clip="M3">
  <div class="lp-wrap">
    ${p("why-not-markdown","Why not just a markdown file?","Markdown is great for prose. Plans are not prose: they are tables to sort, links to follow, scores to compare and progress to see at a glance.")}
    <div class="lp-two">
      <div class="lp-panel" data-md-part="file">
        ${g("PLAN.md today","what the agent leaves you")}
        ${O(ta.map(l),"lp-code-roomy")}
      </div>
      ${na()}
    </div>
    <div class="lp-benefits">
      ${v("Tables that sort and score","Scores recompute from their inputs, and you can see why each one is what it is.")}
      ${v("Diagrams that draw themselves","Relations become a map, not a list of arrows in a code block.")}
      ${v("Progress at a glance","Phases, blockers and what is next, without reading the whole file.")}
      ${v("Still plain text","Every view is backed by files that diff cleanly in git and read fine on GitHub.")}
    </div>
  </div>
</section>`,oa=['<span class="c-muted">flowchart</span> TD','  G1@{ shape: <span class="c-goal">circle</span>, label: "Grow weekly hikers" }','  F1@{ shape: <span class="c-feature">rect</span>, label: "Offline trail maps" }','  T1@{ shape: <span class="c-deliverable">hex</span>, label: "Tile cache" }','  R1@{ shape: <span class="c-feedback">flag</span>, label: "Map went blank" }',"",'  G1 <span class="c-muted">--&gt;</span> F1','  F1 <span class="c-muted">==&gt;</span> T1','  R1 <span class="c-feedback">-.-&gt;</span> F1'],i=(a,e,s,n)=>`
  <li data-mermaid-part="legend"><code class="${e}">${l(a)}</code><span class="lp-legend-arrow" aria-hidden="true">→</span><span class="lp-legend-to">${n?m(n):""}${l(s)}</span></li>`,pa=[{part:"goal",x:12,y:16,card:{id:"G1",type:"goal",title:"Grow weekly hikers",status:"active",metric:"Target 12k a week"}},{part:"feature",x:12,y:128,card:{id:"F1",type:"feature",title:"Offline trail maps",status:"active",metric:"7 person-weeks",score:{value:2057,level:5}}},{part:"feedback",x:256,y:128,card:{id:"R1",type:"feedback",title:"Map went blank.",source:"App store review"}},{part:"deliverable",x:12,y:244,card:{id:"T1",type:"deliverable",title:"Tile cache",status:"done",metric:"Sprint 12"}}],ra=()=>`
<svg class="lp-edges" viewBox="0 0 498 340" width="498" height="340" aria-hidden="true" focusable="false">
  <g data-mermaid-edge="drives"><path class="lp-line" d="M124 105V125"/><path class="lp-arrow" d="M120 120L124 125L128 120"/></g>
  <g data-mermaid-edge="handoff"><path class="lp-line lp-line-handoff" d="M124 217V240"/><circle class="lp-dot lp-dot-ink" cx="124" cy="241" r="3"/></g>
  <g data-mermaid-edge="signal"><path class="lp-line lp-line-signal" d="M255 170H240"/><circle class="lp-dot" cx="238" cy="170" r="3"/></g>
</svg>`,da=()=>`
<section class="lp-section" id="mermaid" aria-labelledby="mermaid-title" data-clip="M4">
  <div class="lp-wrap">
    ${p("mermaid","Diagrams written as plain text, with Mermaid","Mermaid is a free, open-source way to describe a diagram in text. GitHub, Notion and most AI models already read and write it, so your agent needs nothing new to draw your plan, and the file still renders on GitHub without Syncrel.")}
    <div class="lp-mermaid">
      <div class="lp-panel lp-panel-sunken" data-mermaid-part="text">
        ${g("What the agent writes","example")}
        ${O(oa)}
      </div>
      <div class="lp-panel">
        ${g("How text becomes cards","")}
        <ul class="lp-legend">
          ${i("circle","c-goal","Goal","goal")}
          ${i("rect","c-feature","Feature","feature")}
          ${i("hex","c-deliverable","Deliverable","deliverable")}
          ${i("flag","c-feedback","Feedback","feedback")}
          ${i("-->","c-key","drives")}
          ${i("==>","c-key","hands off to")}
          ${i("-.->","c-key","signal from")}
        </ul>
      </div>
      <figure class="lp-panel lp-panel-map" aria-label="The same graph as cards: the goal drives the feature, the feature hands off to the tile cache, and the feedback signals the feature">
        ${g("What you see in Syncrel","same graph")}
        <div class="lp-mermaid-map">
          <div class="lp-mermaid-stage">
            ${ra()}
            ${pa.map(({card:a,x:e,y:s,part:n})=>`<div class="lp-place" style="left:${e}px;top:${s}px" data-mermaid-card="${n}">${G(a)}</div>`).join("")}
          </div>
        </div>
      </figure>
    </div>
    <p class="lp-foot lp-foot-small lp-muted">Inside specs, the agent can also write sequence, state and Gantt diagrams. Syncrel loads the Mermaid renderer only when a spec uses one.</p>
  </div>
</section>`,t=(a,e="")=>`<span class="${a}"${e?` style="${e}"`:""}></span>`,c=a=>`<span class="lp-mini-card lp-mini-${a}">${t("lp-mini-glyph")}${t("lp-mini-line")}</span>`,S=a=>`<span class="lp-thumb-segs">${[0,1,2,3].map(e=>t(e<a?"is-done":"")).join("")}</span>`,o=(a,e=!1)=>t(e?"lp-line-w lp-line-ink":"lp-line-w",`width:${a}px`),ca={map:`<div class="lp-thumb-map">${c("goal")}${t("lp-mini-v")}${c("impact")}${t("lp-mini-fork")}<div class="lp-thumb-row">${c("feature")}${c("feature")}</div></div>`,fields:`<div class="lp-thumb-fields">${[100,70,45,25].map(a=>`<span class="lp-thumb-field">${t("lp-mini-glyph lp-mini-feature")}${t("lp-mini-line")}<span class="lp-bar">${t("",`width:${a}%`)}</span></span>`).join("")}</div>`,roadmap:`<div class="lp-thumb-roadmap">${[2,1,1].map(a=>`<span class="lp-thumb-col">${t("lp-thumb-col-head")}${c("feature").repeat(a)}</span>`).join("")}</div>`,spec:`<div class="lp-thumb-spec">${o(150)}${o(186)}${o(170)}<span class="lp-thumb-diagram"><span class="lp-thumb-blocks">${t("")}${t("")}${t("")}</span>${t("lp-thumb-arrow","margin-left:32px")}${t("lp-thumb-arrow","margin-left:102px")}</span></div>`,progress:`<div class="lp-thumb-progress">${o(90,!0)}${S(4)}${o(90,!0)}${S(2)}${o(90,!0)}${S(0)}<span class="lp-thumb-stuck">${t("lp-stuck-dot")}${o(70)}</span></div>`},h=(a,e,s)=>`
  <li class="lp-lens">
    <div class="lp-thumb" aria-hidden="true">${ca[a]}</div>
    <h3>${l(e)}</h3>
    <p>${l(s)}</p>
  </li>`,ha=()=>`
<section class="lp-section" id="lenses" aria-labelledby="lenses-title">
  <div class="lp-wrap">
    ${p("lenses","Five ways to read the same plan","Every lens reads the same files. When the agent changes a score, the map, the roadmap and the progress view change with it.")}
    <ul class="lp-lenses">
      ${h("map","Map","Why each piece of work exists, from goal to what ships.")}
      ${h("fields","Fields","Scores with the math shown, sortable like a sheet.")}
      ${h("roadmap","Roadmap","Now, next and later, with blockers kept in order.")}
      ${h("spec","Spec","The decision in writing, with diagrams and reader polls.")}
      ${h("progress","Progress","What the agent did, what is next, and what is stuck.")}
    </ul>
  </div>
</section>`,M=(a,e,s,n)=>`
  <li class="lp-way">
    <h3><span class="lp-num">${a}</span>${l(e)}</h3>
    <p>${l(s)}</p>
    <code class="lp-code-box">${n}</code>
  </li>`,L=(a,e)=>`
  <li class="lp-change" data-review-part="row">
    ${m(a)}<span class="lp-change-text">${l(e)}</span>
    <span class="lp-change-actions"><span class="lp-change-good" data-review-part="good">Looks good</span><span class="lp-change-back">Send back</span></span>
  </li>`,ga=()=>`
<section class="lp-section" id="agents" aria-labelledby="agents-title" data-clip="M5">
  <div class="lp-wrap">
    ${p("agents","Works with the agent you already use","Claude Code, Codex, Cursor, Gemini CLI or anything else that can edit files. Syncrel adds no AI of its own and no bill: the thinking runs on the agent and subscription you already have.")}
    <ol class="lp-ways">
      ${M("01","Plain files","No setup. The plan is markdown with a Mermaid map and tables, so any agent that edits files can keep it.",".syncrel/plan.md&nbsp;&nbsp;specs/&nbsp;&nbsp;log.md")}
      ${M("02","A small CLI, if you want it","Helpers the agent can call: set up the folder, pick the next task, check the plan, mark work done.","npx syncrel init · next · check")}
      ${M("03","MCP, for tool-first agents","The same helpers exposed as MCP tools, for agents that work better with tools than with files.","npx syncrel mcp")}
    </ol>
    <div class="lp-charge">
      <div class="lp-charge-text">
        <h3>You stay in charge</h3>
        <p>Syncrel marks everything that changed since you last looked. Approve it, or send it back with a note. Notes land in .syncrel/review.md, which the agent reads before its next step.</p>
        <p class="lp-muted">Every change is also kept as a version, so you can compare any two moments and restore one.</p>
      </div>
      <figure class="lp-panel lp-changes" aria-label="Example: three changes since you looked, each with Looks good and Send back">
        <div class="lp-changes-head">${T("Your agent")}<span>Changed since you looked · <span data-review-count>3</span></span><span class="lp-changes-all">Approve all</span></div>
        <ul>
          ${L("feature","New feature: Shareable trip plans")}
          ${L("feature","Score: Elevation tips 417 → 280")}
          ${L("deliverable","Status: Offline tile cache → Done")}
        </ul>
      </figure>
    </div>
  </div>
</section>`,ma=()=>`
<section class="lp-cta" aria-labelledby="cta-title">
  <div class="lp-wrap lp-cta-inner">
    <div>
      <h2 class="lp-cta-title" id="cta-title">Give your agent a plan you can read.</h2>
      <p class="lp-cta-command"><code>npx syncrel init</code><span>adds .syncrel/ and a short note to AGENTS.md</span></p>
    </div>
    <div class="lp-cta-actions">
      <a class="btn lp-btn-lg lp-btn-light" href="${C}"><span>Open your repo folder</span></a>
      <a class="btn lp-btn-dark" href="${b}"><span>Read the docs</span></a>
    </div>
  </div>
</section>`,ua=a=>`
<footer class="lp-footer">
  <div class="lp-wrap lp-footer-inner">
    <p class="lp-footer-brand">${A(18)}<strong>Syncrel</strong><span>Free and open source</span></p>
    <nav class="lp-footer-links" aria-label="Elsewhere">
      <a href="${w}">GitHub</a>
      <a href="${b}">Docs</a>
      <a href="${q}">File format</a>
      <a href="${z}">Changelog</a>
      <span class="lp-muted">Built by <a class="lp-footer-author" href="${X}">tanziro.com</a></span>
    </nav>
  </div>
  ${a}
</footer>`,$a=(a=N())=>`${J()}<main id="main">${la()}${D()}${ia()}${da()}${ha()}${ga()}${U()}${_()}${ma()}</main>${ua(a)}`,E=document.getElementById("landing");E&&(E.innerHTML=$a());
//# sourceMappingURL=landing-Bemsmww8.js.map
