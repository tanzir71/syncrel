import"./modulepreload-polyfill-B5Qt9EMX.js";import{o as Q,b as ma,e as p,l as ra,g as P,s as fa,r as ga}from"./entity-card-DdKdaxR3.js";import{l as ia}from"./logo-Byqjgqpj.js";const L="ease-out",aa="ease-in",y="ease-in-out",ua=(a,e)=>{if(a.length===0)return[];const t=[...a].sort((o,r)=>o.at-r.at).map(({at:o,...r})=>{const i={offset:Math.min(1,Math.max(0,o/e))};for(const[c,d]of Object.entries(r))d!==void 0&&(i[c]=d);return i}),n=o=>{const{offset:r,easing:i,...c}=o;return c};t[0].offset!==0&&t.unshift({...n(t[0]),offset:0});const l=t[t.length-1];return l.offset!==1&&t.push({...n(l),offset:1}),t},va=a=>{const e=new Map;for(const{at:s,easing:t,...n}of a)for(const[l,o]of Object.entries(n)){if(o===void 0)continue;const r=e.get(l)??[];r.push(t?{at:s,easing:t,[l]:o}:{at:s,[l]:o}),e.set(l,r)}return e},$a=(a,e)=>typeof e!="string"?[e]:e===":scope"?[a]:[...a.querySelectorAll(e)],wa=(a,e,s)=>{const t=[];for(const n of e){const l=$a(a,n.target);for(const o of va(n.frames).values()){const r=ua(o,s);for(const i of l){const c=i.animate(r,{duration:s,iterations:1/0,fill:"both"});c.pause(),c.currentTime=0,t.push(c)}}}return{animations:t,restart(){for(const n of t)n.currentTime=0,n.play()},pause(){for(const n of t)n.pause()},cancel(){for(const n of t)n.cancel();t.length=0}}},m=a=>Math.round(a*1e3),h=(a,e=8,s=.35)=>[{at:m(a),opacity:0,translate:e?`0 ${e}px`:void 0,easing:L},{at:m(a+s),opacity:1,translate:e?"0 0":void 0}],v=(a,e=.45)=>[{at:m(a),opacity:1,easing:aa},{at:m(a+e),opacity:0}],ba=(a,e,s)=>[{at:m(a)-1,...e},{at:m(a),...s}],M=(a,e,s)=>{const t=[{at:0,[a]:e}];let n=e;for(const[l,o]of s)t.push(...ba(l,{[a]:n},{[a]:o})),n=o;return t},na=(a,e,s,t)=>[{at:m(a),scale:1,easing:L},{at:m(a+s),scale:e,easing:L},{at:m(a+s+t),scale:1}],pa=a=>a.map(([e,s,t,n])=>({at:m(e),translate:`${s}px ${t}px`,easing:n})),ya={down:"inset(0 0 100% 0)",up:"inset(100% 0 0 0)",right:"inset(0 100% 0 0)",left:"inset(0 0 0 100%)"},ea=(a,e,s=.35)=>[{at:m(a),clipPath:ya[e],easing:y},{at:m(a+s),clipPath:"inset(0 0 0 0)"}],ka=a=>{if(!a.isIntersecting)return!1;if(a.intersectionRatio>=.5)return!0;const e=a.rootBounds?.height??0;return e>0&&a.intersectionRect.height>=e*.5},xa=()=>typeof window<"u"&&window.matchMedia?.("(prefers-reduced-motion: reduce)").matches===!0,Sa=(a,e)=>{if(typeof IntersectionObserver>"u"||typeof Element>"u"||!("animate"in Element.prototype))return()=>{};const s=[...a.querySelectorAll("[data-clip]")].filter(d=>e[d.dataset.clip??""]),t=new Map,n=new Set;let l;const o=()=>{l?.disconnect(),l=void 0;for(const d of t.values())d.cancel();t.clear(),n.clear()},r=()=>{if(!(xa()||s.length===0)){l=new IntersectionObserver(d=>{for(const u of d){const $=u.target,I=ka(u);if(I===n.has($))continue;let O=t.get($);if(I){if(n.add($),!O){const ta=e[$.dataset.clip??""];O=wa($,ta.tracks($),ta.duration),t.set($,O)}O.restart()}else n.delete($),O?.pause()}},{threshold:[0,.25,.5,.75,1]});for(const d of s)l.observe(d)}},i=typeof window<"u"?window.matchMedia?.("(prefers-reduced-motion: reduce)"):void 0,c=()=>{o(),r()};return i?.addEventListener?.("change",c),r(),()=>{i?.removeEventListener?.("change",c),o()}},N=(a,e=.5)=>v(a,e),w=(a,e)=>[...a.querySelectorAll(e)],Ma={duration:1e4,tracks:a=>{const e=N(9.2),s=(l,o)=>({target:`[data-hero-card="${l}"]`,frames:[...h(o),...e]}),t=(l,o,r)=>({target:`[data-hero-edge="${l}"]`,frames:[...ea(o,"down",r),...e]}),n=(l,o)=>({target:`[data-hero-part="${l}"]`,frames:o});return[...w(a,"[data-code-line]").map((l,o)=>({target:l,frames:[...h(.3+.13*o,0,.12),...e]})),s("goal",1.25),s("impact",1.4),s("f1",1.55),s("f2",1.7),s("feedback",3),t("goal",1.85,.3),t("f1",2.05,.35),t("f2",2.05,.35),t("feedback",3.35,.3),n("new",[...h(2.3,4),...v(5.7,.15)]),n("writing",M("opacity",1,[[2.9,0],[9.7,1]])),n("watching",M("opacity",0,[[2.9,1],[9.7,0]])),n("popover",[...h(4.55,4,.25),...v(5.95,.25)]),n("looks-good",na(5.45,.94,.1,.15)),n("approved",[...h(5.75,4,.25),...e]),n("ring",[...h(5.7,0,.2),...v(7.4,.6)]),n("cursor",[...h(3.7,0,.2),...v(6.5,.4),...na(5.42,.88,.1,.16),...pa([[0,200,130],[3.7,200,130,y],[4.45,87.25,36.2],[4.9,87.25,36.2,y],[5.35,0,0],[6,0,0,aa],[6.9,180,110]])])]}},j=13.4,b=a=>a/100*j,E=(...a)=>a.flatMap(([e,s,t,n])=>[...h(b(e),0,b(s)-b(e)),...v(b(t),b(n)-b(t))]),La=a=>M("opacity",a[0][0]===0?1:0,a.flatMap(([e,s])=>e===0?[[s*j,0]]:[[e*j,1],[s*j,0]])),Ta=[[0,0,0],[7.463,0,0],[10.874,162,0],[14.179,162,157,"hold"],[21.642,260,202],[24.627,337,201,"hold"],[29.104,358,222],[29.848,358,285],[35.228,-98,285],[38.06,-98,45,"hold"],[44.03,0,0],[46.304,162,0],[48.507,162,157,"hold"],[52.239,260,202],[54.478,337,201,"hold"],[58.209,358,180],[62.28,358,0],[64.179,442,0,"hold"],[70.896,638,0],[73.134,682,0,"hold"],[79.851,780,-45],[80.218,780,-81],[89.185,-98,-81],[89.552,-98,-45],[100,-98,-45]],Ea={duration:13400,tracks:()=>[{target:'[data-flow-part="token"]',frames:[...La([[0,.1424],[.2164,.2469],[.291,.3812],[.4403,.4857],[.5224,.5454],[.5821,.6424],[.709,.732],[.7985,.8962]]),...Ta.map(([a,e,s,t])=>({at:m(b(a)),translate:`${e}px ${s}px`,easing:t?"step-end":"linear"}))]},{target:'[data-flow-ring="01"]',frames:E([1.493,2.985,8.209,10.075],[38.06,39.552,44.776,46.642],[89.552,91.045,95.522,97.388])},{target:'[data-flow-ring="02"]',frames:E([14.179,15.672,22.388,24.254],[48.507,50,52.985,54.851])},{target:'[data-flow-ring="04"]',frames:E([64.179,65.672,71.642,73.507])},{target:'[data-flow-ring="05"]',frames:E([73.134,74.627,80.597,82.463])},{target:'[data-flow-part="decision-active"]',frames:E([24.627,26.119,29.851,31.716],[54.478,55.97,58.955,60.821])},{target:'[data-flow-part="review-chip"]',frames:[{at:m(b(32.09)),scale:1,easing:L},{at:m(b(33.209)),scale:1.08,easing:y},{at:m(b(35.075)),scale:1}]},{target:'[data-flow-caption="0"]',frames:[{at:0,opacity:0}]},...[[0,1.493,13.06,14.179],[14.179,15.672,23.507,24.627],[24.627,26.119,36.94,38.06],[38.06,39.552,53.358,54.478],[54.478,55.97,63.06,64.179],[64.179,65.672,72.015,73.134],[73.134,74.627,88.433,89.552],[89.552,91.045,97.388,98.507]].map((a,e)=>({target:`[data-flow-caption="${e+1}"]`,frames:E(a)}))]},U=(a,e,s="100%")=>[{at:m(a),clipPath:`inset(0 ${s} 0 0)`,easing:L},{at:m(a+e),clipPath:"inset(0 0 0 0)"}],Aa={duration:9200,tracks:a=>{const e=N(8.6,.4),s=(r,i,c)=>({target:`[data-md-hl="${r}"]`,frames:[...h(i,0,.3),...v(c,.3)]}),t=(r,i,c)=>({target:`[data-md-caption="${r}"]`,frames:[...h(i,0,.25),...v(c,.2)]}),n=w(a,'[data-md-part="row"]'),l=w(a,'[data-md-part="bar"]'),o=w(a,'[data-md-part="task"]');return[s("status",.3,2.3),s("priorities",2.6,5),s("tasks",5.3,7.6),{target:'[data-md-caption="0"]',frames:h(7.9,0,.3)},t(1,.3,2.4),t(2,2.6,5.1),t(3,5.3,7.7),{target:'[data-md-part="phase"]',frames:[...h(.8,6),...e]},{target:'[data-md-seg="1"]',frames:U(1,.4,"calc(100% - 1px)")},{target:'[data-md-seg="2"]',frames:U(1.35,.4,"calc(100% - 1px)")},...n.map((r,i)=>({target:r,frames:[...h(3+.25*i,6),...e]})),...l.map((r,i)=>({target:r,frames:U(3.25+.25*i,.5)})),...o.map((r,i)=>({target:r,frames:[...h(5.7+.3*i,6),...e]}))]}},Ha={duration:1e4,tracks:a=>{const e=N(9.4,.4),s=w(a,'[data-mermaid-part="text"] [data-code-line]'),t=w(a,".lp-key-hl"),n=[.3,.9,1.9,2.9,3.9,4.6,5,6,7],l=[.9,1.9,2.9,3.9,5,6,7],o=(i,c)=>({target:`[data-mermaid-card="${i}"]`,frames:[...h(c,6),...e]}),r=(i,c,d)=>({target:`[data-mermaid-edge="${i}"]`,frames:[...ea(c,d),...e]});return[...s.map((i,c)=>({target:i,frames:[...h(n[c]??0,0,.15),...e]})),...t.map((i,c)=>({target:i,frames:[...h((l[c]??0)+.1,0,.2),...v((l[c]??0)+.9,.3)]})),o("goal",1.2),o("feature",2.2),o("deliverable",3.2),o("feedback",4.2),r("drives",5.35,"down"),r("handoff",6.35,"down"),r("signal",7.35,"left")]}},Ia=9.4,f=a=>a/100*Ia,Oa={duration:9400,tracks:a=>{const e=N(8.8,.4),s=w(a,'[data-review-part="row"]'),t=w(a,'[data-review-part="actions"]'),n=w(a,'[data-review-part="resolved"]'),l=w(a,"[data-review-char]"),o=(d,u)=>({target:`[data-review-head="${d}"]`,frames:M("opacity",0,u.flatMap(([$,I])=>I>=100?[[f($),1]]:[[f($),1],[f(I),0]]))}),r=[2.75,5.55,6.6],i=[2.9,5.7,6.75],c=[[27.128,28.191,29.787],[39.894,40.957,42.553],[68.085,69.149,70.745]];return[...s.map((d,u)=>({target:d,frames:[...h(.4+.5*u,6,.3),...e]})),o("3",[[14.904,29.787]]),o("1",[[4.255,9.574],[59.585,71.277]]),o("2",[[9.585,14.894],[29.798,59.574]]),o("done",[[71.287,100]]),{target:'[data-review-part="all"]',frames:[...v(6.6,.2),...M("opacity",0,[[f(98.936),1]]).slice(1)]},...t.map((d,u)=>({target:d,frames:[...v(r[u]??0,.2),...M("opacity",0,[[f(97.872),1]]).slice(1)]})),...n.map((d,u)=>({target:d,frames:[...h(i[u]??0,0,.25),...v(8.8,.25)]})),{target:'[data-review-part="bubble"]',frames:[...h(3.95,-4,.25),...v(5.4,.25)]},...l.map((d,u)=>({target:d,frames:M("opacity",0,[[4.2+u*.02083,1]])})),{target:'[data-review-part="cursor"]',frames:[...h(1.9,0,.2),...v(7,.4),...c.flatMap(([d,u,$])=>[{at:m(f(d)),scale:1,easing:L},{at:m(f(u)),scale:.88,easing:L},{at:m(f($)),scale:1}]),...pa([[0,150,70],[f(20.213),150,70,y],[f(26.064),0,0],[f(34.043),0,0,y],[f(38.298),73.5,37],[f(43.617),73.5,37,y],[f(47.872),133.5,107],[f(61.702),133.5,107,y],[f(67.021),0,74],[f(72.34),0,74,aa],[f(78.723),160,120]])]}]}},Ca={duration:9800,tracks:a=>{const e=N(9.2,.4),s=w(a,"[data-seq-step]"),t=w(a,"[data-seq-label]");return[...s.map((n,l)=>({target:n,frames:[...ea(.3+.75*l,n.dataset.seqTowards==="left"?"left":"right"),...e]})),...t.map((n,l)=>({target:n,frames:[...h(.3+.75*l+.15,0,.25),...e]}))]}},Ra={M1:Ma,M2:Ea,M3:Aa,M4:Ha,M5:Oa,M6:Ca},k=(a,e,s)=>{const[t,n,l,o]=a;return`<div class="lp-reveal" style="left:${t}px;top:${n}px;width:${l}px;height:${o}px" ${e}><svg class="lp-edges" viewBox="${t} ${n} ${l} ${o}" width="${l}" height="${o}" aria-hidden="true" focusable="false">${s}</svg></div>`},D=(a,e,s)=>`<path class="lp-arrow" d="M${a-4} ${e-5}L${a} ${e}L${a+4} ${e-5}"/>`,ca=(a,e,s)=>`<span class="lp-cursor lp-only-moving" style="left:${a}px;top:${e}px" ${s} aria-hidden="true"><svg width="18" height="22" viewBox="0 0 18 22" focusable="false"><path transform="translate(1.5 1.5)" d="M0 0V15.5L4.1 11.7L6.9 18.7L9.8 17.5L7.1 10.7H12.7Z"/></svg></span>`,q=(a,e)=>`<span class="lp-stack ${a}">${e.map(({html:s,attrs:t="",className:n=""},l)=>l===0?`<span class="${n}" ${t}>${s}</span>`:`<span class="lp-only-moving ${n}" aria-hidden="true" ${t}>${s}</span>`).join("")}</span>`,T=(a,e,s)=>`
  <div class="lp-head">
    <h2 class="lp-title" id="${a}-title">${p(e)}</h2>
    <p class="lp-lead">${p(s)}</p>
  </div>`,_=(a,e,s,t,n,l)=>`
  <div class="lp-step" style="left:${n}px;top:${l}px" data-flow-part="step-${a}">
    <p class="lp-step-title"><span class="lp-num">${a}</span>${p(e)}</p>
    <p class="lp-step-text">${p(s)}</p>
    <code class="lp-chip">${p(t)}</code>
  </div>`,A=(a,e,s)=>s==="down"?`<path class="lp-arrow" d="M${a-4} ${e-5}L${a} ${e}L${a+4} ${e-5}"/>`:s==="up"?`<path class="lp-arrow" d="M${a-4} ${e+5}L${a} ${e}L${a+4} ${e+5}"/>`:`<path class="lp-arrow" d="M${a-5} ${e-4}L${a} ${e}L${a-5} ${e+4}"/>`,Pa=()=>`
<svg class="lp-edges" viewBox="0 0 1248 420" width="1248" height="420" aria-hidden="true" focusable="false">
  <g data-flow-edge="to-review"><path class="lp-line" d="M347 107H509V262"/>${A(509,263,"down")}</g>
  <g data-flow-edge="to-decision"><path class="lp-line" d="M607 309L684 308"/>${A(685,308,"right")}</g>
  <g data-flow-edge="looks-good"><path class="lp-line" d="M706 287V107H788"/>${A(789,107,"right")}</g>
  <g data-flow-edge="to-log"><path class="lp-line" d="M985 107H1028"/>${A(1029,107,"right")}</g>
  <g data-flow-edge="next-session"><path class="lp-line" d="M1127 62V25H250V60"/>${A(250,61,"down")}</g>
  <g data-flow-edge="send-back"><path class="lp-line lp-line-dashed" d="M706 330V392H250V154"/>${A(250,153,"up")}</g>
</svg>`,Ga=[["01",149,59],["02",409,261],["04",787,59],["05",1027,59]],Na=["Your agent drafts the plan as plain files in your repo.","You open Syncrel and see only what changed since you last looked.","Not right yet? Send it back with a note. It lands in review.md.","The agent reads your note and revises. You check again.","Looks good. Approving is one click.","The agent builds the next unblocked task from its spec.","Progress, decisions and what is next are written back to log.md.","The next session starts where this one stopped."],_a=()=>`
<section class="lp-section" id="how-it-works" aria-labelledby="how-it-works-title" data-clip="M2">
  <div class="lp-wrap">
    ${T("how-it-works","The agent does the planning. You do the judging.","Two lanes, one loop. The agent works in files; you step in only to judge what changed.")}
    <div class="lp-scroll" tabindex="0" role="region" aria-label="The loop between your agent and you">
      <figure class="lp-lanes" aria-label="Your agent drafts the plan in plan.md. You review what changed. If it looks right, the agent builds the next task and writes progress to log.md, and the next session starts again. If not, you send it back with a note in review.md.">
        <div class="lp-lane-names" aria-hidden="true">
          <div class="lp-lane-name"><p class="lp-lane-who">${Q("Your agent")}<strong>Your agent</strong></p><p class="lp-lane-sub">Claude Code, Codex, Cursor or any other</p></div>
          <div class="lp-lane-name"><p class="lp-lane-who">${ma({name:"You",initials:"TZ"})}<strong>You</strong></p><p class="lp-lane-sub">In Syncrel, in your browser</p></div>
        </div>
        <div class="lp-stage" aria-hidden="true">
          ${Pa()}
          ${_("01","Drafts the plan","Goals, features, scores, specs","plan.md",152,62)}
          ${_("02","Reviews what changed","Changed cards are marked","changed since you looked",412,264)}
          <div class="lp-decision" style="left:685px;top:287px" data-flow-part="decision"><span class="lp-diamond"></span><span class="lp-diamond lp-diamond-active lp-only-moving" data-flow-part="decision-active"></span><p><strong><span class="lp-num lp-num-ink">03</span>Looks right?</strong><span>Your call</span></p></div>
          ${_("04","Builds the next task","Top unblocked task first","npx syncrel next",790,62)}
          ${_("05","Writes progress back","Status, decisions, what is next","log.md",1030,62)}
          <span class="lp-edge-label" style="left:634px;top:25px" data-flow-part="label-next">Next session starts here</span>
          <span class="lp-edge-label lp-edge-label-plain" style="left:752px;top:198px" data-flow-part="label-good">Looks good</span>
          <span class="lp-edge-label" style="left:529px;top:392px" data-flow-part="label-back">Send back with a note <code class="lp-chip" data-flow-part="review-chip">review.md</code></span>
          ${Ga.map(([a,e,s])=>`<span class="lp-ring lp-only-moving" style="left:${e}px;top:${s}px;width:202px;height:96px" data-flow-ring="${a}"></span>`).join("")}
          <span class="lp-token lp-only-moving" style="left:343px;top:102px" data-flow-part="token"></span>
        </div>
      </figure>
    </div>
    <p class="lp-foot">${q("lp-captions",["The agent plans and builds. You judge what changed, in one place.",...Na].map((a,e)=>({html:p(a),attrs:`data-flow-caption="${e}"`})))}</p>
  </div>
</section>`,Fa=[{x:76,name:"Your agent",sub:"Claude Code, Codex…"},{x:348,name:".syncrel/ in your repo",sub:"plain files"},{x:625,name:"Syncrel",sub:"in your browser"},{x:862,name:"You",sub:"reviewing"},{x:1077,name:"GitHub Pages",sub:"serves the viewer",outside:!0}],G=[150,420,680,900,1138],la=[{n:1,text:"Sends the viewer once. Static files, no data.",from:4,to:2,y:134,dashed:!0},{n:2,text:"Writes plan.md",from:0,to:1,y:168},{n:3,text:"Change noticed by the folder watch",from:1,to:2,y:202},{n:4,text:"Marks what changed",from:2,to:3,y:236},{n:5,text:"Send back: “Link the survey”",from:3,to:2,y:270},{n:6,text:"Writes your note to review.md",from:2,to:1,y:304},{n:7,text:"Reads review.md before its next step",from:1,to:0,y:338},{n:8,text:"Updates plan.md and log.md",from:0,to:1,y:372},{n:9,text:"Shows the revision. You approve it.",from:1,to:2,y:406}],Ya=a=>{const e=G[a.from],s=G[a.to],t=s>e,n=t?`M${s-6} ${a.y-4}L${s} ${a.y}L${s-6} ${a.y+4}`:`M${s+6} ${a.y-4}L${s} ${a.y}L${s+6} ${a.y+4}`;return k([Math.min(e,s)-8,a.y-8,Math.abs(s-e)+16,16],`data-seq-step="${a.n}" data-seq-towards="${t?"right":"left"}"`,`<path class="lp-line${a.dashed?" lp-line-dashed":""}" d="M${e} ${a.y}H${s}"/><path class="lp-arrow" d="${n}"/>`)},ja=a=>`<span class="lp-seq-label" style="left:${(G[a.from]+G[a.to])/2}px;top:${a.y-13}px" data-seq-label="${a.n}"><span class="lp-num">${a.n}</span>${p(a.text)}</span>`,Da=()=>`
<section class="lp-section" id="free" aria-labelledby="free-title" data-clip="M6">
  <div class="lp-wrap">
    ${T("free","Free, and it stays free","There are no paid plans because there is nothing to charge for. Syncrel is static files on GitHub Pages, your plan lives in your repo, and the thinking is done by the agent you already use.")}
    <div class="lp-scroll" tabindex="0" role="region" aria-label="How one change travels">
      <figure class="lp-seq" aria-label="How one change travels. GitHub Pages sends the viewer once, with no data. On your computer, your agent writes plan.md, Syncrel notices the change and marks it, you send it back with a note, Syncrel writes the note to review.md, the agent reads it, updates plan.md and log.md, and Syncrel shows the revision for you to approve. Nothing is uploaded.">
        <div class="lp-seq-stage" aria-hidden="true">
          <div class="lp-seq-local"><p><strong>On your computer</strong><span>Nothing is uploaded. Your files never leave it.</span></p></div>
          <svg class="lp-edges" viewBox="0 0 1248 452" width="1248" height="452" focusable="false">
            ${G.map(a=>`<path class="lp-lifeline" d="M${a} 110V430"/>`).join("")}
          </svg>
          ${la.map(Ya).join("")}
          ${Fa.map(a=>`<div class="lp-actor${a.outside?" is-outside":""}" style="left:${a.x}px"><strong>${p(a.name)}</strong><span>${p(a.sub)}</span></div>`).join("")}
          ${la.map(ja).join("")}
        </div>
      </figure>
    </div>
    <p class="lp-foot lp-foot-small"><strong>Open source, MIT licensed.</strong> <span>Read every line, fork it, keep it.</span></p>
  </div>
</section>`,Va=()=>`
<section class="lp-section" id="compare" aria-labelledby="compare-title">
  <div class="lp-wrap">
    ${T("compare","A free alternative to Eraser, built for plans","Eraser is excellent at architecture diagrams grounded in live systems. Syncrel does a narrower job: the plan your agent writes and works from. If that is the job you need done, it should not cost a seat.")}
  </div>
</section>`,B="https://github.com/tanzir71/syncrel",da="redesign",W=`${B}/blob/${da}/docs/agents.md`,qa=`${W}#the-format-in-short`,Ba=`${B}/blob/${da}/handoff/PROGRESS.md`,Wa="https://tanziro.com",sa="app/",Ua="app/?example=trailmark",za=()=>`
<header class="lp-nav">
  <div class="lp-wrap lp-nav-inner">
    <a class="lp-brand" href="./" aria-label="Syncrel home">${ia(24)}<span>Syncrel</span></a>
    <nav class="lp-nav-links" aria-label="On this page">
      <a href="#how-it-works">How it works</a>
      <a href="#why-not-markdown">Why not markdown</a>
      <a href="#lenses">Lenses</a>
      <a href="#compare">Compare</a>
      <a href="${W}">Docs</a>
    </nav>
    <div class="lp-nav-end">
      <a class="lp-nav-link" href="${B}">GitHub</a>
      <a class="btn btn-primary btn-text" href="${sa}"><span>Open a plan</span></a>
    </div>
  </div>
</header>`,Ka=a=>`<span class="lp-code-line" data-code-line>${a||" "}</span>`,H=a=>`<span class="c-muted">${p(a)}</span>`,oa=a=>`<span class="c-key">${p(a)}</span>`,F=(a,e)=>`<span class="c-${a}">${p(e)}</span>`,Za=[H("---"),`${oa("plan:")} Trailmark v2`,`${oa("framework:")} rice`,H("---"),"## Map",H("```mermaid"),"flowchart TD",`  G1@{ shape: ${F("goal","circle")}, label: "Grow weekly hikers" }`,`  I1@{ shape: ${F("impact","tri")}, label: "Plan a trip in 5 min" }`,`  F1@{ shape: ${F("feature","rect")}, label: "Offline trail maps" }`,`  F2@{ shape: ${F("feature","rect")}, label: "Shareable trip plans" }`,`  G1 ${H("-->")} I1 ${H("-->")} F1 &amp; F2`,H("```"),"## Cards","| id | card               | reach | impact | effort |","| F1 | Offline trail maps |  9000 |      2 |      7 |","| F2 | Shareable trip ... |  4000 |      1 |      5 |"],Xa=[{part:"goal",x:273,y:41,card:{id:"G1",type:"goal",title:"Grow weekly active hikers",status:"active",metric:"Target 12k a week"}},{part:"impact",x:273,y:161,card:{id:"I1",type:"impact",title:"Plan a trip in five minutes",status:"active",metric:"From 18 min today"}},{part:"feedback",x:26,y:158,card:{id:"R1",type:"feedback",title:"Lost signal halfway up, the map went blank.",source:"App store review"}},{part:"f1",x:121,y:297,card:{id:"F1",type:"feature",title:"Offline trail maps",status:"active",metric:"7 person-weeks",score:{value:2057,level:5}}},{part:"f2",x:425,y:297,card:{id:"F2",type:"feature",title:"Shareable trip plans",status:"planned",metric:"5 person-weeks",score:{value:720,level:3}}}],Ja=()=>[k([376,128,16,38],'data-hero-edge="goal"',`<path class="lp-line" d="M385 128V159"/>${D(385,159)}`),k([224,248,168,54],'data-hero-edge="f1"',`<path class="lp-line" d="M385 249V275H232V295"/>${D(232,295)}`),k([376,248,168,54],'data-hero-edge="f2"',`<path class="lp-line" d="M385 249V275H536V295"/>${D(536,295)}`),k([128,263,16,37],'data-hero-edge="feedback"','<path class="lp-line lp-line-signal" d="M136 268V289"/><circle class="lp-dot" cx="136" cy="292" r="3"/>')].join(""),Qa=()=>`
  <p class="lp-sync-pill">
    <span class="lp-stack lp-sync-dots" aria-hidden="true"><span class="lp-sync-dot"></span><span class="lp-sync-dot lp-sync-dot-writing lp-only-moving" data-hero-part="writing"></span></span>
    ${q("lp-sync-texts",[{html:"Watching .syncrel/ · updated 4s ago",attrs:'data-hero-part="watching"'},{html:"Your agent is writing plan.md…",attrs:'data-hero-part="writing"'}])}
  </p>`,ae=()=>`
  <span class="lp-ring lp-ring-success lp-only-moving" style="left:421px;top:293px;width:230px;height:101px" data-hero-part="ring" aria-hidden="true"></span>
  <span class="lp-approved-tag lp-only-moving" style="left:566px;top:266px" data-hero-part="approved" aria-hidden="true"><span class="lp-state-dot"></span>Approved</span>
  <span class="lp-popover lp-only-moving" style="left:448px;top:218px" data-hero-part="popover" aria-hidden="true"><span class="btn btn-primary" data-hero-part="looks-good">Looks good</span><span class="btn btn-secondary">Send back</span></span>
  ${ca(502,240,'data-hero-part="cursor"')}`,ee=()=>`
<div class="lp-hero-map" data-hero-map>
  <div class="lp-hero-stage">
    ${Ja()}
    ${Xa.map(({card:a,x:e,y:s,part:t})=>`<div class="lp-place" style="left:${e}px;top:${s}px" data-hero-card="${t}">${ra(a)}</div>`).join("")}
    <span class="lp-new-tag" style="left:506px;top:266px" data-hero-part="new">${Q("Your agent")}<span>New from your agent</span></span>
    ${ae()}
  </div>
  ${Qa()}
</div>`,se=()=>`
<section class="lp-hero" aria-labelledby="hero-title" data-clip="M1">
  <div class="lp-wrap">
    <div class="lp-hero-top">
      <h1 class="lp-hero-title" id="hero-title">Your agent plans. <br />You watch <br />and steer.</h1>
      <div class="lp-hero-side">
        <p class="lp-lead">Syncrel is a free viewer for the plans your coding agent keeps. The agent writes goals, scores, specs and progress as plain files in your repo. You open them as a live map, tables and a roadmap instead of a wall of markdown, then approve or redirect.</p>
        <div class="lp-actions">
          <a class="btn btn-primary btn-text lp-btn-lg" href="${sa}"><span>Open your repo folder</span></a>
          <a class="btn btn-secondary btn-text lp-btn-lg" href="${Ua}"><span>See an example plan</span></a>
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
        <pre class="lp-code" aria-hidden="true"><code>${Za.map(Ka).join("")}</code></pre>
      </div>
      ${ee()}
    </figure>
  </div>
</section>`,V=(a,e)=>`<div class="lp-panel-head"><span class="lp-panel-title">${p(a)}</span><span class="lp-panel-note">${p(e)}</span></div>`,ha=(a,e="")=>`<pre class="lp-code ${e}"><code>${a.map(s=>`<span class="lp-code-line" data-code-line>${s||" "}</span>`).join("")}</code></pre>`,te=["## Status","Last done: 4.2 offline tile cache (a91c2e)","Current phase: 5   Blocked: none","","## Priorities","| feature        | reach | impact | conf | eff | score |","|----------------|-------|--------|------|-----|-------|","| offline maps   | 9000  | 2      | 0.8  | 7   | 2057  |","| trip sharing   | 4000  | 1      | 0.9  | 5   | 720   |","| elevation tips | 2500  | 1      | 0.5  | 3   | 417   |","","## Tasks","- [x] 4.1 tile download queue","- [x] 4.2 offline tile cache","- [ ] 4.3 cache eviction   (needs 4.2)","- [ ] 5.1 share link format","- [ ] 5.2 share preview card   (blocked?)"],z=(a,e,s,t)=>`
  <li class="lp-score-row" data-md-part="row">
    ${P("feature")}<span class="lp-score-name">${p(a)}</span>
    ${fa(e)}
    <span class="lp-bar" aria-hidden="true"><span style="width:${t}%" data-md-part="bar"></span></span>
    <span class="lp-score-value t-mono-12">${p(s)}</span>
  </li>`,ne=()=>`
  <div class="lp-panel lp-panel-strong" data-md-part="view">
    <div class="lp-panel-head"><span class="lp-panel-title">The same files in Syncrel</span>${q("lp-panel-note lp-stack-end",["nothing extra to write","Status block becomes progress","Table becomes a ranked list","Checklist shows what is blocked"].map((a,e)=>({html:p(a),attrs:`data-md-caption="${e}"`})))}</div>
    <div class="lp-md-view">
      <div class="lp-phase-head" data-md-part="phase"><span>Phase 4 · Offline maps</span><span class="lp-muted">2 of 3 done</span></div>
      <div class="lp-segments" aria-hidden="true" data-md-part="phase"><span class="is-done" data-md-seg="1"></span><span class="is-done" data-md-seg="2"></span><span></span></div>
      <ul class="lp-score-rows" aria-label="Features by score">
        ${z("Offline trail maps","active","2,057",100)}
        ${z("Shareable trip plans","planned","720",35)}
        ${z("Elevation tips","planned","417",20)}
      </ul>
      <ul class="lp-task-rows" aria-label="What is next">
        <li data-md-part="task">${P("deliverable")}<span>4.3 Cache eviction</span><span class="lp-state-good">waits on 4.2, now done</span></li>
        <li data-md-part="task">${P("deliverable")}<span>5.2 Share preview card</span><span class="lp-state-bad">blocked by 5.1</span></li>
      </ul>
    </div>
  </div>`,le=[["status",10,66],["priorities",90,126],["tasks",230,126]],Y=(a,e)=>`<div class="lp-benefit"><h3>${p(a)}</h3><p>${p(e)}</p></div>`,oe=()=>`
<section class="lp-section" id="why-not-markdown" aria-labelledby="why-not-markdown-title" data-clip="M3">
  <div class="lp-wrap">
    ${T("why-not-markdown","Why not just a markdown file?","Markdown is great for prose. Plans are not prose: they are tables to sort, links to follow, scores to compare and progress to see at a glance.")}
    <div class="lp-two">
      <div class="lp-panel" data-md-part="file">
        ${V("PLAN.md today","what the agent leaves you")}
        <div class="lp-md-file">
          ${le.map(([a,e,s])=>`<span class="lp-highlight lp-only-moving" style="top:${e}px;height:${s}px" data-md-hl="${a}" aria-hidden="true"></span>`).join("")}
          ${ha(te.map(p),"lp-code-roomy")}
        </div>
      </div>
      ${ne()}
    </div>
    <div class="lp-benefits">
      ${Y("Tables that sort and score","Scores recompute from their inputs, and you can see why each one is what it is.")}
      ${Y("Diagrams that draw themselves","Relations become a map, not a list of arrows in a code block.")}
      ${Y("Progress at a glance","Phases, blockers and what is next, without reading the whole file.")}
      ${Y("Still plain text","Every view is backed by files that diff cleanly in git and read fine on GitHub.")}
    </div>
  </div>
</section>`,re=['<span class="c-muted">flowchart</span> TD','  G1@{ shape: <span class="c-goal">circle</span>, label: "Grow weekly hikers" }','  F1@{ shape: <span class="c-feature">rect</span>, label: "Offline trail maps" }','  T1@{ shape: <span class="c-deliverable">hex</span>, label: "Tile cache" }','  R1@{ shape: <span class="c-feedback">flag</span>, label: "Map went blank" }',"",'  G1 <span class="c-muted">--&gt;</span> F1','  F1 <span class="c-muted">==&gt;</span> T1','  R1 <span class="c-feedback">-.-&gt;</span> F1'],x=(a,e,s,t)=>`
  <li data-mermaid-part="legend"><span class="lp-highlight lp-key-hl lp-only-moving" aria-hidden="true"></span><code class="${e}">${p(a)}</code><span class="lp-legend-arrow" aria-hidden="true">→</span><span class="lp-legend-to">${t?P(t):""}${p(s)}</span></li>`,ie=[{part:"goal",x:12,y:16,card:{id:"G1",type:"goal",title:"Grow weekly hikers",status:"active",metric:"Target 12k a week"}},{part:"feature",x:12,y:128,card:{id:"F1",type:"feature",title:"Offline trail maps",status:"active",metric:"7 person-weeks",score:{value:2057,level:5}}},{part:"feedback",x:256,y:128,card:{id:"R1",type:"feedback",title:"Map went blank.",source:"App store review"}},{part:"deliverable",x:12,y:244,card:{id:"T1",type:"deliverable",title:"Tile cache",status:"done",metric:"Sprint 12"}}],pe=()=>[k([116,98,16,36],'data-mermaid-edge="drives"',`<path class="lp-line" d="M124 105V125"/>${D(124,125)}`),k([116,216,16,34],'data-mermaid-edge="handoff"','<path class="lp-line lp-line-handoff" d="M124 217V240"/><circle class="lp-dot lp-dot-ink" cx="124" cy="241" r="3"/>'),k([228,162,42,16],'data-mermaid-edge="signal"','<path class="lp-line lp-line-signal" d="M255 170H240"/><circle class="lp-dot" cx="238" cy="170" r="3"/>')].join(""),ce=()=>`
<section class="lp-section" id="mermaid" aria-labelledby="mermaid-title" data-clip="M4">
  <div class="lp-wrap">
    ${T("mermaid","Diagrams written as plain text, with Mermaid","Mermaid is a free, open-source way to describe a diagram in text. GitHub, Notion and most AI models already read and write it, so your agent needs nothing new to draw your plan, and the file still renders on GitHub without Syncrel.")}
    <div class="lp-mermaid">
      <div class="lp-panel lp-panel-sunken" data-mermaid-part="text">
        ${V("What the agent writes","example")}
        ${ha(re)}
      </div>
      <div class="lp-panel">
        ${V("How text becomes cards","")}
        <ul class="lp-legend">
          ${x("circle","c-goal","Goal","goal")}
          ${x("rect","c-feature","Feature","feature")}
          ${x("hex","c-deliverable","Deliverable","deliverable")}
          ${x("flag","c-feedback","Feedback","feedback")}
          ${x("-->","c-key","drives")}
          ${x("==>","c-key","hands off to")}
          ${x("-.->","c-key","signal from")}
        </ul>
      </div>
      <figure class="lp-panel lp-panel-map" aria-label="The same graph as cards: the goal drives the feature, the feature hands off to the tile cache, and the feedback signals the feature">
        ${V("What you see in Syncrel","same graph")}
        <div class="lp-mermaid-map">
          <div class="lp-mermaid-stage">
            ${pe()}
            ${ie.map(({card:a,x:e,y:s,part:t})=>`<div class="lp-place" style="left:${e}px;top:${s}px" data-mermaid-card="${t}">${ra(a)}</div>`).join("")}
          </div>
        </div>
      </figure>
    </div>
    <p class="lp-foot lp-foot-small lp-muted">Inside specs, the agent can also write sequence, state and Gantt diagrams. Syncrel loads the Mermaid renderer only when a spec uses one.</p>
  </div>
</section>`,g=(a,e="")=>`<span class="${a}"${e?` style="${e}"`:""}></span>`,C=a=>`<span class="lp-mini-card lp-mini-${a}">${g("lp-mini-glyph")}${g("lp-mini-line")}</span>`,K=a=>`<span class="lp-thumb-segs">${[0,1,2,3].map(e=>g(e<a?"is-done":"")).join("")}</span>`,S=(a,e=!1)=>g(e?"lp-line-w lp-line-ink":"lp-line-w",`width:${a}px`),de={map:`<div class="lp-thumb-map">${C("goal")}${g("lp-mini-v")}${C("impact")}${g("lp-mini-fork")}<div class="lp-thumb-row">${C("feature")}${C("feature")}</div></div>`,fields:`<div class="lp-thumb-fields">${[100,70,45,25].map(a=>`<span class="lp-thumb-field">${g("lp-mini-glyph lp-mini-feature")}${g("lp-mini-line")}<span class="lp-bar">${g("",`width:${a}%`)}</span></span>`).join("")}</div>`,roadmap:`<div class="lp-thumb-roadmap">${[2,1,1].map(a=>`<span class="lp-thumb-col">${g("lp-thumb-col-head")}${C("feature").repeat(a)}</span>`).join("")}</div>`,spec:`<div class="lp-thumb-spec">${S(150)}${S(186)}${S(170)}<span class="lp-thumb-diagram"><span class="lp-thumb-blocks">${g("")}${g("")}${g("")}</span>${g("lp-thumb-arrow","margin-left:32px")}${g("lp-thumb-arrow","margin-left:102px")}</span></div>`,progress:`<div class="lp-thumb-progress">${S(90,!0)}${K(4)}${S(90,!0)}${K(2)}${S(90,!0)}${K(0)}<span class="lp-thumb-stuck">${g("lp-stuck-dot")}${S(70)}</span></div>`},R=(a,e,s)=>`
  <li class="lp-lens">
    <div class="lp-thumb" aria-hidden="true">${de[a]}</div>
    <h3>${p(e)}</h3>
    <p>${p(s)}</p>
  </li>`,he=()=>`
<section class="lp-section" id="lenses" aria-labelledby="lenses-title">
  <div class="lp-wrap">
    ${T("lenses","Five ways to read the same plan","Every lens reads the same files. When the agent changes a score, the map, the roadmap and the progress view change with it.")}
    <ul class="lp-lenses">
      ${R("map","Map","Why each piece of work exists, from goal to what ships.")}
      ${R("fields","Fields","Scores with the math shown, sortable like a sheet.")}
      ${R("roadmap","Roadmap","Now, next and later, with blockers kept in order.")}
      ${R("spec","Spec","The decision in writing, with diagrams and reader polls.")}
      ${R("progress","Progress","What the agent did, what is next, and what is stuck.")}
    </ul>
  </div>
</section>`,Z=(a,e,s,t)=>`
  <li class="lp-way">
    <h3><span class="lp-num">${a}</span>${p(e)}</h3>
    <p>${p(s)}</p>
    <code class="lp-code-box">${t}</code>
  </li>`,me=a=>a==="approved"?'<span class="lp-resolved lp-resolved-good"><span class="lp-state-dot"></span>Approved</span>':'<span class="lp-resolved lp-resolved-back"><span class="lp-state-dot"></span>Sent back · in review.md</span>',X=(a,e,s)=>`
  <li class="lp-change" data-review-part="row">
    ${P(a)}<span class="lp-change-text">${p(e)}</span>
    <span class="lp-stack lp-stack-end lp-change-end"><span class="lp-change-actions" data-review-part="actions"><span class="lp-change-good">Looks good</span><span class="lp-change-back">Send back</span></span><span class="lp-only-moving" aria-hidden="true" data-review-part="resolved">${me(s)}</span></span>
  </li>`,fe="Where does 280 come from? Link the survey first.",ge=()=>`
  <div class="lp-note-bubble lp-only-moving" style="left:433px;top:122px" data-review-part="bubble" aria-hidden="true">
    <p class="lp-note-label">Your note to the agent</p>
    <p class="lp-note-text">${[...fe].map(a=>`<span data-review-char>${p(a)}</span>`).join("")}</p>
    <p class="lp-note-saved">Saved to <code>.syncrel/review.md</code></p>
  </div>`,ue=()=>`
<section class="lp-section" id="agents" aria-labelledby="agents-title" data-clip="M5">
  <div class="lp-wrap">
    ${T("agents","Works with the agent you already use","Claude Code, Codex, Cursor, Gemini CLI or anything else that can edit files. Syncrel adds no AI of its own and no bill: the thinking runs on the agent and subscription you already have.")}
    <ol class="lp-ways">
      ${Z("01","Plain files","No setup. The plan is markdown with a Mermaid map and tables, so any agent that edits files can keep it.",".syncrel/plan.md&nbsp;&nbsp;specs/&nbsp;&nbsp;log.md")}
      ${Z("02","A small CLI, if you want it","Helpers the agent can call: set up the folder, pick the next task, check the plan, mark work done.","npx syncrel init · next · check")}
      ${Z("03","MCP, for tool-first agents","The same helpers exposed as MCP tools, for agents that work better with tools than with files.","npx syncrel mcp")}
    </ol>
    <div class="lp-charge">
      <div class="lp-charge-text">
        <h3>You stay in charge</h3>
        <p>Syncrel marks everything that changed since you last looked. Approve it, or send it back with a note. Notes land in .syncrel/review.md, which the agent reads before its next step.</p>
        <p class="lp-muted">Every change is also kept as a version, so you can compare any two moments and restore one.</p>
      </div>
      <figure class="lp-panel lp-changes" aria-label="Example: three changes since you looked, each with Looks good and Send back">
        <div class="lp-changes-head">${Q("Your agent")}${q("lp-changes-count",[{html:"Changed since you looked · 3",attrs:'data-review-head="3"'},{html:"Changed since you looked · 1",attrs:'data-review-head="1"'},{html:"Changed since you looked · 2",attrs:'data-review-head="2"'},{html:"All caught up",attrs:'data-review-head="done"',className:"lp-caught-up"}])}<span class="lp-changes-all" data-review-part="all">Approve all</span></div>
        <ul>
          ${X("feature","New feature: Shareable trip plans","approved")}
          ${X("feature","Score: Elevation tips 417 → 280","sent-back")}
          ${X("deliverable","Status: Offline tile cache → Done","approved")}
        </ul>
        ${ge()}
        ${ca(657,64.7,'data-review-part="cursor"')}
      </figure>
    </div>
  </div>
</section>`,ve=()=>`
<section class="lp-cta" aria-labelledby="cta-title">
  <div class="lp-wrap lp-cta-inner">
    <div>
      <h2 class="lp-cta-title" id="cta-title">Give your agent a plan you can read.</h2>
      <p class="lp-cta-command"><code>npx syncrel init</code><span>adds .syncrel/ and a short note to AGENTS.md</span></p>
    </div>
    <div class="lp-cta-actions">
      <a class="btn lp-btn-lg lp-btn-light" href="${sa}"><span>Open your repo folder</span></a>
      <a class="btn lp-btn-dark" href="${W}"><span>Read the docs</span></a>
    </div>
  </div>
</section>`,$e=a=>`
<footer class="lp-footer">
  <div class="lp-wrap lp-footer-inner">
    <p class="lp-footer-brand">${ia(18)}<strong>Syncrel</strong><span>Free and open source</span></p>
    <nav class="lp-footer-links" aria-label="Elsewhere">
      <a href="${B}">GitHub</a>
      <a href="${W}">Docs</a>
      <a href="${qa}">File format</a>
      <a href="${Ba}">Changelog</a>
      <span class="lp-muted">Built by <a class="lp-footer-author" href="${Wa}">tanziro.com</a></span>
    </nav>
  </div>
  ${a}
</footer>`,we=(a=ga())=>`${za()}<main id="main">${se()}${_a()}${oe()}${ce()}${he()}${ue()}${Va()}${Da()}${ve()}</main>${$e(a)}`,J=document.getElementById("landing");J&&(J.innerHTML=we(),Sa(J,Ra));
//# sourceMappingURL=landing-Dv1YLWLE.js.map
