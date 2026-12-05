import"./modulepreload-polyfill-B5Qt9EMX.js";import{e as Os,a as Fs,U as Ns,D as Ds,I as Ws,Y as R,W as qs,b as nt,c as ot}from"./sync-AznNHUna.js";import{v as he,c as k,F as Us,a as bt,m as Fe,f as q,b as U,d as Fa,e as ge,S as be,g as Ne}from"./framework-manager-CMRvlUMY.js";import{D as Vs}from"./import-wrapper-prod-8CHk4DGR.js";import"./commonjs-helpers-Cpj98o6Y.js";const Hs=(e,t)=>e.entities.filter(s=>t.includes(s.id)).map(s=>{const n=typeof s.fields.priority=="string"?s.fields.priority:zs(s.fields.riceScore),r=typeof s.fields.riceScore=="number"?s.fields.riceScore:void 0;return{title:s.name,description:s.doc.trim()||`# ${s.name}

Imported from Syncrel.`,priority:js(n),labels:["Syncrel",n],metadata:{syncrelEntityId:s.id,framework:e.workspace.activeFramework,...r===void 0?{}:{riceScore:r}}}}),js=e=>e==="Urgent"||e==="High"?1:e==="Medium"?3:e==="Low"?4:2,zs=e=>typeof e!="number"?"Medium":e>=500?"High":e>=150?"Medium":"Low",rt="horizon",Bs=["now","next","later"],it={now:{label:"Now",description:"In flight or ready to commit."},next:{label:"Next",description:"Sequenced after the current push."},later:{label:"Later",description:"Parked until evidence or capacity improves."}},vt=e=>{const t=String(e??"").trim().toLowerCase().replace(/[\s_-]+/g,"-");return t==="now"||t==="h1"||t==="horizon-1"?"now":t==="later"||t==="h3"||t==="horizon-3"?"later":"next"},Ks=e=>it[e].label,Ys=e=>{const t={now:[],next:[],later:[]};for(const a of he(e))t[vt(a.fields[rt])].push(a);return Bs.map(a=>({horizon:a,label:it[a].label,description:it[a].description,entities:t[a]}))},Gs=(e,t,a=Date.now())=>{const s=k(e);return s.workspace.selectedEntityId=t,s.workspace.selectedRelationId=null,s.workspace.updatedAt=a,s},Zs=(e,t,a=Date.now())=>{const s=k(e),n=t?s.relations.some(r=>r.id===t):!1;return s.workspace.selectedRelationId=n?t:null,n&&(s.workspace.selectedEntityId=null),s.workspace.updatedAt=a,s},Xs=(e,t,a=Date.now())=>{const s=t.trim().replace(/\s+/g," ");if(!s)return e;const n=k(e);return n.workspace.name=s,n.workspace.updatedAt=a,n},Na=(e,t={},a=Date.now())=>{const s=k(e),n=t.name?.trim()||"New feature",r=t.type??"feature",i=yn(s,t.id??`${r}-${kt(n)}-${a}`),o={id:i,type:r,name:n,status:t.status??"planned",fields:{...s.workspace.activeFramework?{[Us]:s.workspace.activeFramework}:{},...t.fields??{}},doc:t.doc??`# ${n}

## Problem

## Scope
`,position:{x:Math.max(8,t.position?.x??220),y:Math.max(8,t.position?.y??160)},createdAt:a,updatedAt:a};return s.entities=[...s.entities,o],s.workspace.selectedEntityId=i,s.workspace.selectedRelationId=null,s.workspace.updatedAt=a,s},Js=(e,t,a=Date.now())=>{const s=k(e),n=new Set(s.relations.filter(r=>r.fromId===t||r.toId===t).map(r=>r.id));return s.entities=s.entities.filter(r=>r.id!==t),s.relations=s.relations.filter(r=>!n.has(r.id)),s.workspace.selectedEntityId===t&&(s.workspace.selectedEntityId=s.entities[0]?.id??null),s.workspace.selectedRelationId=s.workspace.selectedRelationId&&!n.has(s.workspace.selectedRelationId)?s.workspace.selectedRelationId:null,s.workspace.updatedAt=a,s},Qs=(e,t,a,s=Date.now())=>{const n=k(e);return n.entities=n.entities.map(r=>r.id!==t?r:{...r,name:a.name??r.name,type:a.type??r.type,status:a.status??r.status,doc:a.doc??r.doc,fields:{...r.fields,...a.fields??{}},updatedAt:s}),n.workspace.updatedAt=s,n},en=(e,t,a=Date.now())=>{const s=k(e),n=t.label.trim();if(!n)return s;const r=bn(s,t.key?.trim()||kt(n)),i=t.options?.map(d=>d.trim()).filter(Boolean),o=vn(t.type,t.defaultValue,i),l={key:r,label:n,type:t.type,...i&&i.length>0?{options:i}:{},...o!==void 0?{defaultValue:o}:{},...t.required?{required:!0}:{},...t.readonly||t.type==="computed"?{readonly:!0}:{},...t.description?.trim()?{description:t.description.trim()}:{}};return s.schema.fields=[...s.schema.fields.filter(d=>d.key!==r),l],s.entities=s.entities.map(d=>({...d,fields:{...d.fields,...o!==void 0&&d.fields[r]===void 0?{[r]:o}:{}},updatedAt:o!==void 0&&d.fields[r]===void 0?a:d.updatedAt})),s.workspace.updatedAt=a,s},tn=(e,t,a=Date.now())=>{const s=k(e);return s.workspace.frameworkWelcomeSeen=Array.from(new Set([...s.workspace.frameworkWelcomeSeen??[],t])),s.workspace.updatedAt=a,s},an=(e,t,a,s=Date.now())=>{const n=k(e);return n.entities=n.entities.map(r=>r.id===t?{...r,position:{x:a.x,y:a.y},updatedAt:s}:r),n.workspace.updatedAt=s,n},sn=(e,t,a,s=Date.now())=>{const n=vt(a),r=k(e);let i=!1;return r.entities=r.entities.map(o=>o.id!==t||o.fields[rt]===n?o:(i=!0,{...o,fields:{...o.fields,[rt]:n},updatedAt:s})),i?(r.workspace.updatedAt=s,r):e},nn=(e,t,a=Date.now())=>{const s=k(e),n=`rel-${t.fromId}-${t.toId}-${t.type}`,r={id:n,fromId:t.fromId,toId:t.toId,type:t.type,label:t.label,createdAt:a};return s.relations=[...s.relations.filter(i=>i.id!==n),r],s.workspace.updatedAt=a,s},on=(e,t,a,s=Date.now())=>{const n=k(e);return n.relations=n.relations.map(r=>r.id!==t?r:{...r,type:a.type??r.type,label:a.label??r.label}),n.workspace.updatedAt=s,n},rn=(e,t,a=Date.now())=>{const s=k(e);return s.relations=s.relations.filter(n=>n.id!==t),s.workspace.selectedRelationId===t&&(s.workspace.selectedRelationId=null),s.workspace.updatedAt=a,s},cn=(e,t,a=Date.now())=>{const s=k(e);return s.entities=s.entities.map(n=>{if(n.id!==t)return n;const r=n.polls??[],i=wn(r.map(o=>o.id),a);return{...n,polls:[...r,{id:i,question:"What should readers vote on?",options:[{id:`${i}-option-1`,label:"Option 1"},{id:`${i}-option-2`,label:"Option 2"}],votes:[],createdAt:a,updatedAt:a}],updatedAt:a}}),s.workspace.updatedAt=a,s},ln=(e,t,a,s,n=Date.now())=>fe(e,t,a,n,r=>({...r,question:s,updatedAt:n})),dn=(e,t,a,s,n,r=Date.now())=>fe(e,t,a,r,i=>({...i,options:i.options.map(o=>o.id===s?{...o,label:n}:o),updatedAt:r})),pn=(e,t,a,s=Date.now())=>fe(e,t,a,s,n=>{const r=n.options.length+1;return{...n,options:[...n.options,{id:gn(n.options.map(i=>i.id),a,r),label:`Option ${r}`}],updatedAt:s}}),un=(e,t,a,s,n=Date.now())=>fe(e,t,a,n,r=>r.options.length<=2?r:{...r,options:r.options.filter(i=>i.id!==s),votes:r.votes.filter(i=>i.optionId!==s),updatedAt:n}),mn=(e,t,a,s=Date.now())=>{const n=k(e);return n.entities=n.entities.map(r=>r.id===t?{...r,polls:(r.polls??[]).filter(i=>i.id!==a),updatedAt:s}:r),n.workspace.updatedAt=s,n},hn=(e,t,a,s,n,r=Date.now())=>fe(e,t,a,r,i=>{if(!i.options.some(l=>l.id===s))return i;const o=n.trim();return!o||i.votes.some(l=>l.viewerId===o)?i:{...i,votes:[...i.votes,{viewerId:o,optionId:s,votedAt:r}],updatedAt:r}}),fn=(e,t,a=Date.now())=>{const s=t.text.trim();if(!s)return e;const n=k(e),r={id:`chat-${a}`,author:t.author.trim()||"Guest",text:s,createdAt:a};return n.chat=[...n.chat??[],r].slice(-100),n.workspace.updatedAt=a,n},fe=(e,t,a,s,n)=>{const r=k(e);let i=!1;return r.entities=r.entities.map(o=>{if(o.id!==t)return o;const l=o.polls??[];let d=!1;const p=l.map(u=>{if(u.id!==a)return u;const m=n(u);return m!==u&&(i=!0,d=!0),m});return d?{...o,polls:p,updatedAt:s}:o}),i&&(r.workspace.updatedAt=s),r},kt=e=>e.trim().toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"")||"entity",yn=(e,t)=>{const a=new Set(e.entities.map(n=>n.id));if(!a.has(t))return t;let s=2;for(;a.has(`${t}-${s}`);)s+=1;return`${t}-${s}`},wn=(e,t)=>{const a=new Set(e),s=`poll-${t}`;if(!a.has(s))return s;let n=2;for(;a.has(`${s}-${n}`);)n+=1;return`${s}-${n}`},gn=(e,t,a)=>{const s=new Set(e),n=`${t}-option-${a}`;if(!s.has(n))return n;let r=a+1;for(;s.has(`${t}-option-${r}`);)r+=1;return`${t}-option-${r}`},bn=(e,t)=>{const s=kt(t).replaceAll("-","_")||"field",n=new Set(["name","status","type",...e.schema.fields.map(i=>i.key)]);if(!n.has(s))return s;let r=2;for(;n.has(`${s}_${r}`);)r+=1;return`${s}_${r}`},vn=(e,t,a)=>{if(t==null||t==="")return e==="boolean"?!1:void 0;if(e==="number"||e==="currency"||e==="percent"){const s=Number(t);return Number.isFinite(s)?s:void 0}if(e==="boolean")return t===!0||t==="true"||t==="on";if(e==="select"){const s=String(t);return a?.includes(s)?s:a?.[0]??s}return e==="multi-select"?Array.isArray(t)?t.map(String).filter(Boolean):String(t).split(",").map(s=>s.trim()).filter(Boolean):String(t)},kn=new Set(bt.flatMap(e=>e.fields.map(t=>t.key))),Ae=e=>{const t=Fe(e),a=t.workspace.activeFramework;if(!a)return aa(t.schema.fields);const s=new Map(t.schema.fields.map(i=>[i.key,i])),n=q(a).fields.map(i=>({...i,...s.get(i.key)})),r=t.schema.fields.filter(i=>!kn.has(i.key));return aa([...n,...r])},aa=e=>{const t=new Map;for(const a of e)t.set(a.key,a);return Array.from(t.values())},St=["id","type","name","status","doc","positionX","positionY"],$t=new Set(St),Sn=["goal","actor","impact","feature","note","feedback","deliverable"],$n=["active","planned","done","archived"],En=(e,t=[])=>{const a=t.length>0?new Set(t):null,s=a?e.entities.filter(r=>a.has(r.id)):e.entities,n=_n(e,s);return Da(s,n)},xn=(e,t=null)=>{const a=Fe(e),s=U(a),n=Pn(s),r=Mn(s.entities,n,t);return Da(r,n)},Da=(e,t)=>[[...St,...t],...e.map(n=>[n.id,n.type,n.name,n.status,n.doc,String(n.position.x),String(n.position.y),...t.map(r=>In(n.fields[r]))])].map(n=>n.map(Cn).join(",")).join(`
`),An=(e,t,a=Date.now())=>{const s=Ln(t).filter(l=>l.some(d=>d.trim()!==""));if(s.length<=1)return e;const n=s[0].map(l=>l.trim()),r=n.filter(l=>l&&!$t.has(l)),i=Dn(e,r,s.slice(1),n);let o=k(e);return o.schema.fields=Wn(o.schema.fields,i),s.slice(1).forEach((l,d)=>{const p=Rn(n,l),u=p.name?.trim()||"Imported entity",m={x:oa(p.positionX,180+d*28),y:oa(p.positionY,160+d*28)},f=Object.fromEntries(r.filter(h=>p[h]?.trim()!=="").map(h=>[h,Nn(p[h]??"",i.get(h)?.type)]));o=Na(o,{id:p.id?.trim()||void 0,type:On(p.type),name:u,status:Fn(p.status),doc:p.doc?.trim()||`# ${u}
`,position:m,fields:f},a+d)}),o.workspace.updatedAt=a,o},_n=(e,t)=>{const a=[],s=n=>{!$t.has(n)&&!a.includes(n)&&a.push(n)};return e.schema.fields.forEach(n=>s(n.key)),t.forEach(n=>Object.keys(n.fields).forEach(s)),a},Pn=e=>{const t=[],a=s=>{!$t.has(s)&&!t.includes(s)&&t.push(s)};return Ae(e).forEach(s=>a(s.key)),e.entities.forEach(s=>Object.keys(s.fields).forEach(a)),t},Mn=(e,t,a)=>{if(!a||!new Set([...St,...t]).has(a.key))return e;const n=a.direction==="desc"?-1:1;return e.map((r,i)=>({entity:r,index:i})).sort((r,i)=>{const o=sa(r.entity,a.key),l=sa(i.entity,a.key),d=Wa(o,l);if(d!==0)return d;const p=Tn(o,l);return p!==0?p*n:r.index-i.index}).map(r=>r.entity)},sa=(e,t)=>t==="id"?e.id:t==="type"?e.type:t==="name"?e.name:t==="status"?e.status:t==="doc"?e.doc:t==="positionX"?e.position.x:t==="positionY"?e.position.y:e.fields[t],Tn=(e,t)=>{const a=Wa(e,t);if(a!==0)return a;if(na(e)&&na(t))return 0;if(typeof e=="number"&&typeof t=="number")return e-t;if(typeof e=="boolean"&&typeof t=="boolean")return Number(e)-Number(t);const s=typeof e=="string"&&e.trim()!==""?Number(e):NaN,n=typeof t=="string"&&t.trim()!==""?Number(t):NaN;return Number.isFinite(s)&&Number.isFinite(n)?s-n:String(e).localeCompare(String(t),void 0,{numeric:!0,sensitivity:"base"})},Wa=(e,t)=>{const a=e==null||e==="",s=t==null||t==="";return a&&s?0:a?1:s?-1:0},na=e=>e==null||e==="",Cn=e=>/[",\n\r]/.test(e)?`"${e.replaceAll('"','""')}"`:e,In=e=>e==null?"":typeof e=="boolean"?e?"true":"false":String(e),Ln=e=>{const t=[];let a=[],s="",n=!1;for(let r=0;r<e.length;r+=1){const i=e[r],o=e[r+1];if(n){i==='"'&&o==='"'?(s+='"',r+=1):i==='"'?n=!1:s+=i;continue}i==='"'&&s===""?n=!0:i===","?(a.push(s),s=""):i===`
`?(a.push(s),t.push(a),a=[],s=""):i==="\r"?(o===`
`&&(r+=1),a.push(s),t.push(a),a=[],s=""):s+=i}return a.push(s),t.push(a),t},Rn=(e,t)=>Object.fromEntries(e.map((a,s)=>[a,t[s]??""])),On=e=>{const t=e?.trim();return t&&Sn.includes(t)?t:"feature"},Fn=e=>{const t=e?.trim();return t&&$n.includes(t)?t:"planned"},oa=(e,t)=>{const a=Number(e);return Number.isFinite(a)?a:t},Nn=(e,t)=>{const a=e.trim();if(t==="boolean")return/^(true|yes|1)$/i.test(a);if(t==="number"||t==="currency"||t==="percent"||t==="computed"){const n=Number(a);return Number.isFinite(n)?n:a}if(/^(true|false)$/i.test(a))return/^true$/i.test(a);const s=Number(a);return a!==""&&Number.isFinite(s)?s:e},Dn=(e,t,a,s)=>{const n=new Map(e.schema.fields.map(i=>[i.key,i])),r=new Map;return t.forEach(i=>{const o=n.get(i);if(o){r.set(i,o);return}const l=a.map(d=>d[s.indexOf(i)]??"").filter(d=>d.trim()!=="");r.set(i,{key:i,label:Un(i),type:qn(l)})}),r},Wn=(e,t)=>{const a=new Set(e.map(n=>n.key)),s=Array.from(t.values()).filter(n=>!a.has(n.key));return[...e,...s]},qn=e=>e.length>0&&e.every(t=>/^(true|false|yes|no|0|1)$/i.test(t.trim()))?"boolean":e.length>0&&e.every(t=>Number.isFinite(Number(t)))?"number":"text",Un=e=>e.replace(/([a-z0-9])([A-Z])/g,"$1 $2").replace(/[_-]+/g," ").replace(/\b\w/g,t=>t.toUpperCase()),$=17193e8,ra=()=>({version:1,workspace:{id:"workspace-syncrel-start",name:"Syncrel Product Strategy",room:"syncrel-start",activeFramework:"rice",enabledFrameworks:["rice","story-map","revenue"],frameworkWelcomeSeen:["rice","story-map","revenue"],selectedEntityId:"feature-usage-billing",selectedRelationId:null,updatedAt:$},schema:{fields:[{key:"reach",label:"Reach",type:"number"},{key:"impact",label:"Impact",type:"number"},{key:"confidence",label:"Confidence",type:"percent"},{key:"effort",label:"Effort",type:"number"},{key:"riceScore",label:"RICE",type:"computed",readonly:!0},{key:"contractValue",label:"Contract Value",type:"currency"},{key:"priorityVotes",label:"Priority Votes",type:"number"},{key:"horizon",label:"Roadmap",type:"select",options:["now","next","later"],defaultValue:"next"}],relationTypes:[{key:"drives",label:"drives",inverseLabel:"driven by"},{key:"blocked-by",label:"blocked by",inverseLabel:"blocks"},{key:"signal-origin",label:"signal origin",inverseLabel:"originates signal"}]},entities:[{id:"goal-enterprise-growth",type:"goal",name:"Expand enterprise revenue",status:"active",fields:{frameworkCanvas:"rice",owner:"Strategy",horizon:"now"},doc:`# Expand enterprise revenue

## Context
Grow annual recurring revenue by packaging capabilities that reduce enterprise procurement friction.

## Measure
Pipeline influenced, expansion conversion, implementation confidence.`,position:{x:110,y:130},createdAt:$,updatedAt:$},{id:"feature-usage-billing",type:"feature",name:"Usage-based billing",status:"planned",fields:{reach:12e3,impact:2,confidence:80,effort:24,valueScore:19200,riceScore:800,contractValue:12e4,clientUrgency:"High",impactScore:5,priorityVotes:0,priority:"High",frameworkCanvas:"rice",horizon:"now"},doc:`# Usage-based billing

## Problem
Enterprise customers need metered billing events before they can expand usage-based contracts.

## Scope
- Emit usage events from workspace activity
- Produce auditable billing summaries
- Export usage history for customer finance teams

## Open Questions
- Should invoice previews live in Syncrel or the billing system?
- Which events are legally billable in regulated enterprise contracts?`,position:{x:430,y:190},createdAt:$,updatedAt:$},{id:"feature-linear-export",type:"feature",name:"Linear-ready engineering export",status:"active",fields:{reach:6500,impact:1.5,confidence:90,effort:12,valueScore:8775,riceScore:731.25,contractValue:8e4,clientUrgency:"Medium",impactScore:3,priorityVotes:0,priority:"High",frameworkCanvas:"rice",horizon:"next"},doc:`# Linear-ready engineering export

## Problem
Product teams need to hand off approved strategy items without rewriting context into delivery tickets.

## Scope
- Generate Linear-compatible JSON
- Include Syncrel entity IDs in metadata
- Preserve PRD summary, labels, and priority`,position:{x:720,y:330},createdAt:$,updatedAt:$},{id:"feature-inline-polls",type:"feature",name:"Inline spec polls",status:"planned",fields:{reach:4200,impact:1,confidence:70,effort:8,valueScore:2940,riceScore:367.5,contractValue:45e3,clientUrgency:"High",impactScore:4,priorityVotes:0,priority:"Medium",frameworkCanvas:"rice",horizon:"later"},doc:`# Inline spec polls

## Problem
Readers should be able to vote on open questions while they are inside the spec, instead of leaving the document for a separate form.

## Scope
- Add polls directly inside the spec writing surface
- Let each unique viewer vote once per poll
- Show lightweight results beside the poll`,polls:[{id:"poll-inline-spec-priority",question:"Which inline polling behavior should ship first?",options:[{id:"poll-inline-spec-priority-option-1",label:"One vote per viewer"},{id:"poll-inline-spec-priority-option-2",label:"Anonymous result sharing"}],votes:[],createdAt:$,updatedAt:$}],position:{x:430,y:510},createdAt:$,updatedAt:$}],relations:[{id:"rel-goal-enterprise-growth-feature-usage-billing-drives",fromId:"goal-enterprise-growth",toId:"feature-usage-billing",type:"drives",label:"drives",createdAt:$},{id:"rel-feature-usage-billing-feature-linear-export-blocked-by",fromId:"feature-usage-billing",toId:"feature-linear-export",type:"blocked-by",label:"needs handoff",createdAt:$}]});class Vn extends Vs{snapshots;constructor(){super("syncrel"),this.version(1).stores({snapshots:"++id, room, savedAt"})}}const Q=new Vn,qa=async(e,t)=>{await Q.snapshots.add({room:e,state:t,savedAt:Date.now()});const a=await Q.snapshots.where("room").equals(e).reverse().offset(20).toArray();a.length>0&&await Q.snapshots.bulkDelete(a.map(s=>s.id).filter(s=>typeof s=="number"))},Hn=async e=>(await Q.snapshots.where("room").equals(e).reverse().first())?.state??null,Et=async()=>{const e=await Q.snapshots.orderBy("savedAt").reverse().toArray(),t=new Map;for(const a of e)t.has(a.room)||t.set(a.room,{room:a.room,name:a.state.workspace.name,savedAt:a.savedAt});return Array.from(t.values())},jn=async e=>{await Q.snapshots.where("room").equals(e).delete(),await zn(`syncrel:${e}`)},zn=e=>new Promise(t=>{if(typeof indexedDB>"u"){t();return}const a=indexedDB.deleteDatabase(e);a.onsuccess=()=>t(),a.onerror=()=>t(),a.onblocked=()=>t()}),ia="syncrel-awareness-v1",Bn=3e4,Kn=1e4;class Yn{constructor(t,a,s){this.url=t,this.room=a,this.doc=s,this.connect()}socket=null;subscribed=!1;reconnectTimer=null;presenceTimer=null;disposed=!1;status="connecting";statusListeners=new Set;presenceListeners=new Set;peers=new Map;localPresence=null;onDocUpdate=(t,a)=>{if(a===this)return;const s=this.socket;s&&s.readyState===WebSocket.OPEN&&s.send(t)};getStatus(){return this.status}subscribeStatus(t){return this.statusListeners.add(t),t(this.status),()=>this.statusListeners.delete(t)}subscribePresence(t){return this.presenceListeners.add(t),t(),()=>this.presenceListeners.delete(t)}setLocalPresence(t){this.localPresence=t?{...t,updatedAt:Date.now()}:null,this.sendPresence(),this.emitPresence()}presenceUsers(){return this.pruneStalePresence(),[...this.localPresence&&this.status==="open"?[{...this.localPresence,local:!0}]:[],...Array.from(this.peers.values()).sort((t,a)=>t.name.localeCompare(a.name))]}connect(){if(!this.disposed){this.setStatus("connecting");try{const t=this.url.includes("?")?"&":"?",a=new WebSocket(`${this.url}${t}room=${encodeURIComponent(this.room)}`);a.binaryType="arraybuffer",this.socket=a,a.onopen=()=>{this.setStatus("open"),a.send(Os(this.doc)),this.sendPresence(),this.startPresenceHeartbeat(),this.subscribed||(this.doc.on("update",this.onDocUpdate),this.subscribed=!0)},a.onmessage=s=>{if(typeof s.data=="string"){this.applyPresenceMessage(s.data);return}s.data instanceof ArrayBuffer&&Fs(this.doc,new Uint8Array(s.data),this)},a.onclose=()=>{this.teardownSocket(),this.setStatus("closed"),this.scheduleReconnect()},a.onerror=()=>{a.close()}}catch{this.socket=null,this.setStatus("closed"),this.scheduleReconnect()}}}scheduleReconnect(){this.disposed||this.reconnectTimer!==null||(this.reconnectTimer=window.setTimeout(()=>{this.reconnectTimer=null,this.connect()},2e3))}teardownSocket(){this.stopPresenceHeartbeat(),this.peers.size>0&&(this.peers.clear(),this.emitPresence()),this.subscribed&&(this.doc.off("update",this.onDocUpdate),this.subscribed=!1)}sendPresence(t=this.localPresence,a=this.localPresence?.id??""){const s=this.socket;if(!s||s.readyState!==WebSocket.OPEN)return;const n={type:ia,clientId:a,state:t};s.send(JSON.stringify(n))}applyPresenceMessage(t){let a=null;try{const n=JSON.parse(t);n.type===ia&&typeof n.clientId=="string"&&(a=n)}catch{return}if(!a||!a.clientId||a.clientId===this.localPresence?.id)return;if(!Gn(a.state)){this.peers.delete(a.clientId),this.emitPresence();return}const s=!this.peers.has(a.clientId);this.peers.set(a.clientId,{...a.state,id:a.clientId,updatedAt:Date.now(),local:!1}),s&&this.sendPresence(),this.emitPresence()}startPresenceHeartbeat(){this.presenceTimer===null&&(this.presenceTimer=window.setInterval(()=>{this.pruneStalePresence(),this.sendPresence()},Kn))}stopPresenceHeartbeat(){this.presenceTimer!==null&&(window.clearInterval(this.presenceTimer),this.presenceTimer=null)}pruneStalePresence(){const t=Date.now()-Bn;let a=!1;for(const[s,n]of this.peers)n.updatedAt<t&&(this.peers.delete(s),a=!0);a&&this.emitPresence()}emitPresence(){for(const t of this.presenceListeners)t()}setStatus(t){if(this.status!==t){this.status=t;for(const a of this.statusListeners)a(t)}}destroy(){this.disposed=!0,this.reconnectTimer!==null&&(window.clearTimeout(this.reconnectTimer),this.reconnectTimer=null);const t=this.localPresence?.id??"";this.localPresence=null,this.sendPresence(null,t),this.teardownSocket(),this.socket&&(this.socket.onclose=null,this.socket.close(),this.socket=null),this.setStatus("closed"),this.statusListeners.clear(),this.presenceListeners.clear()}}const Gn=e=>{if(!e||typeof e!="object")return!1;const t=e;return typeof t.id=="string"&&typeof t.name=="string"&&typeof t.color=="string"&&/^#[0-9a-fA-F]{6}$/.test(t.color)&&(typeof t.selectedEntityId=="string"||t.selectedEntityId===null)&&typeof t.updatedAt=="number"},ca="abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789",xt="vote",Ua="choice",At="voteEntity",_t="votePoll",Pt="voteOption",O="https://syncrel.local/",_e=(e=24)=>{const t=new Uint8Array(e);if(typeof crypto<"u"&&crypto.getRandomValues)crypto.getRandomValues(t);else for(let a=0;a<t.length;a+=1)t[a]=Math.floor(Math.random()*256);return Array.from(t,a=>ca[a%ca.length]).join("")},V=(e=_e(22))=>`syncrel-${e}`,Mt=()=>({editKey:`edit_${_e()}`,viewKey:`view_${_e()}`}),Zn=(e=window.location.href,t=Mt())=>{const a=new URL(e),s=a.searchParams.get("access"),n=a.searchParams.get("share");return{editKey:s==="edit"&&n?n:t.editKey,viewKey:s==="view"&&n?n:t.viewKey}},la=(e,t=Mt())=>{if(e.workspace.share?.editKey&&e.workspace.share.viewKey)return e;const a=k(e);return a.workspace.share={editKey:e.workspace.share?.editKey||t.editKey,viewKey:e.workspace.share?.viewKey||t.viewKey},a},Pe=(e,t,a=window.location.href,s)=>{const n=new URL(a);n.searchParams.set("room",e),n.searchParams.set("access",t);const r=t==="view"?s?.viewKey:s?.editKey;return r&&n.searchParams.set("share",r),n.toString()},Xn=(e,t,a,s=H())=>{const n=e.entities.find(i=>i.id===t)??null,r=n?.polls?.find(i=>i.id===a)??null;return!n||!r||r.options.length===0?null:ro(e,n,r,s)},Jn=(e,t,a,s=H())=>{const n=Xn(e,t,a,s);if(!n)return"";const r=new URL(s,O);return r.search="",r.hash="",r.searchParams.set(xt,Va(n)),r.toString()},Va=e=>lo(JSON.stringify(e)),Qn=e=>{if(!e)return null;try{const t=JSON.parse(po(e));if(co(t))return t}catch{return null}return null},Ha=(e=H())=>{try{return Qn(new URL(e,O).searchParams.get(xt))}catch{return null}},eo=(e=H())=>{try{return new URL(e,O).searchParams.get(Ua)}catch{return null}},to=(e,t,a=H())=>{const s=new URL(a,O);return s.searchParams.set(xt,Va(e)),s.searchParams.set(Ua,t),s.toString()},ao=(e,t)=>{const a=new URL(e.backHref,O);return a.searchParams.set(At,e.entityId),a.searchParams.set(_t,e.pollId),a.searchParams.set(Pt,t),a.toString()},so=(e=H())=>{try{const t=new URL(e,O).searchParams,a=t.get(At),s=t.get(_t),n=t.get(Pt);return!a||!s||!n?null:{entityId:a,pollId:s,optionId:n}}catch{return null}},no=(e=H())=>{const t=new URL(e,O);return t.searchParams.delete(At),t.searchParams.delete(_t),t.searchParams.delete(Pt),t.toString()},ja=(e=window.location.href,t)=>{const a=new URL(e),s=a.searchParams.get("access");if(s==="view")return"view";if(s!=="edit")return"edit";const n=t?.workspace.share?.editKey;return n&&a.searchParams.get("share")===n?"edit":"view"},oo=(e=window.location.href)=>new URL(e).searchParams.has("access"),ro=(e,t,a,s)=>({version:1,room:e.workspace.room,entityId:t.id,pollId:a.id,title:t.name,excerpt:io(t.doc,t.name),question:a.question,options:a.options.map(n=>({id:n.id,label:n.label})),backHref:Pe(e.workspace.room,"view",s,e.workspace.share)}),io=(e,t)=>{const a=e.replace(/^#{1,6}\s+/gm,"").replace(/^[-*]\s+/gm,"").replace(/\s+/g," ").trim()||t;return a.length>260?`${a.slice(0,257).trimEnd()}...`:a},co=e=>e.version===1&&typeof e.room=="string"&&typeof e.entityId=="string"&&typeof e.pollId=="string"&&typeof e.title=="string"&&typeof e.excerpt=="string"&&typeof e.question=="string"&&typeof e.backHref=="string"&&Array.isArray(e.options)&&e.options.length>0&&e.options.every(t=>{const a=t;return!!(a&&typeof a.id=="string"&&typeof a.label=="string")}),H=()=>typeof window>"u"?O:window.location.href,lo=e=>{const t=new TextEncoder().encode(e);let a="";for(const s of t)a+=String.fromCharCode(s);return btoa(a).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"")},po=e=>{const t=e.replaceAll("-","+").replaceAll("_","/"),a=t.padEnd(Math.ceil(t.length/4)*4,"="),s=atob(a),n=Uint8Array.from(s,r=>r.charCodeAt(0));return new TextDecoder().decode(n)},De=[{id:"feature-prioritization",label:"Feature prioritization",workspaceName:"Feature Prioritization",description:"RICE scoring canvas for comparing product bets.",frameworkId:"rice"},{id:"story-map",label:"Story map",workspaceName:"Story Map",description:"Journey lanes and release slices for planning scope.",frameworkId:"story-map"},{id:"revenue-expansion",label:"Revenue-expansion review",workspaceName:"Revenue-Expansion Review",description:"Pipeline-weighted opportunity review for enterprise growth.",frameworkId:"revenue"}],za=new Map(De.map(e=>[e.id,e])),uo=e=>za.get(e)??De[0],mo=e=>za.has(e)?e:null,ho=(e=window.location.href)=>{const t=new URL(e);return mo(t.searchParams.get("template"))},Ba=(e,t=V())=>`?room=${encodeURIComponent(t)}&template=${encodeURIComponent(e)}`,fo=(e,t=V(),a=Date.now())=>{const s=uo(e),n={version:1,workspace:{id:`workspace-${t}`,name:s.workspaceName,room:t,activeFramework:null,enabledFrameworks:[],frameworkWelcomeSeen:[s.frameworkId],selectedEntityId:null,selectedRelationId:null,updatedAt:a},entities:[],relations:[],schema:{fields:[],relationTypes:[]}},r=new Fa().applyTemplate(n,s.frameworkId);return{...r,workspace:{...r.workspace,id:`workspace-${t}`,name:s.workspaceName,room:t,frameworkWelcomeSeen:Array.from(new Set([...r.workspace.frameworkWelcomeSeen??[],s.frameworkId])),updatedAt:a}}},yo=e=>Math.max(1,Math.round(e)),Ka=e=>{const t=yo(e.activeUserCount);return e.online?e.transportEnabled?e.connected?{kind:"live",label:`Live · ${t} online`,title:"Live sync active",description:"Changes are saved locally first, then shared with connected peers for this room.",activeUserCount:t}:{kind:"connecting",label:"Connecting…",title:e.connecting?"Connecting to live sync":"Live sync waiting",description:"Syncrel is looking for a live sync transport. Your local copy keeps working while it connects.",activeUserCount:t}:{kind:"local",label:"Local only",title:"Local-first workspace",description:"This workspace is saved in this browser. Live peer sync is off for this room.",activeUserCount:t}:{kind:"offline",label:"Offline copy",title:"Offline copy",description:"This workspace is saved in your browser. Live sync will retry when the network is back.",activeUserCount:t}},wo=async(e,t={})=>{const a=t.share?.trim();if(!a)return null;const s=t.access??"view",n=Ct(t);try{const r=await n(vo(e,s,a),{method:"GET",headers:{Accept:"application/json"}});if(r.ok&&qe(r))return(await r.json()).snapshot??null;if(!It(r))return null}catch{}return So(e,s,a,n)},go=async(e,t={})=>{const a=t.share?.trim()||e.workspace.share?.editKey;if(!a)return;const s=Ct(t);try{const n=await s(`/api/rooms/${encodeURIComponent(e.workspace.room)}`,{method:"PUT",headers:We(),body:JSON.stringify({access:"edit",share:a,state:e})});if(Ya(n))return;if(!It(n)){await Ue(n);return}}catch{}await $o(e,a,s)},bo=async(e,t,a={})=>{const s=a.share?.trim();if(!s)return;const n=a.access??"view",r=Ct(a);try{const i=await r(`/api/rooms/${encodeURIComponent(e)}/votes`,{method:"POST",headers:We(),body:JSON.stringify({access:n,share:s,vote:t})});if(Ya(i))return;if(!It(i)){await Ue(i);return}}catch{}await Eo(e,t,n,s,r)},da=e=>{const t=new URL(ko());return{access:t.searchParams.get("access")==="edit"?"edit":"view",share:t.searchParams.get("share")}},vo=(e,t,a)=>`/api/rooms/${encodeURIComponent(e)}?${new URLSearchParams({access:t,share:a}).toString()}`,Tt=(e,t)=>`/save.php?${new URLSearchParams({room:e,...t}).toString()}`,We=()=>({Accept:"application/json","Content-Type":"application/json"}),Ct=e=>e.fetcher??fetch,ko=()=>typeof window<"u"&&window.location?.href?window.location.href:"http://localhost/",So=async(e,t,a,s)=>{try{const n=await s(Tt(e,{access:t,share:a}),{method:"GET",headers:{Accept:"application/json"}});return!n.ok||!qe(n)?null:(await n.json()).snapshot??null}catch{return null}},$o=async(e,t,a)=>{try{const s=await a(Tt(e.workspace.room,{mode:"snapshot"}),{method:"POST",headers:We(),body:JSON.stringify({access:"edit",share:t,state:e})});await Ue(s)}catch{}},Eo=async(e,t,a,s,n)=>{try{const r=await n(Tt(e,{mode:"vote"}),{method:"POST",headers:We(),body:JSON.stringify({access:a,share:s,vote:t})});await Ue(r)}catch{}},qe=e=>e.headers.get("Content-Type")?.toLowerCase().includes("application/json")??!1,Ya=e=>e.ok&&(e.status===204||qe(e)),It=e=>e.status===404||e.status===405||e.status>=500||e.ok&&e.status!==204&&!qe(e),Ue=async e=>{e.ok||await e.text().catch(()=>"")},Ke="state",ve="storageVersion",xo="syncrel:workspace",Ao="syncrel:entities",_o="syncrel:entity-order",Po="syncrel:relations",Mo="syncrel:schema",To="syncrel:chat",Co=8e3,pa=e=>e;class Lt{doc;root;workspaceMap;entitiesMap;entityOrderArray;relationsArray;schemaMap;chatArray;persistence;webrtc;awareness;websocket;undoManager;readOnly;listeners=new Set;presenceListeners=new Set;presenceUserListeners=new Set;syncStatusListeners=new Set;frameworkManager=new Fa;localPresence=qo();snapshotTimer=null;remoteSnapshotTimer=null;browserOnline=typeof navigator>"u"?!0:navigator.onLine;webrtcConnected=!1;websocketStatus="closed";unsubscribeWebsocketStatus=null;unsubscribeWebsocketPresence=null;onPresenceChange=()=>{this.emitPresence(),this.emitPresenceUsers(),this.emitSyncStatus()};onWebrtcStatus=t=>{this.webrtcConnected=t.connected,this.emitSyncStatus()};onWebrtcPeers=()=>this.emitSyncStatus();onOnlineChange=()=>{this.browserOnline=typeof navigator>"u"?!0:navigator.onLine,this.emitSyncStatus()};onDocChange=()=>{this.updateLocalPresence(),this.emit()};constructor(t,a,s,n,r={}){this.doc=t,this.root=this.doc.getMap("syncrel"),this.workspaceMap=this.doc.getMap(xo),this.entitiesMap=this.doc.getMap(Ao),this.entityOrderArray=this.doc.getArray(_o),this.relationsArray=this.doc.getArray(Po),this.schemaMap=this.doc.getMap(Mo),this.chatArray=this.doc.getArray(To),this.persistence=a,this.webrtc=s,this.awareness=s?.awareness??null,this.websocket=n,this.readOnly=r.readOnly===!0;const i=pa(s);this.webrtcConnected=i?.connected??!1,this.websocketStatus=n?.getStatus()??"closed",this.undoManager=new Ns([this.workspaceMap,this.entitiesMap,this.entityOrderArray,this.relationsArray,this.schemaMap,this.chatArray],{captureTimeout:0}),this.migrateLegacyStorageIfNeeded(),this.doc.on("update",this.onDocChange),this.updateLocalPresence(),this.awareness?.on("change",this.onPresenceChange),i?.on("status",this.onWebrtcStatus),i?.on("peers",this.onWebrtcPeers),this.unsubscribeWebsocketStatus=this.websocket?.subscribeStatus(o=>{this.websocketStatus=o,this.emitSyncStatus()})??null,this.unsubscribeWebsocketPresence=this.websocket?.subscribePresence(()=>{this.emitPresence(),this.emitPresenceUsers(),this.emitSyncStatus()})??null,typeof window.addEventListener=="function"&&(window.addEventListener("online",this.onOnlineChange),window.addEventListener("offline",this.onOnlineChange))}static async create(t=Yo(),a={}){const s=new Ds,n=new Ws(`syncrel:${t}`,s),r=zo(t,s),i=Ko(t,s),o=new Lt(s,n,r,i,a);await new Promise(u=>{let m=!1;const f=()=>{m||(m=!0,u())};n.on("synced",f),window.setTimeout(f,650)}),o.migrateLegacyStorageIfNeeded();const l=Zn(),d=da(),p=await wo(t,d);if(o.hasPersistedState()){const u=o.getState(),m=la(ma(p,u)??u,l);m!==u&&o.commitState(m)}else{const u=await Hn(t),m=ma(p,u),f=ho(),h=f?fo(f,t):ra();o.commitState(la(m??{...h,workspace:{...h.workspace,room:t}},l))}return o.undoManager.clear(),o}getState(){const t=this.readGranularState();if(t)return ge(t);const a=this.readLegacyState();return a?ge(a):ra()}setReadOnly(t){this.readOnly=t}subscribe(t){return this.listeners.add(t),t(this.getState()),()=>this.listeners.delete(t)}activeUserCount(){return this.websocket?Math.max(1,this.websocket.presenceUsers().length):Math.max(1,this.awareness?.getStates().size??1)}presenceUsers(){return this.websocket?.presenceUsers()??[]}subscribePresence(t){return this.presenceListeners.add(t),t(this.activeUserCount()),()=>this.presenceListeners.delete(t)}subscribePresenceUsers(t){return this.presenceUserListeners.add(t),t(this.presenceUsers()),()=>this.presenceUserListeners.delete(t)}syncStatus(){const t=this.webrtc!==null||this.websocket!==null,a=this.webrtcConnected||this.websocketStatus==="open",s=t&&!a&&(this.webrtc!==null||this.websocketStatus==="connecting");return Ka({transportEnabled:t,online:this.browserOnline,connected:a,connecting:s,activeUserCount:this.activeUserCount()})}subscribeSyncStatus(t){return this.syncStatusListeners.add(t),t(this.syncStatus()),()=>this.syncStatusListeners.delete(t)}setState(t,a={}){this.readOnly&&!a.allowReadOnlyWrite||this.commitState(t)}commitState(t){this.doc.transact(()=>{this.writeGranularState(ge(t))}),this.queueSnapshot()}select(t){this.setState(Gs(this.getState(),t),{allowReadOnlyWrite:!0})}patchEntity(t,a){this.setState(Qs(this.getState(),t,a))}renameWorkspace(t){this.setState(Xs(this.getState(),t))}moveEntity(t,a){this.setState(an(this.getState(),t,a))}setEntityHorizon(t,a){this.setState(sn(this.getState(),t,a))}addEntity(t={}){this.setState(Na(this.getState(),t))}removeEntity(t){this.setState(Js(this.getState(),t))}linkEntities(t){this.setState(nn(this.getState(),t))}selectRelation(t){this.setState(Zs(this.getState(),t))}patchRelation(t,a){this.setState(on(this.getState(),t,a))}removeRelation(t){this.setState(rn(this.getState(),t))}addSpecPoll(t){this.setState(cn(this.getState(),t))}patchSpecPollQuestion(t,a,s){this.setState(ln(this.getState(),t,a,s))}patchSpecPollOption(t,a,s,n){this.setState(dn(this.getState(),t,a,s,n))}addSpecPollOption(t,a){this.setState(pn(this.getState(),t,a))}removeSpecPollOption(t,a,s){this.setState(un(this.getState(),t,a,s))}removeSpecPoll(t,a){this.setState(mn(this.getState(),t,a))}voteSpecPoll(t,a,s,n){this.setState(hn(this.getState(),t,a,s,n),{allowReadOnlyWrite:!0});const r=this.getState();bo(r.workspace.room,{entityId:t,pollId:a,optionId:s,viewerId:n},da())}addChatMessage(t){this.setState(fn(this.getState(),t))}addSchemaField(t){this.setState(en(this.getState(),t))}applyFramework(t){this.setState(this.frameworkManager.applyTemplate(this.getState(),t))}enableFramework(t){this.setState(this.frameworkManager.enableTemplate(this.getState(),t))}removeFramework(t){this.setState(this.frameworkManager.removeTemplate(this.getState(),t))}markFrameworkWelcomeSeen(t){this.setState(tn(this.getState(),t))}exportLinear(t){return JSON.stringify(Hs(this.getState(),t),null,2)}exportCsv(t){return En(this.getState(),t)}importCsv(t){this.setState(An(this.getState(),t))}undo(){this.readOnly||(this.undoManager.undo(),this.queueSnapshot())}redo(){this.readOnly||(this.undoManager.redo(),this.queueSnapshot())}destroy(){this.snapshotTimer&&window.clearTimeout(this.snapshotTimer),this.remoteSnapshotTimer&&window.clearTimeout(this.remoteSnapshotTimer),this.undoManager.destroy(),this.doc.off("update",this.onDocChange),this.awareness?.off("change",this.onPresenceChange);const t=pa(this.webrtc);t?.off("status",this.onWebrtcStatus),t?.off("peers",this.onWebrtcPeers),this.unsubscribeWebsocketStatus?.(),this.unsubscribeWebsocketPresence?.(),typeof window.removeEventListener=="function"&&(window.removeEventListener("online",this.onOnlineChange),window.removeEventListener("offline",this.onOnlineChange)),this.persistence.destroy(),this.webrtc?.destroy(),this.websocket?.destroy(),this.doc.destroy(),this.listeners.clear(),this.presenceListeners.clear(),this.presenceUserListeners.clear(),this.syncStatusListeners.clear()}emit(){const t=this.getState();for(const a of this.listeners)a(t)}emitPresence(){const t=this.activeUserCount();for(const a of this.presenceListeners)a(t)}emitPresenceUsers(){const t=this.presenceUsers();for(const a of this.presenceUserListeners)a(t)}emitSyncStatus(){const t=this.syncStatus();for(const a of this.syncStatusListeners)a(t)}updateLocalPresence(){const t=this.getState().workspace.selectedEntityId??null,a={...this.localPresence,selectedEntityId:t,updatedAt:Date.now()};this.awareness?.setLocalStateField("syncrel",a),this.websocket?.setLocalPresence(a)}hasPersistedState(){return this.root.get(ve)===be||this.readLegacyState()!==null}migrateLegacyStorageIfNeeded(){const t=this.readLegacyState();if(t){if(this.root.get(ve)===be){this.root.delete(Ke);return}this.doc.transact(()=>{this.writeGranularState(ge(t))})}}readLegacyState(){const t=this.root.get(Ke);return t&&typeof t=="object"?t:null}readGranularState(){if(this.root.get(ve)!==be)return null;const t=lt(this.workspaceMap);if(typeof t.room!="string")return null;const a=this.entityOrderArray.toArray(),s=a.map(o=>{const l=this.entitiesMap.get(o);return l instanceof R?ua(o,l):null}).filter(o=>o!==null),n=new Set(a),r=Array.from(this.entitiesMap.entries()).filter(([o,l])=>!n.has(o)&&l instanceof R).map(([o,l])=>ua(o,l)),i=de(this.chatArray);return{version:1,workspace:t,entities:[...s,...r],relations:de(this.relationsArray),...i.length>0?{chat:i}:{},schema:No(this.schemaMap)}}writeGranularState(t){this.root.set(ve,be),this.root.delete(Ke),ct(this.workspaceMap,t.workspace),Io(this.entityOrderArray,t.entities.map(a=>a.id)),Lo(this.entitiesMap,t.entities),le(this.relationsArray,t.relations),Fo(this.schemaMap,t.schema),le(this.chatArray,t.chat??[])}queueSnapshot(){this.snapshotTimer&&window.clearTimeout(this.snapshotTimer),this.snapshotTimer=window.setTimeout(()=>{const t=this.getState();qa(t.workspace.room,t)},400),this.readOnly||this.queueRemoteSnapshot()}queueRemoteSnapshot(){this.remoteSnapshotTimer&&window.clearTimeout(this.remoteSnapshotTimer),this.remoteSnapshotTimer=window.setTimeout(()=>{const t=this.getState();go(t)},Co)}}const ct=(e,t)=>{for(const a of Array.from(e.keys()))(!(a in t)||t[a]===void 0)&&e.delete(a);for(const[a,s]of Object.entries(t))s===void 0?e.delete(a):Za(e,a,Ve(s))},lt=e=>{const t={};for(const[a,s]of e.entries())t[a]=Ve(s);return t},le=(e,t)=>{e.length>0&&e.delete(0,e.length),t.length>0&&e.insert(0,t.map(Ve))},de=e=>e.toArray().map(t=>Ve(t)),Io=(e,t)=>{e.length>0&&e.delete(0,e.length),t.length>0&&e.insert(0,t)},Lo=(e,t)=>{const a=new Set(t.map(s=>s.id));for(const s of Array.from(e.keys()))a.has(s)||e.delete(s);for(const s of t){let n=e.get(s.id);n instanceof R||(n=Ro(),e.set(s.id,n)),Oo(n,s)}},Ro=()=>{const e=new R;return e.set("fields",new R),e.set("position",new R),e.set("doc",new ot),e.set("polls",new nt),e},Oo=(e,t)=>{const a={id:t.id,type:t.type,name:t.name,status:t.status,createdAt:t.createdAt,updatedAt:t.updatedAt};for(const[s,n]of Object.entries(a))Za(e,s,n);ct(Me(e,"fields"),t.fields),ct(Me(e,"position"),t.position),Do(Ga(e,"doc"),t.doc),le(ee(e,"polls"),t.polls??[])},ua=(e,t)=>{const a=lt(Me(t,"position")),s=de(ee(t,"polls"));return{id:ke(t.get("id"),e),type:ke(t.get("type"),"feature"),name:ke(t.get("name"),"Untitled"),status:ke(t.get("status"),"planned"),fields:lt(Me(t,"fields")),doc:Ga(t,"doc").toString(),...s.length>0?{polls:s}:{},position:{x:Se(a.x,0),y:Se(a.y,0)},createdAt:Se(t.get("createdAt"),Date.now()),updatedAt:Se(t.get("updatedAt"),Date.now())}},Fo=(e,t)=>{le(ee(e,"fields"),t.fields),le(ee(e,"relationTypes"),t.relationTypes)},No=e=>({fields:de(ee(e,"fields")),relationTypes:de(ee(e,"relationTypes"))}),Me=(e,t)=>{const a=e.get(t);if(a instanceof R)return a;const s=new R;return e.set(t,s),s},ee=(e,t)=>{const a=e.get(t);if(a instanceof nt)return a;const s=new nt;return e.set(t,s),s},Ga=(e,t)=>{const a=e.get(t);if(a instanceof ot)return a;const s=new ot;return e.set(t,s),s},Do=(e,t)=>{e.toString()!==t&&(e.length>0&&e.delete(0,e.length),t.length>0&&e.insert(0,t))},ke=(e,t)=>typeof e=="string"?e:t,Se=(e,t)=>typeof e=="number"&&Number.isFinite(e)?e:t,Za=(e,t,a)=>{Wo(e.get(t),a)||e.set(t,a)},Wo=(e,t)=>JSON.stringify(e)===JSON.stringify(t),Ve=e=>e===void 0?e:JSON.parse(JSON.stringify(e)),ma=(e,t)=>e?t?e.workspace.updatedAt>=t.workspace.updatedAt?e:t:e:t??null,Xa="syncrel:presence-profile",ha=["#2563eb","#059669","#d97706","#dc2626","#7c3aed","#0891b2"],qo=()=>{const e=Uo(),t=e?.id??fa(),a={id:t,name:e?.name??`Guest ${t.slice(-4).toUpperCase()}`,color:e?.color??Ho(t)};return Vo(a),{...a,id:fa(),selectedEntityId:null,updatedAt:Date.now(),local:!0}},Uo=()=>{try{if(typeof localStorage>"u")return null;const e=localStorage.getItem(Xa);if(!e)return null;const t=JSON.parse(e);if(typeof t.id=="string"&&typeof t.name=="string"&&typeof t.color=="string"&&jo(t.color))return{id:t.id,name:t.name,color:t.color}}catch{return null}return null},Vo=e=>{try{typeof localStorage<"u"&&localStorage.setItem(Xa,JSON.stringify(e))}catch{}},fa=()=>typeof crypto<"u"&&typeof crypto.randomUUID=="function"?crypto.randomUUID():`p-${Math.random().toString(36).slice(2,10)}${Date.now().toString(36).slice(-4)}`,Ho=e=>{const t=Array.from(e).reduce((a,s)=>a+s.charCodeAt(0),0);return ha[t%ha.length]},jo=e=>/^#[0-9a-fA-F]{6}$/.test(e),zo=(e,t)=>{if(!Bo())return null;try{return new qs(`syncrel:${e}`,t,{signaling:["wss://signaling.yjs.dev","wss://y-webrtc-signaling-eu.herokuapp.com"]})}catch{return null}},Bo=()=>{const t=new URL(window.location.href).searchParams.get("p2p");return t==="1"?!0:t==="0"?!1:!["127.0.0.1","localhost","::1"].includes(window.location.hostname)},Ko=(e,t)=>{try{const a=new URL(window.location.href).searchParams.get("wss");return!a||!/^wss?:\/\//.test(a)?null:new Yn(a,`syncrel:${e}`,t)}catch{return null}},Yo=()=>{const e=new URL(window.location.href),t=e.searchParams.get("room");if(t&&/^[a-zA-Z0-9_-]{1,64}$/.test(t))return t;const a="syncrel-start";return e.searchParams.set("room",a),window.history.replaceState(null,"",e.toString()),a},Te="syncrel.workspace",Ce=1,Go=(e,t=Date.now())=>JSON.stringify({kind:Te,version:Ce,exportedAt:t,sourceRoom:e.workspace.room,sourceWorkspaceName:e.workspace.name,state:k(e)},null,2),Zo=e=>{let t;try{t=JSON.parse(e)}catch{throw new Error("Invalid Syncrel workspace file")}if(er(t))return{kind:Te,version:Ce,exportedAt:Number.isFinite(t.exportedAt)?t.exportedAt:Date.now(),sourceRoom:t.sourceRoom||t.state.workspace.room,sourceWorkspaceName:t.sourceWorkspaceName||t.state.workspace.name,state:pe(t.state)};if(Qa(t)){const a=pe(t);return{kind:Te,version:Ce,exportedAt:Date.now(),sourceRoom:a.workspace.room,sourceWorkspaceName:a.workspace.name,state:a}}throw new Error("Invalid Syncrel workspace file")},Xo=(e,t,a=Date.now())=>{const s=pe(e),n=pe(t),r=`import-${a.toString(36)}`,i=tr(s,n,r),o=ar(s,n,r),l=sr(s,n.entities,i,r,a);return nr(s,n.relations,l,o,r),or(s,n.chat??[],r),s.workspace.enabledFrameworks=rr(s,n),s.workspace.updatedAt=a,s},Jo=(e,t,a=Date.now())=>{const s=es(e.workspace.room||e.workspace.name||"workspace"),n=`import-${a.toString(36)}`,r=`${s}-${n}`,i=new Set(t);let o=ya(r),l=2;for(;i.has(o);){const d=`-${l}`;o=`${ya(r,d.length)}${d}`,l+=1}return o},Qo=(e,t,a=Date.now())=>{const s=pe(e);s.workspace={...s.workspace,id:`workspace-${t}`,room:t,share:Mt(),updatedAt:a};const n=new Set(s.entities.map(i=>i.id)),r=new Set(s.relations.map(i=>i.id));return s.workspace.selectedEntityId&&!n.has(s.workspace.selectedEntityId)&&(s.workspace.selectedEntityId=s.entities[0]?.id??null),s.workspace.selectedRelationId&&!r.has(s.workspace.selectedRelationId)&&(s.workspace.selectedRelationId=null),s},Ja=(e,t=Date.now())=>`${es(e.workspace.room||e.workspace.name)}-${new Date(t).toISOString().slice(0,10)}.syncrel.json`,pe=e=>Fe(k(e)),er=e=>{if(!e||typeof e!="object")return!1;const t=e;return t.kind===Te&&t.version===Ce&&Qa(t.state)},Qa=e=>{if(!e||typeof e!="object")return!1;const t=e;return t.version===1&&!!t.workspace&&typeof t.workspace?.room=="string"&&typeof t.workspace?.name=="string"&&Array.isArray(t.entities)&&Array.isArray(t.relations)&&!!t.schema&&Array.isArray(t.schema?.fields)&&Array.isArray(t.schema?.relationTypes)},tr=(e,t,a)=>{const s=new Map,n=new Set(e.schema.fields.map(i=>i.key)),r=new Map(e.schema.fields.map(i=>[i.key,i]));for(const i of t.schema.fields){const o=r.get(i.key);if(!o){e.schema.fields.push(Ye(i)),n.add(i.key),r.set(i.key,Ye(i)),s.set(i.key,i.key);continue}if(cr(o,i)){s.set(i.key,i.key);continue}const l=ye(i.key,n,a),d={...Ye(i),key:l,label:`${i.label} import`};e.schema.fields.push(d),n.add(l),r.set(l,d),s.set(i.key,l)}return s},ar=(e,t,a)=>{const s=new Map,n=new Set(e.schema.relationTypes.map(i=>i.key)),r=new Map(e.schema.relationTypes.map(i=>[i.key,i]));for(const i of t.schema.relationTypes){const o=r.get(i.key);if(!o){e.schema.relationTypes.push({...i}),n.add(i.key),r.set(i.key,{...i}),s.set(i.key,i.key);continue}if(lr(o,i)){s.set(i.key,i.key);continue}const l=ye(i.key,n,a),d={...i,key:l,label:`${i.label} import`};e.schema.relationTypes.push(d),n.add(l),r.set(l,d),s.set(i.key,l)}return s},sr=(e,t,a,s,n)=>{const r=new Map,i=new Set(e.entities.map(o=>o.id));for(const o of t){const l=ye(o.id,i,s);i.add(l),r.set(o.id,l),e.entities.push({...o,id:l,fields:ir(o.fields,a),polls:o.polls?.map(d=>({...d,options:d.options.map(p=>({...p})),votes:d.votes.map(p=>({...p}))})),position:{x:o.position.x+48,y:o.position.y+48},updatedAt:n})}return r},nr=(e,t,a,s,n)=>{const r=new Set(e.entities.map(o=>o.id)),i=new Set(e.relations.map(o=>o.id));for(const o of t){const l=a.get(o.fromId)??o.fromId,d=a.get(o.toId)??o.toId;if(!r.has(l)||!r.has(d))continue;const p=s.get(o.type)??o.type,u=ye(`rel-${l}-${d}-${p}`,i,n);i.add(u),e.relations.push({...o,id:u,fromId:l,toId:d,type:p})}},or=(e,t,a)=>{const s=new Set((e.chat??[]).map(r=>r.id)),n=t.map(r=>{const i=ye(r.id,s,a);return s.add(i),{...r,id:i}});e.chat=[...e.chat??[],...n]},rr=(e,t)=>{const a=[...e.workspace.enabledFrameworks??[],...e.workspace.activeFramework?[e.workspace.activeFramework]:[],...t.workspace.enabledFrameworks??[],...t.workspace.activeFramework?[t.workspace.activeFramework]:[]];return Array.from(new Set(a))},Ye=e=>({...e,options:e.options?[...e.options]:void 0}),ir=(e,t)=>{const a={};for(const[s,n]of Object.entries(e))a[t.get(s)??s]=n;return a},cr=(e,t)=>e.label===t.label&&e.type===t.type&&!!e.readonly==!!t.readonly&&!!e.required==!!t.required&&JSON.stringify(e.options??[])===JSON.stringify(t.options??[]),lr=(e,t)=>e.label===t.label&&e.inverseLabel===t.inverseLabel,ye=(e,t,a)=>{if(!t.has(e))return e;const s=`${e}-${a}`;if(!t.has(s))return s;let n=2;for(;t.has(`${s}-${n}`);)n+=1;return`${s}-${n}`},es=e=>e.trim().toLowerCase().replace(/[^a-z0-9_-]+/g,"-").replace(/-+/g,"-").replace(/^-+|-+$/g,"")||"workspace",ya=(e,t=0)=>{const a=Math.max(1,64-t);return e.slice(0,a).replace(/-+$/g,"")||"workspace"},c=e=>String(e??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#039;"),dr=e=>{const t=he(e);return t.find(a=>a.id===e.workspace.selectedEntityId)??t[0]??null},pr=new Intl.NumberFormat("en",{maximumFractionDigits:2}),ts=new Intl.NumberFormat("en",{style:"currency",currency:"USD",maximumFractionDigits:0}),Z=(e,t)=>e.fields[t]??"",ur=e=>{const t=Ne(e),a=new Set(t.map(l=>l.id)),s=e.workspace.activeFramework??t[0]?.id??"rice",n=q(s),r=bt.filter(l=>!a.has(l.id)),o=["Prioritization","Discovery","Strategy"].map(l=>({category:l,frameworks:r.filter(d=>d.category===l)})).filter(l=>l.frameworks.length>0);return`
    <section class="panel panel--frameworks">
      <div class="panel-head">
        <div>
          <h2>Framework Library</h2>
          <span>${t.length} active tabs</span>
        </div>
      </div>
      <div class="framework-library">
        <div class="framework-tabs" role="tablist" aria-label="Active frameworks">
          ${t.map(l=>`
            <div class="framework-tab ${l.id===s?"is-active":""}" role="presentation">
              <button type="button" role="tab" data-framework="${l.id}" aria-selected="${l.id===s?"true":"false"}">
                ${c(l.shortLabel)}
              </button>
              ${t.length>1?`
                <button type="button" class="framework-tab__remove" data-remove-framework="${l.id}" title="Remove ${c(l.label)} from tabs" aria-label="Remove ${c(l.label)} from tabs">×</button>
              `:""}
            </div>
          `).join("")}
        </div>
        <div class="framework-detail">
          <div>
            <strong>${c(n.label)}</strong>
            <p>${c(n.description)}</p>
          </div>
          <div class="framework-field-list" aria-label="${c(n.label)} fields">
            ${n.fields.map(l=>`<span>${c(l.label)}</span>`).join("")}
          </div>
        </div>
        <div class="framework-presets" aria-label="Predefined framework list">
          ${o.map(l=>`
            <section class="framework-preset-group" aria-label="${c(l.category)} frameworks">
              <h3>${c(l.category)}</h3>
              <div class="framework-preset-group__grid">
                ${l.frameworks.map(d=>`
                  <article>
                    <div>
                      <strong>${c(d.label)}</strong>
                      <span>${c(d.description)}</span>
                    </div>
                    <button type="button" data-add-framework="${d.id}">Add</button>
                  </article>
                `).join("")}
              </div>
            </section>
          `).join("")||'<div class="empty-state">All predefined frameworks are in your tabs.</div>'}
        </div>
      </div>
    </section>
  `},mr={goal:"map-card--goal",actor:"map-card--actor",impact:"map-card--impact",feature:"map-card--feature",note:"map-card--note",deliverable:"map-card--deliverable",feedback:"map-card--note"},as={rice:{key:"riceScore",label:"RICE"},ice:{key:"iceScore",label:"ICE"},"weighted-scoring":{key:"weightedScore",label:"Score"},wsjf:{key:"wsjfScore",label:"WSJF"},"cost-of-delay":{key:"cd3Score",label:"CD3"},"opportunity-scoring":{key:"opportunityGap",label:"Gap"},"pie-pxl":{key:"pieScore",label:"PIE"},revenue:{key:"weightedPipelineValue",label:"Pipe",format:"currency"}},hr=184,ue=hr/2,me=42,ss=1100,ns=780,dt=1e6,pt=dt/2,fr=pt,yr=110,wr=120,gr=240,br=150,wa=4,vr=(e,t="manual")=>{const a=U(e),s=Rt(a);return t!=="score"||!s?a.entities:a.entities.map((n,r)=>({entity:n,index:r,score:os(n.fields[s.key])})).sort((n,r)=>n.score===null&&r.score===null?n.index-r.index:n.score===null?1:r.score===null?-1:n.score!==r.score?r.score-n.score:n.index-r.index).map(({entity:n},r)=>({...n,position:{x:yr+r%wa*gr,y:wr+Math.floor(r/wa)*br}}))},kr=(e,t="manual",a=[])=>{const s=U(e),n=t==="score"&&Rt(s)?"score":"manual",r={...s,entities:vr(s,n)},i=Er(a),o=s.workspace.selectedEntityId,l=o?r.entities.find(p=>p.id===o)??null:null,d=r.relations.map(p=>{const u=r.entities.find(Y=>Y.id===p.fromId),m=r.entities.find(Y=>Y.id===p.toId);if(!u||!m)return"";const f=u.position.x+ue,h=u.position.y+me,y=m.position.x+ue,v=m.position.y+me,x=y-f,M=v-h,E=Math.hypot(x,M)||1,_=Math.min(E/2-1,14),S=Math.min(E/2-1,56),C=f+x/E*_,I=h+M/E*_,z=y-x/E*S,B=v-M/E*S,K=p.id===s.workspace.selectedRelationId;return`
      <line x1="${C}" y1="${I}" x2="${z}" y2="${B}" class="map-link ${K?"is-selected":""}" marker-end="url(#map-arrowhead)" />
      <line x1="${C}" y1="${I}" x2="${z}" y2="${B}" class="map-link-hit" data-relation-id="${c(p.id)}" />
      <text x="${(C+z)/2}" y="${(I+B)/2-4}" text-anchor="middle" class="map-link-label ${K?"is-selected":""}">${c(p.label)}</text>
    `}).join("");return`
    <section class="panel panel--map">
      <div class="panel-head">
        <div>
          <h2>Spatial Map</h2>
          <span>${s.entities.length} entities - ${s.relations.length} relations</span>
        </div>
        <div class="map-panel-actions">
          ${Sr(s,n)}
          <form class="connect-form" data-connect-form title="Pick a type, then drag a card's + handle onto another card - or use this fallback.">
            <select name="targetId" aria-label="Relation target">
              ${s.entities.map(p=>`<option value="${c(p.id)}">${c(p.name)}</option>`).join("")}
            </select>
            <select name="type" data-link-type aria-label="Relation type">
              ${Lr(e)}
            </select>
            <button type="submit">Link</button>
          </form>
        </div>
      </div>
      <div
        class="map-surface"
        data-map-surface
        data-map-layout-active="${n}"
        data-infinite-canvas="true"
        data-pan-surface="all-tools"
        data-pan-origin="centered"
        data-pan-margin="${fr}"
        data-zoom="1"
        data-camera-x="${ss/2}"
        data-camera-y="${ns/2}"
      >
        <div class="map-world-frame" data-map-world-frame>
          <div class="map-world" data-map-world>
        <svg class="map-links" viewBox="-${pt} -${pt} ${dt} ${dt}" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <marker id="map-arrowhead" markerWidth="9" markerHeight="9" refX="7" refY="3.2" orient="auto" markerUnits="userSpaceOnUse">
              <path d="M0,0 L7,3.2 L0,6.4 Z" class="map-arrow" />
            </marker>
          </defs>
          ${d}
        </svg>
        ${r.entities.map(p=>$r(p,p.id===o,s.workspace.activeFramework,i.get(p.id)??null)).join("")}
        ${r.entities.length===0?Pr():""}
          </div>
        </div>
        <div class="map-hint" data-map-hint><b>Scroll</b> to zoom - <b>Double-click</b> to create - drag empty canvas to pan forever - drag <b>+</b> to link</div>
      </div>
      <div class="map-overlay" data-map-overlay aria-hidden="true">
        <div class="axis axis--x">value / strategic pull</div>
        <div class="axis axis--y">effort / dependency pressure</div>
      </div>
      ${l?Mr(r,l):""}
    </section>
  `},Sr=(e,t)=>{const a=Rt(e),s=a?`${a.label} score`:"Score";return`
    <label class="map-layout-control">
      <span>Layout</span>
      <select data-map-layout-mode data-map-layout-active="${t}" aria-label="Map layout">
        <option value="manual"${t==="manual"?" selected":""}>Manual</option>
        <option value="score"${t==="score"?" selected":""}${a?"":" disabled"}>${c(s)}</option>
      </select>
    </label>
  `},$r=(e,t,a,s=null)=>{const n=typeof e.fields.impactScore=="number"?e.fields.impactScore:0,r=_r(e,a),i=typeof e.fields.weightedPipelineValue=="number"?e.fields.weightedPipelineValue:typeof e.fields.contractValue=="number"?e.fields.contractValue:null,o=Math.min(1,n/8);return`
    <article
      class="map-card ${mr[e.type]??"map-card--feature"} ${t?"is-selected":""}${s?" is-remote-active":""}"
      style="left:${e.position.x}px; top:${e.position.y}px; --weight:${o};${s?` --presence-color:${c(Ar(s.color))};`:""}"
      data-card-id="${c(e.id)}"
    >
      <div class="map-card__head">
        <div class="map-card__type">${c(e.type)}</div>
        ${r===null?"":`
          <span class="map-card__score" data-framework-score-badge="${c(a??"")}" title="${c(r.title)}"><b>${c(r.label)}</b><span>${c(r.value)}</span></span>
        `}
      </div>
      ${s?`<span class="map-card__presence" title="${c(`${s.name} is editing`)}">${c(xr(s.name))}</span>`:""}
      ${t?`<input class="map-card__title-input" data-inline-title="${c(e.id)}" aria-label="Rename ${c(e.name)}" title="${c(e.name)}" value="${c(e.name)}" />`:`<h3 class="map-card__title" title="${c(e.name)}">${c(e.name)}</h3>`}
      <div class="map-card__meta">
        ${i===null?"":`<span>${ts.format(i)}</span>`}
      </div>
      <div class="map-card__bar"><span style="width:${Math.max(8,o*100)}%"></span></div>
      ${t?`<button type="button" class="map-card__delete" data-delete-entity="${c(e.id)}" data-confirm-text="Confirm delete" title="Delete ${c(e.name)}" aria-label="Delete ${c(e.name)}">x</button>`:""}
      ${t?`<button type="button" class="map-card__spec" data-open-spec="${c(e.id)}" title="${c(ut(e))}" aria-label="${c(ut(e))}">Spec</button>`:""}
      <button type="button" class="map-card__quick map-card__quick--right" data-quick-source="${c(e.id)}" data-quick-create="right" title="Create linked node to the right" aria-label="Create linked node to the right">+</button>
      <button type="button" class="map-card__quick map-card__quick--bottom" data-quick-source="${c(e.id)}" data-quick-create="bottom" title="Create linked node below" aria-label="Create linked node below">+</button>
      <span class="map-card__handle" data-connect-handle title="Drag onto another card to link" aria-hidden="true">+</span>
    </article>
  `},Er=e=>{const t=new Map;for(const a of e)a.local||!a.selectedEntityId||t.has(a.selectedEntityId)||t.set(a.selectedEntityId,a);return t},xr=e=>{const t=e.trim().split(/\s+/).filter(Boolean);return(t.length>1?`${t[0][0]??""}${t[t.length-1][0]??""}`:(t[0]??"?").slice(0,2)).toUpperCase()},Ar=e=>/^#[0-9a-fA-F]{6}$/.test(e)?e:"var(--blue)",_r=(e,t)=>{if(!t)return null;const a=as[t];if(!a)return null;const s=os(e.fields[a.key]);if(s===null)return null;const n=a.format==="currency"?ts.format(s):pr.format(s);return{label:a.label,value:n,title:`${a.label} ${n}`}},Rt=e=>e.workspace.activeFramework?as[e.workspace.activeFramework]??null:null,os=e=>{if(typeof e=="number"&&Number.isFinite(e))return e;if(typeof e!="string"||e.trim()==="")return null;const t=Number(e);return Number.isFinite(t)?t:null},Pr=()=>`
  <div class="map-empty">
    <strong>Start with a card, framework, or import.</strong>
    <span>The same graph will fill the map, fields, specs, and polls.</span>
    <div class="map-empty__actions" aria-label="Empty workspace actions">
      <button type="button" data-add-entity>Add a card</button>
      <button type="button" data-tool-toggle="frameworks">Pick a framework</button>
      <button type="button" data-open-settings>Import CSV</button>
    </div>
  </div>
`,Mr=(e,t)=>`
  <form class="entity-inspector" data-entity-inspector="${c(t.id)}">
    <div class="entity-inspector__head">
      <div>
        <span>Selected card</span>
        <strong>${c(t.name)}</strong>
      </div>
      <button type="button" class="entity-inspector__close" data-close-inspector title="Close selected card" aria-label="Close selected card">&times;</button>
    </div>
    <label>
      <span>Name</span>
      <input data-inspector-name="${c(t.id)}" value="${c(t.name)}" />
    </label>
    <label>
      <span>Type</span>
      <select data-inspector-type="${c(t.id)}">
        ${["goal","actor","impact","feature","deliverable","note"].map(a=>`<option value="${c(a)}" ${a===t.type?"selected":""}>${c(a)}</option>`).join("")}
      </select>
    </label>
    <label>
      <span>Status</span>
      <select data-inspector-status="${c(t.id)}">
        ${["active","planned","done","archived"].map(a=>`<option value="${c(a)}" ${a===t.status?"selected":""}>${c(a)}</option>`).join("")}
      </select>
    </label>
    <div class="entity-inspector__doc-card">
      <div>
        <span>Spec</span>
        <strong>${c(Tr(t))}</strong>
      </div>
      <p>${c(Cr(t.doc))}</p>
      <button type="button" data-open-spec="${c(t.id)}">${c(ut(t))}</button>
    </div>
    <div class="entity-inspector__fields">
      ${Ae(e).length===0?"<p>No framework fields yet. Open Fields or Frameworks to add structure.</p>":Ae(e).slice(0,8).map(a=>Ir(t,a)).join("")}
    </div>
    <div class="entity-inspector__actions">
      <button type="button" data-quick-source="${c(t.id)}" data-quick-create="right">Duplicate linked</button>
      <button type="button" data-tool-toggle="grid">Edit fields</button>
    </div>
  </form>
`,ut=e=>e.type==="note"||e.type==="feedback"?"Open note spec":"Write spec",Tr=e=>e.type==="note"||e.type==="feedback"?"Note spec":"Product spec",Cr=e=>{const t=e.replace(/^#{1,6}\s+/gm,"").replace(/[-*]\s+/g,"").replace(/\s+/g," ").trim();return t?t.length>96?`${t.slice(0,93)}...`:t:"Start a focused spec from this canvas card."},Ir=(e,t)=>{const a=e.fields[t.key]??t.defaultValue??"",s=t.required&&(a===""||a===void 0||a===null);return t.readonly||t.type==="computed"?`
      <label class="${s?"is-missing":""}">
        <span>${c(t.label)}</span>
        <output>${c(a)}</output>
      </label>
    `:t.type==="boolean"?`
      <label class="entity-inspector__check ${s?"is-missing":""}">
        <input type="checkbox" data-inspector-field-key="${c(t.key)}" data-inspector-field-entity="${c(e.id)}" ${a===!0?"checked":""} />
        <span>${c(t.label)}</span>
      </label>
    `:t.options?.length?`
      <label class="${s?"is-missing":""}">
        <span>${c(t.label)}</span>
        <select data-inspector-field-key="${c(t.key)}" data-inspector-field-entity="${c(e.id)}">
          ${t.options.map(n=>`<option value="${c(n)}" ${n===a?"selected":""}>${c(n)}</option>`).join("")}
        </select>
      </label>
    `:`
    <label class="${s?"is-missing":""}">
      <span>${c(t.label)}</span>
      <input data-inspector-field-key="${c(t.key)}" data-inspector-field-entity="${c(e.id)}" value="${c(a)}" />
    </label>
  `},Lr=(e,t="drives")=>{const a=e.schema.relationTypes.length>0?e.schema.relationTypes.map(s=>({key:s.key,label:s.label})):[{key:"drives",label:"drives"},{key:"blocked-by",label:"blocked by"},{key:"signal-origin",label:"signal origin"}];return a.some(s=>s.key===t)||a.push({key:t,label:t}),a.map(s=>`<option value="${c(s.key)}" ${s.key===t?"selected":""}>${c(s.label)}</option>`).join("")},Rr=e=>{const t=U(e),a=t.relations.find(r=>r.id===t.workspace.selectedRelationId);if(!a)return"";const s=t.entities.find(r=>r.id===a.fromId),n=t.entities.find(r=>r.id===a.toId);return`
    <form class="relation-inspector" data-relation-form data-relation-id="${c(a.id)}">
      <div class="relation-inspector__summary">
        <span>Selected relation</span>
        <strong>${c(s?.name??a.fromId)} -> ${c(n?.name??a.toId)}</strong>
      </div>
      <label>
        <span>Type</span>
        <select data-relation-type="${c(a.id)}" aria-label="Relation type">
          ${Or(t,a.type)}
        </select>
      </label>
      <label>
        <span>Label</span>
        <input data-relation-label="${c(a.id)}" aria-label="Relation label" value="${c(a.label)}" />
      </label>
      <div class="relation-inspector__actions">
        <button type="button" data-delete-relation="${c(a.id)}" data-confirm-text="Confirm delete">Delete relation</button>
      </div>
    </form>
  `},Or=(e,t)=>{const a=e.schema.relationTypes.length>0?e.schema.relationTypes.map(s=>({key:s.key,label:s.label})):[{key:"drives",label:"drives"},{key:"blocked-by",label:"blocked by"},{key:"signal-origin",label:"signal origin"}];return a.some(s=>s.key===t)||a.push({key:t,label:t}),a.map(s=>`<option value="${c(s.key)}" ${s.key===t?"selected":""}>${c(s.label)}</option>`).join("")},Fr=e=>{const t=Ys(e);return`
    <section class="panel panel--roadmap">
      <div class="panel-head">
        <div>
          <h2>Roadmap</h2>
          <span>${t.reduce((s,n)=>s+n.entities.length,0)} cards grouped by now, next, later</span>
        </div>
        <div class="grid-panel-actions" aria-label="Roadmap actions">
          <button type="button" data-add-entity title="Create roadmap card">New card</button>
        </div>
      </div>
      <div class="roadmap-board" data-roadmap-board>
        ${t.map(Nr).join("")}
      </div>
    </section>
  `},Nr=e=>`
  <section
    class="roadmap-column"
    data-roadmap-column="${e.horizon}"
    data-roadmap-count="${e.entities.length}"
  >
    <header class="roadmap-column__head">
      <div>
        <h3>${c(e.label)}</h3>
        <span>${e.entities.length}</span>
      </div>
      <p>${c(e.description)}</p>
    </header>
    <div class="roadmap-column__body" role="list">
      ${e.entities.length?e.entities.map(Dr).join(""):`<p class="roadmap-empty">Drop cards here when they belong in ${c(e.label.toLowerCase())}.</p>`}
    </div>
  </section>
`,Dr=e=>{const t=Z(e,"riceScore"),a=t===""?"":`<span class="roadmap-card__score">RICE ${c(t)}</span>`;return`
    <article
      class="roadmap-card"
      data-roadmap-card="${c(e.id)}"
      draggable="true"
      role="listitem"
    >
      <button type="button" data-roadmap-select="${c(e.id)}" title="Select ${c(e.name)}">
        <span class="roadmap-card__meta">${c(e.type)} / ${c(e.status)}</span>
        <strong>${c(e.name)}</strong>
        ${a}
      </button>
    </article>
  `},Wr=(e,t=!1,a="",s=!0,n=s?"write":"read")=>{const r=U(e),i=r.workspace.selectedEntityId?r.entities.find(u=>u.id===r.workspace.selectedEntityId)??null:null;if(!i)return`
      <section class="panel panel--spec">
        <div class="panel-head"><h2>Spec Document</h2></div>
        <p class="spec-empty">No spec yet; add or select a card to write beside the map.</p>
      </section>
    `;const o=i.doc.trim()?i.doc:zr(i),l=qr(o),d=`spec-outline-${c(i.id)}`,p=s&&n==="write"?"write":"read";return`
    <section class="panel panel--spec panel--spec-immersive">
      <div class="spec-workspace" data-spec-view="${p}" ${t?'data-spec-outline-expanded="true"':'data-spec-outline-collapsed="true"'}>
        <aside class="spec-outline" id="${d}" data-spec-outline-panel aria-label="Document outline" aria-hidden="${t?"false":"true"}">
          <strong>Outline</strong>
          <div>${Br(o)}</div>
        </aside>
        <section class="spec-editor-pane" aria-label="${p==="write"?"Spec writing surface":"Spec read view"}">
          <div class="spec-page">
            <div class="spec-page__header">
              ${p==="write"?`<input
                  class="spec-title-inline"
                  type="text"
                  data-spec-title="${c(i.id)}"
                  value="${c(i.name)}"
                  aria-label="Spec title"
                  autocomplete="off"
                />`:`<h1 class="spec-read-title">${c(i.name)}</h1>`}
              <div class="spec-writing-meta">
                <span data-spec-word-count="${c(i.id)}" data-spec-word-count-value="${l}">${Ur(l)}</span>
                <span class="status-chip">${c(i.status)}</span>
              </div>
              <div class="spec-page__actions">
                <button
                  type="button"
                  class="spec-outline-toggle ${t?"is-active":""}"
                  data-toggle-spec-outline
                  aria-controls="${d}"
                  aria-expanded="${t?"true":"false"}"
                  title="${t?"Hide document outline":"Show document outline"}"
                >Outline</button>
                ${s?`
                  <div class="spec-mode-toggle" role="group" aria-label="Spec view">
                    <button type="button" data-spec-view-toggle="write" aria-pressed="${p==="write"?"true":"false"}" class="${p==="write"?"is-active":""}">Write</button>
                    <button type="button" data-spec-view-toggle="read" aria-pressed="${p==="read"?"true":"false"}" class="${p==="read"?"is-active":""}">Read</button>
                  </div>
                  ${p==="write"?`<div class="spec-toolbar" role="group" aria-label="Spec inserts">
                    <button type="button" data-spec-insert="h1">H1</button>
                    <button type="button" data-spec-insert="h2">H2</button>
                    <button type="button" data-spec-insert="bullet">Bullet</button>
                    <button type="button" data-add-spec-poll="${c(i.id)}">Insert poll</button>
                  </div>`:""}
                `:""}
              </div>
            </div>
            ${p==="write"?`<div class="spec-writing-surface">
                <textarea
                  data-spec-doc="${c(i.id)}"
                  spellcheck="true"
                  autocomplete="off"
                  autocapitalize="sentences"
                  rows="12"
                  placeholder="Write the spec. Start with context, decision, constraints, and open questions."
                >${c(o)}</textarea>
              </div>`:`<article class="spec-reading-pane">
                <div class="spec-rendered-doc">${Vr(o)}</div>
              </article>`}
            ${Hr(r,i,a,s)}
          </div>
        </section>
      </div>
    </section>
  `},qr=e=>e.trim()?e.trim().split(/\s+/).length:0,Ur=e=>`${e} ${e===1?"word":"words"}`,Vr=e=>{const t=[];let a=!1;const s=()=>{a&&(t.push("</ul>"),a=!1)};for(const n of e.split(/\r?\n/)){const r=n.trim();if(!r){s();continue}const i=r.match(/^(#{1,3})\s+(.+)$/);if(i){s();const l=i[1].length;t.push(`<h${l}>${c(i[2].trim())}</h${l}>`);continue}const o=r.match(/^[-*]\s+(.+)$/);if(o){a||(t.push("<ul>"),a=!0),t.push(`<li>${c(o[1].trim())}</li>`);continue}s(),t.push(`<p>${c(r)}</p>`)}return s(),t.join("")},Hr=(e,t,a,s)=>{const n=t.polls??[];return n.length===0?"":`
    <div class="spec-polls" aria-label="Spec polls">
      ${n.map(r=>jr(e,t.id,r,a,s)).join("")}
    </div>
  `},jr=(e,t,a,s,n)=>{const r=a.votes.length,i=new Set(a.votes.map(u=>u.viewerId)).size,o=s?a.votes.find(u=>u.viewerId===s)??null:null,l=!!o,d=["spec-poll",l?"spec-poll--voted":""].filter(Boolean).join(" "),p=Jn(e,t,a.id);return`
    <article class="${d}" data-spec-poll="${c(a.id)}" data-spec-poll-voted="${l?"true":"false"}" data-spec-poll-total-voters="${i}">
      <div class="spec-poll__head">
        <span>Poll</span>
        ${n?`<button
            type="button"
            data-remove-spec-poll="${c(a.id)}"
            data-spec-poll-entity="${c(t)}"
            title="Remove poll"
            aria-label="Remove poll"
          >Remove</button>`:""}
      </div>
      <input
        class="spec-poll__question"
        data-spec-poll-question="${c(a.id)}"
        data-spec-poll-entity="${c(t)}"
        value="${c(a.question)}"
        aria-label="Poll question"
        ${n?"":"readonly"}
      />
      <div class="spec-poll__options">
        ${a.options.map(u=>{const m=a.votes.filter(y=>y.optionId===u.id).length,f=r>0?Math.round(m/r*100):0,h=o?.optionId===u.id;return`
            <div class="spec-poll-option ${n?"":"spec-poll-option--vote-only"}">
              <button
                type="button"
                class="spec-poll-option__vote ${h?"is-selected":""}"
                data-spec-poll-vote="${c(a.id)}"
                data-spec-poll-entity="${c(t)}"
                data-spec-poll-option="${c(u.id)}"
                aria-pressed="${h?"true":"false"}"
                aria-disabled="${l?"true":"false"}"
              >
                <span class="spec-poll-option__bar" style="width:${f}%"></span>
                <span data-spec-poll-option-display="${c(u.id)}">${c(u.label)}</span>
                <span class="spec-poll-option__meta">
                  <strong>${f}%</strong>
                  <span data-spec-poll-option-count="${c(u.id)}">${ga(m)}</span>
                </span>
              </button>
              ${n?`<input
                  data-spec-poll-option-label="${c(a.id)}"
                  data-spec-poll-entity="${c(t)}"
                  data-spec-poll-option="${c(u.id)}"
                  value="${c(u.label)}"
                  aria-label="Poll option label"
                />
                <button
                  type="button"
                  data-remove-spec-poll-option="${c(a.id)}"
                  data-spec-poll-entity="${c(t)}"
                  data-spec-poll-option="${c(u.id)}"
                  ${a.options.length<=2?"disabled":""}
                  title="Remove option"
                  aria-label="Remove option"
                >-</button>`:""}
            </div>
          `}).join("")}
      </div>
      <div class="spec-poll__foot">
        <span>${ga(r)} · ${i} ${i===1?"voter":"voters"}</span>
        <a class="spec-poll__share" data-spec-poll-share="${c(a.id)}" href="${c(p)}" target="_blank" rel="noreferrer">Vote link</a>
        ${n?`<button
            type="button"
            data-add-spec-poll-option="${c(a.id)}"
            data-spec-poll-entity="${c(t)}"
          >Add option</button>`:""}
      </div>
      ${l?'<p class="spec-poll__voted-state" data-spec-poll-voted-state>You voted; this browser cannot vote again.</p>':""}
    </article>
  `},ga=e=>`${e} ${e===1?"vote":"votes"}`,zr=e=>`# ${e.name}

## Context
Describe the customer, business, or product situation this card represents.

## Proposal
- What should change
- How the framework fields should shape the decision
- What evidence is still missing

## Open Questions
- What needs validation before build
`,Br=e=>{const t=e.split(/\r?\n/).map(a=>a.match(/^(#{1,3})\s+(.+)$/)).filter(a=>!!a).map(a=>({level:a[1].length,title:a[2].trim()})).filter(a=>a.title.length>0);return t.length===0?'<span class="spec-outline__empty">No headings yet</span>':t.map((a,s)=>`
    <button type="button" data-spec-outline="${s}" style="--outline-depth:${a.level-1};">
      <span>H${a.level}</span>
      ${c(a.title)}
    </button>
  `).join("")},ba=[{key:"name",label:"Entity",type:"text"},{key:"status",label:"Status",type:"select",options:["active","planned","done","archived"]},{key:"type",label:"Type",type:"select",options:["goal","actor","impact","feature","deliverable","note"]}],Kr={rice:"riceScore",ice:"iceScore","weighted-scoring":"weightedScore",wsjf:"wsjfScore","cost-of-delay":"cd3Score","opportunity-scoring":"opportunityGap","pie-pxl":"pieScore",revenue:"weightedPipelineValue"},Yr=200,Gr=250,Zr=["text","number","currency","percent","select","multi-select","boolean","computed"],rs=e=>{const t=Ae(e),a=is(e),s=a?t.find(r=>r.key===a)??null:null;return(s?[s,...ba,...t.filter(r=>r.key!==s.key)]:[...ba,...t]).filter((r,i,o)=>o.findIndex(l=>l.key===r.key)===i)},Xr=(e,t=null)=>{const a=Fe(e),s=U(a),n=rs(s),r=is(s),i=Jr(s,t),o=i.length>Yr,l=o?i.slice(0,Gr):i;return`
    <section class="panel panel--grid">
      <div class="panel-head">
        <div>
          <h2>Fields</h2>
          <span>${e.workspace.activeFramework??"base"} schema + entity rows</span>
        </div>
        <div class="grid-panel-actions" aria-label="Entity row actions">
          <button type="button" data-add-entity title="Create entity">New entity</button>
          <button type="button" data-delete-checked-entities data-confirm-text="Confirm delete rows" title="Delete checked rows">Delete checked</button>
        </div>
      </div>
      <div class="schema-workbench">
        ${ti(a)}
        ${o?`<p class="grid-window-notice" data-grid-window-notice>Showing ${l.length} of ${i.length} rows</p>`:""}
        <div class="grid-scroll">
          <table class="strategy-grid">
            <thead>
              <tr>
                <th class="grid-check">
                  <label class="grid-check__box" title="Select all rows for exports, Linear, or delete">
                    <input type="checkbox" data-export-check-all aria-label="Select all rows for row actions" />
                  </label>
                </th>
                ${n.map(d=>Qr(d,t,r,s.workspace.activeFramework)).join("")}
                <th class="grid-row-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${s.entities.length===0?`
                <tr>
                  <td colspan="${n.length+2}">
                    <p class="grid-empty">No rows yet; add a card on the map to fill this table.</p>
                  </td>
                </tr>
              `:l.map(d=>`
                <tr data-row-id="${c(d.id)}" class="${d.id===a.workspace.selectedEntityId?"is-selected":""}">
                  <td class="grid-check">
                    <label class="grid-check__box" title="Select row for exports, Linear, or delete">
                      <input type="checkbox" data-export-check value="${c(d.id)}" aria-label="Select ${c(d.name)} for row actions" />
                    </label>
                  </td>
                  ${n.map(p=>p.key==="name"?`<td${L(p,r,s.workspace.activeFramework)}><input data-grid-name="${c(d.id)}" value="${c(d.name)}" /></td>`:p.key==="status"?`<td${L(p,r,s.workspace.activeFramework)}>${ka(d.id,"status",d.status,["active","planned","done","archived"])}</td>`:p.key==="type"?`<td${L(p,r,s.workspace.activeFramework)}><span class="type-mark">${c(d.type)}</span></td>`:p.readonly||p.type==="computed"?`<td${L(p,r,s.workspace.activeFramework,"readonly-cell")}>${c(Z(d,p.key))}</td>`:p.type==="boolean"?`<td${L(p,r,s.workspace.activeFramework)}><label class="grid-boolean-cell"><input type="checkbox" data-field-key="${c(p.key)}" data-field-entity="${c(d.id)}" ${Z(d,p.key)===!0?"checked":""} /></label></td>`:p.options?`<td${L(p,r,s.workspace.activeFramework)}>${ka(d.id,p.key,String(Z(d,p.key)),p.options)}</td>`:`<td${L(p,r,s.workspace.activeFramework)}><input data-field-key="${c(p.key)}" data-field-entity="${c(d.id)}" value="${c(Z(d,p.key))}" /></td>`).join("")}
                  <td class="grid-row-actions">
                    <button type="button" data-delete-entity="${c(d.id)}" data-confirm-text="Confirm delete" title="Delete ${c(d.name)}" aria-label="Delete ${c(d.name)}">Delete</button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  `},Jr=(e,t=null)=>{const a=U(e);if(!t)return a.entities;const s=rs(a).find(r=>r.key===t.key);if(!s)return a.entities;const n=t.direction==="desc"?-1:1;return a.entities.map((r,i)=>({entity:r,index:i})).sort((r,i)=>{const o=va(r.entity,s),l=va(i.entity,s),d=cs(o,l);if(d!==0)return d;const p=ei(o,l);return p!==0?p*n:r.index-i.index}).map(r=>r.entity)},Qr=(e,t,a,s)=>{const n=t?.key===e.key,r=n&&t?.direction==="asc"?"desc":"asc",i=n?t?.direction==="desc"?"descending":"ascending":"none",o=n?t?.direction==="desc"?"&darr;":"&uarr;":"";return`
    <th${L(e,a,s)} aria-sort="${i}">
      <button
        type="button"
        class="grid-sort-button ${n?"is-active":""}"
        data-grid-sort-key="${c(e.key)}"
        data-grid-sort-next="${r}"
        aria-label="Sort by ${c(e.label)} ${r==="asc"?"ascending":"descending"}"
      >
        <span>${c(e.label)}</span>
        <span class="grid-sort-indicator" aria-hidden="true">${o}</span>
      </button>
    </th>
  `},is=e=>e.workspace.activeFramework?Kr[e.workspace.activeFramework]??null:null,L=(e,t,a,s="")=>{const n=!!(a&&t&&e.key===t),r=[s,n?"grid-score-column":""].filter(Boolean).join(" ");return[r?` class="${c(r)}"`:"",n?` data-grid-score-column="${c(a??"")}"`:""].join("")},va=(e,t)=>t.key==="name"?e.name:t.key==="status"?e.status:t.key==="type"?e.type:Z(e,t.key),ei=(e,t)=>{const a=cs(e,t);if(a!==0)return a;if(Ie(e)&&Ie(t))return 0;if(typeof e=="number"&&typeof t=="number")return e-t;if(typeof e=="boolean"&&typeof t=="boolean")return Number(e)-Number(t);const s=typeof e=="string"&&e.trim()!==""?Number(e):NaN,n=typeof t=="string"&&t.trim()!==""?Number(t):NaN;return Number.isFinite(s)&&Number.isFinite(n)?s-n:String(e).localeCompare(String(t),void 0,{numeric:!0,sensitivity:"base"})},cs=(e,t)=>{const a=Ie(e),s=Ie(t);return a&&s?0:a?1:s?-1:0},Ie=e=>e==null||e==="",ti=e=>`
  <form class="schema-builder" data-schema-form>
    <div class="schema-builder__head">
      <strong>Schema builder</strong>
      <span>Add fields once; every canvas card and grid row gets the field.</span>
    </div>
    <label>
      <span>Label</span>
      <input name="label" data-schema-label placeholder="Confidence" autocomplete="off" />
    </label>
    <label>
      <span>Type</span>
      <select name="type" data-schema-type>
        ${Zr.map(t=>`<option value="${c(t)}">${c(t)}</option>`).join("")}
      </select>
    </label>
    <label>
      <span>Options</span>
      <input name="options" data-schema-options placeholder="High, Medium, Low" autocomplete="off" />
    </label>
    <label>
      <span>Default</span>
      <input name="defaultValue" data-schema-default placeholder="Optional" autocomplete="off" />
    </label>
    <label class="schema-check">
      <input type="checkbox" name="required" data-schema-required />
      <span>Required</span>
    </label>
    <label class="schema-check">
      <input type="checkbox" name="readonly" data-schema-readonly />
      <span>Read-only</span>
    </label>
    <button type="submit" data-add-field>Add field</button>
    <div class="schema-field-list">
      ${e.schema.fields.length===0?"<span>No custom fields yet</span>":e.schema.fields.map(t=>`
          <span title="${c(t.description??"")}">
            ${c(t.label)}
            <small>${c(t.type)}${t.required?" *":""}</small>
          </span>
        `).join("")}
    </div>
  </form>
`,ka=(e,t,a,s)=>`
  <select data-field-key="${c(t)}" data-field-entity="${c(e)}">
    ${s.map(n=>`<option value="${c(n)}" ${n===a?"selected":""}>${c(n)}</option>`).join("")}
  </select>
`,ai=e=>`
  <section class="utility-dock utility-dock--settings">
    <div class="panel-head">
      <div>
        <h2>Settings & data</h2>
        <span>Workspace files and room portability</span>
      </div>
    </div>
    <div class="utility-body">
      <div class="utility-group utility-group--workspace-file">
        <div>
          <strong>Workspace file</strong>
          <p class="dock-hint">Export the entire current room as a file. Imports never overwrite a room; after selecting a file, choose append or create new workspace.</p>
        </div>
        <button type="button" data-export-workspace>Export workspace file</button>
        <label class="workspace-file-picker">
          <span>Import workspace file</span>
          <input
            type="file"
            data-import-workspace-file
            accept="application/json,.json,.syncrel.json"
            aria-label="Import workspace file"
          />
        </label>
        <div class="workspace-file-summary" aria-label="Current workspace contents">
          <span><b>${e.entities.length}</b> cards</span>
          <span><b>${e.relations.length}</b> links</span>
          <span><b>${e.schema.fields.length}</b> fields</span>
        </div>
      </div>
      <div class="utility-group utility-group--grid-csv">
        <div>
          <strong>Grid CSV round-trip</strong>
          <p class="dock-hint">Export the current Fields view with active framework columns and sort order, then import edited rows back as typed cards.</p>
        </div>
        <button type="button" data-export-grid-csv>Export current grid CSV</button>
        <label class="workspace-file-picker">
          <span>Import grid CSV</span>
          <input
            type="file"
            data-import-grid-csv-file
            accept="text/csv,.csv"
            aria-label="Import grid CSV"
          />
        </label>
      </div>
    </div>
  </section>
`,si=`
          <rect width="64" height="64" fill="#202020"/>
          <path data-brand-shape="triangle" d="M8 9H56L8 57Z" fill="#ffffff"/>`,ae=e=>`
        <svg class="${e}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
${si}
        </svg>`;let Ge=null;const g=(e,t,a="info",s=1800)=>{const n=e.querySelector("[data-share-toast]");n&&(n.textContent=t,n.dataset.toastTone=a,n.hidden=!1,!(typeof window>"u"||typeof window.setTimeout!="function")&&(Ge&&typeof window.clearTimeout=="function"&&window.clearTimeout(Ge),Ge=window.setTimeout(()=>{n.hidden=!0},s)))},mt=new WeakMap,ht=new WeakMap,ni="Confirm",oi=3200,ne=(e,t)=>{if(t.dataset.confirmPending==="true")return ft(t),!0;ls(e,t),mt.set(t,{html:t.innerHTML,ariaLabel:t.getAttribute("aria-label"),title:t.getAttribute("title")}),t.dataset.confirmPending="true";const a=t.dataset.confirmText||ni;if(t.textContent=a,t.setAttribute("aria-label",a),t.setAttribute("title","Click again to confirm"),typeof t.focus=="function"&&t.focus(),typeof window<"u"&&typeof window.setTimeout=="function"){const s=window.setTimeout(()=>ft(t),oi);ht.set(t,s)}return!1},ls=(e,t)=>{for(const a of e.querySelectorAll("[data-confirm-pending='true']"))a!==t&&ft(a)},ft=e=>{const t=ht.get(e);t&&typeof window<"u"&&typeof window.clearTimeout=="function"&&window.clearTimeout(t),ht.delete(e);const a=mt.get(e);a&&(e.innerHTML=a.html,Sa(e,"aria-label",a.ariaLabel),Sa(e,"title",a.title)),mt.delete(e),delete e.dataset.confirmPending},Sa=(e,t,a)=>{a===null?e.removeAttribute(t):e.setAttribute(t,a)},ri=()=>typeof window<"u"&&typeof window.requestAnimationFrame=="function"&&typeof window.cancelAnimationFrame=="function"?{request:e=>window.requestAnimationFrame(e),cancel:e=>window.cancelAnimationFrame(e)}:{request:e=>globalThis.setTimeout(()=>e(typeof performance>"u"?Date.now():performance.now()),16),cancel:e=>globalThis.clearTimeout(e)},ds=(e,t=ri())=>{let a=null,s=null;const n=()=>{if(a=null,s===null)return;const i=s;s=null,e(i)};return{schedule:i=>{s=i,a===null&&(a=t.request(n))},flush:()=>{a!==null&&t.cancel(a),n()},cancel:()=>{a!==null&&t.cancel(a),a=null,s=null}}};let T=null;const ps=3,ii="http://www.w3.org/2000/svg",us="syncrel:tutorial-seen",$a="syncrel:chat-author",Ea="syncrel:spec-viewer",ms=.35,hs=2.5,xa=.15,ci=22,Ze=3,li=Ka({transportEnabled:!1,online:!0,connected:!1,connecting:!1,activeUserCount:1}),Ot="select",di=(e,t)=>{e.innerHTML=ui(),e.dataset.activeTool=Ot,e.dataset.accessMode=ja(window.location.href,t.getState()),ji(e,t);let a=[],s=null,n=t.activeUserCount(),r=t.syncStatus(),i=t.presenceUsers();const o=y=>{const v=e.querySelector(`[data-region="${y}"]`);if(!v)throw new Error(`Missing region: ${y}`);return v},l={commandBar:o("commandBar"),bottomToolbar:o("bottomToolbar"),frameworkWelcome:o("frameworkWelcome"),frameworks:o("frameworks"),map:o("map"),relation:o("relation"),grid:o("grid"),roadmap:o("roadmap"),spec:o("spec"),settings:o("settings"),chat:o("chat")},d={},p=y=>{s=y;const v=e.dataset.accessMode!=="view";A(l.commandBar,"commandBar",gi(y,a,n,we(e),r,i),d),A(l.bottomToolbar,"bottomToolbar",Mi(y,ce(e)),d),A(l.frameworkWelcome,"frameworkWelcome",Pi(y,e.dataset.pendingFrameworkWelcome??null),d),A(l.frameworks,"frameworks",ur(y),d),A(l.map,"map",kr(y,sc(e),i),d),A(l.relation,"relation",Rr(y),d),A(l.grid,"grid",Xr(y,qt(e)),d),A(l.roadmap,"roadmap",Fr(y),d),A(l.spec,"spec",Wr(y,_s(e),Wt(),v,oc(e,v)),d),A(l.settings,"settings",ai(y),d),A(l.chat,"chat",Si(y),d),Dt(e),Ht(e,j(e)),As(e,ce(e)),Es(e),Nt(e),vs(e)},u=()=>{Et().then(y=>{a=y,s&&p(s)})};Ti(e,t,()=>p(t.getState()),u);const m=t.subscribePresence(y=>{n=y,s&&p(s)}),f=t.subscribeSyncStatus(y=>{r=y,s&&p(s)}),h=t.subscribePresenceUsers(y=>{i=y,s&&p(s)});t.subscribe(p),u(),window.setTimeout(()=>{localStorage.getItem(us)!=="1"&&Oe(e,0)},120),window.addEventListener("beforeunload",()=>{m(),f(),h(),t.destroy()},{once:!0})},pi=e=>{const t=document.activeElement;return t instanceof HTMLElement&&e.contains(t)&&t.matches("textarea, input:not([type=checkbox]):not([type=radio])")},A=(e,t,a,s)=>{s[t]!==a&&(pi(e)||(s[t]=a,e.innerHTML=a))},ui=()=>`
  <main class="app-shell">
    <section class="main-stage">
      <header class="command-bar" data-region="commandBar"></header>
      ${hi()}
      ${yi()}
      ${mi()}
      <div class="workbench">
        <div class="region region--map" data-region="map"></div>
        <div class="region region--framework-welcome" data-region="frameworkWelcome"></div>
        <div class="tool-panel-stack" data-tool-panel-stack>
          ${$e("relation","Relation")}
          ${$e("grid","Fields")}
          ${$e("roadmap","Roadmap")}
          ${$e("settings","Settings & Data")}
        </div>
        ${wi()}
      </div>
      <footer class="bottom-toolbar" data-region="bottomToolbar"></footer>
    </section>
  </main>
  <div class="command-palette" data-command-palette hidden>
    <div class="command-dialog" role="dialog" aria-modal="true" aria-label="Command palette">
      <input data-command-search placeholder="Jump, create, or run..." autocomplete="off" />
      <div class="command-list" data-command-list></div>
    </div>
  </div>
  <div class="share-modal" data-share-modal hidden>
    <section class="share-dialog" role="dialog" aria-modal="true" aria-label="Share workspace">
      <div class="share-dialog__head">
        <div>
          <strong>Share workspace</strong>
          <span>Edit or view access for this room</span>
        </div>
        <button type="button" class="tool-panel__close" data-close-share-modal title="Close Share" aria-label="Close Share">
          ${b("close")}
        </button>
      </div>
      <div class="share-links">
        <label class="share-link-row" data-share-edit-row hidden>
          <span>Edit link</span>
          <input data-share-edit-link readonly aria-label="Edit link" />
          <button type="button" data-copy-share-link="edit">Copy</button>
        </label>
        <label class="share-link-row">
          <span>View-only link</span>
          <input data-share-view-link readonly aria-label="View-only link" />
          <button type="button" data-copy-share-link="view">Copy</button>
        </label>
      </div>
      <p class="share-dialog__note">View-only links open the room without editing controls in this client.</p>
    </section>
  </div>
  <div class="workspace-import-modal" data-workspace-import-modal hidden>
    <section class="workspace-import-dialog" role="dialog" aria-modal="true" aria-label="Import workspace file">
      <div class="workspace-import-dialog__head">
        <div>
          <strong>Import workspace file</strong>
          <span data-workspace-import-summary>Choose how to place this file.</span>
        </div>
        <button type="button" class="tool-panel__close" data-close-workspace-import title="Close import" aria-label="Close import">
          ${b("close")}
        </button>
      </div>
      <div class="workspace-import-dialog__actions">
        <button type="button" data-workspace-import-action="append">
          <strong>Append to current workspace</strong>
          <span>Add cards, fields, links, specs, polls, and chat without overwriting existing room data.</span>
        </button>
        <button type="button" data-workspace-import-action="new" data-confirm-text="Create room">
          <strong>Create new workspace</strong>
          <span>Save this file as its own room with a fresh local workspace link.</span>
        </button>
      </div>
      <p class="workspace-import-dialog__note">Import never replaces an existing room automatically.</p>
    </section>
  </div>
  <div class="shortcuts-modal" data-shortcuts-modal hidden>
    <section class="shortcuts-dialog" role="dialog" aria-modal="true" aria-label="Keyboard shortcuts">
      <div class="shortcuts-dialog__head">
        <strong>Keyboard shortcuts</strong>
        <button type="button" class="tool-panel__close" data-close-shortcuts title="Close shortcuts" aria-label="Close shortcuts">
          ${b("close")}
        </button>
      </div>
      <div class="shortcuts-list">
        <div data-shortcut-key="mod-k"><kbd>Cmd/Ctrl K</kbd><span>Command palette</span></div>
        <div data-shortcut-key="question"><kbd>?</kbd><span>Keyboard shortcuts</span></div>
        <div data-shortcut-key="escape"><kbd>Esc</kbd><span>Close topmost panel</span></div>
        <div data-shortcut-key="arrows"><kbd>Up/Down</kbd><span>Move through command results</span></div>
        <div data-shortcut-key="enter"><kbd>Enter</kbd><span>Run highlighted command</span></div>
        <div data-shortcut-key="undo"><kbd>Cmd/Ctrl Z</kbd><span>Undo</span></div>
        <div data-shortcut-key="redo"><kbd>Shift Cmd/Ctrl Z</kbd><span>Redo</span></div>
      </div>
    </section>
  </div>
  <div class="share-toast" data-share-toast role="status" aria-live="polite" hidden></div>
  <div class="tutorial-layer" data-tutorial-layer hidden>
    <div class="tutorial-spotlight" data-tutorial-spotlight></div>
    <section class="tutorial-card" data-tutorial-card role="dialog" aria-modal="false" aria-label="Syncrel tutorial"></section>
  </div>
  ${fi()}
`,mi=()=>`
  <section class="chat-popover" data-chat-panel hidden>
    <div class="tool-panel__chrome">
      <strong>Room Chat</strong>
      <button
        type="button"
        class="tool-panel__close"
        data-close-chat
        title="Close Room Chat"
        aria-label="Close Room Chat"
      >
        ${b("close")}
      </button>
    </div>
    <div class="chat-messages" data-region="chat"></div>
    <form class="chat-form" data-chat-form>
      <input name="message" data-chat-input autocomplete="off" placeholder="Message this room" />
      <button type="submit" title="Send message" aria-label="Send message">${b("send")}</button>
    </form>
  </section>
`,hi=()=>`
  <section class="sync-status-popover" data-sync-status-popover hidden>
    <strong data-sync-status-title>Local-first workspace</strong>
    <p data-sync-status-description>This workspace is saved in this browser.</p>
  </section>
`,fi=()=>`
  <section class="mobile-gate" data-mobile-gate aria-labelledby="mobile-gate-title">
    <div class="mobile-gate__card">
      ${ae("mobile-gate__mark")}
      <h1 id="mobile-gate-title">Syncrel is built for desktop browsers</h1>
      <p>Open this room on a laptop or desktop to use the map, fields, specs, and panels without layout collisions.</p>
      <div class="mobile-gate__actions">
        <button type="button" data-copy-current-link>Copy link</button>
        <a href="/">Landing page</a>
      </div>
    </div>
  </section>
`,yi=()=>`
  <section class="framework-popover" data-tool-panel="frameworks" hidden>
    <div class="tool-panel__chrome">
      <strong>Framework Library</strong>
      <button
        type="button"
        class="tool-panel__close"
        data-close-panel="frameworks"
        title="Close Framework Library"
        aria-label="Close Framework Library"
      >
        ${b("close")}
      </button>
    </div>
    <div class="region region--tool" data-region="frameworks"></div>
  </section>
`,$e=(e,t)=>`
  <section class="${e==="grid"||e==="roadmap"?`tool-panel tool-panel--${e}`:"tool-panel"}" data-tool-panel="${c(e)}" hidden>
    <div class="tool-panel__chrome">
      <strong>${c(t)}</strong>
      <button
        type="button"
        class="tool-panel__close"
        data-close-panel="${c(e)}"
        title="Close ${c(t)}"
        aria-label="Close ${c(t)}"
      >
        ${b("close")}
      </button>
    </div>
    <div class="region region--tool" data-region="${c(e)}"></div>
  </section>
`,wi=()=>`
  <section class="tool-panel tool-panel--spec" data-tool-panel="spec" data-spec-dock hidden>
    <div class="tool-panel__chrome spec-dock__chrome">
      <div>
        <strong>Spec</strong>
      </div>
      <button
        type="button"
        class="tool-panel__close"
        data-close-panel="spec"
        title="Close Spec"
        aria-label="Close Spec"
      >
        ${b("close")}
      </button>
    </div>
    <div class="region region--tool" data-region="spec"></div>
  </section>
`,gi=(e,t=[],a=1,s="edit",n=li,r=[])=>{const i=e.workspace.selectedEntityId?e.entities.find(S=>S.id===e.workspace.selectedEntityId)??null:null,o=e.relations.find(S=>S.id===e.workspace.selectedRelationId),l=e.workspace.activeFramework?q(e.workspace.activeFramework):null,d=Ne(e),p=fs(d,e.workspace.activeFramework),u=Ai(d,p),m=p>0,f=p>=0&&p<d.length-1,h=Ei(e,t),y=Math.max(1,Math.round(a)),v=`${y} active`,x=n.label,M=`${n.title}: ${n.description}`,E=s==="view",_=E?'disabled aria-disabled="true" data-view-only-disabled="true"':"";return`
    <div class="workspace-title" data-access-mode="${s}">
      ${ae("workspace-brand__mark")}
      <strong>Sync Rel</strong>
      <label class="room-switcher">
        <span class="sr-only">Room</span>
        <select data-room-switch aria-label="Switch room" title="Switch room">
          ${h.map(S=>`
            <option value="${c(S.room)}" ${S.room===e.workspace.room?"selected":""}>
              ${c(xi(S))}
            </option>
          `).join("")}
        </select>
      </label>
      ${E?`
        <span class="access-mode-badge" data-view-only-badge>Viewing</span>
        <span class="access-mode-hint" data-request-edit-hint>Request edit link</span>
      `:""}
      <button type="button" class="workspace-icon-command" data-rename-workspace title="Rename workspace" aria-label="Rename workspace" ${_}>${b("rename")}</button>
      <button type="button" class="workspace-icon-command" data-new-workspace title="New room" aria-label="New room" ${_}>${b("new")}</button>
      <button type="button" class="workspace-icon-command workspace-icon-command--danger" data-delete-workspace data-confirm-text="Confirm delete" title="Delete room" aria-label="Delete room" ${_}>${b("trash")}</button>
    </div>
    <nav class="framework-topbar" data-framework-bar aria-label="Framework views">
      <button
        type="button"
        class="framework-topbar__nav"
        data-framework-nav="prev"
        title="Previous framework"
        aria-label="Previous framework"
        ${m?"":"disabled"}
      >
        ${b("chevronLeft")}
      </button>
      <div
        class="framework-topbar__tabs"
        role="tablist"
        aria-label="Visible framework views"
        style="--visible-framework-count: ${Math.max(u.length,1)}"
        data-visible-framework-count="${u.length}"
        data-total-framework-count="${d.length}"
      >
        ${u.map(S=>`
          <button
            type="button"
            class="framework-topbar__tab ${S.id===e.workspace.activeFramework?"is-active":""}"
            data-framework="${c(S.id)}"
            role="tab"
            aria-selected="${S.id===e.workspace.activeFramework?"true":"false"}"
            title="${c(S.label)}"
          >
            ${c(S.shortLabel)}
          </button>
        `).join("")}
      </div>
      <button
        type="button"
        class="framework-topbar__nav"
        data-framework-nav="next"
        title="Next framework"
        aria-label="Next framework"
        ${f?"":"disabled"}
      >
        ${b("chevronRight")}
      </button>
      <button
        type="button"
        class="framework-topbar__manage"
        data-tool-toggle="frameworks"
        aria-expanded="false"
        title="Show all frameworks"
        aria-label="Show all frameworks"
      >
        ${b("frameworks")}
      </button>
    </nav>
    <div class="selection-readout">
      <span>${c(l?.label??o?.type??i?.type??"base")}</span>
      <strong>${c(o?.label??i?.name??"No selection")}</strong>
      <div class="command-actions">
        <button
          type="button"
          class="sync-status-chip sync-status-chip--${n.kind}"
          data-toggle-sync-status
          data-sync-kind="${n.kind}"
          data-active-users="${y}"
          data-sync-title="${c(n.title)}"
          data-sync-description="${c(n.description)}"
          aria-expanded="false"
          title="${c(M)}"
          aria-label="${c(M)}"
        >
          <span aria-hidden="true"></span>${c(x)}
        </button>
        ${bi(r)}
        <button type="button" data-toggle-chat aria-expanded="false" title="Room chat - ${c(v)}" aria-label="Room chat - ${c(v)}">
          ${b("chat")}
          ${(e.chat?.length??0)>0?`<span class="command-badge">${Math.min(e.chat?.length??0,99)}</span>`:""}
        </button>
        <button type="button" class="share-command" data-share-workspace title="Share workspace" aria-label="Share workspace">${b("share")}<span>Share</span></button>
        <button type="button" data-start-tutorial title="Start tutorial" aria-label="Start tutorial">${b("tutorial")}</button>
        <button type="button" data-open-command title="Command palette" aria-label="Command palette">${b("command")}</button>
      </div>
    </div>
  `},bi=e=>{const t=e.filter(a=>!a.local).slice(0,3);return t.length===0?"":`
    <div class="presence-chips" data-presence-chips aria-label="Online collaborators">
      ${t.map(a=>`
        <span class="presence-chip" style="--presence-color:${c(ki(a.color))}" title="${c(a.name)}">
          <span class="presence-chip__dot" aria-hidden="true"></span>
          ${c(vi(a.name))}
        </span>
      `).join("")}
    </div>
  `},vi=e=>{const t=e.trim().split(/\s+/).filter(Boolean);return(t.length>1?`${t[0][0]??""}${t[t.length-1][0]??""}`:(t[0]??"?").slice(0,2)).toUpperCase()},ki=e=>/^#[0-9a-fA-F]{6}$/.test(e)?e:"var(--blue)",Si=e=>{const t=e.chat??[];return t.length===0?'<div class="chat-empty">No messages yet.</div>':t.map(a=>`
      <article class="chat-message">
        <div>
          <strong>${c(a.author)}</strong>
          <time datetime="${new Date(a.createdAt).toISOString()}">${c($i(a.createdAt))}</time>
        </div>
        <p>${c(a.text)}</p>
      </article>
    `).join("")},$i=e=>new Date(e).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}),Ei=(e,t)=>{const a={room:e.workspace.room,name:e.workspace.name,savedAt:e.workspace.updatedAt},s=new Map([[a.room,a]]);for(const n of[...t].sort((r,i)=>i.savedAt-r.savedAt))s.has(n.room)||s.set(n.room,n);return Array.from(s.values())},xi=e=>{const t=e.name.trim();return!t||t===e.room?e.room:`${t} · ${e.room}`},fs=(e,t)=>{if(e.length===0)return-1;const a=e.findIndex(s=>s.id===t);return a>=0?a:0},Ai=(e,t)=>{if(e.length<=Ze)return e;const a=t>=0?t:0,s=Math.min(Math.max(a-1,0),Math.max(e.length-Ze,0));return e.slice(s,s+Ze)},_i=(e,t)=>{const a=Ne(e),s=fs(a,e.workspace.activeFramework);return a[s+t]?.id??null},Pi=(e,t=null)=>{const a=Ne(e),s=e.workspace.activeFramework??a[0]?.id??null;if(!s||s!==t)return"";const n=q(s),r=n.fields.filter(i=>!i.readonly).slice(0,4).map(i=>i.label);return`
    <section
      class="framework-welcome"
      data-framework-welcome="${c(n.id)}"
      role="dialog"
      aria-modal="false"
      aria-label="${c(n.label)} welcome"
    >
      <button
        type="button"
        class="framework-welcome__close"
        data-close-framework-welcome="${c(n.id)}"
        title="Close ${c(n.label)} welcome"
        aria-label="Close ${c(n.label)} welcome"
      >
        ${b("close")}
      </button>
      <span>Framework</span>
      <h2>${c(n.label)}</h2>
      <p>${c(n.description)}</p>
      ${r.length>0?`
        <div class="framework-welcome__fields" aria-label="${c(n.label)} starter fields">
          ${r.map(i=>`<span>${c(i)}</span>`).join("")}
        </div>
      `:""}
    </section>
  `},ys=(e,t,a)=>{const s=t.getState(),r=(s.workspace.enabledFrameworks?.length?s.workspace.enabledFrameworks:s.workspace.activeFramework?[s.workspace.activeFramework]:[]).includes(a),i=s.workspace.frameworkWelcomeSeen?.includes(a)??!1;if(r||i){ie(e);return}e.dataset.pendingFrameworkWelcome=a,t.markFrameworkWelcomeSeen(a)},ie=e=>{delete e.dataset.pendingFrameworkWelcome},Mi=(e,t=Ot)=>{const a=e.workspace.selectedEntityId?e.entities.find(s=>s.id===e.workspace.selectedEntityId)??null:null;return`
    <div class="bottom-toolbar__primary" aria-label="Canvas tools">
      ${oe("select","Select","Pick and edit cards",t)}
      ${oe("hand","Hand","Pan the canvas",t)}
      ${oe("node","Node","Click the canvas to place nodes repeatedly",t,!0)}
      ${oe("connector","Link","Drag from one card to another",t)}
      ${oe("note","Note","Click the canvas to place notes",t)}
      ${Ee("grid","Fields","Open field schema and rows","field",String(e.schema.fields.length))}
      ${Ee("roadmap","Roadmap","Open now next later roadmap","roadmap",String(he(e).length))}
      ${Ee("spec","Spec","Open selected card spec document","spec",a?.status?a.status.slice(0,1).toUpperCase():"-")}
      ${Ee("settings","More","Open settings and data tools","settings","Data")}
    </div>
    <div class="bottom-toolbar__utility">
      <div class="zoom-controls" aria-label="Canvas zoom controls">
        <button type="button" class="icon-command" data-zoom-out title="Zoom out" aria-label="Zoom out">${b("zoomOut")}</button>
        <button type="button" class="icon-command zoom-value" data-zoom-reset title="Reset zoom" aria-label="Reset zoom"><span data-zoom-value>100%</span></button>
        <button type="button" class="icon-command" data-zoom-in title="Zoom in" aria-label="Zoom in">${b("zoomIn")}</button>
      </div>
      <button type="button" class="icon-command" data-undo title="Undo" aria-label="Undo">${b("undo")}</button>
      <button type="button" class="icon-command" data-redo title="Redo" aria-label="Redo">${b("redo")}</button>
    </div>
  `},oe=(e,t,a,s,n=!1)=>`
  <button
    type="button"
    class="bottom-tool bottom-tool--mode ${s===e?"is-active":""}"
    data-tool-mode="${e}"
    data-tool-icon="${e}"
    ${n?"data-add-entity":""}
    aria-pressed="${s===e?"true":"false"}"
    title="${c(a)}"
    aria-label="${c(a)}"
  >
    ${b(e)}
    <span class="sr-only">${c(t)}</span>
  </button>
`,Ee=(e,t,a,s,n)=>`
  <button
    type="button"
    class="bottom-tool bottom-tool--drawer"
    data-tool-toggle="${c(e)}"
    data-tool-icon="${c(e)}"
    aria-expanded="false"
    title="${c(a)}"
    aria-label="${c(a)}"
  >
    ${b(s)}
    <span class="sr-only">${c(t)}</span>
    <span class="tool-badge">${c(n)}</span>
  </button>
`,b=e=>`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${{select:'<path d="M5 3l12 9-5 1.5 3.5 6-2.8 1.5-3.4-6L5 19V3z" />',hand:'<path d="M7 12V6.5a1.5 1.5 0 013 0V12" /><path d="M10 11V5.5a1.5 1.5 0 013 0V12" /><path d="M13 12V7.5a1.5 1.5 0 013 0V14" /><path d="M16 13.5l.7-.7a1.7 1.7 0 012.4 2.4l-3.2 3.2A6 6 0 0111.7 20H11a6 6 0 01-6-6v-2a1.5 1.5 0 013 0v1" />',node:'<rect x="5" y="5" width="14" height="14" rx="2" /><path d="M9 12h6" /><path d="M12 9v6" />',connector:'<circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="12" r="2.5" /><path d="M8.5 12h7" />',note:'<path d="M6 4h9l3 3v13H6V4z" /><path d="M15 4v4h4" /><path d="M9 12h6" /><path d="M9 16h4" />',field:'<rect x="4" y="5" width="16" height="14" rx="1" /><path d="M4 10h16" /><path d="M9 5v14" /><path d="M15 5v14" />',roadmap:'<path d="M5 6h4v12H5z" /><path d="M10 6h4v12h-4z" /><path d="M15 6h4v12h-4z" /><path d="M7 9h1" /><path d="M12 12h1" /><path d="M17 15h1" />',spec:'<path d="M6 4h8l4 4v12H6V4z" /><path d="M14 4v5h4" /><path d="M9 13h6" /><path d="M9 17h5" />',settings:'<path d="M5 7h14" /><path d="M5 12h14" /><path d="M5 17h14" /><circle cx="9" cy="7" r="1.6" fill="currentColor" stroke="none" /><circle cx="15" cy="12" r="1.6" fill="currentColor" stroke="none" /><circle cx="11" cy="17" r="1.6" fill="currentColor" stroke="none" />',chat:'<path d="M5 6h14v10H9l-4 4V6z" /><path d="M9 10h6" /><path d="M9 13h4" />',new:'<path d="M12 5v14" /><path d="M5 12h14" />',rename:'<path d="M5 19l4.5-1 9-9a2.1 2.1 0 00-3-3l-9 9L5 19z" /><path d="M13.5 6.5l4 4" /><path d="M5 21h14" />',share:'<path d="M9 15l6-6" /><path d="M10 8h6v6" /><path d="M5 6v13h13" />',trash:'<path d="M5 7h14" /><path d="M10 11v6" /><path d="M14 11v6" /><path d="M8 7l1-3h6l1 3" /><path d="M7 7l1 13h8l1-13" />',send:'<path d="M4 12l16-7-7 16-2-7-7-2z" /><path d="M11 14l4-4" />',undo:'<path d="M9 8H4v5" /><path d="M4 8l5 5" /><path d="M20 17a7 7 0 00-11-5" />',redo:'<path d="M15 8h5v5" /><path d="M20 8l-5 5" /><path d="M4 17a7 7 0 0111-5" />',command:'<circle cx="11" cy="11" r="5.5" /><path d="M16 16l3.5 3.5" />',tutorial:'<path d="M9.5 8a3 3 0 115 2.3c-1.3.8-2 1.5-2 3.2" /><path d="M12.5 18h.01" />',zoomIn:'<circle cx="10.5" cy="10.5" r="5.5" /><path d="M10.5 8v5" /><path d="M8 10.5h5" /><path d="M15 15l4 4" />',zoomOut:'<circle cx="10.5" cy="10.5" r="5.5" /><path d="M8 10.5h5" /><path d="M15 15l4 4" />',frameworks:'<path d="M5 6h14" /><path d="M5 12h14" /><path d="M5 18h14" /><path d="M12 4v16" />',chevronLeft:'<path d="M15 6l-6 6 6 6" />',chevronRight:'<path d="M9 6l6 6-6 6" />',close:'<path d="M6 6l12 12" /><path d="M18 6L6 18" />'}[e]}</svg>`,Ti=(e,t,a,s)=>{let n=null;const r=()=>{if(Qe(e)||D(e)||Je(e))return!0;if(W(e))return n=null,!0;if(Re(e))return!0;if(at())return!1;if(tt(e))return!0;const i=t.getState();return i.workspace.selectedEntityId||i.workspace.selectedRelationId?(t.select(null),!0):(_a(e,"select"),!0)};e.addEventListener("pointerdown",i=>{const o=i.target;if(!(o instanceof Element))return;const l=o.closest("[data-spec-view-toggle]");l&&(i.preventDefault(),Pa(e,t,a,l))}),e.addEventListener("click",i=>{const o=i.target;if(!(o instanceof Element))return;if(o.closest("[data-command-palette]")===o){D(e);return}if(o.closest("[data-share-modal]")===o){Je(e);return}if(o.closest("[data-workspace-import-modal]")===o){W(e),n=null;return}if(o.closest("[data-shortcuts-modal]")===o){Qe(e);return}if(o.closest("[data-close-share-modal]")){Je(e);return}if(o.closest("[data-close-workspace-import]")){W(e),n=null;return}const l=o.closest("[data-workspace-import-action]");if(l){const w=l.dataset.workspaceImportAction==="new"?"new":"append";if(w==="new"&&n&&!ne(e,l))return;Di(e,t,w,n,s),n=null;return}const d=o.closest("[data-copy-share-link]");if(d){Ki(e,t,d.dataset.copyShareLink==="view"?"view":"edit");return}if(o.closest("[data-close-shortcuts]")){Qe(e);return}if(o.closest("[data-copy-current-link]")){Yi(e);return}const p=o.closest("[data-command-action]");if(p){Mc(e,t,p.dataset.commandAction??"");return}const u=o.closest("[data-tool-mode]");if(u){_a(e,xs(u.dataset.toolMode));return}const m=o.closest("[data-close-panel]");if(m){He(e,m.dataset.closePanel??"",!1);return}if(o.closest("[data-close-framework-welcome]")){ie(e);const w=e.querySelector('[data-region="frameworkWelcome"]');w&&(w.innerHTML="");return}if(o.closest("[data-close-chat]")){Re(e);return}if(o.closest("[data-toggle-sync-status]")){Zi(e);return}if(o.closest("[data-toggle-chat]")){Gi(e);return}if(o.closest("[data-close-inspector]")){t.select(null);return}const h=o.closest("[data-open-spec]");if(h){const w=h.dataset.openSpec||t.getState().workspace.selectedEntityId;w&&w!==t.getState().workspace.selectedEntityId&&t.select(w),et(e,"spec"),yt(e,w??void 0);return}const y=o.closest("[data-tool-toggle]");if(y){Qi(e,y.dataset.toolToggle??""),y.dataset.toolToggle==="spec"&&yt(e);return}const v=o.closest("[data-roadmap-select]");if(v){t.select(v.dataset.roadmapSelect??null);return}const x=o.closest("[data-spec-insert]");if(x){bc(e,t,x.dataset.specInsert??"");return}if(o.closest("[data-toggle-spec-outline]")){fc(e);return}const M=o.closest("[data-spec-view-toggle]");if(M){Pa(e,t,a,M);return}const E=o.closest("[data-add-spec-poll]");if(E){G();const w=E.dataset.addSpecPoll||t.getState().workspace.selectedEntityId;w&&t.addSpecPoll(w),g(e,w?"Poll added":"Select a card first",w?"success":"warning");return}const _=o.closest("[data-remove-spec-poll]");if(_){G(),t.removeSpecPoll(_.dataset.specPollEntity??"",_.dataset.removeSpecPoll??""),g(e,"Poll removed","success");return}const S=o.closest("[data-add-spec-poll-option]");if(S){G(),t.addSpecPollOption(S.dataset.specPollEntity??"",S.dataset.addSpecPollOption??""),g(e,"Poll option added","success");return}const C=o.closest("[data-remove-spec-poll-option]");if(C){G(),t.removeSpecPollOption(C.dataset.specPollEntity??"",C.dataset.removeSpecPollOption??"",C.dataset.specPollOption??""),g(e,"Poll option removed","success");return}const I=o.closest("[data-spec-poll-vote]");if(I){G();const w=I.dataset.specPollEntity??"",F=I.dataset.specPollVote??"",ta=Wt();if(Is(t.getState(),w,F,ta)){g(e,"You already voted in this poll","warning");return}t.voteSpecPoll(w,F,I.dataset.specPollOption??"",ta),g(e,"Vote recorded","success");return}if(o.closest("[data-new-workspace]")){ws();return}if(o.closest("[data-rename-workspace]")){Ii(e,t,s);return}const z=o.closest("[data-delete-workspace]");if(z){if(!ne(e,z))return;Li(e,t,s);return}if(o.closest("[data-zoom-in]")){Ma(e,xa);return}if(o.closest("[data-zoom-out]")){Ma(e,-xa);return}if(o.closest("[data-zoom-reset]")){wt(e,1);return}if(o.closest("[data-start-tutorial]")){Oe(e,0);return}if(o.closest("[data-open-settings]")){et(e,"settings");return}const B=o.closest("[data-tutorial-action]");if(B){Ac(e,B.dataset.tutorialAction??"");return}if(o.closest("[data-open-command]")){La(e,t);return}if(o.closest("[data-share-workspace]")){zi(e,t);return}if(o.closest("[data-undo]")){t.undo();return}if(o.closest("[data-redo]")){t.redo();return}const K=o.closest("[data-delete-relation]");if(K){if(!ne(e,K))return;t.removeRelation(K.dataset.deleteRelation??""),g(e,"Relation deleted","success"),tt(e);return}const Y=o.closest("[data-delete-checked-entities]");if(Y){const w=Cc(e);if(w.length===0){g(e,"Select rows to delete","warning");return}if(!ne(e,Y))return;for(const F of w)t.removeEntity(F);g(e,`${xe(w.length,"card")} deleted`,"success");return}const Yt=o.closest("button[data-grid-sort-key]");if(Yt){ac(e,Yt.dataset.gridSortKey??""),a();return}const Gt=o.closest("[data-relation-id]");if(Gt){t.selectRelation(Gt.dataset.relationId??null),et(e,"relation");return}const je=o.closest("[data-delete-entity]");if(je){if(!ne(e,je))return;t.removeEntity(je.dataset.deleteEntity??""),g(e,"Card deleted","success");return}const ze=o.closest("[data-quick-create]");if(ze){mc(e,t,ze.dataset.quickSource??"",ze.dataset.quickCreate??"right");return}if(o.closest("[data-add-entity]")){t.addEntity({position:Ts(t.getState())}),Ut(e,t),g(e,"Card added","success");return}const Zt=o.closest("[data-framework-nav]");if(Zt){const w=Zt.dataset.frameworkNav==="prev"?-1:1,F=_i(t.getState(),w);F&&(ie(e),t.applyFramework(F));return}const Xt=o.closest("[data-add-framework]");if(Xt){const w=Xt.dataset.addFramework;ys(e,t,w),t.enableFramework(w),g(e,`${q(w)?.label??"Framework"} added`,"success");return}const Jt=o.closest("[data-remove-framework]");if(Jt){const w=Jt.dataset.removeFramework;ie(e),t.removeFramework(w),g(e,`${q(w)?.label??"Framework"} removed`,"success");return}const Qt=o.closest("[data-framework]");if(Qt){ie(e),t.applyFramework(Qt.dataset.framework);return}if(o.closest("[data-export-workspace]")){Ri(e,t);return}if(o.closest("[data-export-grid-csv]")){Oi(e,t);return}const ea=o.closest("[data-row-id]");if(ea&&!o.closest("input, select, textarea, button, label")){const w=ea.dataset.rowId??null;w&&w!==t.getState().workspace.selectedEntityId&&t.select(w);return}const se=o.closest("[data-map-surface]"),Be=ce(e);if(se&&i instanceof MouseEvent&&(Be==="node"||Be==="note")&&!o.closest("[data-card-id], [data-relation-id], input, textarea, select, button, form")){if(se.dataset.justPanned==="1"||P(e))return;const w=gt(se,i);uc(e,t,{x:w.x-ue,y:w.y-me},Be);return}if(se&&i instanceof MouseEvent&&!o.closest("[data-card-id], [data-relation-id], input, textarea, select, button, form")){const w=tc(e.dataset.openToolPanel,se.dataset.justPanned==="1");w.closePanels&&tt(e),w.clearSelection&&t.select(null)}}),e.addEventListener("change",i=>{const o=i.target;if(!(o instanceof HTMLElement))return;if(o instanceof HTMLInputElement&&o.dataset.importWorkspaceFile!==void 0){Ni(e,o,d=>{n=d});return}if(o instanceof HTMLInputElement&&o.dataset.importGridCsvFile!==void 0){Fi(e,t,o);return}if(o instanceof HTMLSelectElement&&o.dataset.roomSwitch!==void 0){Ft(o.value);return}const l=o.closest("[data-map-layout-mode]");if(l){nc(e,l.value),a();return}if(o instanceof HTMLSelectElement&&o.dataset.relationType!==void 0){t.patchRelation(o.dataset.relationType,{type:o.value});return}if(o instanceof HTMLTextAreaElement&&o.dataset.specDoc!==void 0){T&&(window.clearTimeout(T),T=null),t.patchEntity(o.dataset.specDoc,{doc:o.value});return}if(o instanceof HTMLInputElement&&o.dataset.gridName!==void 0){t.patchEntity(o.dataset.gridName,{name:o.value});return}if(o instanceof HTMLInputElement&&o.dataset.exportCheckAll!==void 0){for(const d of e.querySelectorAll("[data-export-check]"))d.checked=o.checked;return}if(o instanceof HTMLInputElement&&o.dataset.specTitle!==void 0){t.patchEntity(o.dataset.specTitle,{name:o.value});return}if(o instanceof HTMLInputElement&&o.dataset.inlineTitle!==void 0){t.patchEntity(o.dataset.inlineTitle,{name:o.value});return}if(o instanceof HTMLInputElement&&o.dataset.inspectorName!==void 0){t.patchEntity(o.dataset.inspectorName,{name:o.value});return}if(o instanceof HTMLSelectElement&&o.dataset.inspectorType!==void 0){t.patchEntity(o.dataset.inspectorType,{type:o.value});return}if(o instanceof HTMLSelectElement&&o.dataset.inspectorStatus!==void 0){t.patchEntity(o.dataset.inspectorStatus,{status:o.value});return}if((o instanceof HTMLInputElement||o instanceof HTMLSelectElement)&&o.dataset.inspectorFieldKey!==void 0){const d=o.dataset.inspectorFieldEntity??"",p=o.dataset.inspectorFieldKey??"",u=o instanceof HTMLInputElement&&o.type==="checkbox"?o.checked:Ra(o.value);t.patchEntity(d,{fields:{[p]:u}});return}if((o instanceof HTMLInputElement||o instanceof HTMLSelectElement)&&o.dataset.fieldKey!==void 0){const d=o.dataset.fieldEntity??"",p=o.dataset.fieldKey??"",u=o instanceof HTMLInputElement&&o.type==="checkbox"?o.checked:Ra(o.value);if(p==="status"){const m=t.getState();t.setState({...m,entities:m.entities.map(f=>f.id===d?{...f,status:String(u)}:f)});return}t.patchEntity(d,{fields:{[p]:u}})}}),e.addEventListener("input",i=>{const o=i.target;if(o instanceof HTMLInputElement&&o.dataset.commandSearch!==void 0){Cs(e,t,o.value);return}if(o instanceof HTMLInputElement&&o.dataset.inlineTitle!==void 0){t.patchEntity(o.dataset.inlineTitle,{name:o.value});return}if(o instanceof HTMLInputElement&&o.dataset.relationLabel!==void 0){t.patchRelation(o.dataset.relationLabel,{label:o.value});return}if(o instanceof HTMLInputElement&&o.dataset.inspectorName!==void 0){t.patchEntity(o.dataset.inspectorName,{name:o.value});return}if(o instanceof HTMLInputElement&&o.dataset.specPollQuestion!==void 0){t.patchSpecPollQuestion(o.dataset.specPollEntity??"",o.dataset.specPollQuestion,o.value);return}if(o instanceof HTMLInputElement&&o.dataset.specPollOptionLabel!==void 0){t.patchSpecPollOption(o.dataset.specPollEntity??"",o.dataset.specPollOptionLabel,o.dataset.specPollOption??"",o.value),Tc(e,o.dataset.specPollOption??"",o.value);return}if(o instanceof HTMLTextAreaElement&&o.dataset.specDoc!==void 0){const l=o.dataset.specDoc,d=o.value;Vt(e,o),T&&window.clearTimeout(T),T=window.setTimeout(()=>t.patchEntity(l,{doc:d}),220);return}}),e.addEventListener("wheel",i=>{const o=i.target;if(!(o instanceof Element)||!o.closest("[data-map-surface]")||o.closest("input, textarea, select, button"))return;i.preventDefault();const p=j(e)*Math.exp(-i.deltaY*.0018);wt(e,p,{clientX:i.clientX,clientY:i.clientY})},{passive:!1}),e.addEventListener("submit",i=>{const o=i.target;if(o instanceof HTMLFormElement){if(o.matches("[data-schema-form]")){i.preventDefault();const l=new FormData(o),d=String(l.get("label")??"").trim();if(!d)return;const p=pc(String(l.get("type")??"text")),u=String(l.get("options")??"").split(",").map(f=>f.trim()).filter(Boolean),m=String(l.get("defaultValue")??"").trim();t.addSchemaField({label:d,type:p,options:u,defaultValue:m||void 0,required:l.has("required"),readonly:l.has("readonly")||p==="computed"}),o.reset();return}if(o.matches("[data-chat-form]")){i.preventDefault();const d=o.querySelector("[data-chat-input]")?.value??"";if(!d.trim())return;t.addChatMessage({author:Ji(),text:d}),o.reset(),Ss(e),window.setTimeout(()=>$s(e),0);return}if(o.matches("[data-relation-form]")){i.preventDefault();return}if(o.matches("[data-connect-form]")){i.preventDefault();const l=dr(t.getState());if(!l)return;const d=new FormData(o),p=String(d.get("targetId")??""),u=String(d.get("type")??"drives");if(!p||p===l.id)return;t.linkEntities({fromId:l.id,toId:p,type:u,label:u==="blocked-by"?"blocked by":u}),g(e,"Cards linked","success")}}}),e.addEventListener("dblclick",i=>{const o=i.target;if(!(o instanceof Element))return;const l=o.closest("[data-map-surface]");if(ce(e)!=="select"||!l||o.closest("[data-card-id], [data-relation-id], input, textarea, select, button, form")||P(e))return;const d=gt(l,i);t.addEntity({position:{x:d.x-ue,y:d.y-me}}),g(e,"Card added","success")}),e.addEventListener("keydown",i=>{const o=e.querySelector("[data-command-palette]");if(!o||o.hidden)return;if(i.key==="Escape"){i.preventDefault(),i.stopPropagation(),D(e);return}if(i.key!=="ArrowDown"&&i.key!=="ArrowUp"&&i.key!=="Enter")return;const l=Array.from(e.querySelectorAll("[data-command-action]"));if(l.length===0)return;const d=l.findIndex(p=>p===document.activeElement);if(i.key==="Enter"&&document.activeElement?.matches("[data-command-search]")){i.preventDefault(),l[Math.max(0,d)]?.click();return}if(i.key==="ArrowDown"||i.key==="ArrowUp"){i.preventDefault();const p=i.key==="ArrowDown"?1:-1,u=d<0?0:(d+p+l.length)%l.length;l[u]?.focus()}}),e.addEventListener("pointerdown",i=>{const o=i.target;if(!(o instanceof Element)||o.closest("[data-delete-entity], input, textarea, select, button"))return;const l=o.closest("[data-card-id]"),d=e.querySelector("[data-map-surface]"),p=ce(e);if(!l){const m=o.closest("[data-map-surface]");m&&!o.closest("[data-relation-id], form")&&Oa(e,m,i);return}const u=l.dataset.cardId;if(u){if(Le(e)){t.select(u);return}if(o.closest("[data-connect-handle]")||p==="connector")i.preventDefault(),i.stopPropagation(),Lc(e,t,d,u);else if(p==="hand"){const m=o.closest("[data-map-surface]");m&&Oa(e,m,i)}else Ic(e,t,l,u,i)}}),e.addEventListener("dragstart",i=>{const o=i.target;if(!(o instanceof Element))return;const l=o.closest("[data-roadmap-card]");if(!l)return;if(P(e)){i.preventDefault();return}const d=l.dataset.roadmapCard??"";d&&(e.dataset.roadmapDragEntity=d,l.dataset.roadmapDragging="true",i.dataTransfer?.setData("text/plain",d),i.dataTransfer&&(i.dataTransfer.effectAllowed="move"))}),e.addEventListener("dragover",i=>{const o=i.target;if(!(o instanceof Element))return;const l=o.closest("[data-roadmap-column]");!l||Le(e)||(i.preventDefault(),i.dataTransfer&&(i.dataTransfer.dropEffect="move"),ic(e,l))}),e.addEventListener("drop",i=>{const o=i.target;if(!(o instanceof Element))return;const l=o.closest("[data-roadmap-column]");if(!l||P(e))return;i.preventDefault();const d=i.dataTransfer?.getData("text/plain")||e.dataset.roadmapDragEntity||"",p=l.dataset.roadmapColumn??"";d&&p&&(t.setEntityHorizon(d,p),t.select(d),g(e,`Moved to ${Ks(vt(p))}`,"success")),Aa(e)}),e.addEventListener("dragend",()=>{Aa(e)}),window.addEventListener("keydown",i=>{const o=i.key.toLowerCase(),l=i.metaKey||i.ctrlKey;if(i.key==="Escape"){r()&&i.preventDefault();return}if((i.key==="?"||i.key==="/"&&i.shiftKey)&&!l&&!at()){i.preventDefault(),Bi(e);return}if(l&&o==="k"){i.preventDefault(),La(e,t);return}l&&o==="z"&&!at()&&(i.preventDefault(),i.shiftKey?t.redo():t.undo())})},ws=()=>{window.location.href=bs(V())},Ci=e=>{window.location.href=Ba(e,V())},Ii=(e,t,a)=>{const s=t.getState(),n=window.prompt("Rename workspace",s.workspace.name);if(n===null)return;const r=n.trim();r&&(t.renameWorkspace(r),a(),g(e,"Workspace renamed","success"))},Ft=e=>{Hi(e)&&(window.location.href=bs(e))},Li=async(e,t,a)=>{const s=t.getState().workspace.room;t.destroy(),await jn(s),g(e,"Workspace deleted","success");const n=(await Et()).filter(r=>r.room!==s);a(),n[0]?Ft(n[0].room):ws()},Ri=(e,t)=>{const a=t.getState(),s=Date.now();gs(Ja(a,s),Go(a,s),"application/json"),g(e,"Workspace file downloaded","success")},Oi=(e,t)=>{const a=t.getState(),s=Date.now();gs(Ja(a,s).replace(/\.syncrel\.json$/,"-grid.csv"),xn(a,qt(e)),"text/csv"),g(e,"Current grid CSV downloaded","success")},Fi=async(e,t,a)=>{if(P(e)){a.value="";return}const s=a.files?.[0];if(s)try{t.importCsv(await s.text()),g(e,"Grid CSV imported","success")}catch{g(e,"CSV import failed: choose a grid CSV file","danger")}finally{a.value=""}},Ni=async(e,t,a)=>{const s=t.files?.[0];if(s)try{const n=Zo(await s.text());a(n),Wi(e,n)}catch{W(e),g(e,"Import failed: choose a Syncrel workspace file","danger")}finally{t.value=""}},Di=async(e,t,a,s,n)=>{if(!s){W(e),g(e,"Choose a workspace file first","warning");return}if(a==="append"){t.setState(Xo(t.getState(),s.state)),W(e),n(),g(e,"Workspace appended","success");return}const r=t.getState().workspace.room,i=await Et(),o=Jo(s.state,[r,...i.map(l=>l.room)]);await qa(o,Qo(s.state,o)),W(e),g(e,"Imported as new workspace","success"),window.setTimeout(()=>Ft(o),220)},Wi=(e,t)=>{const a=e.querySelector("[data-workspace-import-modal]"),s=e.querySelector("[data-workspace-import-summary]");s&&(s.textContent=qi(t)),a&&(a.hidden=!1)},W=e=>{ls(e);const t=e.querySelector("[data-workspace-import-modal]"),a=!!(t&&!t.hidden);return t&&(t.hidden=!0),a},qi=e=>{const{state:t}=e;return`${t.workspace.name} (${e.sourceRoom}) - ${xe(t.entities.length,"card")}, ${xe(t.relations.length,"link")}, ${xe(t.schema.fields.length,"field")}`},xe=(e,t)=>`${e} ${t}${e===1?"":"s"}`,gs=(e,t,a)=>{const s=new Blob([t],{type:a}),n=URL.createObjectURL(s),r=document.createElement("a");r.href=n,r.download=e,r.style.display="none",document.body.append(r),r.click(),r.remove(),window.setTimeout(()=>URL.revokeObjectURL(n),0)},bs=(e,t=window.location.href)=>{const a=new URL(t);return a.searchParams.set("room",e),a.searchParams.delete("access"),a.searchParams.delete("share"),a.searchParams.delete("template"),a.toString()},we=e=>e.dataset.accessMode==="view"?"view":"edit",Le=e=>we(e)==="view",Ui=["[data-rename-workspace]","[data-new-workspace]","[data-delete-workspace]","[data-workspace-import-action]","[data-import-workspace-file]","[data-import-grid-csv-file]","[data-add-entity]","[data-delete-entity]","[data-delete-checked-entities]","[data-delete-relation]","[data-quick-create]","[data-quick-source]","[data-add-framework]","[data-remove-framework]","[data-add-field]","[data-add-spec-poll]","[data-remove-spec-poll]","[data-add-spec-poll-option]","[data-remove-spec-poll-option]","[data-spec-insert]","[data-undo]","[data-redo]",'[data-command-action="create:feature"]','[data-command-action^="workspace-template:"]','[data-command-action^="framework:"]','[data-tool-mode="node"]','[data-tool-mode="connector"]','[data-tool-mode="note"]',".chat-form button"].join(", "),Vi=["[data-inline-title]","[data-inspector-name]","[data-inspector-type]","[data-inspector-status]","[data-inspector-field-key]","[data-grid-name]","[data-field-key]","[data-schema-label]","[data-schema-type]","[data-schema-options]","[data-schema-default]","[data-schema-required]","[data-schema-readonly]","[data-relation-type]","[data-relation-label]","[data-spec-doc]",".chat-form input"].join(", "),vs=e=>{const t=Le(e);e.querySelectorAll(Ui).forEach(a=>{(a instanceof HTMLButtonElement||a instanceof HTMLInputElement)&&(a.disabled=t),Xe(a,t)}),e.querySelectorAll(Vi).forEach(a=>{a instanceof HTMLInputElement?a.type==="checkbox"||a.type==="radio"||a.type==="file"?a.disabled=t:a.readOnly=t:a instanceof HTMLTextAreaElement?a.readOnly=t:a instanceof HTMLSelectElement&&(a.disabled=t),Xe(a,t)}),e.querySelectorAll("[data-connect-handle]").forEach(a=>{Xe(a,t)})},Xe=(e,t)=>{t?(e.dataset.viewOnlyDisabled="true",e.setAttribute("aria-disabled","true")):(delete e.dataset.viewOnlyDisabled,e.removeAttribute("aria-disabled"))},P=e=>Le(e)?(g(e,"Viewing mode: request an edit link to change this room","warning"),!0):!1,Hi=e=>/^[a-zA-Z0-9_-]{1,64}$/.test(e),ji=(e,t)=>{const a=so(window.location.href);if(!a)return;const s=Wt();Is(t.getState(),a.entityId,a.pollId,s)?g(e,"You already voted in this poll","warning"):(t.voteSpecPoll(a.entityId,a.pollId,a.optionId,s),g(e,"Vote recorded","success")),window.history.replaceState(null,"",no(window.location.href))},zi=(e,t)=>{ks(e,t);const a=e.querySelector("[data-share-modal]");if(!a)return;a.hidden=!1;const s=we(e)==="view"?"[data-share-view-link]":"[data-share-edit-link]";window.setTimeout(()=>e.querySelector(s)?.select(),0)},Je=e=>{const t=e.querySelector("[data-share-modal]"),a=!!(t&&!t.hidden);return t&&(t.hidden=!0),a},Bi=e=>{const t=e.querySelector("[data-shortcuts-modal]");t&&(t.hidden=!1,window.setTimeout(()=>e.querySelector("[data-close-shortcuts]")?.focus(),0))},Qe=e=>{const t=e.querySelector("[data-shortcuts-modal]"),a=!!(t&&!t.hidden);return t&&(t.hidden=!0),a},ks=(e,t)=>{const a=t.getState().workspace,s=a.share,n=we(e),r=Pe(a.room,"edit",window.location.href,s),i=Pe(a.room,"view",window.location.href,s),o=e.querySelector("[data-share-edit-row]"),l=e.querySelector("[data-share-edit-link]"),d=e.querySelector("[data-share-view-link]");o&&(o.hidden=n==="view"),l&&(n==="view"?l.value="":l.value=r),d&&(d.value=i)},Ki=(e,t,a)=>{if(a==="edit"&&we(e)==="view"){g(e,"View-only users cannot copy edit links","warning");return}ks(e,t);const s=a==="view"?"[data-share-view-link]":"[data-share-edit-link]",n=e.querySelector(s),r=t.getState().workspace,i=n?.value||Pe(r.room,a,window.location.href,r.share);n?.select();const o=navigator.clipboard?.writeText(i);o?o.then(()=>g(e,`${a==="view"?"View-only":"Edit"} link copied`,"success"),()=>g(e,"Copy failed","danger")):g(e,`${a==="view"?"View-only":"Edit"} link ready`)},Yi=e=>{const t=navigator.clipboard?.writeText(window.location.href);t?t.then(()=>g(e,"Workspace link copied","success"),()=>g(e,"Copy failed","danger")):g(e,"Workspace link ready")},Gi=e=>{Xi(e),e.dataset.chatOpen==="true"?Re(e):Ss(e)},Ss=e=>{e.dataset.chatOpen="true",Nt(e),window.setTimeout(()=>$s(e),0)},Re=e=>{const t=e.dataset.chatOpen==="true";return delete e.dataset.chatOpen,Nt(e),t},Nt=e=>{const t=e.dataset.chatOpen==="true",a=e.querySelector("[data-chat-panel]");a&&(a.hidden=!t),e.querySelectorAll("[data-toggle-chat]").forEach(s=>{s.classList.toggle("is-active",t),s.setAttribute("aria-expanded",t?"true":"false")})},Zi=e=>{Re(e),e.dataset.syncStatusOpen=e.dataset.syncStatusOpen==="true"?"false":"true",Dt(e)},Xi=e=>{const t=e.dataset.syncStatusOpen==="true";return delete e.dataset.syncStatusOpen,Dt(e),t},Dt=e=>{const t=e.dataset.syncStatusOpen==="true",a=e.querySelector("[data-toggle-sync-status]"),s=e.querySelector("[data-sync-status-popover]");if(a&&(a.classList.toggle("is-active",t),a.setAttribute("aria-expanded",t?"true":"false")),!s)return;s.hidden=!t;const n=a?.dataset.syncTitle??"Local-first workspace",r=a?.dataset.syncDescription??"This workspace is saved in this browser.",i=s.querySelector("[data-sync-status-title]"),o=s.querySelector("[data-sync-status-description]");i&&(i.textContent=n),o&&(o.textContent=r)},$s=e=>{e.querySelector("[data-chat-input]")?.focus()},Ji=()=>{const e=localStorage.getItem($a);if(e)return e;const t=`Guest ${Math.random().toString(36).slice(2,6).toUpperCase()}`;return localStorage.setItem($a,t),t},Wt=()=>{const e=localStorage.getItem(Ea);if(e)return e;const a=`viewer-${typeof crypto<"u"&&"randomUUID"in crypto?crypto.randomUUID():_e(22)}`;return localStorage.setItem(Ea,a),a},Qi=(e,t)=>{He(e,t)},et=(e,t)=>{He(e,t,!0)},ec=e=>e==="spec"||e==="grid"||e==="roadmap",tc=(e,t)=>t?{closePanels:!1,clearSelection:!1}:{closePanels:!ec(e),clearSelection:!0},qt=e=>{const t=e.dataset.gridSortActiveKey,a=e.dataset.gridSortActiveDirection;return!t||a!=="asc"&&a!=="desc"?null:{key:t,direction:a}},ac=(e,t)=>{if(!t)return;const a=qt(e);e.dataset.gridSortActiveKey=t,e.dataset.gridSortActiveDirection=a?.key===t&&a.direction==="asc"?"desc":"asc"},sc=e=>e.dataset.mapLayoutMode==="score"?"score":"manual",nc=(e,t)=>{const a=t==="score"?"score":"manual";return e.dataset.mapLayoutMode=a,a},oc=(e,t)=>t&&e.dataset.specViewMode==="read"?"read":t?"write":"read",rc=(e,t)=>{const a=t==="read"?"read":"write";return e.dataset.specViewMode=a,a},He=(e,t,a)=>{const s=e.querySelector(`[data-tool-panel="${te(t)}"]`),n=a??!!s?.hidden;e.dataset.openToolPanel=s&&n?t:"",Es(e)},ic=(e,t)=>{e.querySelectorAll("[data-roadmap-drag-over]").forEach(a=>{delete a.dataset.roadmapDragOver}),t.dataset.roadmapDragOver="true"},Aa=e=>{delete e.dataset.roadmapDragEntity,e.querySelectorAll("[data-roadmap-drag-over], [data-roadmap-dragging]").forEach(t=>{delete t.dataset.roadmapDragOver,delete t.dataset.roadmapDragging})},tt=e=>{const t=!!e.dataset.openToolPanel;return He(e,"",!1),t},Es=e=>{const t=e.dataset.openToolPanel??"";e.querySelectorAll("[data-tool-panel]").forEach(a=>{a.hidden=a.dataset.toolPanel!==t}),e.querySelectorAll("[data-tool-toggle]").forEach(a=>{const s=!!t&&a.dataset.toolToggle===t;a.classList.toggle("is-active",s),a.setAttribute("aria-expanded",s?"true":"false")})},cc=["select","hand","node","connector","note"],xs=e=>cc.includes(e)?e:Ot,ce=e=>xs(e.dataset.activeTool),_a=(e,t)=>{e.dataset.activeTool=t,lc(e,t),As(e,t)},lc=(e,t)=>{e.querySelectorAll("[data-tool-mode]").forEach(a=>{const s=a.dataset.toolMode===t;a.classList.toggle("is-active",s),a.setAttribute("aria-pressed",s?"true":"false")})},As=(e,t)=>{const a=e.querySelector("[data-map-surface]");a&&(a.dataset.activeTool=t)},dc=["text","number","currency","percent","select","multi-select","boolean","computed"],pc=e=>dc.includes(e)?e:"text",uc=(e,t,a,s)=>{P(e)||(s==="note"?t.addEntity({type:"note",name:"New note",status:"active",doc:`# New note

`,position:a}):t.addEntity({type:"feature",name:"New feature",position:a}),Ut(e,t),g(e,s==="note"?"Note added":"Card added","success"))},mc=(e,t,a,s)=>{if(P(e))return;const n=t.getState().entities.find(o=>o.id===a);if(!n)return;const r=s==="bottom"?{x:0,y:142}:{x:238,y:0};t.addEntity({type:"feature",name:"Linked feature",position:{x:n.position.x+r.x,y:n.position.y+r.y}});const i=t.getState().workspace.selectedEntityId;i&&t.linkEntities({fromId:a,toId:i,type:"drives",label:"drives"}),Ut(e,t),g(e,"Linked card added","success")},Ut=(e,t)=>{const a=t.getState().workspace.selectedEntityId;a&&hc(e,a)},hc=(e,t)=>{window.setTimeout(()=>{const a=`[data-inline-title="${te(t)}"], [data-inspector-name="${te(t)}"]`,s=e.querySelector(a);s?.focus(),s?.select()},0)},yt=(e,t)=>{window.setTimeout(()=>{const a=t?`[data-spec-doc="${te(t)}"]`:'[data-tool-panel="spec"] [data-spec-doc]';e.querySelector(a)?.focus()},0)},_s=e=>e.dataset.specOutlineExpanded==="true",fc=e=>{const t=!_s(e);t?e.dataset.specOutlineExpanded="true":delete e.dataset.specOutlineExpanded,yc(e,t)},yc=(e,t)=>{const a=e.querySelector('[data-tool-panel="spec"] .spec-workspace'),s=e.querySelector('[data-tool-panel="spec"] [data-spec-outline-panel]'),n=e.querySelector('[data-tool-panel="spec"] [data-toggle-spec-outline]');!a||!s||!n||(t?(a.dataset.specOutlineExpanded="true",delete a.dataset.specOutlineCollapsed):(delete a.dataset.specOutlineExpanded,a.dataset.specOutlineCollapsed="true"),s.setAttribute("aria-hidden",t?"false":"true"),n.setAttribute("aria-expanded",t?"true":"false"),n.setAttribute("title",t?"Hide document outline":"Show document outline"),n.classList.toggle("is-active",t))},Pa=(e,t,a,s)=>{const n=rc(e,s.dataset.specViewToggle);wc(e,t),n==="read"&&G(),a(),n==="write"&&yt(e)},wc=(e,t)=>{const a=e.querySelector('[data-tool-panel="spec"] [data-spec-doc]');if(!a)return;const s=a.dataset.specDoc;s&&(T&&(window.clearTimeout(T),T=null),Vt(e,a),t.patchEntity(s,{doc:a.value}))},Vt=(e,t)=>{const a=t.dataset.specDoc;if(!a)return;const s=e.querySelector(`[data-spec-word-count="${te(a)}"]`);if(!s)return;const n=gc(t.value);s.textContent=`${n} ${n===1?"word":"words"}`,s.dataset.specWordCountValue=String(n)},gc=e=>e.trim()?e.trim().split(/\s+/).length:0,bc=(e,t,a)=>{const s=e.querySelector('[data-tool-panel="spec"] [data-spec-doc]');if(!s)return;const n=s.dataset.specDoc;if(!n)return;const r=vc(a),i=s.selectionStart??s.value.length,o=s.selectionEnd??s.value.length,l=i>0&&!s.value.slice(0,i).endsWith(`
`)?`

`:"",d=o<s.value.length&&!s.value.slice(o).startsWith(`
`)?`

`:"",p=`${s.value.slice(0,i)}${l}${r}${d}${s.value.slice(o)}`;s.value=p;const u=i+l.length+r.length;s.setSelectionRange(u,u),s.focus(),Vt(e,s),t.patchEntity(n,{doc:p})},vc=e=>e==="h1"?`# Section
`:e==="h2"?`## Section
`:e==="decision"?`## Decision
- Decision:
- Why now:
- Tradeoffs:
`:e==="question"?`## Open Question
- Question:
- Owner:
- Needed by:
`:e==="bullet"?"- ":"",te=e=>typeof CSS<"u"&&typeof CSS.escape=="function"?CSS.escape(e):e.replace(/["\\]/g,"\\$&"),j=e=>{const t=Number(e.dataset.mapZoom??1);return Number.isFinite(t)?jt(t):1},Ma=(e,t)=>{wt(e,j(e)+t)},wt=(e,t,a)=>{const s=e.querySelector("[data-map-surface]"),n=j(e),r=jt(t);if(!s){e.dataset.mapZoom=String(r),Ps(e,r);return}const i=s.getBoundingClientRect(),o=a?.clientX??i.left+i.width/2,l=a?.clientY??i.top+i.height/2,d=o-i.left,p=l-i.top,u=Kt(s),m=zt(e),f=m.x+(d-u.width/2)/n,h=m.y+(p-u.height/2)/n;e.dataset.mapZoom=String(r),Bt(e,{x:f-(d-u.width/2)/r,y:h-(p-u.height/2)/r}),Ht(e,r)},Ht=(e,t)=>{const a=e.querySelector("[data-map-surface]"),s=e.querySelector("[data-map-world-frame]"),n=e.querySelector("[data-map-world]"),r=jt(t),i=zt(e);if(e.dataset.mapZoom=String(r),Bt(e,i),a){const o=Kt(a),l=o.width/2-i.x*r,d=o.height/2-i.y*r,p=Math.max(4,ci*r);a.dataset.zoom=String(r),a.dataset.cameraX=X(i.x),a.dataset.cameraY=X(i.y),a.style.setProperty("--map-zoom",String(r)),a.style.setProperty("--map-grid-size",`${p}px`),a.style.setProperty("--map-grid-x",`${Ca(l,p)}px`),a.style.setProperty("--map-grid-y",`${Ca(d,p)}px`),n&&kc(n,l,d,r)}s&&(s.style.width="",s.style.height=""),Ps(e,r)},kc=(e,t,a,s)=>{const n=Ta(t),r=Ta(a);if(Sc()){e.style.left=`${n/s}px`,e.style.top=`${r/s}px`,e.style.transform="none",e.style.setProperty("zoom",String(s));return}e.style.left="0px",e.style.top="0px",e.style.removeProperty("zoom"),e.style.transform=`translate(${n}px, ${r}px) scale(${s})`},Sc=()=>typeof CSS<"u"&&typeof CSS.supports=="function"&&CSS.supports("zoom","1"),Ta=e=>{const t=window.devicePixelRatio||1;return Math.round(e*t)/t},Ps=(e,t)=>{const a=e.querySelector("[data-zoom-value]");a&&(a.textContent=`${Math.round(t*100)}%`),e.querySelectorAll("[data-zoom-out]").forEach(s=>{s.disabled=t<=ms+.001}),e.querySelectorAll("[data-zoom-in]").forEach(s=>{s.disabled=t>=hs-.001})},jt=e=>Math.min(hs,Math.max(ms,Math.round(e*100)/100)),gt=(e,t)=>{const a=e.getBoundingClientRect(),s=$c(e),n=xc(e),r=Kt(e);return{x:n.x+(t.clientX-a.left-r.width/2)/s,y:n.y+(t.clientY-a.top-r.height/2)/s}},$c=e=>{const t=Number(e.dataset.zoom??1);return Number.isFinite(t)&&t>0?t:1},Ms=()=>({x:ss/2,y:ns/2}),zt=e=>{const t=Ms(),a=Number(e.dataset.mapCameraX),s=Number(e.dataset.mapCameraY);return{x:Number.isFinite(a)?a:t.x,y:Number.isFinite(s)?s:t.y}},Bt=(e,t)=>{e.dataset.mapCameraX=X(t.x),e.dataset.mapCameraY=X(t.y);const a=e.querySelector("[data-map-surface]");a&&(a.dataset.cameraX=X(t.x),a.dataset.cameraY=X(t.y))},Ec=(e,t)=>{Bt(e,t),Ht(e,j(e))},xc=e=>{const t=Ms(),a=Number(e.dataset.cameraX),s=Number(e.dataset.cameraY);return{x:Number.isFinite(a)?a:t.x,y:Number.isFinite(s)?s:t.y}},Kt=e=>{const t=e.getBoundingClientRect();return{width:t.width||e.clientWidth||1,height:t.height||e.clientHeight||1}},Ca=(e,t)=>(e%t+t)%t,X=e=>String(Math.round(e*1e3)/1e3),J=(e,t,a)=>Math.min(Math.max(e,t),Math.max(t,a)),Ia=(e,t,a,s=12,n=14)=>{const r=Math.max(s,a.width-t.width-s),o=e.width>=t.width+s*2?e.left+n:e.left+e.width/2-t.width/2,l=J(o,s,r),d=Math.max(s,a.height-t.height-s),p=e.bottom+n,u=e.top-t.height-n,m=p<=d,f=u>=s;let h;return m&&e.height<a.height*.55?h=p:f?h=u:m?h=p:e.height>t.height+n*2?h=e.top+n:h=e.top+e.height/2-t.height/2,{left:l,top:J(h,s,d)}},re=[{target:"[data-new-workspace]",title:"Start with a workspace",body:"Create a new room when you want a fresh product strategy board. The room link is the workspace."},{target:"[data-tool-toggle='frameworks']",title:"Choose framework tabs",body:"Open Frameworks to activate the tabs you want and add more methods from the predefined library."},{target:"[data-add-entity]",title:"Create canvas nodes",body:"Use the toolbar node button to add a new idea, then arrange it directly on the canvas."},{target:"[data-map-surface]",title:"Ideate on the canvas",body:"Double-click empty canvas space to create a feature. Drag cards to arrange ideas and drag the plus handle to connect them."},{target:"[data-tool-toggle='grid']",title:"Open structured fields",body:"Fields, specs, and settings expand from this toolbar while the canvas stays visible."},{target:"[data-tool-toggle='spec']",title:"Add spec polls",body:"Open Spec to write the doc and add inline polls that readers can vote on after reading."},{target:"[data-tool-toggle='settings']",title:"Reveal data tools only when needed",body:"Imports and exports live in Settings & data so the normal workflow stays focused."}],Oe=(e,t)=>{const a=e.querySelector("[data-tutorial-layer]"),s=e.querySelector("[data-tutorial-card]"),n=e.querySelector("[data-tutorial-spotlight]");if(!a||!s||!n)return;const r=Math.max(0,Math.min(t,re.length-1)),i=re[r];a.hidden=!1,a.dataset.tutorialStep=String(r),s.innerHTML=`
    <div class="tutorial-card__meta">Step ${r+1} of ${re.length}</div>
    <h2>${c(i.title)}</h2>
    <p>${c(i.body)}</p>
    <div class="tutorial-card__actions">
      <button type="button" data-tutorial-action="close">Skip</button>
      <button type="button" data-tutorial-action="back" ${r===0?"disabled":""}>Back</button>
      <button type="button" data-tutorial-action="${r===re.length-1?"done":"next"}">
        ${r===re.length-1?"Finish":"Next"}
      </button>
    </div>
  `,s.style.left="0",s.style.top="0";const o=e.querySelector(i.target);o?.scrollIntoView({block:"nearest",inline:"nearest"});const l=o?.getBoundingClientRect(),d={width:window.innerWidth||document.documentElement.clientWidth||1,height:window.innerHeight||document.documentElement.clientHeight||1};if(l){n.hidden=!1;const p=J(l.left-6,4,d.width-4),u=J(l.top-6,4,d.height-4),m=J(l.right+6,4,d.width-4),f=J(l.bottom+6,4,d.height-4);n.style.left=`${p}px`,n.style.top=`${u}px`,n.style.width=`${Math.max(0,m-p)}px`,n.style.height=`${Math.max(0,f-u)}px`;const h=Ia(l,{width:s.offsetWidth||Math.min(368,d.width-24),height:s.offsetHeight||168},d);s.style.left=`${h.left}px`,s.style.top=`${h.top}px`}else{n.hidden=!0;const p=Ia({left:64,top:64,bottom:64,width:0,height:0},{width:s.offsetWidth||Math.min(368,d.width-24),height:s.offsetHeight||168},d);s.style.left=`${p.left}px`,s.style.top=`${p.top}px`}},Ac=(e,t)=>{const a=e.querySelector("[data-tutorial-layer]"),s=Number(a?.dataset.tutorialStep??0);t==="next"?Oe(e,s+1):t==="back"?Oe(e,s-1):_c(e)},_c=e=>{const t=e.querySelector("[data-tutorial-layer]");t&&(t.hidden=!0),localStorage.setItem(us,"1")},Ts=e=>{const t=he(e).length,a=t%3,s=Math.floor(t/3)%4;return{x:830+a*54,y:80+s*118}},La=(e,t)=>{const a=e.querySelector("[data-command-palette]"),s=e.querySelector("[data-command-search]");!a||!s||(a.hidden=!1,s.value="",Cs(e,t,""),window.setTimeout(()=>s.focus(),0))},D=e=>{const t=e.querySelector("[data-command-palette]"),a=!!(t&&!t.hidden);return t&&(t.hidden=!0),a},Cs=(e,t,a)=>{const s=e.querySelector("[data-command-list]");if(!s)return;const n=a.trim().toLowerCase(),r=Pc(t.getState()).filter(i=>!n||i.label.toLowerCase().includes(n)||i.meta.toLowerCase().includes(n));s.innerHTML=r.length?r.slice(0,12).map(i=>`
      <button type="button" data-command-action="${c(i.action)}">
        <strong>${c(i.label)}</strong>
        <span>${c(i.meta)}</span>
      </button>
    `).join(""):'<div class="command-empty">No matches</div>',vs(e)},Pc=e=>[{action:"create:feature",label:"Create feature",meta:"Canvas entity"},...De.map(t=>({action:`workspace-template:${t.id}`,label:`New ${t.label}`,meta:"Workspace template"})),...bt.map(t=>({action:`framework:${t.id}`,label:`Run ${t.shortLabel}`,meta:"Framework"})),...he(e).map(t=>({action:`entity:${t.id}`,label:t.name,meta:`${t.type} · ${t.status}`}))],Mc=(e,t,a)=>{if(a==="create:feature"){if(P(e)){D(e);return}t.addEntity({position:Ts(t.getState())}),g(e,"Card added","success")}else if(a.startsWith("entity:"))t.select(a.slice(7));else if(a.startsWith("workspace-template:")){if(P(e)){D(e);return}Ci(a.slice(19))}else if(a.startsWith("framework:")){if(P(e)){D(e);return}const s=a.slice(10);ys(e,t,s),t.enableFramework(s),g(e,`${q(s)?.label??"Framework"} added`,"success")}D(e)},at=()=>{const e=document.activeElement;return e instanceof HTMLElement&&e.matches("input, textarea, select, [contenteditable='true']")},G=()=>{const e=document.activeElement;e instanceof HTMLElement&&e.matches("input:not([type=checkbox]):not([type=radio]), textarea, [contenteditable='true']")&&e.blur()},Is=(e,t,a,s)=>!!e.entities.find(r=>r.id===t)?.polls?.find(r=>r.id===a)?.votes.some(r=>r.viewerId===s),Tc=(e,t,a)=>{if(!t)return;const s=e.querySelector(`[data-spec-poll-option-display="${te(t)}"]`);s&&(s.textContent=a||"Untitled option")},Cc=e=>Array.from(e.querySelectorAll("[data-export-check]:checked")).map(t=>t.value),Ra=e=>{const t=e.trim();return t!==""&&Number.isFinite(Number(t))?Number(t):e},Oa=(e,t,a)=>{const s=a.clientX,n=a.clientY,r=zt(e),i=j(e);let o=!1;const l=ds(u=>Ec(e,u)),d=u=>{const m=u.clientX-s,f=u.clientY-n;!o&&Math.hypot(m,f)<ps||(o=!0,t.dataset.justPanned="1",t.classList.add("is-panning"),l.schedule({x:r.x-m/i,y:r.y-f/i}),u.preventDefault())},p=()=>{window.removeEventListener("pointermove",d),window.removeEventListener("pointerup",p),window.removeEventListener("pointercancel",p),l.flush(),t.classList.remove("is-panning"),o&&window.setTimeout(()=>{t.dataset.justPanned==="1"&&delete t.dataset.justPanned},0)};window.addEventListener("pointermove",d),window.addEventListener("pointerup",p),window.addEventListener("pointercancel",p)},Ic=(e,t,a,s,n)=>{n.preventDefault();const r=n.clientX,i=n.clientY,o=t.getState().entities.find(h=>h.id===s);if(!o)return;const l={...o.position},d=j(e);let p=!1;const u=ds(h=>{a.style.left=`${h.x}px`,a.style.top=`${h.y}px`});try{a.setPointerCapture(n.pointerId)}catch{}const m=h=>{const y=(h.clientX-r)/d,v=(h.clientY-i)/d;!p&&Math.hypot(y,v)<ps||(p=!0,a.classList.add("is-dragging"),u.schedule({x:l.x+y,y:l.y+v}))},f=h=>{window.removeEventListener("pointermove",m),window.removeEventListener("pointerup",f),window.removeEventListener("pointercancel",f),u.flush(),a.classList.remove("is-dragging");try{a.releasePointerCapture(h.pointerId)}catch{}p?t.moveEntity(s,{x:l.x+(h.clientX-r)/d,y:l.y+(h.clientY-i)/d}):s!==t.getState().workspace.selectedEntityId&&t.select(s)};window.addEventListener("pointermove",m),window.addEventListener("pointerup",f),window.addEventListener("pointercancel",f)},Lc=(e,t,a,s,n)=>{const r=e.querySelector(".map-links"),i=t.getState().entities.find(f=>f.id===s);if(!r||!a||!i)return;const o=i.position.x+ue,l=i.position.y+me,d=document.createElementNS(ii,"line");d.setAttribute("class","map-temp-link"),d.setAttribute("x1",String(o)),d.setAttribute("y1",String(l)),d.setAttribute("x2",String(o)),d.setAttribute("y2",String(l)),r.appendChild(d);let p=null;const u=f=>{const h=gt(a,f);d.setAttribute("x2",String(h.x)),d.setAttribute("y2",String(h.y));const y=document.elementFromPoint(f.clientX,f.clientY),v=y instanceof HTMLElement?y.closest("[data-card-id]"):null,x=v&&v.dataset.cardId!==s?v:null;x!==p&&(p?.classList.remove("is-link-target"),p=x,p?.classList.add("is-link-target"))},m=()=>{window.removeEventListener("pointermove",u),window.removeEventListener("pointerup",m),window.removeEventListener("pointercancel",m),d.remove();const f=p?.dataset.cardId??null;if(p?.classList.remove("is-link-target"),f&&f!==s){const h=e.querySelector("[data-link-type]")?.value??"drives";t.linkEntities({fromId:s,toId:f,type:h,label:h==="blocked-by"?"blocked by":h}),g(e,"Cards linked","success")}};window.addEventListener("pointermove",u),window.addEventListener("pointerup",m),window.addEventListener("pointercancel",m)},Ls=ae("boot-screen__mark"),Rc=(e=window.location.href)=>{const t=new URL(e).searchParams.get("room");return t||"workspace"},Oc=(e=V())=>`?room=${encodeURIComponent(e)}`,Fc=e=>e instanceof Error?[e.name,e.message,e.stack].filter(Boolean).join(`

`):String(e??"Unknown startup error"),Nc=(e="workspace")=>`
  <main class="boot-screen" aria-live="polite">
    <section class="boot-screen__card" aria-label="Opening Syncrel workspace">
      ${Ls}
      <div>
        <h1>Syncrel</h1>
        <p>Opening ${c(e)}</p>
      </div>
      <span class="boot-screen__progress" aria-hidden="true"></span>
    </section>
  </main>
`,Dc=(e,t=V())=>`
  <main class="boot-screen boot-screen--error" aria-live="assertive">
    <section class="boot-screen__card" aria-labelledby="boot-error-title">
      ${Ls}
      <div>
        <h1 id="boot-error-title">Couldn't open this workspace</h1>
        <p>Try again, or start a fresh local workspace.</p>
      </div>
      <details>
        <summary>Technical detail</summary>
        <pre>${c(Fc(e))}</pre>
      </details>
      <div class="boot-screen__actions">
        <button type="button" data-boot-retry>Retry</button>
        <a href="${Oc(t)}">Start a fresh workspace</a>
      </div>
    </section>
  </main>
`,Wc=(e,t)=>{e.querySelector("[data-boot-retry]")?.addEventListener("click",t)},qc="syncrel-start",Uc="syncrel-snapshot",Vc=["RICE","Story Map","Revenue","Kano","OKRs","JTBD","North Star","MoSCoW","OST","WSJF","ICE","Now Next Later"],Hc=[{title:"Syncrel vs Miro and FigJam",body:"Whiteboards are blank canvas. Syncrel keeps the canvas, then ties each card to fields, specs, polls, and exportable data."},{title:"Syncrel vs Eraser",body:"Eraser is great for diagrams and docs. Syncrel starts earlier: prioritizing product bets before handoff."},{title:"Syncrel vs Fibery and Notion",body:"Fibery and Notion can model anything. Syncrel skips setup and starts with product frameworks."},{title:"Syncrel vs spreadsheets and forms",body:"Tables capture fields. Syncrel keeps messy thinking connected to structured rows."}],jc=ae("landing-brand__mark"),zc="0.1.0",st=(e=qc,t="edit")=>{const a=encodeURIComponent(e);return t==="view"?`?room=${a}&access=view`:`?room=${a}`},Bc=(e=Uc)=>`?room=${encodeURIComponent(e)}&access=view&p2p=0`,Kc=(e=V())=>`
  <main class="landing-shell">
    <header class="landing-header">
      <a class="landing-brand" href="/" aria-label="Syncrel home">
${jc}
        <strong>Syncrel</strong>
      </a>
      <nav class="landing-nav" aria-label="Landing navigation">
        <a href="#workflow">Workflow</a>
        <a href="#system">Product</a>
        <a href="#frameworks">Frameworks</a>
        <a href="#compare">Compare</a>
        <a href="#start">Start</a>
      </nav>
      <a class="landing-header__cta" href="${st(e)}" data-landing-app-link>Try it now</a>
    </header>

    <section class="landing-hero" aria-labelledby="landing-title">
      <div class="landing-hero__copy">
        <h1 id="landing-title">Product strategy that stays connected.</h1>
        <p class="landing-hero__lede">One graph keeps your map, prioritization fields, specs, and polls in sync.</p>
        <p class="landing-hero__trust">Local-first &middot; No account &middot; Free &middot; Your data stays in your browser.</p>
        <p class="landing-hero__support">
          Open a browser-based workspace for maps, fields, specs, and feedback.
        </p>
        <div class="landing-actions" aria-label="Primary actions">
          <a class="landing-button landing-button--primary" href="${st(e)}" data-landing-app-link>Try it now &mdash; no signup</a>
          <a class="landing-button landing-button--secondary" href="${Bc()}">Open clean snapshot</a>
        </div>
        <dl class="landing-signal-strip" aria-label="Product signals">
          <div>
            <dt>Canvas</dt>
            <dd>Ideate freely</dd>
          </div>
          <div>
            <dt>Fields</dt>
            <dd>Structure fast</dd>
          </div>
          <div>
            <dt>Specs</dt>
            <dd>Write in context</dd>
          </div>
        </dl>
      </div>

      <section class="landing-product-preview" aria-label="Syncrel product preview">
        <picture class="landing-product-preview__media">
          <source srcset="/screenshots/workspace.webp" type="image/webp" />
          <img
            src="/screenshots/workspace.png"
            width="1440"
            height="960"
            alt="Actual Syncrel workspace showing the Map, Fields table, Spec document, Inline polls, and Starter notes"
          />
        </picture>
        <p class="landing-product-preview__caption">
          Actual Syncrel workspace: Map, Fields, Spec, Polls.
        </p>
      </section>
    </section>

    <section class="landing-section landing-workflow" id="workflow">
      <div class="landing-section__head">
        <span>Workflow</span>
        <h2>Choose a framework, shape the graph, write the spec, share the room.</h2>
        <p>teammates can read, vote, and respond in context.</p>
      </div>
      <div class="landing-workflow__steps" aria-label="Syncrel workflow">
        <article>
          <span>01</span>
          <h3>Select framework</h3>
          <p>Pick RICE, Story Map, Revenue, or another focused model.</p>
        </article>
        <article>
          <span>02</span>
          <h3>Customise nodes</h3>
          <p>Edit cards, fields, and relations in one graph.</p>
        </article>
        <article>
          <span>03</span>
          <h3>Add spec docs + polls</h3>
          <p>Write the decision narrative beside the map.</p>
        </article>
        <article>
          <span>04</span>
          <h3>Share edit and view links</h3>
          <p>Invite collaborators or read-only reviewers.</p>
        </article>
      </div>
      <div class="landing-workflow__share" aria-label="Share loop">
        <strong>Share loop</strong>
        <span>Edit link for builders</span>
        <span>View link for readers</span>
        <span>Unique poll votes</span>
      </div>
    </section>

    <section class="landing-section" id="system">
      <div class="landing-section__head">
        <span>System</span>
        <h2>One graph, four working surfaces.</h2>
        <p>Map, grid, spec, and polls render from the same local-first state.</p>
      </div>
      <div class="landing-system-grid">
        <article>
          <span>01</span>
          <h3>Map the idea</h3>
          <p>Cards and relations stay spatial.</p>
        </article>
        <article>
          <span>02</span>
          <h3>Apply structure</h3>
          <p>Framework fields stay editable.</p>
        </article>
        <article>
          <span>03</span>
          <h3>Write the spec</h3>
          <p>Docs stay beside decisions.</p>
        </article>
        <article>
          <span>04</span>
          <h3>Validate with polls</h3>
          <p>Readers vote inside context.</p>
        </article>
      </div>
    </section>

    <section class="landing-section landing-framework-band" id="frameworks">
      <div class="landing-section__head">
        <span>Frameworks</span>
        <h2>Opt-in modules, editable fields.</h2>
        <p>Start with structure, then make it yours.</p>
      </div>
      <div class="landing-framework-list" aria-label="Framework Library">
        ${Vc.map(t=>`<span>${t}</span>`).join("")}
      </div>
    </section>

    <section class="landing-section" id="compare">
      <div class="landing-section__head">
        <span>Compare</span>
        <h2>Focused where incumbents sprawl.</h2>
        <p>Syncrel is not another generic whiteboard; it is technical product thinking with structure attached.</p>
      </div>
      <div class="landing-comparison">
        ${Hc.map(t=>`
          <article>
            <h3>${t.title}</h3>
            <p>${t.body}</p>
          </article>
        `).join("")}
      </div>
    </section>

    <section class="landing-section landing-negative">
      <div>
        <span>Boundaries</span>
        <h2>What Syncrel is not</h2>
      </div>
      <ul>
        <li><strong>It is not a survey product.</strong> Feedback lives in specs, tied to the decision.</li>
        <li><strong>It is not a generic project tracker.</strong> The flow is ideation, frameworks, fields, specs, and handoff.</li>
        <li><strong>It is not a diagram export toy.</strong> The canvas is the working surface, not just an artifact.</li>
      </ul>
    </section>

    <section class="landing-start" id="start">
      <div>
        <span>GET STARTED</span>
        <h2>Open a room and start.</h2>
        <p>Starter notes already connect to fields and specs.</p>
      </div>
      <div class="landing-start__actions">
        <a class="landing-button landing-button--primary" href="${st(e)}" data-landing-app-link>Try it now &mdash; no signup</a>
        <a class="landing-button landing-button--secondary" href="#compare">Compare first</a>
      </div>
      <div class="landing-template-list" aria-label="Workspace templates">
        ${De.map(t=>`
          <a href="${Ba(t.id)}" data-landing-template="${t.id}" title="${t.description}">
            <strong>${t.label}</strong>
          </a>
        `).join("")}
      </div>
    </section>

    <footer class="landing-footer" id="changelog">
      <span>Syncrel <small>v${zc}</small></span>
      <p>
        built by <a href="https://tanziro.com/" target="_blank" rel="noreferrer">tanziro.com</a>
        &middot; <a href="#changelog">changelog</a>
        &middot; <a href="https://buymeacoffee.com/tanzir" target="_blank" rel="noreferrer">buy me a coffee</a>
      </p>
    </footer>
  </main>
`,Yc=(e=Rs())=>Ha(e)!==null,Gc=(e=Rs())=>{const t=Ha(e);if(!t)return Jc();const a=eo(e),s=t.options.find(n=>n.id===a)??null;return`
    <main class="vote-shell" data-vote-landing data-vote-state="${s?"thanks":"open"}">
      <header class="vote-header">
        <a class="landing-brand" href="/" aria-label="Syncrel home">
${ae("landing-brand__mark")}
          <strong>Syncrel</strong>
        </a>
      </header>
      <section class="vote-card" aria-labelledby="vote-title">
        <span class="vote-card__eyebrow">Spec poll</span>
        <h1 id="vote-title">${c(t.question)}</h1>
        <p class="vote-card__source">${c(t.title)}</p>
        <blockquote>${c(t.excerpt)}</blockquote>
        ${s?Xc(t,s.id,s.label):Zc(t,e)}
      </section>
    </main>
  `},Zc=(e,t)=>`
  <div class="vote-options" aria-label="Poll options">
    ${e.options.map(a=>`
      <a data-vote-option="${c(a.id)}" href="${c(to(e,a.id,t))}">
        ${c(a.label)}
      </a>
    `).join("")}
  </div>
  <a class="vote-back-link" data-vote-back href="${c(e.backHref)}">Open workspace instead</a>
`,Xc=(e,t,a)=>`
  <div class="vote-thanks" data-vote-thanks>
    <strong>Thanks for voting.</strong>
    <p>Your choice: <span data-vote-choice="${c(t)}">${c(a)}</span></p>
    <a class="vote-back-link" data-vote-back href="${c(ao(e,t))}">Back to workspace</a>
  </div>
`,Jc=()=>`
  <main class="vote-shell" data-vote-landing data-vote-state="invalid">
    <header class="vote-header">
      <a class="landing-brand" href="/" aria-label="Syncrel home">
${ae("landing-brand__mark")}
        <strong>Syncrel</strong>
      </a>
    </header>
    <section class="vote-card" aria-labelledby="vote-title">
      <span class="vote-card__eyebrow">Spec poll</span>
      <h1 id="vote-title">This vote link is unavailable.</h1>
      <p class="vote-card__source">Ask for a fresh poll link, or open Syncrel to continue.</p>
      <a class="vote-back-link" data-vote-back href="/">Open Syncrel</a>
    </section>
  </main>
`,Rs=()=>typeof window>"u"?"https://syncrel.local/":window.location.href,N=document.querySelector("#app");if(!N)throw new Error("Missing #app root.");const Qc=()=>!new URL(window.location.href).searchParams.has("room");if(Yc())document.body.dataset.route="vote",N.innerHTML=Gc();else if(Qc())document.body.dataset.route="landing",N.innerHTML=Kc();else{const e=()=>{document.body.dataset.route="app",N.innerHTML=Nc(Rc()),Lt.create(void 0,{readOnly:oo()}).then(t=>{t.setReadOnly(ja(window.location.href,t.getState())==="view"),di(N,t)}).catch(t=>{N.innerHTML=Dc(t),Wc(N,e)})};e()}
//# sourceMappingURL=app-CHZU1jl9.js.map
