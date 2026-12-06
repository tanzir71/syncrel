import"./modulepreload-polyfill-B5Qt9EMX.js";import{o as ee,b as ge,e as r,l as pe,g as N,s as ue,r as ve}from"./entity-card-DS6ikA6R.js";import{l as ce}from"./logo-Byqjgqpj.js";const T="ease-out",ae="ease-in",y="ease-in-out",we=(e,a)=>{if(e.length===0)return[];const t=[...e].sort((o,i)=>o.at-i.at).map(({at:o,...i})=>{const p={offset:Math.min(1,Math.max(0,o/a))};for(const[c,d]of Object.entries(i))d!==void 0&&(p[c]=d);return p}),n=o=>{const{offset:i,easing:p,...c}=o;return c};t[0].offset!==0&&t.unshift({...n(t[0]),offset:0});const l=t[t.length-1];return l.offset!==1&&t.push({...n(l),offset:1}),t},$e=e=>{const a=new Map;for(const{at:s,easing:t,...n}of e)for(const[l,o]of Object.entries(n)){if(o===void 0)continue;const i=a.get(l)??[];i.push(t?{at:s,easing:t,[l]:o}:{at:s,[l]:o}),a.set(l,i)}return a},be=(e,a)=>typeof a!="string"?[a]:a===":scope"?[e]:[...e.querySelectorAll(a)],ye=(e,a,s)=>{const t=[];for(const n of a){const l=be(e,n.target);for(const o of $e(n.frames).values()){const i=we(o,s);for(const p of l){const c=p.animate(i,{duration:s,iterations:1/0,fill:"both"});c.pause(),c.currentTime=0,t.push(c)}}}return{animations:t,restart(){for(const n of t)n.currentTime=0,n.play()},pause(){for(const n of t)n.pause()},cancel(){for(const n of t)n.cancel();t.length=0}}},m=e=>Math.round(e*1e3),h=(e,a=8,s=.35)=>[{at:m(e),opacity:0,translate:a?`0 ${a}px`:void 0,easing:T},{at:m(e+s),opacity:1,translate:a?"0 0":void 0}],v=(e,a=.45)=>[{at:m(e),opacity:1,easing:ae},{at:m(e+a),opacity:0}],ke=(e,a,s)=>[{at:m(e)-1,...a},{at:m(e),...s}],M=(e,a,s)=>{const t=[{at:0,[e]:a}];let n=a;for(const[l,o]of s)t.push(...ke(l,{[e]:n},{[e]:o})),n=o;return t},le=(e,a,s,t)=>[{at:m(e),scale:1,easing:T},{at:m(e+s),scale:a,easing:T},{at:m(e+s+t),scale:1}],de=e=>e.map(([a,s,t,n])=>({at:m(a),translate:`${s}px ${t}px`,easing:n})),xe={down:"inset(0 0 100% 0)",up:"inset(100% 0 0 0)",right:"inset(0 100% 0 0)",left:"inset(0 0 0 100%)"},se=(e,a,s=.35)=>[{at:m(e),clipPath:xe[a],easing:y},{at:m(e+s),clipPath:"inset(0 0 0 0)"}],Se=e=>{if(!e.isIntersecting)return!1;if(e.intersectionRatio>=.5)return!0;const a=e.rootBounds?.height??0;return a>0&&e.intersectionRect.height>=a*.5},Me=()=>typeof window<"u"&&window.matchMedia?.("(prefers-reduced-motion: reduce)").matches===!0,Te=(e,a)=>{if(typeof IntersectionObserver>"u"||typeof Element>"u"||!("animate"in Element.prototype))return()=>{};const s=[...e.querySelectorAll("[data-clip]")].filter(d=>a[d.dataset.clip??""]),t=new Map,n=new Set;let l;const o=()=>{l?.disconnect(),l=void 0;for(const d of t.values())d.cancel();t.clear(),n.clear()},i=()=>{if(!(Me()||s.length===0)){l=new IntersectionObserver(d=>{for(const u of d){const w=u.target,O=Se(u);if(O===n.has(w))continue;let I=t.get(w);if(O){if(n.add(w),!I){const ne=a[w.dataset.clip??""];I=ye(w,ne.tracks(w),ne.duration),t.set(w,I)}I.restart()}else n.delete(w),I?.pause()}},{threshold:[0,.25,.5,.75,1]});for(const d of s)l.observe(d)}},p=typeof window<"u"?window.matchMedia?.("(prefers-reduced-motion: reduce)"):void 0,c=()=>{o(),i()};return p?.addEventListener?.("change",c),i(),()=>{p?.removeEventListener?.("change",c),o()}},R=(e,a=.5)=>v(e,a),$=(e,a)=>[...e.querySelectorAll(a)],Le={duration:1e4,tracks:e=>{const a=R(9.2),s=(l,o)=>({target:`[data-hero-card="${l}"]`,frames:[...h(o),...a]}),t=(l,o,i)=>({target:`[data-hero-edge="${l}"]`,frames:[...se(o,"down",i),...a]}),n=(l,o)=>({target:`[data-hero-part="${l}"]`,frames:o});return[...$(e,"[data-code-line]").map((l,o)=>({target:l,frames:[...h(.3+.13*o,0,.12),...a]})),s("goal",1.25),s("impact",1.4),s("f1",1.55),s("f2",1.7),s("feedback",3),t("goal",1.85,.3),t("f1",2.05,.35),t("f2",2.05,.35),t("feedback",3.35,.3),n("new",[...h(2.3,4),...v(5.7,.15)]),n("writing",M("opacity",1,[[2.9,0],[9.7,1]])),n("watching",M("opacity",0,[[2.9,1],[9.7,0]])),n("popover",[...h(4.55,4,.25),...v(5.95,.25)]),n("looks-good",le(5.45,.94,.1,.15)),n("approved",[...h(5.75,4,.25),...a]),n("ring",[...h(5.7,0,.2),...v(7.4,.6)]),n("cursor",[...h(3.7,0,.2),...v(6.5,.4),...le(5.42,.88,.1,.16),...de([[0,200,130],[3.7,200,130,y],[4.45,87.25,36.2],[4.9,87.25,36.2,y],[5.35,0,0],[6,0,0,ae],[6.9,180,110]])])]}},j=13.4,b=e=>e/100*j,E=(...e)=>e.flatMap(([a,s,t,n])=>[...h(b(a),0,b(s)-b(a)),...v(b(t),b(n)-b(t))]),Ee=e=>M("opacity",e[0][0]===0?1:0,e.flatMap(([a,s])=>a===0?[[s*j,0]]:[[a*j,1],[s*j,0]])),Pe=[[0,0,0],[7.463,0,0],[10.874,162,0],[14.179,162,157,"hold"],[21.642,260,202],[24.627,337,201,"hold"],[29.104,358,222],[29.848,358,285],[35.228,-98,285],[38.06,-98,45,"hold"],[44.03,0,0],[46.304,162,0],[48.507,162,157,"hold"],[52.239,260,202],[54.478,337,201,"hold"],[58.209,358,180],[62.28,358,0],[64.179,442,0,"hold"],[70.896,638,0],[73.134,682,0,"hold"],[79.851,780,-45],[80.218,780,-81],[89.185,-98,-81],[89.552,-98,-45],[100,-98,-45]],Ae={duration:13400,tracks:()=>[{target:'[data-flow-part="token"]',frames:[...Ee([[0,.1424],[.2164,.2469],[.291,.3812],[.4403,.4857],[.5224,.5454],[.5821,.6424],[.709,.732],[.7985,.8962]]),...Pe.map(([e,a,s,t])=>({at:m(b(e)),translate:`${a}px ${s}px`,easing:t?"step-end":"linear"}))]},{target:'[data-flow-ring="01"]',frames:E([1.493,2.985,8.209,10.075],[38.06,39.552,44.776,46.642],[89.552,91.045,95.522,97.388])},{target:'[data-flow-ring="02"]',frames:E([14.179,15.672,22.388,24.254],[48.507,50,52.985,54.851])},{target:'[data-flow-ring="04"]',frames:E([64.179,65.672,71.642,73.507])},{target:'[data-flow-ring="05"]',frames:E([73.134,74.627,80.597,82.463])},{target:'[data-flow-part="decision-active"]',frames:E([24.627,26.119,29.851,31.716],[54.478,55.97,58.955,60.821])},{target:'[data-flow-part="review-chip"]',frames:[{at:m(b(32.09)),scale:1,easing:T},{at:m(b(33.209)),scale:1.08,easing:y},{at:m(b(35.075)),scale:1}]},{target:'[data-flow-caption="0"]',frames:[{at:0,opacity:0}]},...[[0,1.493,13.06,14.179],[14.179,15.672,23.507,24.627],[24.627,26.119,36.94,38.06],[38.06,39.552,53.358,54.478],[54.478,55.97,63.06,64.179],[64.179,65.672,72.015,73.134],[73.134,74.627,88.433,89.552],[89.552,91.045,97.388,98.507]].map((e,a)=>({target:`[data-flow-caption="${a+1}"]`,frames:E(e)}))]},W=(e,a,s="100%")=>[{at:m(e),clipPath:`inset(0 ${s} 0 0)`,easing:T},{at:m(e+a),clipPath:"inset(0 0 0 0)"}],Oe={duration:9200,tracks:e=>{const a=R(8.6,.4),s=(i,p,c)=>({target:`[data-md-hl="${i}"]`,frames:[...h(p,0,.3),...v(c,.3)]}),t=(i,p,c)=>({target:`[data-md-caption="${i}"]`,frames:[...h(p,0,.25),...v(c,.2)]}),n=$(e,'[data-md-part="row"]'),l=$(e,'[data-md-part="bar"]'),o=$(e,'[data-md-part="task"]');return[s("status",.3,2.3),s("priorities",2.6,5),s("tasks",5.3,7.6),{target:'[data-md-caption="0"]',frames:h(7.9,0,.3)},t(1,.3,2.4),t(2,2.6,5.1),t(3,5.3,7.7),{target:'[data-md-part="phase"]',frames:[...h(.8,6),...a]},{target:'[data-md-seg="1"]',frames:W(1,.4,"calc(100% - 1px)")},{target:'[data-md-seg="2"]',frames:W(1.35,.4,"calc(100% - 1px)")},...n.map((i,p)=>({target:i,frames:[...h(3+.25*p,6),...a]})),...l.map((i,p)=>({target:i,frames:W(3.25+.25*p,.5)})),...o.map((i,p)=>({target:i,frames:[...h(5.7+.3*p,6),...a]}))]}},Ie={duration:1e4,tracks:e=>{const a=R(9.4,.4),s=$(e,'[data-mermaid-part="text"] [data-code-line]'),t=$(e,".lp-key-hl"),n=[.3,.9,1.9,2.9,3.9,4.6,5,6,7],l=[.9,1.9,2.9,3.9,5,6,7],o=(p,c)=>({target:`[data-mermaid-card="${p}"]`,frames:[...h(c,6),...a]}),i=(p,c,d)=>({target:`[data-mermaid-edge="${p}"]`,frames:[...se(c,d),...a]});return[...s.map((p,c)=>({target:p,frames:[...h(n[c]??0,0,.15),...a]})),...t.map((p,c)=>({target:p,frames:[...h((l[c]??0)+.1,0,.2),...v((l[c]??0)+.9,.3)]})),o("goal",1.2),o("feature",2.2),o("deliverable",3.2),o("feedback",4.2),i("drives",5.35,"down"),i("handoff",6.35,"down"),i("signal",7.35,"left")]}},He=9.4,f=e=>e/100*He,Ge={duration:9400,tracks:e=>{const a=R(8.8,.4),s=$(e,'[data-review-part="row"]'),t=$(e,'[data-review-part="actions"]'),n=$(e,'[data-review-part="resolved"]'),l=$(e,"[data-review-char]"),o=(d,u)=>({target:`[data-review-head="${d}"]`,frames:M("opacity",0,u.flatMap(([w,O])=>O>=100?[[f(w),1]]:[[f(w),1],[f(O),0]]))}),i=[2.75,5.55,6.6],p=[2.9,5.7,6.75],c=[[27.128,28.191,29.787],[39.894,40.957,42.553],[68.085,69.149,70.745]];return[...s.map((d,u)=>({target:d,frames:[...h(.4+.5*u,6,.3),...a]})),o("3",[[14.904,29.787]]),o("1",[[4.255,9.574],[59.585,71.277]]),o("2",[[9.585,14.894],[29.798,59.574]]),o("done",[[71.287,100]]),{target:'[data-review-part="all"]',frames:[...v(6.6,.2),...M("opacity",0,[[f(98.936),1]]).slice(1)]},...t.map((d,u)=>({target:d,frames:[...v(i[u]??0,.2),...M("opacity",0,[[f(97.872),1]]).slice(1)]})),...n.map((d,u)=>({target:d,frames:[...h(p[u]??0,0,.25),...v(8.8,.25)]})),{target:'[data-review-part="bubble"]',frames:[...h(3.95,-4,.25),...v(5.4,.25)]},...l.map((d,u)=>({target:d,frames:M("opacity",0,[[4.2+u*.02083,1]])})),{target:'[data-review-part="cursor"]',frames:[...h(1.9,0,.2),...v(7,.4),...c.flatMap(([d,u,w])=>[{at:m(f(d)),scale:1,easing:T},{at:m(f(u)),scale:.88,easing:T},{at:m(f(w)),scale:1}]),...de([[0,150,70],[f(20.213),150,70,y],[f(26.064),0,0],[f(34.043),0,0,y],[f(38.298),73.5,37],[f(43.617),73.5,37,y],[f(47.872),133.5,107],[f(61.702),133.5,107,y],[f(67.021),0,74],[f(72.34),0,74,ae],[f(78.723),160,120]])]}]}},Ne={duration:9800,tracks:e=>{const a=R(9.2,.4),s=$(e,"[data-seq-step]"),t=$(e,"[data-seq-label]");return[...s.map((n,l)=>({target:n,frames:[...se(.3+.75*l,n.dataset.seqTowards==="left"?"left":"right"),...a]})),...t.map((n,l)=>({target:n,frames:[...h(.3+.75*l+.15,0,.25),...a]}))]}},Ce={M1:Le,M2:Ae,M3:Oe,M4:Ie,M5:Ge,M6:Ne},k=(e,a,s)=>{const[t,n,l,o]=e;return`<div class="lp-reveal" style="left:${t}px;top:${n}px;width:${l}px;height:${o}px" ${a}><svg class="lp-edges" viewBox="${t} ${n} ${l} ${o}" width="${l}" height="${o}" aria-hidden="true" focusable="false">${s}</svg></div>`},Y=(e,a,s)=>`<path class="lp-arrow" d="M${e-4} ${a-5}L${e} ${a}L${e+4} ${a-5}"/>`,he=(e,a)=>`<span class="lp-cursor lp-only-moving" style="${e}" ${a} aria-hidden="true"><svg width="18" height="22" viewBox="0 0 18 22" focusable="false"><path transform="translate(1.5 1.5)" d="M0 0V15.5L4.1 11.7L6.9 18.7L9.8 17.5L7.1 10.7H12.7Z"/></svg></span>`,B=(e,a)=>`<span class="lp-stack ${e}">${a.map(({html:s,attrs:t="",className:n=""},l)=>l===0?`<span class="${n}" ${t}>${s}</span>`:`<span class="lp-only-moving ${n}" aria-hidden="true" ${t}>${s}</span>`).join("")}</span>`,L=(e,a,s)=>`
  <div class="lp-head">
    <h2 class="lp-title" id="${e}-title">${r(a)}</h2>
    <p class="lp-lead">${r(s)}</p>
  </div>`,F=(e,a,s,t,n,l)=>`
  <div class="lp-step" style="left:${n}px;top:${l}px" data-flow-part="step-${e}">
    <p class="lp-step-title"><span class="lp-num">${e}</span>${r(a)}</p>
    <p class="lp-step-text">${r(s)}</p>
    <code class="lp-chip">${r(t)}</code>
  </div>`,P=(e,a,s)=>s==="down"?`<path class="lp-arrow" d="M${e-4} ${a-5}L${e} ${a}L${e+4} ${a-5}"/>`:s==="up"?`<path class="lp-arrow" d="M${e-4} ${a+5}L${e} ${a}L${e+4} ${a+5}"/>`:`<path class="lp-arrow" d="M${e-5} ${a-4}L${e} ${a}L${e-5} ${a+4}"/>`,Re=()=>`
<svg class="lp-edges" viewBox="0 0 1248 420" width="1248" height="420" aria-hidden="true" focusable="false">
  <g data-flow-edge="to-review"><path class="lp-line" d="M347 107H509V262"/>${P(509,263,"down")}</g>
  <g data-flow-edge="to-decision"><path class="lp-line" d="M607 309L684 308"/>${P(685,308,"right")}</g>
  <g data-flow-edge="looks-good"><path class="lp-line" d="M706 287V107H788"/>${P(789,107,"right")}</g>
  <g data-flow-edge="to-log"><path class="lp-line" d="M985 107H1028"/>${P(1029,107,"right")}</g>
  <g data-flow-edge="next-session"><path class="lp-line" d="M1127 62V25H250V60"/>${P(250,61,"down")}</g>
  <g data-flow-edge="send-back"><path class="lp-line lp-line-dashed" d="M706 330V392H250V154"/>${P(250,153,"up")}</g>
</svg>`,Fe=[["01",149,59],["02",409,261],["04",787,59],["05",1027,59]],_e=["Your agent drafts the plan as plain files in your repo.","You open Syncrel and see only what changed since you last looked.","Not right yet? Send it back with a note. It lands in review.md.","The agent reads your note and revises. You check again.","Looks good. Approving is one click.","The agent builds the next unblocked task from its spec.","Progress, decisions and what is next are written back to log.md.","The next session starts where this one stopped."],De=()=>`
<section class="lp-section" id="how-it-works" aria-labelledby="how-it-works-title" data-clip="M2">
  <div class="lp-wrap">
    ${L("how-it-works","The agent does the planning. You do the judging.","Two lanes, one loop. The agent works in files; you step in only to judge what changed.")}
    <div class="lp-scroll" tabindex="0" role="region" aria-label="The loop between your agent and you">
      <figure class="lp-lanes" aria-label="Your agent drafts the plan in plan.md. You review what changed. If it looks right, the agent builds the next task and writes progress to log.md, and the next session starts again. If not, you send it back with a note in review.md.">
        <div class="lp-lane-names" aria-hidden="true">
          <div class="lp-lane-name"><p class="lp-lane-who">${ee("Your agent")}<strong>Your agent</strong></p><p class="lp-lane-sub">Claude Code, Codex, Cursor or any other</p></div>
          <div class="lp-lane-name"><p class="lp-lane-who">${ge({name:"You",initials:"TZ"})}<strong>You</strong></p><p class="lp-lane-sub">In Syncrel, in your browser</p></div>
        </div>
        <div class="lp-stage" aria-hidden="true">
          ${Re()}
          ${F("01","Drafts the plan","Goals, features, scores, specs","plan.md",152,62)}
          ${F("02","Reviews what changed","Changed cards are marked","changed since you looked",412,264)}
          <div class="lp-decision" style="left:685px;top:287px" data-flow-part="decision"><span class="lp-diamond"></span><span class="lp-diamond lp-diamond-active lp-only-moving" data-flow-part="decision-active"></span><p><strong><span class="lp-num lp-num-ink">03</span>Looks right?</strong><span>Your call</span></p></div>
          ${F("04","Builds the next task","Top unblocked task first","npx syncrel next",790,62)}
          ${F("05","Writes progress back","Status, decisions, what is next","log.md",1030,62)}
          <span class="lp-edge-label" style="left:634px;top:25px" data-flow-part="label-next">Next session starts here</span>
          <span class="lp-edge-label lp-edge-label-plain" style="left:752px;top:198px" data-flow-part="label-good">Looks good</span>
          <span class="lp-edge-label" style="left:529px;top:392px" data-flow-part="label-back">Send back with a note <code class="lp-chip" data-flow-part="review-chip">review.md</code></span>
          ${Fe.map(([e,a,s])=>`<span class="lp-ring lp-only-moving" style="left:${a}px;top:${s}px;width:202px;height:96px" data-flow-ring="${e}"></span>`).join("")}
          <span class="lp-token lp-only-moving" style="left:343px;top:102px" data-flow-part="token"></span>
        </div>
      </figure>
    </div>
    <p class="lp-foot">${B("lp-captions",["The agent plans and builds. You judge what changed, in one place.",..._e].map((e,a)=>({html:r(e),attrs:`data-flow-caption="${a}"`})))}</p>
  </div>
</section>`,je=[{x:76,name:"Your agent",sub:"Claude Code, Codex…"},{x:348,name:".syncrel/ in your repo",sub:"plain files"},{x:625,name:"Syncrel",sub:"in your browser"},{x:862,name:"You",sub:"reviewing"},{x:1077,name:"GitHub Pages",sub:"serves the viewer",outside:!0}],C=[150,420,680,900,1138],oe=[{n:1,text:"Sends the viewer once. Static files, no data.",from:4,to:2,y:134,dashed:!0},{n:2,text:"Writes plan.md",from:0,to:1,y:168},{n:3,text:"Change noticed by the folder watch",from:1,to:2,y:202},{n:4,text:"Marks what changed",from:2,to:3,y:236},{n:5,text:"Send back: “Link the survey”",from:3,to:2,y:270},{n:6,text:"Writes your note to review.md",from:2,to:1,y:304},{n:7,text:"Reads review.md before its next step",from:1,to:0,y:338},{n:8,text:"Updates plan.md and log.md",from:0,to:1,y:372},{n:9,text:"Shows the revision. You approve it.",from:1,to:2,y:406}],Ye=e=>{const a=C[e.from],s=C[e.to],t=s>a,n=t?`M${s-6} ${e.y-4}L${s} ${e.y}L${s-6} ${e.y+4}`:`M${s+6} ${e.y-4}L${s} ${e.y}L${s+6} ${e.y+4}`;return k([Math.min(a,s)-8,e.y-8,Math.abs(s-a)+16,16],`data-seq-step="${e.n}" data-seq-towards="${t?"right":"left"}"`,`<path class="lp-line${e.dashed?" lp-line-dashed":""}" d="M${a} ${e.y}H${s}"/><path class="lp-arrow" d="${n}"/>`)},Ve=e=>`<span class="lp-seq-label" style="left:${(C[e.from]+C[e.to])/2}px;top:${e.y-13}px" data-seq-label="${e.n}"><span class="lp-num">${e.n}</span>${r(e.text)}</span>`,Be=()=>`
<section class="lp-section" id="free" aria-labelledby="free-title" data-clip="M6">
  <div class="lp-wrap">
    ${L("free","Free, and it stays free","There are no paid plans because there is nothing to charge for. Syncrel is static files on GitHub Pages, your plan lives in your repo, and the thinking is done by the agent you already use.")}
    <div class="lp-scroll" tabindex="0" role="region" aria-label="How one change travels">
      <figure class="lp-seq" aria-label="How one change travels. GitHub Pages sends the viewer once, with no data. On your computer, your agent writes plan.md, Syncrel notices the change and marks it, you send it back with a note, Syncrel writes the note to review.md, the agent reads it, updates plan.md and log.md, and Syncrel shows the revision for you to approve. Nothing is uploaded.">
        <div class="lp-seq-stage" aria-hidden="true">
          <div class="lp-seq-local"><p><strong>On your computer</strong><span>Nothing is uploaded. Your files never leave it.</span></p></div>
          <svg class="lp-edges" viewBox="0 0 1248 452" width="1248" height="452" focusable="false">
            ${C.map(e=>`<path class="lp-lifeline" d="M${e} 110V430"/>`).join("")}
          </svg>
          ${oe.map(Ye).join("")}
          ${je.map(e=>`<div class="lp-actor${e.outside?" is-outside":""}" style="left:${e.x}px"><strong>${r(e.name)}</strong><span>${r(e.sub)}</span></div>`).join("")}
          ${oe.map(Ve).join("")}
        </div>
      </figure>
    </div>
    <p class="lp-foot lp-foot-small"><strong>Open source, MIT licensed.</strong> <span>Read every line, fork it, keep it.</span></p>
  </div>
</section>`,Q="Not included",qe=[{label:"Price",syncrel:"Free, no paid plans",free:"$0",business:"$45 per member a month, billed yearly; $60 monthly"},{label:"Files",syncrel:"Unlimited; they are files in your repo",free:"3",business:"Unlimited"},{label:"AI",syncrel:"Your own agent, no credits",free:"3 AI credits",business:"100 AI credits a month"},{label:"Version history",syncrel:"Full git history, plus a version each time the agent writes",free:"7 days",business:"Unlimited"},{label:"Export",syncrel:"Mermaid, Markdown, CSV, JSON, SVG, PNG, PDF",free:"PDF, PNG, SVG, Markdown",business:"PDF, PNG, SVG, Markdown"},{label:"GitHub",syncrel:"Lives in your repo; viewer hosted on GitHub Pages",free:Q,business:"Included"},{label:"Private files",syncrel:"Private by default; nothing is uploaded",free:Q,business:"Included"},{label:"Diagram text",syncrel:"Mermaid, an open format. Specs can hold flow, sequence, ER, state and timeline diagrams",free:"Eraser’s own syntax for flow, ERD, cloud, sequence and BPMN",business:"Same as Free"},{label:"Built for",syncrel:"Plans, scores, roadmaps, specs and progress",free:"Architecture diagrams and design docs",business:"Architecture models and docs kept in sync with cloud, code and docs"}],Ue=[{name:"Plain markdown",text:"PLAN.md and TODO.md work until the plan has tables, links and scores. Syncrel keeps the plain-text habit and adds the views."},{name:"GitHub Spec Kit",text:"Keeps specs, plans and tasks as markdown in your repo and walks the agent through them. Syncrel can hold the goals and priorities those specs serve."},{name:"Backlog.md",text:"Tasks as markdown files, with a board in the terminal and a local web UI. Syncrel sits a level up: goals, scores, specs and progress."},{name:"Task Master",text:"Turns a PRD into tasks.json with dependencies for coding agents. Syncrel focuses on the plan a person reviews, with scores and diagrams."}],re=e=>`<td${e===Q?' class="lp-compare-none"':""}>${r(e)}</td>`,We=()=>`
  <div class="lp-scroll lp-compare-scroll" tabindex="0" role="region" aria-label="Syncrel compared with Eraser">
    <table class="lp-compare">
      <caption class="sr-only">Syncrel compared with the Eraser Free and Eraser Business plans</caption>
      <colgroup><col class="lp-compare-label-col" /><col class="lp-compare-col" /><col class="lp-compare-col" /><col /></colgroup>
      <thead>
        <tr><td></td><th scope="col" class="lp-compare-ours">Syncrel</th><th scope="col">Eraser Free</th><th scope="col">Eraser Business</th></tr>
      </thead>
      <tbody>
        ${qe.map(e=>`<tr><th scope="row">${r(e.label)}</th><td class="lp-compare-ours">${r(e.syncrel)}</td>${re(e.free)}${re(e.business)}</tr>`).join("")}
      </tbody>
    </table>
  </div>`,Ke=()=>`
<section class="lp-section" id="compare" aria-labelledby="compare-title">
  <div class="lp-wrap lp-compare-wrap">
    ${L("compare","A free alternative to Eraser, built for plans","Eraser is excellent at architecture diagrams grounded in live systems. Syncrel does a narrower job: the plan your agent writes and works from. If that is the job you need done, it should not cost a seat.")}
    ${We()}
    <p class="lp-compare-note">Where Eraser is the better choice: cloud architecture diagrams with provider icons, models synced from live infrastructure, and enterprise review workflows. Syncrel does not try to do those.</p>
    <div class="lp-compare-tools-head">
      <h3>And the plain-text tools agents already use</h3>
      <p>These keep plans and tasks as files in the repo, like Syncrel. They are good company, not rivals: Syncrel adds the strategy above the tasks and the views a person needs to review them.</p>
    </div>
    <ul class="lp-tools">
      ${Ue.map(e=>`<li class="lp-tool"><h4>${r(e.name)}</h4><p>${r(e.text)}</p></li>`).join("")}
    </ul>
    <p class="lp-compare-footnote">Eraser plans and limits are from eraser.io/pricing, checked December 2026. Other tools are described from their own docs. Plans change; check before you decide.</p>
  </div>
</section>`,q="https://github.com/tanzir71/syncrel",me="redesign",U=`${q}/blob/${me}/docs/agents.md`,ze=`${U}#the-format-in-short`,Ze=`${q}/blob/${me}/handoff/PROGRESS.md`,Je="https://tanziro.com",te="app/",Xe="app/?example=trailmark",Qe=()=>`
<header class="lp-nav">
  <div class="lp-wrap lp-nav-inner">
    <a class="lp-brand" href="./" aria-label="Syncrel home">${ce(24)}<span>Syncrel</span></a>
    <nav class="lp-nav-links" aria-label="On this page">
      <a href="#how-it-works">How it works</a>
      <a href="#why-not-markdown">Why not markdown</a>
      <a href="#lenses">Lenses</a>
      <a href="#compare">Compare</a>
      <a href="${U}">Docs</a>
    </nav>
    <div class="lp-nav-end">
      <a class="lp-nav-link" href="${q}">GitHub</a>
      <a class="btn btn-primary btn-text" href="${te}"><span>Open a plan</span></a>
    </div>
  </div>
</header>`,ea=e=>`<span class="lp-code-line" data-code-line>${e||" "}</span>`,A=e=>`<span class="c-muted">${r(e)}</span>`,ie=e=>`<span class="c-key">${r(e)}</span>`,_=(e,a)=>`<span class="c-${e}">${r(a)}</span>`,aa=[A("---"),`${ie("plan:")} Trailmark v2`,`${ie("framework:")} rice`,A("---"),"## Map",A("```mermaid"),"flowchart TD",`  G1@{ shape: ${_("goal","circle")}, label: "Grow weekly hikers" }`,`  I1@{ shape: ${_("impact","tri")}, label: "Plan a trip in 5 min" }`,`  F1@{ shape: ${_("feature","rect")}, label: "Offline trail maps" }`,`  F2@{ shape: ${_("feature","rect")}, label: "Shareable trip plans" }`,`  G1 ${A("-->")} I1 ${A("-->")} F1 &amp; F2`,A("```"),"## Cards","| id | card               | reach | impact | effort |","| F1 | Offline trail maps |  9000 |      2 |      7 |","| F2 | Shareable trip ... |  4000 |      1 |      5 |"],sa=[{part:"goal",x:273,y:41,card:{id:"G1",type:"goal",title:"Grow weekly active hikers",status:"active",metric:"Target 12k a week"}},{part:"impact",x:273,y:161,card:{id:"I1",type:"impact",title:"Plan a trip in five minutes",status:"active",metric:"From 18 min today"}},{part:"feedback",x:26,y:158,card:{id:"R1",type:"feedback",title:"Lost signal halfway up, the map went blank.",source:"App store review"}},{part:"f1",x:121,y:297,card:{id:"F1",type:"feature",title:"Offline trail maps",status:"active",metric:"7 person-weeks",score:{value:2057,level:5}}},{part:"f2",x:425,y:297,card:{id:"F2",type:"feature",title:"Shareable trip plans",status:"planned",metric:"5 person-weeks",score:{value:720,level:3}}}],ta=()=>[k([376,128,16,38],'data-hero-edge="goal"',`<path class="lp-line" d="M385 128V159"/>${Y(385,159)}`),k([224,248,168,54],'data-hero-edge="f1"',`<path class="lp-line" d="M385 249V275H232V295"/>${Y(232,295)}`),k([376,248,168,54],'data-hero-edge="f2"',`<path class="lp-line" d="M385 249V275H536V295"/>${Y(536,295)}`),k([128,263,16,37],'data-hero-edge="feedback"','<path class="lp-line lp-line-signal" d="M136 268V289"/><circle class="lp-dot" cx="136" cy="292" r="3"/>')].join(""),na=()=>`
  <p class="lp-sync-pill">
    <span class="lp-stack lp-sync-dots" aria-hidden="true"><span class="lp-sync-dot"></span><span class="lp-sync-dot lp-sync-dot-writing lp-only-moving" data-hero-part="writing"></span></span>
    ${B("lp-sync-texts",[{html:"Watching .syncrel/ · updated 4s ago",attrs:'data-hero-part="watching"'},{html:"Your agent is writing plan.md…",attrs:'data-hero-part="writing"'}])}
  </p>`,la=()=>`
  <span class="lp-ring lp-ring-success lp-only-moving" style="left:421px;top:293px;width:230px;height:101px" data-hero-part="ring" aria-hidden="true"></span>
  <span class="lp-approved-tag lp-only-moving" style="left:566px;top:266px" data-hero-part="approved" aria-hidden="true"><span class="lp-state-dot"></span>Approved</span>
  <span class="lp-popover lp-only-moving" style="left:448px;top:218px" data-hero-part="popover" aria-hidden="true"><span class="btn btn-primary" data-hero-part="looks-good">Looks good</span><span class="btn btn-secondary">Send back</span></span>
  ${he("left:502px;top:240px",'data-hero-part="cursor"')}`,oa=()=>`
<div class="lp-hero-map" data-hero-map tabindex="0" role="region" aria-label="The map Syncrel draws">
  <div class="lp-hero-stage">
    ${ta()}
    ${sa.map(({card:e,x:a,y:s,part:t})=>`<div class="lp-place" style="left:${a}px;top:${s}px" data-hero-card="${t}">${pe(e)}</div>`).join("")}
    <span class="lp-new-tag" style="left:506px;top:266px" data-hero-part="new">${ee("Your agent")}<span>New from your agent</span></span>
    ${la()}
  </div>
  ${na()}
</div>`,ra=()=>`
<section class="lp-hero" aria-labelledby="hero-title" data-clip="M1">
  <div class="lp-wrap">
    <div class="lp-hero-top">
      <h1 class="lp-hero-title" id="hero-title">Your agent plans. <br />You watch <br />and steer.</h1>
      <div class="lp-hero-side">
        <p class="lp-lead">Syncrel is a free viewer for the plans your coding agent keeps. The agent writes goals, scores, specs and progress as plain files in your repo. You open them as a live map, tables and a roadmap instead of a wall of markdown, then approve or redirect.</p>
        <div class="lp-actions">
          <a class="btn btn-primary btn-text lp-btn-lg" href="${te}"><span>Open your repo folder</span></a>
          <a class="btn btn-secondary btn-text lp-btn-lg" href="${Xe}"><span>See an example plan</span></a>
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
        <pre class="lp-code" aria-hidden="true"><code>${aa.map(ea).join("")}</code></pre>
      </div>
      ${oa()}
    </figure>
  </div>
</section>`,V=(e,a)=>`<div class="lp-panel-head"><span class="lp-panel-title">${r(e)}</span><span class="lp-panel-note">${r(a)}</span></div>`,fe=(e,a="")=>`<pre class="lp-code ${a}"><code>${e.map(s=>`<span class="lp-code-line" data-code-line>${s||" "}</span>`).join("")}</code></pre>`,ia=["## Status","Last done: 4.2 offline tile cache (a91c2e)","Current phase: 5   Blocked: none","","## Priorities","| feature        | reach | impact | conf | eff | score |","|----------------|-------|--------|------|-----|-------|","| offline maps   | 9000  | 2      | 0.8  | 7   | 2057  |","| trip sharing   | 4000  | 1      | 0.9  | 5   | 720   |","| elevation tips | 2500  | 1      | 0.5  | 3   | 417   |","","## Tasks","- [x] 4.1 tile download queue","- [x] 4.2 offline tile cache","- [ ] 4.3 cache eviction   (needs 4.2)","- [ ] 5.1 share link format","- [ ] 5.2 share preview card   (blocked?)"],K=(e,a,s,t)=>`
  <li class="lp-score-row" data-md-part="row">
    ${N("feature")}<span class="lp-score-name">${r(e)}</span>
    ${ue(a)}
    <span class="lp-bar" aria-hidden="true"><span style="width:${t}%" data-md-part="bar"></span></span>
    <span class="lp-score-value t-mono-12">${r(s)}</span>
  </li>`,pa=()=>`
  <div class="lp-panel lp-panel-strong" data-md-part="view">
    <div class="lp-panel-head"><span class="lp-panel-title">The same files in Syncrel</span>${B("lp-panel-note lp-stack-end",["nothing extra to write","Status block becomes progress","Table becomes a ranked list","Checklist shows what is blocked"].map((e,a)=>({html:r(e),attrs:`data-md-caption="${a}"`})))}</div>
    <div class="lp-md-view">
      <div class="lp-phase-head" data-md-part="phase"><span>Phase 4 · Offline maps</span><span class="lp-muted">2 of 3 done</span></div>
      <div class="lp-segments" aria-hidden="true" data-md-part="phase"><span class="is-done" data-md-seg="1"></span><span class="is-done" data-md-seg="2"></span><span></span></div>
      <ul class="lp-score-rows" aria-label="Features by score">
        ${K("Offline trail maps","active","2,057",100)}
        ${K("Shareable trip plans","planned","720",35)}
        ${K("Elevation tips","planned","417",20)}
      </ul>
      <ul class="lp-task-rows" aria-label="What is next">
        <li data-md-part="task">${N("deliverable")}<span>4.3 Cache eviction</span><span class="lp-state-good">waits on 4.2, now done</span></li>
        <li data-md-part="task">${N("deliverable")}<span>5.2 Share preview card</span><span class="lp-state-bad">blocked by 5.1</span></li>
      </ul>
    </div>
  </div>`,ca=[["status",10,66],["priorities",90,126],["tasks",230,126]],D=(e,a)=>`<div class="lp-benefit"><h3>${r(e)}</h3><p>${r(a)}</p></div>`,da=()=>`
<section class="lp-section" id="why-not-markdown" aria-labelledby="why-not-markdown-title" data-clip="M3">
  <div class="lp-wrap">
    ${L("why-not-markdown","Why not just a markdown file?","Markdown is great for prose. Plans are not prose: they are tables to sort, links to follow, scores to compare and progress to see at a glance.")}
    <div class="lp-two">
      <div class="lp-panel" data-md-part="file">
        ${V("PLAN.md today","what the agent leaves you")}
        <div class="lp-md-file">
          ${ca.map(([e,a,s])=>`<span class="lp-highlight lp-only-moving" style="top:${a}px;height:${s}px" data-md-hl="${e}" aria-hidden="true"></span>`).join("")}
          ${fe(ia.map(r),"lp-code-roomy")}
        </div>
      </div>
      ${pa()}
    </div>
    <div class="lp-benefits">
      ${D("Tables that sort and score","Scores recompute from their inputs, and you can see why each one is what it is.")}
      ${D("Diagrams that draw themselves","Relations become a map, not a list of arrows in a code block.")}
      ${D("Progress at a glance","Phases, blockers and what is next, without reading the whole file.")}
      ${D("Still plain text","Every view is backed by files that diff cleanly in git and read fine on GitHub.")}
    </div>
  </div>
</section>`,ha=['<span class="c-muted">flowchart</span> TD','  G1@{ shape: <span class="c-goal">circle</span>, label: "Grow weekly hikers" }','  F1@{ shape: <span class="c-feature">rect</span>, label: "Offline trail maps" }','  T1@{ shape: <span class="c-deliverable">hex</span>, label: "Tile cache" }','  R1@{ shape: <span class="c-feedback">flag</span>, label: "Map went blank" }',"",'  G1 <span class="c-muted">--&gt;</span> F1','  F1 <span class="c-muted">==&gt;</span> T1','  R1 <span class="c-feedback">-.-&gt;</span> F1'],x=(e,a,s,t)=>`
  <li data-mermaid-part="legend"><span class="lp-highlight lp-key-hl lp-only-moving" aria-hidden="true"></span><code class="${a}">${r(e)}</code><span class="lp-legend-arrow" aria-hidden="true">→</span><span class="lp-legend-to">${t?N(t):""}${r(s)}</span></li>`,ma=[{part:"goal",x:12,y:16,card:{id:"G1",type:"goal",title:"Grow weekly hikers",status:"active",metric:"Target 12k a week"}},{part:"feature",x:12,y:128,card:{id:"F1",type:"feature",title:"Offline trail maps",status:"active",metric:"7 person-weeks",score:{value:2057,level:5}}},{part:"feedback",x:256,y:128,card:{id:"R1",type:"feedback",title:"Map went blank.",source:"App store review"}},{part:"deliverable",x:12,y:244,card:{id:"T1",type:"deliverable",title:"Tile cache",status:"done",metric:"Sprint 12"}}],fa=()=>[k([116,98,16,36],'data-mermaid-edge="drives"',`<path class="lp-line" d="M124 105V125"/>${Y(124,125)}`),k([116,216,16,34],'data-mermaid-edge="handoff"','<path class="lp-line lp-line-handoff" d="M124 217V240"/><circle class="lp-dot lp-dot-ink" cx="124" cy="241" r="3"/>'),k([228,162,42,16],'data-mermaid-edge="signal"','<path class="lp-line lp-line-signal" d="M255 170H240"/><circle class="lp-dot" cx="238" cy="170" r="3"/>')].join(""),ga=()=>`
<section class="lp-section" id="mermaid" aria-labelledby="mermaid-title" data-clip="M4">
  <div class="lp-wrap">
    ${L("mermaid","Diagrams written as plain text, with Mermaid","Mermaid is a free, open-source way to describe a diagram in text. GitHub, Notion and most AI models already read and write it, so your agent needs nothing new to draw your plan, and the file still renders on GitHub without Syncrel.")}
    <div class="lp-mermaid">
      <div class="lp-panel lp-panel-sunken" data-mermaid-part="text">
        ${V("What the agent writes","example")}
        ${fe(ha)}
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
        <div class="lp-mermaid-map" tabindex="0" role="region" aria-label="The cards Syncrel draws">
          <div class="lp-mermaid-stage">
            ${fa()}
            ${ma.map(({card:e,x:a,y:s,part:t})=>`<div class="lp-place" style="left:${a}px;top:${s}px" data-mermaid-card="${t}">${pe(e)}</div>`).join("")}
          </div>
        </div>
      </figure>
    </div>
    <p class="lp-foot lp-foot-small lp-muted">Inside specs, the agent can also write sequence, state and Gantt diagrams. Syncrel loads the Mermaid renderer only when a spec uses one.</p>
  </div>
</section>`,g=(e,a="")=>`<span class="${e}"${a?` style="${a}"`:""}></span>`,H=e=>`<span class="lp-mini-card lp-mini-${e}">${g("lp-mini-glyph")}${g("lp-mini-line")}</span>`,z=e=>`<span class="lp-thumb-segs">${[0,1,2,3].map(a=>g(a<e?"is-done":"")).join("")}</span>`,S=(e,a=!1)=>g(a?"lp-line-w lp-line-ink":"lp-line-w",`width:${e}px`),ua={map:`<div class="lp-thumb-map">${H("goal")}${g("lp-mini-v")}${H("impact")}${g("lp-mini-fork")}<div class="lp-thumb-row">${H("feature")}${H("feature")}</div></div>`,fields:`<div class="lp-thumb-fields">${[100,70,45,25].map(e=>`<span class="lp-thumb-field">${g("lp-mini-glyph lp-mini-feature")}${g("lp-mini-line")}<span class="lp-bar">${g("",`width:${e}%`)}</span></span>`).join("")}</div>`,roadmap:`<div class="lp-thumb-roadmap">${[2,1,1].map(e=>`<span class="lp-thumb-col">${g("lp-thumb-col-head")}${H("feature").repeat(e)}</span>`).join("")}</div>`,spec:`<div class="lp-thumb-spec">${S(150)}${S(186)}${S(170)}<span class="lp-thumb-diagram"><span class="lp-thumb-blocks">${g("")}${g("")}${g("")}</span>${g("lp-thumb-arrow","margin-left:32px")}${g("lp-thumb-arrow","margin-left:102px")}</span></div>`,progress:`<div class="lp-thumb-progress">${S(90,!0)}${z(4)}${S(90,!0)}${z(2)}${S(90,!0)}${z(0)}<span class="lp-thumb-stuck">${g("lp-stuck-dot")}${S(70)}</span></div>`},G=(e,a,s)=>`
  <li class="lp-lens">
    <div class="lp-thumb" aria-hidden="true">${ua[e]}</div>
    <h3>${r(a)}</h3>
    <p>${r(s)}</p>
  </li>`,va=()=>`
<section class="lp-section" id="lenses" aria-labelledby="lenses-title">
  <div class="lp-wrap">
    ${L("lenses","Five ways to read the same plan","Every lens reads the same files. When the agent changes a score, the map, the roadmap and the progress view change with it.")}
    <ul class="lp-lenses">
      ${G("map","Map","Why each piece of work exists, from goal to what ships.")}
      ${G("fields","Fields","Scores with the math shown, sortable like a sheet.")}
      ${G("roadmap","Roadmap","Now, next and later, with blockers kept in order.")}
      ${G("spec","Spec","The decision in writing, with diagrams and reader polls.")}
      ${G("progress","Progress","What the agent did, what is next, and what is stuck.")}
    </ul>
  </div>
</section>`,Z=(e,a,s,t)=>`
  <li class="lp-way">
    <h3><span class="lp-num">${e}</span>${r(a)}</h3>
    <p>${r(s)}</p>
    <code class="lp-code-box">${t}</code>
  </li>`,wa=e=>e==="approved"?'<span class="lp-resolved lp-resolved-good"><span class="lp-state-dot"></span>Approved</span>':'<span class="lp-resolved lp-resolved-back"><span class="lp-state-dot"></span>Sent back · in review.md</span>',J=(e,a,s,t="")=>`
  <li class="lp-change" data-review-part="row">
    ${N(e)}<span class="lp-change-text">${r(a)}</span>
    <span class="lp-stack lp-stack-end lp-change-end"><span class="lp-change-actions" data-review-part="actions"><span class="lp-change-good">Looks good</span><span class="lp-change-back">Send back</span></span><span class="lp-only-moving" aria-hidden="true" data-review-part="resolved">${wa(s)}</span></span>${t}
  </li>`,$a="Where does 280 come from? Link the survey first.",ba=()=>`
  <div class="lp-note-bubble lp-only-moving" data-review-part="bubble" aria-hidden="true">
    <p class="lp-note-label">Your note to the agent</p>
    <p class="lp-note-text">${[...$a].map(e=>`<span data-review-char>${r(e)}</span>`).join("")}</p>
    <p class="lp-note-saved">Saved to <code>.syncrel/review.md</code></p>
  </div>`,ya=()=>`
<section class="lp-section" id="agents" aria-labelledby="agents-title" data-clip="M5">
  <div class="lp-wrap">
    ${L("agents","Works with the agent you already use","Claude Code, Codex, Cursor, Gemini CLI or anything else that can edit files. Syncrel adds no AI of its own and no bill: the thinking runs on the agent and subscription you already have.")}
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
        <div class="lp-changes-head">${ee("Your agent")}${B("lp-changes-count",[{html:"Changed since you looked · 3",attrs:'data-review-head="3"'},{html:"Changed since you looked · 1",attrs:'data-review-head="1"'},{html:"Changed since you looked · 2",attrs:'data-review-head="2"'},{html:"All caught up",attrs:'data-review-head="done"',className:"lp-caught-up"}])}<span class="lp-changes-all" data-review-part="all">Approve all</span></div>
        <ul>
          ${J("feature","New feature: Shareable trip plans","approved")}
          ${J("feature","Score: Elevation tips 417 → 280","sent-back",ba())}
          ${J("deliverable","Status: Offline tile cache → Done","approved")}
        </ul>
        ${he("right:103px;top:64.7px",'data-review-part="cursor"')}
      </figure>
    </div>
  </div>
</section>`,ka=()=>`
<section class="lp-cta" aria-labelledby="cta-title">
  <div class="lp-wrap lp-cta-inner">
    <div>
      <h2 class="lp-cta-title" id="cta-title">Give your agent a plan you can read.</h2>
      <p class="lp-cta-command"><code>npx syncrel init</code><span>adds .syncrel/ and a short note to AGENTS.md</span></p>
    </div>
    <div class="lp-cta-actions">
      <a class="btn lp-btn-lg lp-btn-light" href="${te}"><span>Open your repo folder</span></a>
      <a class="btn lp-btn-dark" href="${U}"><span>Read the docs</span></a>
    </div>
  </div>
</section>`,xa=e=>`
<footer class="lp-footer">
  <div class="lp-wrap lp-footer-inner">
    <p class="lp-footer-brand">${ce(18)}<strong>Syncrel</strong><span>Free and open source</span></p>
    <nav class="lp-footer-links" aria-label="Elsewhere">
      <a href="${q}">GitHub</a>
      <a href="${U}">Docs</a>
      <a href="${ze}">File format</a>
      <a href="${Ze}">Changelog</a>
      <span class="lp-muted">Built by <a class="lp-footer-author" href="${Je}">tanziro.com</a></span>
    </nav>
  </div>
  ${e}
</footer>`,Sa=(e=ve())=>`${Qe()}<main id="main">${ra()}${De()}${da()}${ga()}${va()}${ya()}${Ke()}${Be()}${ka()}</main>${xa(e)}`,X=document.getElementById("landing");X&&(X.innerHTML=Sa(),Te(X,Ce));
//# sourceMappingURL=landing-CzdjtjqB.js.map
