import"./modulepreload-polyfill-B5Qt9EMX.js";import{e as ks,a as Ss,U as $s,D as Es,I as xs,Y as I,W as Ps,b as et,d as tt}from"./sync-DaK1xQRQ.js";import{c as ht,d as $a,e as fe,S as ye,m as Ea,v as Ae,g as Ie,a as J,f as xa,b as ee}from"./framework-manager-DA3YRgzu.js";import{s as Ms,a as _s,r as Ts,m as Cs,b as Ls,c as As,d as Is,l as Rs,f as Os,g as Fs,h as Ns,i as Ds,j as Ws,k as Us,n as qs,o as Vs,q as Hs,v as js,t as Bs,u as zs,w as Ys,x as Ks,y as Gs,z as at,A as Zs,B as Js,C as Xs,D as Qs}from"./csv-CsBDQWTh.js";import{D as en}from"./import-wrapper-prod-8CHk4DGR.js";import"./commonjs-helpers-Cpj98o6Y.js";const tn=(e,t)=>e.entities.filter(s=>t.includes(s.id)).map(s=>{const o=typeof s.fields.priority=="string"?s.fields.priority:sn(s.fields.riceScore),i=typeof s.fields.riceScore=="number"?s.fields.riceScore:void 0;return{title:s.name,description:s.doc.trim()||`# ${s.name}

Imported from Syncrel.`,priority:an(o),labels:["Syncrel",o],metadata:{syncrelEntityId:s.id,framework:e.workspace.activeFramework,...i===void 0?{}:{riceScore:i}}}}),an=e=>e==="Urgent"||e==="High"?1:e==="Medium"?3:e==="Low"?4:2,sn=e=>typeof e!="number"?"Medium":e>=500?"High":e>=150?"Medium":"Low",S=17193e8,Yt=()=>({version:1,workspace:{id:"workspace-syncrel-start",name:"Syncrel Product Strategy",room:"syncrel-start",activeFramework:"rice",enabledFrameworks:["rice","story-map","revenue"],frameworkWelcomeSeen:["rice","story-map","revenue"],selectedEntityId:"feature-usage-billing",selectedRelationId:null,updatedAt:S},schema:{fields:[{key:"reach",label:"Reach",type:"number"},{key:"impact",label:"Impact",type:"number"},{key:"confidence",label:"Confidence",type:"percent"},{key:"effort",label:"Effort",type:"number"},{key:"riceScore",label:"RICE",type:"computed",readonly:!0},{key:"contractValue",label:"Contract Value",type:"currency"},{key:"priorityVotes",label:"Priority Votes",type:"number"},{key:"horizon",label:"Roadmap",type:"select",options:["now","next","later"],defaultValue:"next"}],relationTypes:[{key:"drives",label:"drives",inverseLabel:"driven by"},{key:"blocked-by",label:"blocked by",inverseLabel:"blocks"},{key:"signal-origin",label:"signal origin",inverseLabel:"originates signal"}]},entities:[{id:"goal-enterprise-growth",type:"goal",name:"Expand enterprise revenue",status:"active",fields:{frameworkCanvas:"rice",owner:"Strategy",horizon:"now"},doc:`# Expand enterprise revenue

## Context
Grow annual recurring revenue by packaging capabilities that reduce enterprise procurement friction.

## Measure
Pipeline influenced, expansion conversion, implementation confidence.`,position:{x:110,y:130},createdAt:S,updatedAt:S},{id:"feature-usage-billing",type:"feature",name:"Usage-based billing",status:"planned",fields:{reach:12e3,impact:2,confidence:80,effort:24,valueScore:19200,riceScore:800,contractValue:12e4,clientUrgency:"High",impactScore:5,priorityVotes:0,priority:"High",frameworkCanvas:"rice",horizon:"now"},doc:`# Usage-based billing

## Problem
Enterprise customers need metered billing events before they can expand usage-based contracts.

## Scope
- Emit usage events from workspace activity
- Produce auditable billing summaries
- Export usage history for customer finance teams

## Open Questions
- Should invoice previews live in Syncrel or the billing system?
- Which events are legally billable in regulated enterprise contracts?`,position:{x:430,y:190},createdAt:S,updatedAt:S},{id:"feature-linear-export",type:"feature",name:"Linear-ready engineering export",status:"active",fields:{reach:6500,impact:1.5,confidence:90,effort:12,valueScore:8775,riceScore:731.25,contractValue:8e4,clientUrgency:"Medium",impactScore:3,priorityVotes:0,priority:"High",frameworkCanvas:"rice",horizon:"next"},doc:`# Linear-ready engineering export

## Problem
Product teams need to hand off approved strategy items without rewriting context into delivery tickets.

## Scope
- Generate Linear-compatible JSON
- Include Syncrel entity IDs in metadata
- Preserve PRD summary, labels, and priority`,position:{x:720,y:330},createdAt:S,updatedAt:S},{id:"feature-inline-polls",type:"feature",name:"Inline spec polls",status:"planned",fields:{reach:4200,impact:1,confidence:70,effort:8,valueScore:2940,riceScore:367.5,contractValue:45e3,clientUrgency:"High",impactScore:4,priorityVotes:0,priority:"Medium",frameworkCanvas:"rice",horizon:"later"},doc:`# Inline spec polls

## Problem
Readers should be able to vote on open questions while they are inside the spec, instead of leaving the document for a separate form.

## Scope
- Add polls directly inside the spec writing surface
- Let each unique viewer vote once per poll
- Show lightweight results beside the poll`,polls:[{id:"poll-inline-spec-priority",question:"Which inline polling behavior should ship first?",options:[{id:"poll-inline-spec-priority-option-1",label:"One vote per viewer"},{id:"poll-inline-spec-priority-option-2",label:"Anonymous result sharing"}],votes:[],createdAt:S,updatedAt:S}],position:{x:430,y:510},createdAt:S,updatedAt:S}],relations:[{id:"rel-goal-enterprise-growth-feature-usage-billing-drives",fromId:"goal-enterprise-growth",toId:"feature-usage-billing",type:"drives",label:"drives",createdAt:S},{id:"rel-feature-usage-billing-feature-linear-export-blocked-by",fromId:"feature-usage-billing",toId:"feature-linear-export",type:"blocked-by",label:"needs handoff",createdAt:S}]});class nn extends en{snapshots;constructor(){super("syncrel"),this.version(1).stores({snapshots:"++id, room, savedAt"})}}const Z=new nn,Pa=async(e,t)=>{await Z.snapshots.add({room:e,state:t,savedAt:Date.now()});const a=await Z.snapshots.where("room").equals(e).reverse().offset(20).toArray();a.length>0&&await Z.snapshots.bulkDelete(a.map(s=>s.id).filter(s=>typeof s=="number"))},on=async e=>(await Z.snapshots.where("room").equals(e).reverse().first())?.state??null,ft=async()=>{const e=await Z.snapshots.orderBy("savedAt").reverse().toArray(),t=new Map;for(const a of e)t.has(a.room)||t.set(a.room,{room:a.room,name:a.state.workspace.name,savedAt:a.savedAt});return Array.from(t.values())},rn=async e=>{await Z.snapshots.where("room").equals(e).delete(),await cn(`syncrel:${e}`)},cn=e=>new Promise(t=>{if(typeof indexedDB>"u"){t();return}const a=indexedDB.deleteDatabase(e);a.onsuccess=()=>t(),a.onerror=()=>t(),a.onblocked=()=>t()}),Kt="syncrel-awareness-v1",ln=3e4,dn=1e4;class pn{constructor(t,a,s){this.url=t,this.room=a,this.doc=s,this.connect()}socket=null;subscribed=!1;reconnectTimer=null;presenceTimer=null;disposed=!1;status="connecting";statusListeners=new Set;presenceListeners=new Set;peers=new Map;localPresence=null;onDocUpdate=(t,a)=>{if(a===this)return;const s=this.socket;s&&s.readyState===WebSocket.OPEN&&s.send(t)};getStatus(){return this.status}subscribeStatus(t){return this.statusListeners.add(t),t(this.status),()=>this.statusListeners.delete(t)}subscribePresence(t){return this.presenceListeners.add(t),t(),()=>this.presenceListeners.delete(t)}setLocalPresence(t){this.localPresence=t?{...t,updatedAt:Date.now()}:null,this.sendPresence(),this.emitPresence()}presenceUsers(){return this.pruneStalePresence(),[...this.localPresence&&this.status==="open"?[{...this.localPresence,local:!0}]:[],...Array.from(this.peers.values()).sort((t,a)=>t.name.localeCompare(a.name))]}connect(){if(!this.disposed){this.setStatus("connecting");try{const t=this.url.includes("?")?"&":"?",a=new WebSocket(`${this.url}${t}room=${encodeURIComponent(this.room)}`);a.binaryType="arraybuffer",this.socket=a,a.onopen=()=>{this.setStatus("open"),a.send(ks(this.doc)),this.sendPresence(),this.startPresenceHeartbeat(),this.subscribed||(this.doc.on("update",this.onDocUpdate),this.subscribed=!0)},a.onmessage=s=>{if(typeof s.data=="string"){this.applyPresenceMessage(s.data);return}s.data instanceof ArrayBuffer&&Ss(this.doc,new Uint8Array(s.data),this)},a.onclose=()=>{this.teardownSocket(),this.setStatus("closed"),this.scheduleReconnect()},a.onerror=()=>{a.close()}}catch{this.socket=null,this.setStatus("closed"),this.scheduleReconnect()}}}scheduleReconnect(){this.disposed||this.reconnectTimer!==null||(this.reconnectTimer=window.setTimeout(()=>{this.reconnectTimer=null,this.connect()},2e3))}teardownSocket(){this.stopPresenceHeartbeat(),this.peers.size>0&&(this.peers.clear(),this.emitPresence()),this.subscribed&&(this.doc.off("update",this.onDocUpdate),this.subscribed=!1)}sendPresence(t=this.localPresence,a=this.localPresence?.id??""){const s=this.socket;if(!s||s.readyState!==WebSocket.OPEN)return;const o={type:Kt,clientId:a,state:t};s.send(JSON.stringify(o))}applyPresenceMessage(t){let a=null;try{const o=JSON.parse(t);o.type===Kt&&typeof o.clientId=="string"&&(a=o)}catch{return}if(!a||!a.clientId||a.clientId===this.localPresence?.id)return;if(!un(a.state)){this.peers.delete(a.clientId),this.emitPresence();return}const s=!this.peers.has(a.clientId);this.peers.set(a.clientId,{...a.state,id:a.clientId,updatedAt:Date.now(),local:!1}),s&&this.sendPresence(),this.emitPresence()}startPresenceHeartbeat(){this.presenceTimer===null&&(this.presenceTimer=window.setInterval(()=>{this.pruneStalePresence(),this.sendPresence()},dn))}stopPresenceHeartbeat(){this.presenceTimer!==null&&(window.clearInterval(this.presenceTimer),this.presenceTimer=null)}pruneStalePresence(){const t=Date.now()-ln;let a=!1;for(const[s,o]of this.peers)o.updatedAt<t&&(this.peers.delete(s),a=!0);a&&this.emitPresence()}emitPresence(){for(const t of this.presenceListeners)t()}setStatus(t){if(this.status!==t){this.status=t;for(const a of this.statusListeners)a(t)}}destroy(){this.disposed=!0,this.reconnectTimer!==null&&(window.clearTimeout(this.reconnectTimer),this.reconnectTimer=null);const t=this.localPresence?.id??"";this.localPresence=null,this.sendPresence(null,t),this.teardownSocket(),this.socket&&(this.socket.onclose=null,this.socket.close(),this.socket=null),this.setStatus("closed"),this.statusListeners.clear(),this.presenceListeners.clear()}}const un=e=>{if(!e||typeof e!="object")return!1;const t=e;return typeof t.id=="string"&&typeof t.name=="string"&&typeof t.color=="string"&&/^#[0-9a-fA-F]{6}$/.test(t.color)&&(typeof t.selectedEntityId=="string"||t.selectedEntityId===null)&&typeof t.updatedAt=="number"},Gt="abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789",yt="vote",Ma="choice",wt="voteEntity",gt="votePoll",bt="voteOption",R="https://syncrel.local/",$e=(e=24)=>{const t=new Uint8Array(e);if(typeof crypto<"u"&&crypto.getRandomValues)crypto.getRandomValues(t);else for(let a=0;a<t.length;a+=1)t[a]=Math.floor(Math.random()*256);return Array.from(t,a=>Gt[a%Gt.length]).join("")},W=(e=$e(22))=>`syncrel-${e}`,vt=()=>({editKey:`edit_${$e()}`,viewKey:`view_${$e()}`}),mn=(e=window.location.href,t=vt())=>{const a=new URL(e),s=a.searchParams.get("access"),o=a.searchParams.get("share");return{editKey:s==="edit"&&o?o:t.editKey,viewKey:s==="view"&&o?o:t.viewKey}},Zt=(e,t=vt())=>{if(e.workspace.share?.editKey&&e.workspace.share.viewKey)return e;const a=ht(e);return a.workspace.share={editKey:e.workspace.share?.editKey||t.editKey,viewKey:e.workspace.share?.viewKey||t.viewKey},a},Ee=(e,t,a=window.location.href,s)=>{const o=new URL(a);o.searchParams.set("room",e),o.searchParams.set("access",t);const i=t==="view"?s?.viewKey:s?.editKey;return i&&o.searchParams.set("share",i),o.toString()},hn=(e,t,a,s=U())=>{const o=e.entities.find(r=>r.id===t)??null,i=o?.polls?.find(r=>r.id===a)??null;return!o||!i||i.options.length===0?null:$n(e,o,i,s)},fn=(e,t,a,s=U())=>{const o=hn(e,t,a,s);if(!o)return"";const i=new URL(s,R);return i.search="",i.hash="",i.searchParams.set(yt,_a(o)),i.toString()},_a=e=>Pn(JSON.stringify(e)),yn=e=>{if(!e)return null;try{const t=JSON.parse(Mn(e));if(xn(t))return t}catch{return null}return null},Ta=(e=U())=>{try{return yn(new URL(e,R).searchParams.get(yt))}catch{return null}},wn=(e=U())=>{try{return new URL(e,R).searchParams.get(Ma)}catch{return null}},gn=(e,t,a=U())=>{const s=new URL(a,R);return s.searchParams.set(yt,_a(e)),s.searchParams.set(Ma,t),s.toString()},bn=(e,t)=>{const a=new URL(e.backHref,R);return a.searchParams.set(wt,e.entityId),a.searchParams.set(gt,e.pollId),a.searchParams.set(bt,t),a.toString()},vn=(e=U())=>{try{const t=new URL(e,R).searchParams,a=t.get(wt),s=t.get(gt),o=t.get(bt);return!a||!s||!o?null:{entityId:a,pollId:s,optionId:o}}catch{return null}},kn=(e=U())=>{const t=new URL(e,R);return t.searchParams.delete(wt),t.searchParams.delete(gt),t.searchParams.delete(bt),t.toString()},Ca=(e=window.location.href,t)=>{const a=new URL(e),s=a.searchParams.get("access");if(s==="view")return"view";if(s!=="edit")return"edit";const o=t?.workspace.share?.editKey;return o&&a.searchParams.get("share")===o?"edit":"view"},Sn=(e=window.location.href)=>new URL(e).searchParams.has("access"),$n=(e,t,a,s)=>({version:1,room:e.workspace.room,entityId:t.id,pollId:a.id,title:t.name,excerpt:En(t.doc,t.name),question:a.question,options:a.options.map(o=>({id:o.id,label:o.label})),backHref:Ee(e.workspace.room,"view",s,e.workspace.share)}),En=(e,t)=>{const a=e.replace(/^#{1,6}\s+/gm,"").replace(/^[-*]\s+/gm,"").replace(/\s+/g," ").trim()||t;return a.length>260?`${a.slice(0,257).trimEnd()}...`:a},xn=e=>e.version===1&&typeof e.room=="string"&&typeof e.entityId=="string"&&typeof e.pollId=="string"&&typeof e.title=="string"&&typeof e.excerpt=="string"&&typeof e.question=="string"&&typeof e.backHref=="string"&&Array.isArray(e.options)&&e.options.length>0&&e.options.every(t=>{const a=t;return!!(a&&typeof a.id=="string"&&typeof a.label=="string")}),U=()=>typeof window>"u"?R:window.location.href,Pn=e=>{const t=new TextEncoder().encode(e);let a="";for(const s of t)a+=String.fromCharCode(s);return btoa(a).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"")},Mn=e=>{const t=e.replaceAll("-","+").replaceAll("_","/"),a=t.padEnd(Math.ceil(t.length/4)*4,"="),s=atob(a),o=Uint8Array.from(s,i=>i.charCodeAt(0));return new TextDecoder().decode(o)},Re=[{id:"feature-prioritization",label:"Feature prioritization",workspaceName:"Feature Prioritization",description:"RICE scoring canvas for comparing product bets.",frameworkId:"rice"},{id:"story-map",label:"Story map",workspaceName:"Story Map",description:"Journey lanes and release slices for planning scope.",frameworkId:"story-map"},{id:"revenue-expansion",label:"Revenue-expansion review",workspaceName:"Revenue-Expansion Review",description:"Pipeline-weighted opportunity review for enterprise growth.",frameworkId:"revenue"}],La=new Map(Re.map(e=>[e.id,e])),_n=e=>La.get(e)??Re[0],Tn=e=>La.has(e)?e:null,Cn=(e=window.location.href)=>{const t=new URL(e);return Tn(t.searchParams.get("template"))},Aa=(e,t=W())=>`?room=${encodeURIComponent(t)}&template=${encodeURIComponent(e)}`,Ln=(e,t=W(),a=Date.now())=>{const s=_n(e),o={version:1,workspace:{id:`workspace-${t}`,name:s.workspaceName,room:t,activeFramework:null,enabledFrameworks:[],frameworkWelcomeSeen:[s.frameworkId],selectedEntityId:null,selectedRelationId:null,updatedAt:a},entities:[],relations:[],schema:{fields:[],relationTypes:[]}},i=new $a().applyTemplate(o,s.frameworkId);return{...i,workspace:{...i.workspace,id:`workspace-${t}`,name:s.workspaceName,room:t,frameworkWelcomeSeen:Array.from(new Set([...i.workspace.frameworkWelcomeSeen??[],s.frameworkId])),updatedAt:a}}},An=e=>Math.max(1,Math.round(e)),Ia=e=>{const t=An(e.activeUserCount);return e.online?e.transportEnabled?e.connected?{kind:"live",label:`Live · ${t} online`,title:"Live sync active",description:"Changes are saved locally first, then shared with connected peers for this room.",activeUserCount:t}:{kind:"connecting",label:"Connecting…",title:e.connecting?"Connecting to live sync":"Live sync waiting",description:"Syncrel is looking for a live sync transport. Your local copy keeps working while it connects.",activeUserCount:t}:{kind:"local",label:"Local only",title:"Local-first workspace",description:"This workspace is saved in this browser. Live peer sync is off for this room.",activeUserCount:t}:{kind:"offline",label:"Offline copy",title:"Offline copy",description:"This workspace is saved in your browser. Live sync will retry when the network is back.",activeUserCount:t}},In=async(e,t={})=>{const a=t.share?.trim();if(!a)return null;const s=t.access??"view",o=St(t);try{const i=await o(Fn(e,s,a),{method:"GET",headers:{Accept:"application/json"}});if(i.ok&&Fe(i))return(await i.json()).snapshot??null;if(!$t(i))return null}catch{}return Dn(e,s,a,o)},Rn=async(e,t={})=>{const a=t.share?.trim()||e.workspace.share?.editKey;if(!a)return;const s=St(t);try{const o=await s(`/api/rooms/${encodeURIComponent(e.workspace.room)}`,{method:"PUT",headers:Oe(),body:JSON.stringify({access:"edit",share:a,state:e})});if(Ra(o))return;if(!$t(o)){await Ne(o);return}}catch{}await Wn(e,a,s)},On=async(e,t,a={})=>{const s=a.share?.trim();if(!s)return;const o=a.access??"view",i=St(a);try{const r=await i(`/api/rooms/${encodeURIComponent(e)}/votes`,{method:"POST",headers:Oe(),body:JSON.stringify({access:o,share:s,vote:t})});if(Ra(r))return;if(!$t(r)){await Ne(r);return}}catch{}await Un(e,t,o,s,i)},Jt=e=>{const t=new URL(Nn());return{access:t.searchParams.get("access")==="edit"?"edit":"view",share:t.searchParams.get("share")}},Fn=(e,t,a)=>`/api/rooms/${encodeURIComponent(e)}?${new URLSearchParams({access:t,share:a}).toString()}`,kt=(e,t)=>`/save.php?${new URLSearchParams({room:e,...t}).toString()}`,Oe=()=>({Accept:"application/json","Content-Type":"application/json"}),St=e=>e.fetcher??fetch,Nn=()=>typeof window<"u"&&window.location?.href?window.location.href:"http://localhost/",Dn=async(e,t,a,s)=>{try{const o=await s(kt(e,{access:t,share:a}),{method:"GET",headers:{Accept:"application/json"}});return!o.ok||!Fe(o)?null:(await o.json()).snapshot??null}catch{return null}},Wn=async(e,t,a)=>{try{const s=await a(kt(e.workspace.room,{mode:"snapshot"}),{method:"POST",headers:Oe(),body:JSON.stringify({access:"edit",share:t,state:e})});await Ne(s)}catch{}},Un=async(e,t,a,s,o)=>{try{const i=await o(kt(e,{mode:"vote"}),{method:"POST",headers:Oe(),body:JSON.stringify({access:a,share:s,vote:t})});await Ne(i)}catch{}},Fe=e=>e.headers.get("Content-Type")?.toLowerCase().includes("application/json")??!1,Ra=e=>e.ok&&(e.status===204||Fe(e)),$t=e=>e.status===404||e.status===405||e.status>=500||e.ok&&e.status!==204&&!Fe(e),Ne=async e=>{e.ok||await e.text().catch(()=>"")},He="state",we="storageVersion",qn="syncrel:workspace",Vn="syncrel:entities",Hn="syncrel:entity-order",jn="syncrel:relations",Bn="syncrel:schema",zn="syncrel:chat",Yn=8e3,Xt=e=>e;class Et{doc;root;workspaceMap;entitiesMap;entityOrderArray;relationsArray;schemaMap;chatArray;persistence;webrtc;awareness;websocket;undoManager;readOnly;listeners=new Set;presenceListeners=new Set;presenceUserListeners=new Set;syncStatusListeners=new Set;frameworkManager=new $a;localPresence=ao();snapshotTimer=null;remoteSnapshotTimer=null;browserOnline=typeof navigator>"u"?!0:navigator.onLine;webrtcConnected=!1;websocketStatus="closed";unsubscribeWebsocketStatus=null;unsubscribeWebsocketPresence=null;onPresenceChange=()=>{this.emitPresence(),this.emitPresenceUsers(),this.emitSyncStatus()};onWebrtcStatus=t=>{this.webrtcConnected=t.connected,this.emitSyncStatus()};onWebrtcPeers=()=>this.emitSyncStatus();onOnlineChange=()=>{this.browserOnline=typeof navigator>"u"?!0:navigator.onLine,this.emitSyncStatus()};onDocChange=()=>{this.updateLocalPresence(),this.emit()};constructor(t,a,s,o,i={}){this.doc=t,this.root=this.doc.getMap("syncrel"),this.workspaceMap=this.doc.getMap(qn),this.entitiesMap=this.doc.getMap(Vn),this.entityOrderArray=this.doc.getArray(Hn),this.relationsArray=this.doc.getArray(jn),this.schemaMap=this.doc.getMap(Bn),this.chatArray=this.doc.getArray(zn),this.persistence=a,this.webrtc=s,this.awareness=s?.awareness??null,this.websocket=o,this.readOnly=i.readOnly===!0;const r=Xt(s);this.webrtcConnected=r?.connected??!1,this.websocketStatus=o?.getStatus()??"closed",this.undoManager=new $s([this.workspaceMap,this.entitiesMap,this.entityOrderArray,this.relationsArray,this.schemaMap,this.chatArray],{captureTimeout:0}),this.migrateLegacyStorageIfNeeded(),this.doc.on("update",this.onDocChange),this.updateLocalPresence(),this.awareness?.on("change",this.onPresenceChange),r?.on("status",this.onWebrtcStatus),r?.on("peers",this.onWebrtcPeers),this.unsubscribeWebsocketStatus=this.websocket?.subscribeStatus(n=>{this.websocketStatus=n,this.emitSyncStatus()})??null,this.unsubscribeWebsocketPresence=this.websocket?.subscribePresence(()=>{this.emitPresence(),this.emitPresenceUsers(),this.emitSyncStatus()})??null,typeof window.addEventListener=="function"&&(window.addEventListener("online",this.onOnlineChange),window.addEventListener("offline",this.onOnlineChange))}static async create(t=po(),a={}){const s=new Es,o=new xs(`syncrel:${t}`,s),i=io(t,s),r=lo(t,s),n=new Et(s,o,i,r,a);await new Promise(u=>{let m=!1;const h=()=>{m||(m=!0,u())};o.on("synced",h),window.setTimeout(h,650)}),n.migrateLegacyStorageIfNeeded();const l=mn(),d=Jt(),p=await In(t,d);if(n.hasPersistedState()){const u=n.getState(),m=Zt(ea(p,u)??u,l);m!==u&&n.commitState(m)}else{const u=await on(t),m=ea(p,u),h=Cn(),f=h?Ln(h,t):Yt();n.commitState(Zt(m??{...f,workspace:{...f.workspace,room:t}},l))}return n.undoManager.clear(),n}getState(){const t=this.readGranularState();if(t)return fe(t);const a=this.readLegacyState();return a?fe(a):Yt()}setReadOnly(t){this.readOnly=t}subscribe(t){return this.listeners.add(t),t(this.getState()),()=>this.listeners.delete(t)}activeUserCount(){return this.websocket?Math.max(1,this.websocket.presenceUsers().length):Math.max(1,this.awareness?.getStates().size??1)}presenceUsers(){return this.websocket?.presenceUsers()??[]}subscribePresence(t){return this.presenceListeners.add(t),t(this.activeUserCount()),()=>this.presenceListeners.delete(t)}subscribePresenceUsers(t){return this.presenceUserListeners.add(t),t(this.presenceUsers()),()=>this.presenceUserListeners.delete(t)}syncStatus(){const t=this.webrtc!==null||this.websocket!==null,a=this.webrtcConnected||this.websocketStatus==="open",s=t&&!a&&(this.webrtc!==null||this.websocketStatus==="connecting");return Ia({transportEnabled:t,online:this.browserOnline,connected:a,connecting:s,activeUserCount:this.activeUserCount()})}subscribeSyncStatus(t){return this.syncStatusListeners.add(t),t(this.syncStatus()),()=>this.syncStatusListeners.delete(t)}setState(t,a={}){this.readOnly&&!a.allowReadOnlyWrite||this.commitState(t)}commitState(t){this.doc.transact(()=>{this.writeGranularState(fe(t))}),this.queueSnapshot()}select(t){this.setState(Ms(this.getState(),t),{allowReadOnlyWrite:!0})}patchEntity(t,a){this.setState(_s(this.getState(),t,a))}renameWorkspace(t){this.setState(Ts(this.getState(),t))}moveEntity(t,a){this.setState(Cs(this.getState(),t,a))}setEntityHorizon(t,a){this.setState(Ls(this.getState(),t,a))}addEntity(t={}){this.setState(As(this.getState(),t))}removeEntity(t){this.setState(Is(this.getState(),t))}linkEntities(t){this.setState(Rs(this.getState(),t))}selectRelation(t){this.setState(Os(this.getState(),t))}patchRelation(t,a){this.setState(Fs(this.getState(),t,a))}removeRelation(t){this.setState(Ns(this.getState(),t))}addSpecPoll(t){this.setState(Ds(this.getState(),t))}patchSpecPollQuestion(t,a,s){this.setState(Ws(this.getState(),t,a,s))}patchSpecPollOption(t,a,s,o){this.setState(Us(this.getState(),t,a,s,o))}addSpecPollOption(t,a){this.setState(qs(this.getState(),t,a))}removeSpecPollOption(t,a,s){this.setState(Vs(this.getState(),t,a,s))}removeSpecPoll(t,a){this.setState(Hs(this.getState(),t,a))}voteSpecPoll(t,a,s,o){this.setState(js(this.getState(),t,a,s,o),{allowReadOnlyWrite:!0});const i=this.getState();On(i.workspace.room,{entityId:t,pollId:a,optionId:s,viewerId:o},Jt())}addChatMessage(t){this.setState(Bs(this.getState(),t))}addSchemaField(t){this.setState(zs(this.getState(),t))}applyFramework(t){this.setState(this.frameworkManager.applyTemplate(this.getState(),t))}enableFramework(t){this.setState(this.frameworkManager.enableTemplate(this.getState(),t))}removeFramework(t){this.setState(this.frameworkManager.removeTemplate(this.getState(),t))}markFrameworkWelcomeSeen(t){this.setState(Ys(this.getState(),t))}exportLinear(t){return JSON.stringify(tn(this.getState(),t),null,2)}exportCsv(t){return Ks(this.getState(),t)}importCsv(t){this.setState(Gs(this.getState(),t))}undo(){this.readOnly||(this.undoManager.undo(),this.queueSnapshot())}redo(){this.readOnly||(this.undoManager.redo(),this.queueSnapshot())}destroy(){this.snapshotTimer&&window.clearTimeout(this.snapshotTimer),this.remoteSnapshotTimer&&window.clearTimeout(this.remoteSnapshotTimer),this.undoManager.destroy(),this.doc.off("update",this.onDocChange),this.awareness?.off("change",this.onPresenceChange);const t=Xt(this.webrtc);t?.off("status",this.onWebrtcStatus),t?.off("peers",this.onWebrtcPeers),this.unsubscribeWebsocketStatus?.(),this.unsubscribeWebsocketPresence?.(),typeof window.removeEventListener=="function"&&(window.removeEventListener("online",this.onOnlineChange),window.removeEventListener("offline",this.onOnlineChange)),this.persistence.destroy(),this.webrtc?.destroy(),this.websocket?.destroy(),this.doc.destroy(),this.listeners.clear(),this.presenceListeners.clear(),this.presenceUserListeners.clear(),this.syncStatusListeners.clear()}emit(){const t=this.getState();for(const a of this.listeners)a(t)}emitPresence(){const t=this.activeUserCount();for(const a of this.presenceListeners)a(t)}emitPresenceUsers(){const t=this.presenceUsers();for(const a of this.presenceUserListeners)a(t)}emitSyncStatus(){const t=this.syncStatus();for(const a of this.syncStatusListeners)a(t)}updateLocalPresence(){const t=this.getState().workspace.selectedEntityId??null,a={...this.localPresence,selectedEntityId:t,updatedAt:Date.now()};this.awareness?.setLocalStateField("syncrel",a),this.websocket?.setLocalPresence(a)}hasPersistedState(){return this.root.get(we)===ye||this.readLegacyState()!==null}migrateLegacyStorageIfNeeded(){const t=this.readLegacyState();if(t){if(this.root.get(we)===ye){this.root.delete(He);return}this.doc.transact(()=>{this.writeGranularState(fe(t))})}}readLegacyState(){const t=this.root.get(He);return t&&typeof t=="object"?t:null}readGranularState(){if(this.root.get(we)!==ye)return null;const t=nt(this.workspaceMap);if(typeof t.room!="string")return null;const a=this.entityOrderArray.toArray(),s=a.map(n=>{const l=this.entitiesMap.get(n);return l instanceof I?Qt(n,l):null}).filter(n=>n!==null),o=new Set(a),i=Array.from(this.entitiesMap.entries()).filter(([n,l])=>!o.has(n)&&l instanceof I).map(([n,l])=>Qt(n,l)),r=le(this.chatArray);return{version:1,workspace:t,entities:[...s,...i],relations:le(this.relationsArray),...r.length>0?{chat:r}:{},schema:Qn(this.schemaMap)}}writeGranularState(t){this.root.set(we,ye),this.root.delete(He),st(this.workspaceMap,t.workspace),Kn(this.entityOrderArray,t.entities.map(a=>a.id)),Gn(this.entitiesMap,t.entities),ce(this.relationsArray,t.relations),Xn(this.schemaMap,t.schema),ce(this.chatArray,t.chat??[])}queueSnapshot(){this.snapshotTimer&&window.clearTimeout(this.snapshotTimer),this.snapshotTimer=window.setTimeout(()=>{const t=this.getState();Pa(t.workspace.room,t)},400),this.readOnly||this.queueRemoteSnapshot()}queueRemoteSnapshot(){this.remoteSnapshotTimer&&window.clearTimeout(this.remoteSnapshotTimer),this.remoteSnapshotTimer=window.setTimeout(()=>{const t=this.getState();Rn(t)},Yn)}}const st=(e,t)=>{for(const a of Array.from(e.keys()))(!(a in t)||t[a]===void 0)&&e.delete(a);for(const[a,s]of Object.entries(t))s===void 0?e.delete(a):Fa(e,a,De(s))},nt=e=>{const t={};for(const[a,s]of e.entries())t[a]=De(s);return t},ce=(e,t)=>{e.length>0&&e.delete(0,e.length),t.length>0&&e.insert(0,t.map(De))},le=e=>e.toArray().map(t=>De(t)),Kn=(e,t)=>{e.length>0&&e.delete(0,e.length),t.length>0&&e.insert(0,t)},Gn=(e,t)=>{const a=new Set(t.map(s=>s.id));for(const s of Array.from(e.keys()))a.has(s)||e.delete(s);for(const s of t){let o=e.get(s.id);o instanceof I||(o=Zn(),e.set(s.id,o)),Jn(o,s)}},Zn=()=>{const e=new I;return e.set("fields",new I),e.set("position",new I),e.set("doc",new tt),e.set("polls",new et),e},Jn=(e,t)=>{const a={id:t.id,type:t.type,name:t.name,status:t.status,createdAt:t.createdAt,updatedAt:t.updatedAt};for(const[s,o]of Object.entries(a))Fa(e,s,o);st(xe(e,"fields"),t.fields),st(xe(e,"position"),t.position),eo(Oa(e,"doc"),t.doc),ce(X(e,"polls"),t.polls??[])},Qt=(e,t)=>{const a=nt(xe(t,"position")),s=le(X(t,"polls"));return{id:ge(t.get("id"),e),type:ge(t.get("type"),"feature"),name:ge(t.get("name"),"Untitled"),status:ge(t.get("status"),"planned"),fields:nt(xe(t,"fields")),doc:Oa(t,"doc").toString(),...s.length>0?{polls:s}:{},position:{x:be(a.x,0),y:be(a.y,0)},createdAt:be(t.get("createdAt"),Date.now()),updatedAt:be(t.get("updatedAt"),Date.now())}},Xn=(e,t)=>{ce(X(e,"fields"),t.fields),ce(X(e,"relationTypes"),t.relationTypes)},Qn=e=>({fields:le(X(e,"fields")),relationTypes:le(X(e,"relationTypes"))}),xe=(e,t)=>{const a=e.get(t);if(a instanceof I)return a;const s=new I;return e.set(t,s),s},X=(e,t)=>{const a=e.get(t);if(a instanceof et)return a;const s=new et;return e.set(t,s),s},Oa=(e,t)=>{const a=e.get(t);if(a instanceof tt)return a;const s=new tt;return e.set(t,s),s},eo=(e,t)=>{e.toString()!==t&&(e.length>0&&e.delete(0,e.length),t.length>0&&e.insert(0,t))},ge=(e,t)=>typeof e=="string"?e:t,be=(e,t)=>typeof e=="number"&&Number.isFinite(e)?e:t,Fa=(e,t,a)=>{to(e.get(t),a)||e.set(t,a)},to=(e,t)=>JSON.stringify(e)===JSON.stringify(t),De=e=>e===void 0?e:JSON.parse(JSON.stringify(e)),ea=(e,t)=>e?t?e.workspace.updatedAt>=t.workspace.updatedAt?e:t:e:t??null,Na="syncrel:presence-profile",ta=["#2563eb","#059669","#d97706","#dc2626","#7c3aed","#0891b2"],ao=()=>{const e=so(),t=e?.id??aa(),a={id:t,name:e?.name??`Guest ${t.slice(-4).toUpperCase()}`,color:e?.color??oo(t)};return no(a),{...a,id:aa(),selectedEntityId:null,updatedAt:Date.now(),local:!0}},so=()=>{try{if(typeof localStorage>"u")return null;const e=localStorage.getItem(Na);if(!e)return null;const t=JSON.parse(e);if(typeof t.id=="string"&&typeof t.name=="string"&&typeof t.color=="string"&&ro(t.color))return{id:t.id,name:t.name,color:t.color}}catch{return null}return null},no=e=>{try{typeof localStorage<"u"&&localStorage.setItem(Na,JSON.stringify(e))}catch{}},aa=()=>typeof crypto<"u"&&typeof crypto.randomUUID=="function"?crypto.randomUUID():`p-${Math.random().toString(36).slice(2,10)}${Date.now().toString(36).slice(-4)}`,oo=e=>{const t=Array.from(e).reduce((a,s)=>a+s.charCodeAt(0),0);return ta[t%ta.length]},ro=e=>/^#[0-9a-fA-F]{6}$/.test(e),io=(e,t)=>{if(!co())return null;try{return new Ps(`syncrel:${e}`,t,{signaling:["wss://signaling.yjs.dev","wss://y-webrtc-signaling-eu.herokuapp.com"]})}catch{return null}},co=()=>{const t=new URL(window.location.href).searchParams.get("p2p");return t==="1"?!0:t==="0"?!1:!["127.0.0.1","localhost","::1"].includes(window.location.hostname)},lo=(e,t)=>{try{const a=new URL(window.location.href).searchParams.get("wss");return!a||!/^wss?:\/\//.test(a)?null:new pn(a,`syncrel:${e}`,t)}catch{return null}},po=()=>{const e=new URL(window.location.href),t=e.searchParams.get("room");if(t&&/^[a-zA-Z0-9_-]{1,64}$/.test(t))return t;const a="syncrel-start";return e.searchParams.set("room",a),window.history.replaceState(null,"",e.toString()),a},Pe="syncrel.workspace",Me=1,uo=(e,t=Date.now())=>JSON.stringify({kind:Pe,version:Me,exportedAt:t,sourceRoom:e.workspace.room,sourceWorkspaceName:e.workspace.name,state:ht(e)},null,2),mo=e=>{let t;try{t=JSON.parse(e)}catch{throw new Error("Invalid Syncrel workspace file")}if(wo(t))return{kind:Pe,version:Me,exportedAt:Number.isFinite(t.exportedAt)?t.exportedAt:Date.now(),sourceRoom:t.sourceRoom||t.state.workspace.room,sourceWorkspaceName:t.sourceWorkspaceName||t.state.workspace.name,state:de(t.state)};if(Wa(t)){const a=de(t);return{kind:Pe,version:Me,exportedAt:Date.now(),sourceRoom:a.workspace.room,sourceWorkspaceName:a.workspace.name,state:a}}throw new Error("Invalid Syncrel workspace file")},ho=(e,t,a=Date.now())=>{const s=de(e),o=de(t),i=`import-${a.toString(36)}`,r=go(s,o,i),n=bo(s,o,i),l=vo(s,o.entities,r,i,a);return ko(s,o.relations,l,n,i),So(s,o.chat??[],i),s.workspace.enabledFrameworks=$o(s,o),s.workspace.updatedAt=a,s},fo=(e,t,a=Date.now())=>{const s=Ua(e.workspace.room||e.workspace.name||"workspace"),o=`import-${a.toString(36)}`,i=`${s}-${o}`,r=new Set(t);let n=sa(i),l=2;for(;r.has(n);){const d=`-${l}`;n=`${sa(i,d.length)}${d}`,l+=1}return n},yo=(e,t,a=Date.now())=>{const s=de(e);s.workspace={...s.workspace,id:`workspace-${t}`,room:t,share:vt(),updatedAt:a};const o=new Set(s.entities.map(r=>r.id)),i=new Set(s.relations.map(r=>r.id));return s.workspace.selectedEntityId&&!o.has(s.workspace.selectedEntityId)&&(s.workspace.selectedEntityId=s.entities[0]?.id??null),s.workspace.selectedRelationId&&!i.has(s.workspace.selectedRelationId)&&(s.workspace.selectedRelationId=null),s},Da=(e,t=Date.now())=>`${Ua(e.workspace.room||e.workspace.name)}-${new Date(t).toISOString().slice(0,10)}.syncrel.json`,de=e=>Ea(ht(e)),wo=e=>{if(!e||typeof e!="object")return!1;const t=e;return t.kind===Pe&&t.version===Me&&Wa(t.state)},Wa=e=>{if(!e||typeof e!="object")return!1;const t=e;return t.version===1&&!!t.workspace&&typeof t.workspace?.room=="string"&&typeof t.workspace?.name=="string"&&Array.isArray(t.entities)&&Array.isArray(t.relations)&&!!t.schema&&Array.isArray(t.schema?.fields)&&Array.isArray(t.schema?.relationTypes)},go=(e,t,a)=>{const s=new Map,o=new Set(e.schema.fields.map(r=>r.key)),i=new Map(e.schema.fields.map(r=>[r.key,r]));for(const r of t.schema.fields){const n=i.get(r.key);if(!n){e.schema.fields.push(je(r)),o.add(r.key),i.set(r.key,je(r)),s.set(r.key,r.key);continue}if(xo(n,r)){s.set(r.key,r.key);continue}const l=me(r.key,o,a),d={...je(r),key:l,label:`${r.label} import`};e.schema.fields.push(d),o.add(l),i.set(l,d),s.set(r.key,l)}return s},bo=(e,t,a)=>{const s=new Map,o=new Set(e.schema.relationTypes.map(r=>r.key)),i=new Map(e.schema.relationTypes.map(r=>[r.key,r]));for(const r of t.schema.relationTypes){const n=i.get(r.key);if(!n){e.schema.relationTypes.push({...r}),o.add(r.key),i.set(r.key,{...r}),s.set(r.key,r.key);continue}if(Po(n,r)){s.set(r.key,r.key);continue}const l=me(r.key,o,a),d={...r,key:l,label:`${r.label} import`};e.schema.relationTypes.push(d),o.add(l),i.set(l,d),s.set(r.key,l)}return s},vo=(e,t,a,s,o)=>{const i=new Map,r=new Set(e.entities.map(n=>n.id));for(const n of t){const l=me(n.id,r,s);r.add(l),i.set(n.id,l),e.entities.push({...n,id:l,fields:Eo(n.fields,a),polls:n.polls?.map(d=>({...d,options:d.options.map(p=>({...p})),votes:d.votes.map(p=>({...p}))})),position:{x:n.position.x+48,y:n.position.y+48},updatedAt:o})}return i},ko=(e,t,a,s,o)=>{const i=new Set(e.entities.map(n=>n.id)),r=new Set(e.relations.map(n=>n.id));for(const n of t){const l=a.get(n.fromId)??n.fromId,d=a.get(n.toId)??n.toId;if(!i.has(l)||!i.has(d))continue;const p=s.get(n.type)??n.type,u=me(`rel-${l}-${d}-${p}`,r,o);r.add(u),e.relations.push({...n,id:u,fromId:l,toId:d,type:p})}},So=(e,t,a)=>{const s=new Set((e.chat??[]).map(i=>i.id)),o=t.map(i=>{const r=me(i.id,s,a);return s.add(r),{...i,id:r}});e.chat=[...e.chat??[],...o]},$o=(e,t)=>{const a=[...e.workspace.enabledFrameworks??[],...e.workspace.activeFramework?[e.workspace.activeFramework]:[],...t.workspace.enabledFrameworks??[],...t.workspace.activeFramework?[t.workspace.activeFramework]:[]];return Array.from(new Set(a))},je=e=>({...e,options:e.options?[...e.options]:void 0}),Eo=(e,t)=>{const a={};for(const[s,o]of Object.entries(e))a[t.get(s)??s]=o;return a},xo=(e,t)=>e.label===t.label&&e.type===t.type&&!!e.readonly==!!t.readonly&&!!e.required==!!t.required&&JSON.stringify(e.options??[])===JSON.stringify(t.options??[]),Po=(e,t)=>e.label===t.label&&e.inverseLabel===t.inverseLabel,me=(e,t,a)=>{if(!t.has(e))return e;const s=`${e}-${a}`;if(!t.has(s))return s;let o=2;for(;t.has(`${s}-${o}`);)o+=1;return`${s}-${o}`},Ua=e=>e.trim().toLowerCase().replace(/[^a-z0-9_-]+/g,"-").replace(/-+/g,"-").replace(/^-+|-+$/g,"")||"workspace",sa=(e,t=0)=>{const a=Math.max(1,64-t);return e.slice(0,a).replace(/-+$/g,"")||"workspace"},c=e=>String(e??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#039;"),Mo=e=>{const t=Ae(e);return t.find(a=>a.id===e.workspace.selectedEntityId)??t[0]??null},_o=new Intl.NumberFormat("en",{maximumFractionDigits:2}),qa=new Intl.NumberFormat("en",{style:"currency",currency:"USD",maximumFractionDigits:0}),Y=(e,t)=>e.fields[t]??"",To=e=>{const t=Ie(e),a=new Set(t.map(l=>l.id)),s=e.workspace.activeFramework??t[0]?.id??"rice",o=J(s),i=xa.filter(l=>!a.has(l.id)),n=["Prioritization","Discovery","Strategy"].map(l=>({category:l,frameworks:i.filter(d=>d.category===l)})).filter(l=>l.frameworks.length>0);return`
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
            <strong>${c(o.label)}</strong>
            <p>${c(o.description)}</p>
          </div>
          <div class="framework-field-list" aria-label="${c(o.label)} fields">
            ${o.fields.map(l=>`<span>${c(l.label)}</span>`).join("")}
          </div>
        </div>
        <div class="framework-presets" aria-label="Predefined framework list">
          ${n.map(l=>`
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
  `},Co={goal:"map-card--goal",actor:"map-card--actor",impact:"map-card--impact",feature:"map-card--feature",note:"map-card--note",deliverable:"map-card--deliverable",feedback:"map-card--note"},Va={rice:{key:"riceScore",label:"RICE"},ice:{key:"iceScore",label:"ICE"},"weighted-scoring":{key:"weightedScore",label:"Score"},wsjf:{key:"wsjfScore",label:"WSJF"},"cost-of-delay":{key:"cd3Score",label:"CD3"},"opportunity-scoring":{key:"opportunityGap",label:"Gap"},"pie-pxl":{key:"pieScore",label:"PIE"},revenue:{key:"weightedPipelineValue",label:"Pipe",format:"currency"}},Lo=184,pe=Lo/2,ue=42,Ha=1100,ja=780,ot=1e6,rt=ot/2,Ao=rt,Io=110,Ro=120,Oo=240,Fo=150,na=4,No=(e,t="manual")=>{const a=ee(e),s=xt(a);return t!=="score"||!s?a.entities:a.entities.map((o,i)=>({entity:o,index:i,score:Ba(o.fields[s.key])})).sort((o,i)=>o.score===null&&i.score===null?o.index-i.index:o.score===null?1:i.score===null?-1:o.score!==i.score?i.score-o.score:o.index-i.index).map(({entity:o},i)=>({...o,position:{x:Io+i%na*Oo,y:Ro+Math.floor(i/na)*Fo}}))},Do=(e,t="manual",a=[])=>{const s=ee(e),o=t==="score"&&xt(s)?"score":"manual",i={...s,entities:No(s,o)},r=qo(a),n=s.workspace.selectedEntityId,l=n?i.entities.find(p=>p.id===n)??null:null,d=i.relations.map(p=>{const u=i.entities.find(B=>B.id===p.fromId),m=i.entities.find(B=>B.id===p.toId);if(!u||!m)return"";const h=u.position.x+pe,f=u.position.y+ue,y=m.position.x+pe,v=m.position.y+ue,E=y-h,_=v-f,$=Math.hypot(E,_)||1,P=Math.min($/2-1,14),k=Math.min($/2-1,56),C=h+E/$*P,L=f+_/$*P,V=y-E/$*k,H=v-_/$*k,j=p.id===s.workspace.selectedRelationId;return`
      <line x1="${C}" y1="${L}" x2="${V}" y2="${H}" class="map-link ${j?"is-selected":""}" marker-end="url(#map-arrowhead)" />
      <line x1="${C}" y1="${L}" x2="${V}" y2="${H}" class="map-link-hit" data-relation-id="${c(p.id)}" />
      <text x="${(C+V)/2}" y="${(L+H)/2-4}" text-anchor="middle" class="map-link-label ${j?"is-selected":""}">${c(p.label)}</text>
    `}).join("");return`
    <section class="panel panel--map">
      <div class="panel-head">
        <div>
          <h2>Spatial Map</h2>
          <span>${s.entities.length} entities - ${s.relations.length} relations</span>
        </div>
        <div class="map-panel-actions">
          ${Wo(s,o)}
          <form class="connect-form" data-connect-form title="Pick a type, then drag a card's + handle onto another card - or use this fallback.">
            <select name="targetId" aria-label="Relation target">
              ${s.entities.map(p=>`<option value="${c(p.id)}">${c(p.name)}</option>`).join("")}
            </select>
            <select name="type" data-link-type aria-label="Relation type">
              ${Zo(e)}
            </select>
            <button type="submit">Link</button>
          </form>
        </div>
      </div>
      <div
        class="map-surface"
        data-map-surface
        data-map-layout-active="${o}"
        data-infinite-canvas="true"
        data-pan-surface="all-tools"
        data-pan-origin="centered"
        data-pan-margin="${Ao}"
        data-zoom="1"
        data-camera-x="${Ha/2}"
        data-camera-y="${ja/2}"
      >
        <div class="map-world-frame" data-map-world-frame>
          <div class="map-world" data-map-world>
        <svg class="map-links" viewBox="-${rt} -${rt} ${ot} ${ot}" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <marker id="map-arrowhead" markerWidth="9" markerHeight="9" refX="7" refY="3.2" orient="auto" markerUnits="userSpaceOnUse">
              <path d="M0,0 L7,3.2 L0,6.4 Z" class="map-arrow" />
            </marker>
          </defs>
          ${d}
        </svg>
        ${i.entities.map(p=>Uo(p,p.id===n,s.workspace.activeFramework,r.get(p.id)??null)).join("")}
        ${i.entities.length===0?Bo():""}
          </div>
        </div>
        <div class="map-hint" data-map-hint><b>Scroll</b> to zoom - <b>Double-click</b> to create - drag empty canvas to pan forever - drag <b>+</b> to link</div>
      </div>
      <div class="map-overlay" data-map-overlay aria-hidden="true">
        <div class="axis axis--x">value / strategic pull</div>
        <div class="axis axis--y">effort / dependency pressure</div>
      </div>
      ${l?zo(i,l):""}
    </section>
  `},Wo=(e,t)=>{const a=xt(e),s=a?`${a.label} score`:"Score";return`
    <label class="map-layout-control">
      <span>Layout</span>
      <select data-map-layout-mode data-map-layout-active="${t}" aria-label="Map layout">
        <option value="manual"${t==="manual"?" selected":""}>Manual</option>
        <option value="score"${t==="score"?" selected":""}${a?"":" disabled"}>${c(s)}</option>
      </select>
    </label>
  `},Uo=(e,t,a,s=null)=>{const o=typeof e.fields.impactScore=="number"?e.fields.impactScore:0,i=jo(e,a),r=typeof e.fields.weightedPipelineValue=="number"?e.fields.weightedPipelineValue:typeof e.fields.contractValue=="number"?e.fields.contractValue:null,n=Math.min(1,o/8);return`
    <article
      class="map-card ${Co[e.type]??"map-card--feature"} ${t?"is-selected":""}${s?" is-remote-active":""}"
      style="left:${e.position.x}px; top:${e.position.y}px; --weight:${n};${s?` --presence-color:${c(Ho(s.color))};`:""}"
      data-card-id="${c(e.id)}"
    >
      <div class="map-card__head">
        <div class="map-card__type">${c(e.type)}</div>
        ${i===null?"":`
          <span class="map-card__score" data-framework-score-badge="${c(a??"")}" title="${c(i.title)}"><b>${c(i.label)}</b><span>${c(i.value)}</span></span>
        `}
      </div>
      ${s?`<span class="map-card__presence" title="${c(`${s.name} is editing`)}">${c(Vo(s.name))}</span>`:""}
      ${t?`<input class="map-card__title-input" data-inline-title="${c(e.id)}" aria-label="Rename ${c(e.name)}" title="${c(e.name)}" value="${c(e.name)}" />`:`<h3 class="map-card__title" title="${c(e.name)}">${c(e.name)}</h3>`}
      <div class="map-card__meta">
        ${r===null?"":`<span>${qa.format(r)}</span>`}
      </div>
      <div class="map-card__bar"><span style="width:${Math.max(8,n*100)}%"></span></div>
      ${t?`<button type="button" class="map-card__delete" data-delete-entity="${c(e.id)}" data-confirm-text="Confirm delete" title="Delete ${c(e.name)}" aria-label="Delete ${c(e.name)}">x</button>`:""}
      ${t?`<button type="button" class="map-card__spec" data-open-spec="${c(e.id)}" title="${c(it(e))}" aria-label="${c(it(e))}">Spec</button>`:""}
      <button type="button" class="map-card__quick map-card__quick--right" data-quick-source="${c(e.id)}" data-quick-create="right" title="Create linked node to the right" aria-label="Create linked node to the right">+</button>
      <button type="button" class="map-card__quick map-card__quick--bottom" data-quick-source="${c(e.id)}" data-quick-create="bottom" title="Create linked node below" aria-label="Create linked node below">+</button>
      <span class="map-card__handle" data-connect-handle title="Drag onto another card to link" aria-hidden="true">+</span>
    </article>
  `},qo=e=>{const t=new Map;for(const a of e)a.local||!a.selectedEntityId||t.has(a.selectedEntityId)||t.set(a.selectedEntityId,a);return t},Vo=e=>{const t=e.trim().split(/\s+/).filter(Boolean);return(t.length>1?`${t[0][0]??""}${t[t.length-1][0]??""}`:(t[0]??"?").slice(0,2)).toUpperCase()},Ho=e=>/^#[0-9a-fA-F]{6}$/.test(e)?e:"var(--blue)",jo=(e,t)=>{if(!t)return null;const a=Va[t];if(!a)return null;const s=Ba(e.fields[a.key]);if(s===null)return null;const o=a.format==="currency"?qa.format(s):_o.format(s);return{label:a.label,value:o,title:`${a.label} ${o}`}},xt=e=>e.workspace.activeFramework?Va[e.workspace.activeFramework]??null:null,Ba=e=>{if(typeof e=="number"&&Number.isFinite(e))return e;if(typeof e!="string"||e.trim()==="")return null;const t=Number(e);return Number.isFinite(t)?t:null},Bo=()=>`
  <div class="map-empty">
    <strong>Start with a card, framework, or import.</strong>
    <span>The same graph will fill the map, fields, specs, and polls.</span>
    <div class="map-empty__actions" aria-label="Empty workspace actions">
      <button type="button" data-add-entity>Add a card</button>
      <button type="button" data-tool-toggle="frameworks">Pick a framework</button>
      <button type="button" data-open-settings>Import CSV</button>
    </div>
  </div>
`,zo=(e,t)=>`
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
        <strong>${c(Yo(t))}</strong>
      </div>
      <p>${c(Ko(t.doc))}</p>
      <button type="button" data-open-spec="${c(t.id)}">${c(it(t))}</button>
    </div>
    <div class="entity-inspector__fields">
      ${at(e).length===0?"<p>No framework fields yet. Open Fields or Frameworks to add structure.</p>":at(e).slice(0,8).map(a=>Go(t,a)).join("")}
    </div>
    <div class="entity-inspector__actions">
      <button type="button" data-quick-source="${c(t.id)}" data-quick-create="right">Duplicate linked</button>
      <button type="button" data-tool-toggle="grid">Edit fields</button>
    </div>
  </form>
`,it=e=>e.type==="note"||e.type==="feedback"?"Open note spec":"Write spec",Yo=e=>e.type==="note"||e.type==="feedback"?"Note spec":"Product spec",Ko=e=>{const t=e.replace(/^#{1,6}\s+/gm,"").replace(/[-*]\s+/g,"").replace(/\s+/g," ").trim();return t?t.length>96?`${t.slice(0,93)}...`:t:"Start a focused spec from this canvas card."},Go=(e,t)=>{const a=e.fields[t.key]??t.defaultValue??"",s=t.required&&(a===""||a===void 0||a===null);return t.readonly||t.type==="computed"?`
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
          ${t.options.map(o=>`<option value="${c(o)}" ${o===a?"selected":""}>${c(o)}</option>`).join("")}
        </select>
      </label>
    `:`
    <label class="${s?"is-missing":""}">
      <span>${c(t.label)}</span>
      <input data-inspector-field-key="${c(t.key)}" data-inspector-field-entity="${c(e.id)}" value="${c(a)}" />
    </label>
  `},Zo=(e,t="drives")=>{const a=e.schema.relationTypes.length>0?e.schema.relationTypes.map(s=>({key:s.key,label:s.label})):[{key:"drives",label:"drives"},{key:"blocked-by",label:"blocked by"},{key:"signal-origin",label:"signal origin"}];return a.some(s=>s.key===t)||a.push({key:t,label:t}),a.map(s=>`<option value="${c(s.key)}" ${s.key===t?"selected":""}>${c(s.label)}</option>`).join("")},Jo=e=>{const t=ee(e),a=t.relations.find(i=>i.id===t.workspace.selectedRelationId);if(!a)return"";const s=t.entities.find(i=>i.id===a.fromId),o=t.entities.find(i=>i.id===a.toId);return`
    <form class="relation-inspector" data-relation-form data-relation-id="${c(a.id)}">
      <div class="relation-inspector__summary">
        <span>Selected relation</span>
        <strong>${c(s?.name??a.fromId)} -> ${c(o?.name??a.toId)}</strong>
      </div>
      <label>
        <span>Type</span>
        <select data-relation-type="${c(a.id)}" aria-label="Relation type">
          ${Xo(t,a.type)}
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
  `},Xo=(e,t)=>{const a=e.schema.relationTypes.length>0?e.schema.relationTypes.map(s=>({key:s.key,label:s.label})):[{key:"drives",label:"drives"},{key:"blocked-by",label:"blocked by"},{key:"signal-origin",label:"signal origin"}];return a.some(s=>s.key===t)||a.push({key:t,label:t}),a.map(s=>`<option value="${c(s.key)}" ${s.key===t?"selected":""}>${c(s.label)}</option>`).join("")},Qo=e=>{const t=Zs(e);return`
    <section class="panel panel--roadmap">
      <div class="panel-head">
        <div>
          <h2>Roadmap</h2>
          <span>${t.reduce((s,o)=>s+o.entities.length,0)} cards grouped by now, next, later</span>
        </div>
        <div class="grid-panel-actions" aria-label="Roadmap actions">
          <button type="button" data-add-entity title="Create roadmap card">New card</button>
        </div>
      </div>
      <div class="roadmap-board" data-roadmap-board>
        ${t.map(er).join("")}
      </div>
    </section>
  `},er=e=>`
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
      ${e.entities.length?e.entities.map(tr).join(""):`<p class="roadmap-empty">Drop cards here when they belong in ${c(e.label.toLowerCase())}.</p>`}
    </div>
  </section>
`,tr=e=>{const t=Y(e,"riceScore"),a=t===""?"":`<span class="roadmap-card__score">RICE ${c(t)}</span>`;return`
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
  `},ar=(e,t=!1,a="",s=!0,o=s?"write":"read")=>{const i=ee(e),r=i.workspace.selectedEntityId?i.entities.find(u=>u.id===i.workspace.selectedEntityId)??null:null;if(!r)return`
      <section class="panel panel--spec">
        <div class="panel-head"><h2>Spec Document</h2></div>
        <p class="spec-empty">No spec yet; add or select a card to write beside the map.</p>
      </section>
    `;const n=r.doc.trim()?r.doc:cr(r),l=sr(n),d=`spec-outline-${c(r.id)}`,p=s&&o==="write"?"write":"read";return`
    <section class="panel panel--spec panel--spec-immersive">
      <div class="spec-workspace" data-spec-view="${p}" ${t?'data-spec-outline-expanded="true"':'data-spec-outline-collapsed="true"'}>
        <aside class="spec-outline" id="${d}" data-spec-outline-panel aria-label="Document outline" aria-hidden="${t?"false":"true"}">
          <strong>Outline</strong>
          <div>${lr(n)}</div>
        </aside>
        <section class="spec-editor-pane" aria-label="${p==="write"?"Spec writing surface":"Spec read view"}">
          <div class="spec-page">
            <div class="spec-page__header">
              ${p==="write"?`<input
                  class="spec-title-inline"
                  type="text"
                  data-spec-title="${c(r.id)}"
                  value="${c(r.name)}"
                  aria-label="Spec title"
                  autocomplete="off"
                />`:`<h1 class="spec-read-title">${c(r.name)}</h1>`}
              <div class="spec-writing-meta">
                <span data-spec-word-count="${c(r.id)}" data-spec-word-count-value="${l}">${nr(l)}</span>
                <span class="status-chip">${c(r.status)}</span>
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
                    <button type="button" data-add-spec-poll="${c(r.id)}">Insert poll</button>
                  </div>`:""}
                `:""}
              </div>
            </div>
            ${p==="write"?`<div class="spec-writing-surface">
                <textarea
                  data-spec-doc="${c(r.id)}"
                  spellcheck="true"
                  autocomplete="off"
                  autocapitalize="sentences"
                  rows="12"
                  placeholder="Write the spec. Start with context, decision, constraints, and open questions."
                >${c(n)}</textarea>
              </div>`:`<article class="spec-reading-pane">
                <div class="spec-rendered-doc">${or(n)}</div>
              </article>`}
            ${rr(i,r,a,s)}
          </div>
        </section>
      </div>
    </section>
  `},sr=e=>e.trim()?e.trim().split(/\s+/).length:0,nr=e=>`${e} ${e===1?"word":"words"}`,or=e=>{const t=[];let a=!1;const s=()=>{a&&(t.push("</ul>"),a=!1)};for(const o of e.split(/\r?\n/)){const i=o.trim();if(!i){s();continue}const r=i.match(/^(#{1,3})\s+(.+)$/);if(r){s();const l=r[1].length;t.push(`<h${l}>${c(r[2].trim())}</h${l}>`);continue}const n=i.match(/^[-*]\s+(.+)$/);if(n){a||(t.push("<ul>"),a=!0),t.push(`<li>${c(n[1].trim())}</li>`);continue}s(),t.push(`<p>${c(i)}</p>`)}return s(),t.join("")},rr=(e,t,a,s)=>{const o=t.polls??[];return o.length===0?"":`
    <div class="spec-polls" aria-label="Spec polls">
      ${o.map(i=>ir(e,t.id,i,a,s)).join("")}
    </div>
  `},ir=(e,t,a,s,o)=>{const i=a.votes.length,r=new Set(a.votes.map(u=>u.viewerId)).size,n=s?a.votes.find(u=>u.viewerId===s)??null:null,l=!!n,d=["spec-poll",l?"spec-poll--voted":""].filter(Boolean).join(" "),p=fn(e,t,a.id);return`
    <article class="${d}" data-spec-poll="${c(a.id)}" data-spec-poll-voted="${l?"true":"false"}" data-spec-poll-total-voters="${r}">
      <div class="spec-poll__head">
        <span>Poll</span>
        ${o?`<button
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
        ${o?"":"readonly"}
      />
      <div class="spec-poll__options">
        ${a.options.map(u=>{const m=a.votes.filter(y=>y.optionId===u.id).length,h=i>0?Math.round(m/i*100):0,f=n?.optionId===u.id;return`
            <div class="spec-poll-option ${o?"":"spec-poll-option--vote-only"}">
              <button
                type="button"
                class="spec-poll-option__vote ${f?"is-selected":""}"
                data-spec-poll-vote="${c(a.id)}"
                data-spec-poll-entity="${c(t)}"
                data-spec-poll-option="${c(u.id)}"
                aria-pressed="${f?"true":"false"}"
                aria-disabled="${l?"true":"false"}"
              >
                <span class="spec-poll-option__bar" style="width:${h}%"></span>
                <span data-spec-poll-option-display="${c(u.id)}">${c(u.label)}</span>
                <span class="spec-poll-option__meta">
                  <strong>${h}%</strong>
                  <span data-spec-poll-option-count="${c(u.id)}">${oa(m)}</span>
                </span>
              </button>
              ${o?`<input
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
        <span>${oa(i)} · ${r} ${r===1?"voter":"voters"}</span>
        <a class="spec-poll__share" data-spec-poll-share="${c(a.id)}" href="${c(p)}" target="_blank" rel="noreferrer">Vote link</a>
        ${o?`<button
            type="button"
            data-add-spec-poll-option="${c(a.id)}"
            data-spec-poll-entity="${c(t)}"
          >Add option</button>`:""}
      </div>
      ${l?'<p class="spec-poll__voted-state" data-spec-poll-voted-state>You voted; this browser cannot vote again.</p>':""}
    </article>
  `},oa=e=>`${e} ${e===1?"vote":"votes"}`,cr=e=>`# ${e.name}

## Context
Describe the customer, business, or product situation this card represents.

## Proposal
- What should change
- How the framework fields should shape the decision
- What evidence is still missing

## Open Questions
- What needs validation before build
`,lr=e=>{const t=e.split(/\r?\n/).map(a=>a.match(/^(#{1,3})\s+(.+)$/)).filter(a=>!!a).map(a=>({level:a[1].length,title:a[2].trim()})).filter(a=>a.title.length>0);return t.length===0?'<span class="spec-outline__empty">No headings yet</span>':t.map((a,s)=>`
    <button type="button" data-spec-outline="${s}" style="--outline-depth:${a.level-1};">
      <span>H${a.level}</span>
      ${c(a.title)}
    </button>
  `).join("")},ra=[{key:"name",label:"Entity",type:"text"},{key:"status",label:"Status",type:"select",options:["active","planned","done","archived"]},{key:"type",label:"Type",type:"select",options:["goal","actor","impact","feature","deliverable","note"]}],dr={rice:"riceScore",ice:"iceScore","weighted-scoring":"weightedScore",wsjf:"wsjfScore","cost-of-delay":"cd3Score","opportunity-scoring":"opportunityGap","pie-pxl":"pieScore",revenue:"weightedPipelineValue"},pr=200,ur=250,mr=["text","number","currency","percent","select","multi-select","boolean","computed"],za=e=>{const t=at(e),a=Ya(e),s=a?t.find(i=>i.key===a)??null:null;return(s?[s,...ra,...t.filter(i=>i.key!==s.key)]:[...ra,...t]).filter((i,r,n)=>n.findIndex(l=>l.key===i.key)===r)},hr=(e,t=null)=>{const a=Ea(e),s=ee(a),o=za(s),i=Ya(s),r=fr(s,t),n=r.length>pr,l=n?r.slice(0,ur):r;return`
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
        ${gr(a)}
        ${n?`<p class="grid-window-notice" data-grid-window-notice>Showing ${l.length} of ${r.length} rows</p>`:""}
        <div class="grid-scroll">
          <table class="strategy-grid">
            <thead>
              <tr>
                <th class="grid-check">
                  <label class="grid-check__box" title="Select all rows for exports, Linear, or delete">
                    <input type="checkbox" data-export-check-all aria-label="Select all rows for row actions" />
                  </label>
                </th>
                ${o.map(d=>yr(d,t,i,s.workspace.activeFramework)).join("")}
                <th class="grid-row-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${s.entities.length===0?`
                <tr>
                  <td colspan="${o.length+2}">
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
                  ${o.map(p=>p.key==="name"?`<td${A(p,i,s.workspace.activeFramework)}><input data-grid-name="${c(d.id)}" value="${c(d.name)}" /></td>`:p.key==="status"?`<td${A(p,i,s.workspace.activeFramework)}>${ca(d.id,"status",d.status,["active","planned","done","archived"])}</td>`:p.key==="type"?`<td${A(p,i,s.workspace.activeFramework)}><span class="type-mark">${c(d.type)}</span></td>`:p.readonly||p.type==="computed"?`<td${A(p,i,s.workspace.activeFramework,"readonly-cell")}>${c(Y(d,p.key))}</td>`:p.type==="boolean"?`<td${A(p,i,s.workspace.activeFramework)}><label class="grid-boolean-cell"><input type="checkbox" data-field-key="${c(p.key)}" data-field-entity="${c(d.id)}" ${Y(d,p.key)===!0?"checked":""} /></label></td>`:p.options?`<td${A(p,i,s.workspace.activeFramework)}>${ca(d.id,p.key,String(Y(d,p.key)),p.options)}</td>`:`<td${A(p,i,s.workspace.activeFramework)}><input data-field-key="${c(p.key)}" data-field-entity="${c(d.id)}" value="${c(Y(d,p.key))}" /></td>`).join("")}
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
  `},fr=(e,t=null)=>{const a=ee(e);if(!t)return a.entities;const s=za(a).find(i=>i.key===t.key);if(!s)return a.entities;const o=t.direction==="desc"?-1:1;return a.entities.map((i,r)=>({entity:i,index:r})).sort((i,r)=>{const n=ia(i.entity,s),l=ia(r.entity,s),d=Ka(n,l);if(d!==0)return d;const p=wr(n,l);return p!==0?p*o:i.index-r.index}).map(i=>i.entity)},yr=(e,t,a,s)=>{const o=t?.key===e.key,i=o&&t?.direction==="asc"?"desc":"asc",r=o?t?.direction==="desc"?"descending":"ascending":"none",n=o?t?.direction==="desc"?"&darr;":"&uarr;":"";return`
    <th${A(e,a,s)} aria-sort="${r}">
      <button
        type="button"
        class="grid-sort-button ${o?"is-active":""}"
        data-grid-sort-key="${c(e.key)}"
        data-grid-sort-next="${i}"
        aria-label="Sort by ${c(e.label)} ${i==="asc"?"ascending":"descending"}"
      >
        <span>${c(e.label)}</span>
        <span class="grid-sort-indicator" aria-hidden="true">${n}</span>
      </button>
    </th>
  `},Ya=e=>e.workspace.activeFramework?dr[e.workspace.activeFramework]??null:null,A=(e,t,a,s="")=>{const o=!!(a&&t&&e.key===t),i=[s,o?"grid-score-column":""].filter(Boolean).join(" ");return[i?` class="${c(i)}"`:"",o?` data-grid-score-column="${c(a??"")}"`:""].join("")},ia=(e,t)=>t.key==="name"?e.name:t.key==="status"?e.status:t.key==="type"?e.type:Y(e,t.key),wr=(e,t)=>{const a=Ka(e,t);if(a!==0)return a;if(_e(e)&&_e(t))return 0;if(typeof e=="number"&&typeof t=="number")return e-t;if(typeof e=="boolean"&&typeof t=="boolean")return Number(e)-Number(t);const s=typeof e=="string"&&e.trim()!==""?Number(e):NaN,o=typeof t=="string"&&t.trim()!==""?Number(t):NaN;return Number.isFinite(s)&&Number.isFinite(o)?s-o:String(e).localeCompare(String(t),void 0,{numeric:!0,sensitivity:"base"})},Ka=(e,t)=>{const a=_e(e),s=_e(t);return a&&s?0:a?1:s?-1:0},_e=e=>e==null||e==="",gr=e=>`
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
        ${mr.map(t=>`<option value="${c(t)}">${c(t)}</option>`).join("")}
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
`,ca=(e,t,a,s)=>`
  <select data-field-key="${c(t)}" data-field-entity="${c(e)}">
    ${s.map(o=>`<option value="${c(o)}" ${o===a?"selected":""}>${c(o)}</option>`).join("")}
  </select>
`,br=e=>`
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
`,vr=`
          <rect width="64" height="64" fill="#202020"/>
          <path data-brand-shape="triangle" d="M8 9H56L8 57Z" fill="#ffffff"/>`,te=e=>`
        <svg class="${e}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
${vr}
        </svg>`;let Be=null;const g=(e,t,a="info",s=1800)=>{const o=e.querySelector("[data-share-toast]");o&&(o.textContent=t,o.dataset.toastTone=a,o.hidden=!1,!(typeof window>"u"||typeof window.setTimeout!="function")&&(Be&&typeof window.clearTimeout=="function"&&window.clearTimeout(Be),Be=window.setTimeout(()=>{o.hidden=!0},s)))},ct=new WeakMap,lt=new WeakMap,kr="Confirm",Sr=3200,se=(e,t)=>{if(t.dataset.confirmPending==="true")return dt(t),!0;Ga(e,t),ct.set(t,{html:t.innerHTML,ariaLabel:t.getAttribute("aria-label"),title:t.getAttribute("title")}),t.dataset.confirmPending="true";const a=t.dataset.confirmText||kr;if(t.textContent=a,t.setAttribute("aria-label",a),t.setAttribute("title","Click again to confirm"),typeof t.focus=="function"&&t.focus(),typeof window<"u"&&typeof window.setTimeout=="function"){const s=window.setTimeout(()=>dt(t),Sr);lt.set(t,s)}return!1},Ga=(e,t)=>{for(const a of e.querySelectorAll("[data-confirm-pending='true']"))a!==t&&dt(a)},dt=e=>{const t=lt.get(e);t&&typeof window<"u"&&typeof window.clearTimeout=="function"&&window.clearTimeout(t),lt.delete(e);const a=ct.get(e);a&&(e.innerHTML=a.html,la(e,"aria-label",a.ariaLabel),la(e,"title",a.title)),ct.delete(e),delete e.dataset.confirmPending},la=(e,t,a)=>{a===null?e.removeAttribute(t):e.setAttribute(t,a)},$r=()=>typeof window<"u"&&typeof window.requestAnimationFrame=="function"&&typeof window.cancelAnimationFrame=="function"?{request:e=>window.requestAnimationFrame(e),cancel:e=>window.cancelAnimationFrame(e)}:{request:e=>globalThis.setTimeout(()=>e(typeof performance>"u"?Date.now():performance.now()),16),cancel:e=>globalThis.clearTimeout(e)},Za=(e,t=$r())=>{let a=null,s=null;const o=()=>{if(a=null,s===null)return;const r=s;s=null,e(r)};return{schedule:r=>{s=r,a===null&&(a=t.request(o))},flush:()=>{a!==null&&t.cancel(a),o()},cancel:()=>{a!==null&&t.cancel(a),a=null,s=null}}};let T=null;const Ja=3,Er="http://www.w3.org/2000/svg",Xa="syncrel:tutorial-seen",da="syncrel:chat-author",pa="syncrel:spec-viewer",Qa=.35,es=2.5,ua=.15,xr=22,ze=3,Pr=Ia({transportEnabled:!1,online:!0,connected:!1,connecting:!1,activeUserCount:1}),Pt="select",Mr=(e,t)=>{e.innerHTML=Tr(),e.dataset.activeTool=Pt,e.dataset.accessMode=Ca(window.location.href,t.getState()),ii(e,t);let a=[],s=null,o=t.activeUserCount(),i=t.syncStatus(),r=t.presenceUsers();const n=y=>{const v=e.querySelector(`[data-region="${y}"]`);if(!v)throw new Error(`Missing region: ${y}`);return v},l={commandBar:n("commandBar"),bottomToolbar:n("bottomToolbar"),frameworkWelcome:n("frameworkWelcome"),frameworks:n("frameworks"),map:n("map"),relation:n("relation"),grid:n("grid"),roadmap:n("roadmap"),spec:n("spec"),settings:n("settings"),chat:n("chat")},d={},p=y=>{s=y;const v=e.dataset.accessMode!=="view";x(l.commandBar,"commandBar",Or(y,a,o,he(e),i,r),d),x(l.bottomToolbar,"bottomToolbar",zr(y,ie(e)),d),x(l.frameworkWelcome,"frameworkWelcome",Br(y,e.dataset.pendingFrameworkWelcome??null),d),x(l.frameworks,"frameworks",To(y),d),x(l.map,"map",Do(y,vi(e),r),d),x(l.relation,"relation",Jo(y),d),x(l.grid,"grid",hr(y,Lt(e)),d),x(l.roadmap,"roadmap",Qo(y),d),x(l.spec,"spec",ar(y,ms(e),Ct(),v,Si(e,v)),d),x(l.settings,"settings",br(y),d),x(l.chat,"chat",Wr(y),d),Tt(e),Rt(e,q(e)),us(e,ie(e)),ds(e),_t(e),rs(e)},u=()=>{ft().then(y=>{a=y,s&&p(s)})};Yr(e,t,()=>p(t.getState()),u);const m=t.subscribePresence(y=>{o=y,s&&p(s)}),h=t.subscribeSyncStatus(y=>{i=y,s&&p(s)}),f=t.subscribePresenceUsers(y=>{r=y,s&&p(s)});t.subscribe(p),u(),window.setTimeout(()=>{localStorage.getItem(Xa)!=="1"&&Le(e,0)},120),window.addEventListener("beforeunload",()=>{m(),h(),f(),t.destroy()},{once:!0})},_r=e=>{const t=document.activeElement;return t instanceof HTMLElement&&e.contains(t)&&t.matches("textarea, input:not([type=checkbox]):not([type=radio])")},x=(e,t,a,s)=>{s[t]!==a&&(_r(e)||(s[t]=a,e.innerHTML=a))},Tr=()=>`
  <main class="app-shell">
    <section class="main-stage">
      <header class="command-bar" data-region="commandBar"></header>
      ${Lr()}
      ${Ir()}
      ${Cr()}
      <div class="workbench">
        <div class="region region--map" data-region="map"></div>
        <div class="region region--framework-welcome" data-region="frameworkWelcome"></div>
        <div class="tool-panel-stack" data-tool-panel-stack>
          ${ve("relation","Relation")}
          ${ve("grid","Fields")}
          ${ve("roadmap","Roadmap")}
          ${ve("settings","Settings & Data")}
        </div>
        ${Rr()}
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
  ${Ar()}
`,Cr=()=>`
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
`,Lr=()=>`
  <section class="sync-status-popover" data-sync-status-popover hidden>
    <strong data-sync-status-title>Local-first workspace</strong>
    <p data-sync-status-description>This workspace is saved in this browser.</p>
  </section>
`,Ar=()=>`
  <section class="mobile-gate" data-mobile-gate aria-labelledby="mobile-gate-title">
    <div class="mobile-gate__card">
      ${te("mobile-gate__mark")}
      <h1 id="mobile-gate-title">Syncrel is built for desktop browsers</h1>
      <p>Open this room on a laptop or desktop to use the map, fields, specs, and panels without layout collisions.</p>
      <div class="mobile-gate__actions">
        <button type="button" data-copy-current-link>Copy link</button>
        <a href="/">Landing page</a>
      </div>
    </div>
  </section>
`,Ir=()=>`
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
`,ve=(e,t)=>`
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
`,Rr=()=>`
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
`,Or=(e,t=[],a=1,s="edit",o=Pr,i=[])=>{const r=e.workspace.selectedEntityId?e.entities.find(k=>k.id===e.workspace.selectedEntityId)??null:null,n=e.relations.find(k=>k.id===e.workspace.selectedRelationId),l=e.workspace.activeFramework?J(e.workspace.activeFramework):null,d=Ie(e),p=ts(d,e.workspace.activeFramework),u=Hr(d,p),m=p>0,h=p>=0&&p<d.length-1,f=qr(e,t),y=Math.max(1,Math.round(a)),v=`${y} active`,E=o.label,_=`${o.title}: ${o.description}`,$=s==="view",P=$?'disabled aria-disabled="true" data-view-only-disabled="true"':"";return`
    <div class="workspace-title" data-access-mode="${s}">
      ${te("workspace-brand__mark")}
      <strong>Sync Rel</strong>
      <label class="room-switcher">
        <span class="sr-only">Room</span>
        <select data-room-switch aria-label="Switch room" title="Switch room">
          ${f.map(k=>`
            <option value="${c(k.room)}" ${k.room===e.workspace.room?"selected":""}>
              ${c(Vr(k))}
            </option>
          `).join("")}
        </select>
      </label>
      ${$?`
        <span class="access-mode-badge" data-view-only-badge>Viewing</span>
        <span class="access-mode-hint" data-request-edit-hint>Request edit link</span>
      `:""}
      <button type="button" class="workspace-icon-command" data-rename-workspace title="Rename workspace" aria-label="Rename workspace" ${P}>${b("rename")}</button>
      <button type="button" class="workspace-icon-command" data-new-workspace title="New room" aria-label="New room" ${P}>${b("new")}</button>
      <button type="button" class="workspace-icon-command workspace-icon-command--danger" data-delete-workspace data-confirm-text="Confirm delete" title="Delete room" aria-label="Delete room" ${P}>${b("trash")}</button>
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
        ${u.map(k=>`
          <button
            type="button"
            class="framework-topbar__tab ${k.id===e.workspace.activeFramework?"is-active":""}"
            data-framework="${c(k.id)}"
            role="tab"
            aria-selected="${k.id===e.workspace.activeFramework?"true":"false"}"
            title="${c(k.label)}"
          >
            ${c(k.shortLabel)}
          </button>
        `).join("")}
      </div>
      <button
        type="button"
        class="framework-topbar__nav"
        data-framework-nav="next"
        title="Next framework"
        aria-label="Next framework"
        ${h?"":"disabled"}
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
      <span>${c(l?.label??n?.type??r?.type??"base")}</span>
      <strong>${c(n?.label??r?.name??"No selection")}</strong>
      <div class="command-actions">
        <button
          type="button"
          class="sync-status-chip sync-status-chip--${o.kind}"
          data-toggle-sync-status
          data-sync-kind="${o.kind}"
          data-active-users="${y}"
          data-sync-title="${c(o.title)}"
          data-sync-description="${c(o.description)}"
          aria-expanded="false"
          title="${c(_)}"
          aria-label="${c(_)}"
        >
          <span aria-hidden="true"></span>${c(E)}
        </button>
        ${Fr(i)}
        <button type="button" data-toggle-chat aria-expanded="false" title="Room chat - ${c(v)}" aria-label="Room chat - ${c(v)}">
          ${b("chat")}
          ${(e.chat?.length??0)>0?`<span class="command-badge">${Math.min(e.chat?.length??0,99)}</span>`:""}
        </button>
        <button type="button" class="share-command" data-share-workspace title="Share workspace" aria-label="Share workspace">${b("share")}<span>Share</span></button>
        <button type="button" data-start-tutorial title="Start tutorial" aria-label="Start tutorial">${b("tutorial")}</button>
        <button type="button" data-open-command title="Command palette" aria-label="Command palette">${b("command")}</button>
      </div>
    </div>
  `},Fr=e=>{const t=e.filter(a=>!a.local).slice(0,3);return t.length===0?"":`
    <div class="presence-chips" data-presence-chips aria-label="Online collaborators">
      ${t.map(a=>`
        <span class="presence-chip" style="--presence-color:${c(Dr(a.color))}" title="${c(a.name)}">
          <span class="presence-chip__dot" aria-hidden="true"></span>
          ${c(Nr(a.name))}
        </span>
      `).join("")}
    </div>
  `},Nr=e=>{const t=e.trim().split(/\s+/).filter(Boolean);return(t.length>1?`${t[0][0]??""}${t[t.length-1][0]??""}`:(t[0]??"?").slice(0,2)).toUpperCase()},Dr=e=>/^#[0-9a-fA-F]{6}$/.test(e)?e:"var(--blue)",Wr=e=>{const t=e.chat??[];return t.length===0?'<div class="chat-empty">No messages yet.</div>':t.map(a=>`
      <article class="chat-message">
        <div>
          <strong>${c(a.author)}</strong>
          <time datetime="${new Date(a.createdAt).toISOString()}">${c(Ur(a.createdAt))}</time>
        </div>
        <p>${c(a.text)}</p>
      </article>
    `).join("")},Ur=e=>new Date(e).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}),qr=(e,t)=>{const a={room:e.workspace.room,name:e.workspace.name,savedAt:e.workspace.updatedAt},s=new Map([[a.room,a]]);for(const o of[...t].sort((i,r)=>r.savedAt-i.savedAt))s.has(o.room)||s.set(o.room,o);return Array.from(s.values())},Vr=e=>{const t=e.name.trim();return!t||t===e.room?e.room:`${t} · ${e.room}`},ts=(e,t)=>{if(e.length===0)return-1;const a=e.findIndex(s=>s.id===t);return a>=0?a:0},Hr=(e,t)=>{if(e.length<=ze)return e;const a=t>=0?t:0,s=Math.min(Math.max(a-1,0),Math.max(e.length-ze,0));return e.slice(s,s+ze)},jr=(e,t)=>{const a=Ie(e),s=ts(a,e.workspace.activeFramework);return a[s+t]?.id??null},Br=(e,t=null)=>{const a=Ie(e),s=e.workspace.activeFramework??a[0]?.id??null;if(!s||s!==t)return"";const o=J(s),i=o.fields.filter(r=>!r.readonly).slice(0,4).map(r=>r.label);return`
    <section
      class="framework-welcome"
      data-framework-welcome="${c(o.id)}"
      role="dialog"
      aria-modal="false"
      aria-label="${c(o.label)} welcome"
    >
      <button
        type="button"
        class="framework-welcome__close"
        data-close-framework-welcome="${c(o.id)}"
        title="Close ${c(o.label)} welcome"
        aria-label="Close ${c(o.label)} welcome"
      >
        ${b("close")}
      </button>
      <span>Framework</span>
      <h2>${c(o.label)}</h2>
      <p>${c(o.description)}</p>
      ${i.length>0?`
        <div class="framework-welcome__fields" aria-label="${c(o.label)} starter fields">
          ${i.map(r=>`<span>${c(r)}</span>`).join("")}
        </div>
      `:""}
    </section>
  `},as=(e,t,a)=>{const s=t.getState(),i=(s.workspace.enabledFrameworks?.length?s.workspace.enabledFrameworks:s.workspace.activeFramework?[s.workspace.activeFramework]:[]).includes(a),r=s.workspace.frameworkWelcomeSeen?.includes(a)??!1;if(i||r){re(e);return}e.dataset.pendingFrameworkWelcome=a,t.markFrameworkWelcomeSeen(a)},re=e=>{delete e.dataset.pendingFrameworkWelcome},zr=(e,t=Pt)=>{const a=e.workspace.selectedEntityId?e.entities.find(s=>s.id===e.workspace.selectedEntityId)??null:null;return`
    <div class="bottom-toolbar__primary" aria-label="Canvas tools">
      ${ne("select","Select","Pick and edit cards",t)}
      ${ne("hand","Hand","Pan the canvas",t)}
      ${ne("node","Node","Click the canvas to place nodes repeatedly",t,!0)}
      ${ne("connector","Link","Drag from one card to another",t)}
      ${ne("note","Note","Click the canvas to place notes",t)}
      ${ke("grid","Fields","Open field schema and rows","field",String(e.schema.fields.length))}
      ${ke("roadmap","Roadmap","Open now next later roadmap","roadmap",String(Ae(e).length))}
      ${ke("spec","Spec","Open selected card spec document","spec",a?.status?a.status.slice(0,1).toUpperCase():"-")}
      ${ke("settings","More","Open settings and data tools","settings","Data")}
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
  `},ne=(e,t,a,s,o=!1)=>`
  <button
    type="button"
    class="bottom-tool bottom-tool--mode ${s===e?"is-active":""}"
    data-tool-mode="${e}"
    data-tool-icon="${e}"
    ${o?"data-add-entity":""}
    aria-pressed="${s===e?"true":"false"}"
    title="${c(a)}"
    aria-label="${c(a)}"
  >
    ${b(e)}
    <span class="sr-only">${c(t)}</span>
  </button>
`,ke=(e,t,a,s,o)=>`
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
    <span class="tool-badge">${c(o)}</span>
  </button>
`,b=e=>`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${{select:'<path d="M5 3l12 9-5 1.5 3.5 6-2.8 1.5-3.4-6L5 19V3z" />',hand:'<path d="M7 12V6.5a1.5 1.5 0 013 0V12" /><path d="M10 11V5.5a1.5 1.5 0 013 0V12" /><path d="M13 12V7.5a1.5 1.5 0 013 0V14" /><path d="M16 13.5l.7-.7a1.7 1.7 0 012.4 2.4l-3.2 3.2A6 6 0 0111.7 20H11a6 6 0 01-6-6v-2a1.5 1.5 0 013 0v1" />',node:'<rect x="5" y="5" width="14" height="14" rx="2" /><path d="M9 12h6" /><path d="M12 9v6" />',connector:'<circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="12" r="2.5" /><path d="M8.5 12h7" />',note:'<path d="M6 4h9l3 3v13H6V4z" /><path d="M15 4v4h4" /><path d="M9 12h6" /><path d="M9 16h4" />',field:'<rect x="4" y="5" width="16" height="14" rx="1" /><path d="M4 10h16" /><path d="M9 5v14" /><path d="M15 5v14" />',roadmap:'<path d="M5 6h4v12H5z" /><path d="M10 6h4v12h-4z" /><path d="M15 6h4v12h-4z" /><path d="M7 9h1" /><path d="M12 12h1" /><path d="M17 15h1" />',spec:'<path d="M6 4h8l4 4v12H6V4z" /><path d="M14 4v5h4" /><path d="M9 13h6" /><path d="M9 17h5" />',settings:'<path d="M5 7h14" /><path d="M5 12h14" /><path d="M5 17h14" /><circle cx="9" cy="7" r="1.6" fill="currentColor" stroke="none" /><circle cx="15" cy="12" r="1.6" fill="currentColor" stroke="none" /><circle cx="11" cy="17" r="1.6" fill="currentColor" stroke="none" />',chat:'<path d="M5 6h14v10H9l-4 4V6z" /><path d="M9 10h6" /><path d="M9 13h4" />',new:'<path d="M12 5v14" /><path d="M5 12h14" />',rename:'<path d="M5 19l4.5-1 9-9a2.1 2.1 0 00-3-3l-9 9L5 19z" /><path d="M13.5 6.5l4 4" /><path d="M5 21h14" />',share:'<path d="M9 15l6-6" /><path d="M10 8h6v6" /><path d="M5 6v13h13" />',trash:'<path d="M5 7h14" /><path d="M10 11v6" /><path d="M14 11v6" /><path d="M8 7l1-3h6l1 3" /><path d="M7 7l1 13h8l1-13" />',send:'<path d="M4 12l16-7-7 16-2-7-7-2z" /><path d="M11 14l4-4" />',undo:'<path d="M9 8H4v5" /><path d="M4 8l5 5" /><path d="M20 17a7 7 0 00-11-5" />',redo:'<path d="M15 8h5v5" /><path d="M20 8l-5 5" /><path d="M4 17a7 7 0 0111-5" />',command:'<circle cx="11" cy="11" r="5.5" /><path d="M16 16l3.5 3.5" />',tutorial:'<path d="M9.5 8a3 3 0 115 2.3c-1.3.8-2 1.5-2 3.2" /><path d="M12.5 18h.01" />',zoomIn:'<circle cx="10.5" cy="10.5" r="5.5" /><path d="M10.5 8v5" /><path d="M8 10.5h5" /><path d="M15 15l4 4" />',zoomOut:'<circle cx="10.5" cy="10.5" r="5.5" /><path d="M8 10.5h5" /><path d="M15 15l4 4" />',frameworks:'<path d="M5 6h14" /><path d="M5 12h14" /><path d="M5 18h14" /><path d="M12 4v16" />',chevronLeft:'<path d="M15 6l-6 6 6 6" />',chevronRight:'<path d="M9 6l6 6-6 6" />',close:'<path d="M6 6l12 12" /><path d="M18 6L6 18" />'}[e]}</svg>`,Yr=(e,t,a,s)=>{let o=null;const i=()=>{if(Ge(e)||N(e)||Ke(e))return!0;if(D(e))return o=null,!0;if(Ce(e))return!0;if(Xe())return!1;if(Je(e))return!0;const r=t.getState();return r.workspace.selectedEntityId||r.workspace.selectedRelationId?(t.select(null),!0):(ha(e,"select"),!0)};e.addEventListener("pointerdown",r=>{const n=r.target;if(!(n instanceof Element))return;const l=n.closest("[data-spec-view-toggle]");l&&(r.preventDefault(),fa(e,t,a,l))}),e.addEventListener("click",r=>{const n=r.target;if(!(n instanceof Element))return;if(n.closest("[data-command-palette]")===n){N(e);return}if(n.closest("[data-share-modal]")===n){Ke(e);return}if(n.closest("[data-workspace-import-modal]")===n){D(e),o=null;return}if(n.closest("[data-shortcuts-modal]")===n){Ge(e);return}if(n.closest("[data-close-share-modal]")){Ke(e);return}if(n.closest("[data-close-workspace-import]")){D(e),o=null;return}const l=n.closest("[data-workspace-import-action]");if(l){const w=l.dataset.workspaceImportAction==="new"?"new":"append";if(w==="new"&&o&&!se(e,l))return;ti(e,t,w,o,s),o=null;return}const d=n.closest("[data-copy-share-link]");if(d){di(e,t,d.dataset.copyShareLink==="view"?"view":"edit");return}if(n.closest("[data-close-shortcuts]")){Ge(e);return}if(n.closest("[data-copy-current-link]")){pi(e);return}const p=n.closest("[data-command-action]");if(p){zi(e,t,p.dataset.commandAction??"");return}const u=n.closest("[data-tool-mode]");if(u){ha(e,ps(u.dataset.toolMode));return}const m=n.closest("[data-close-panel]");if(m){We(e,m.dataset.closePanel??"",!1);return}if(n.closest("[data-close-framework-welcome]")){re(e);const w=e.querySelector('[data-region="frameworkWelcome"]');w&&(w.innerHTML="");return}if(n.closest("[data-close-chat]")){Ce(e);return}if(n.closest("[data-toggle-sync-status]")){mi(e);return}if(n.closest("[data-toggle-chat]")){ui(e);return}if(n.closest("[data-close-inspector]")){t.select(null);return}const f=n.closest("[data-open-spec]");if(f){const w=f.dataset.openSpec||t.getState().workspace.selectedEntityId;w&&w!==t.getState().workspace.selectedEntityId&&t.select(w),Ze(e,"spec"),pt(e,w??void 0);return}const y=n.closest("[data-tool-toggle]");if(y){yi(e,y.dataset.toolToggle??""),y.dataset.toolToggle==="spec"&&pt(e);return}const v=n.closest("[data-roadmap-select]");if(v){t.select(v.dataset.roadmapSelect??null);return}const E=n.closest("[data-spec-insert]");if(E){Fi(e,t,E.dataset.specInsert??"");return}if(n.closest("[data-toggle-spec-outline]")){Ai(e);return}const _=n.closest("[data-spec-view-toggle]");if(_){fa(e,t,a,_);return}const $=n.closest("[data-add-spec-poll]");if($){z();const w=$.dataset.addSpecPoll||t.getState().workspace.selectedEntityId;w&&t.addSpecPoll(w),g(e,w?"Poll added":"Select a card first",w?"success":"warning");return}const P=n.closest("[data-remove-spec-poll]");if(P){z(),t.removeSpecPoll(P.dataset.specPollEntity??"",P.dataset.removeSpecPoll??""),g(e,"Poll removed","success");return}const k=n.closest("[data-add-spec-poll-option]");if(k){z(),t.addSpecPollOption(k.dataset.specPollEntity??"",k.dataset.addSpecPollOption??""),g(e,"Poll option added","success");return}const C=n.closest("[data-remove-spec-poll-option]");if(C){z(),t.removeSpecPollOption(C.dataset.specPollEntity??"",C.dataset.removeSpecPollOption??"",C.dataset.specPollOption??""),g(e,"Poll option removed","success");return}const L=n.closest("[data-spec-poll-vote]");if(L){z();const w=L.dataset.specPollEntity??"",O=L.dataset.specPollVote??"",zt=Ct();if(gs(t.getState(),w,O,zt)){g(e,"You already voted in this poll","warning");return}t.voteSpecPoll(w,O,L.dataset.specPollOption??"",zt),g(e,"Vote recorded","success");return}if(n.closest("[data-new-workspace]")){ss();return}if(n.closest("[data-rename-workspace]")){Gr(e,t,s);return}const V=n.closest("[data-delete-workspace]");if(V){if(!se(e,V))return;Zr(e,t,s);return}if(n.closest("[data-zoom-in]")){ya(e,ua);return}if(n.closest("[data-zoom-out]")){ya(e,-ua);return}if(n.closest("[data-zoom-reset]")){ut(e,1);return}if(n.closest("[data-start-tutorial]")){Le(e,0);return}if(n.closest("[data-open-settings]")){Ze(e,"settings");return}const H=n.closest("[data-tutorial-action]");if(H){Hi(e,H.dataset.tutorialAction??"");return}if(n.closest("[data-open-command]")){va(e,t);return}if(n.closest("[data-share-workspace]")){ci(e,t);return}if(n.closest("[data-undo]")){t.undo();return}if(n.closest("[data-redo]")){t.redo();return}const j=n.closest("[data-delete-relation]");if(j){if(!se(e,j))return;t.removeRelation(j.dataset.deleteRelation??""),g(e,"Relation deleted","success"),Je(e);return}const B=n.closest("[data-delete-checked-entities]");if(B){const w=Ki(e);if(w.length===0){g(e,"Select rows to delete","warning");return}if(!se(e,B))return;for(const O of w)t.removeEntity(O);g(e,`${Se(w.length,"card")} deleted`,"success");return}const Wt=n.closest("button[data-grid-sort-key]");if(Wt){bi(e,Wt.dataset.gridSortKey??""),a();return}const Ut=n.closest("[data-relation-id]");if(Ut){t.selectRelation(Ut.dataset.relationId??null),Ze(e,"relation");return}const Ue=n.closest("[data-delete-entity]");if(Ue){if(!se(e,Ue))return;t.removeEntity(Ue.dataset.deleteEntity??""),g(e,"Card deleted","success");return}const qe=n.closest("[data-quick-create]");if(qe){Ci(e,t,qe.dataset.quickSource??"",qe.dataset.quickCreate??"right");return}if(n.closest("[data-add-entity]")){t.addEntity({position:ys(t.getState())}),At(e,t),g(e,"Card added","success");return}const qt=n.closest("[data-framework-nav]");if(qt){const w=qt.dataset.frameworkNav==="prev"?-1:1,O=jr(t.getState(),w);O&&(re(e),t.applyFramework(O));return}const Vt=n.closest("[data-add-framework]");if(Vt){const w=Vt.dataset.addFramework;as(e,t,w),t.enableFramework(w),g(e,`${J(w)?.label??"Framework"} added`,"success");return}const Ht=n.closest("[data-remove-framework]");if(Ht){const w=Ht.dataset.removeFramework;re(e),t.removeFramework(w),g(e,`${J(w)?.label??"Framework"} removed`,"success");return}const jt=n.closest("[data-framework]");if(jt){re(e),t.applyFramework(jt.dataset.framework);return}if(n.closest("[data-export-workspace]")){Jr(e,t);return}if(n.closest("[data-export-grid-csv]")){Xr(e,t);return}const Bt=n.closest("[data-row-id]");if(Bt&&!n.closest("input, select, textarea, button, label")){const w=Bt.dataset.rowId??null;w&&w!==t.getState().workspace.selectedEntityId&&t.select(w);return}const ae=n.closest("[data-map-surface]"),Ve=ie(e);if(ae&&r instanceof MouseEvent&&(Ve==="node"||Ve==="note")&&!n.closest("[data-card-id], [data-relation-id], input, textarea, select, button, form")){if(ae.dataset.justPanned==="1"||M(e))return;const w=mt(ae,r);Ti(e,t,{x:w.x-pe,y:w.y-ue},Ve);return}if(ae&&r instanceof MouseEvent&&!n.closest("[data-card-id], [data-relation-id], input, textarea, select, button, form")){const w=gi(e.dataset.openToolPanel,ae.dataset.justPanned==="1");w.closePanels&&Je(e),w.clearSelection&&t.select(null)}}),e.addEventListener("change",r=>{const n=r.target;if(!(n instanceof HTMLElement))return;if(n instanceof HTMLInputElement&&n.dataset.importWorkspaceFile!==void 0){ei(e,n,d=>{o=d});return}if(n instanceof HTMLInputElement&&n.dataset.importGridCsvFile!==void 0){Qr(e,t,n);return}if(n instanceof HTMLSelectElement&&n.dataset.roomSwitch!==void 0){Mt(n.value);return}const l=n.closest("[data-map-layout-mode]");if(l){ki(e,l.value),a();return}if(n instanceof HTMLSelectElement&&n.dataset.relationType!==void 0){t.patchRelation(n.dataset.relationType,{type:n.value});return}if(n instanceof HTMLTextAreaElement&&n.dataset.specDoc!==void 0){T&&(window.clearTimeout(T),T=null),t.patchEntity(n.dataset.specDoc,{doc:n.value});return}if(n instanceof HTMLInputElement&&n.dataset.gridName!==void 0){t.patchEntity(n.dataset.gridName,{name:n.value});return}if(n instanceof HTMLInputElement&&n.dataset.exportCheckAll!==void 0){for(const d of e.querySelectorAll("[data-export-check]"))d.checked=n.checked;return}if(n instanceof HTMLInputElement&&n.dataset.specTitle!==void 0){t.patchEntity(n.dataset.specTitle,{name:n.value});return}if(n instanceof HTMLInputElement&&n.dataset.inlineTitle!==void 0){t.patchEntity(n.dataset.inlineTitle,{name:n.value});return}if(n instanceof HTMLInputElement&&n.dataset.inspectorName!==void 0){t.patchEntity(n.dataset.inspectorName,{name:n.value});return}if(n instanceof HTMLSelectElement&&n.dataset.inspectorType!==void 0){t.patchEntity(n.dataset.inspectorType,{type:n.value});return}if(n instanceof HTMLSelectElement&&n.dataset.inspectorStatus!==void 0){t.patchEntity(n.dataset.inspectorStatus,{status:n.value});return}if((n instanceof HTMLInputElement||n instanceof HTMLSelectElement)&&n.dataset.inspectorFieldKey!==void 0){const d=n.dataset.inspectorFieldEntity??"",p=n.dataset.inspectorFieldKey??"",u=n instanceof HTMLInputElement&&n.type==="checkbox"?n.checked:ka(n.value);t.patchEntity(d,{fields:{[p]:u}});return}if((n instanceof HTMLInputElement||n instanceof HTMLSelectElement)&&n.dataset.fieldKey!==void 0){const d=n.dataset.fieldEntity??"",p=n.dataset.fieldKey??"",u=n instanceof HTMLInputElement&&n.type==="checkbox"?n.checked:ka(n.value);if(p==="status"){const m=t.getState();t.setState({...m,entities:m.entities.map(h=>h.id===d?{...h,status:String(u)}:h)});return}t.patchEntity(d,{fields:{[p]:u}})}}),e.addEventListener("input",r=>{const n=r.target;if(n instanceof HTMLInputElement&&n.dataset.commandSearch!==void 0){ws(e,t,n.value);return}if(n instanceof HTMLInputElement&&n.dataset.inlineTitle!==void 0){t.patchEntity(n.dataset.inlineTitle,{name:n.value});return}if(n instanceof HTMLInputElement&&n.dataset.relationLabel!==void 0){t.patchRelation(n.dataset.relationLabel,{label:n.value});return}if(n instanceof HTMLInputElement&&n.dataset.inspectorName!==void 0){t.patchEntity(n.dataset.inspectorName,{name:n.value});return}if(n instanceof HTMLInputElement&&n.dataset.specPollQuestion!==void 0){t.patchSpecPollQuestion(n.dataset.specPollEntity??"",n.dataset.specPollQuestion,n.value);return}if(n instanceof HTMLInputElement&&n.dataset.specPollOptionLabel!==void 0){t.patchSpecPollOption(n.dataset.specPollEntity??"",n.dataset.specPollOptionLabel,n.dataset.specPollOption??"",n.value),Yi(e,n.dataset.specPollOption??"",n.value);return}if(n instanceof HTMLTextAreaElement&&n.dataset.specDoc!==void 0){const l=n.dataset.specDoc,d=n.value;It(e,n),T&&window.clearTimeout(T),T=window.setTimeout(()=>t.patchEntity(l,{doc:d}),220);return}}),e.addEventListener("wheel",r=>{const n=r.target;if(!(n instanceof Element)||!n.closest("[data-map-surface]")||n.closest("input, textarea, select, button"))return;r.preventDefault();const p=q(e)*Math.exp(-r.deltaY*.0018);ut(e,p,{clientX:r.clientX,clientY:r.clientY})},{passive:!1}),e.addEventListener("submit",r=>{const n=r.target;if(n instanceof HTMLFormElement){if(n.matches("[data-schema-form]")){r.preventDefault();const l=new FormData(n),d=String(l.get("label")??"").trim();if(!d)return;const p=_i(String(l.get("type")??"text")),u=String(l.get("options")??"").split(",").map(h=>h.trim()).filter(Boolean),m=String(l.get("defaultValue")??"").trim();t.addSchemaField({label:d,type:p,options:u,defaultValue:m||void 0,required:l.has("required"),readonly:l.has("readonly")||p==="computed"}),n.reset();return}if(n.matches("[data-chat-form]")){r.preventDefault();const d=n.querySelector("[data-chat-input]")?.value??"";if(!d.trim())return;t.addChatMessage({author:fi(),text:d}),n.reset(),cs(e),window.setTimeout(()=>ls(e),0);return}if(n.matches("[data-relation-form]")){r.preventDefault();return}if(n.matches("[data-connect-form]")){r.preventDefault();const l=Mo(t.getState());if(!l)return;const d=new FormData(n),p=String(d.get("targetId")??""),u=String(d.get("type")??"drives");if(!p||p===l.id)return;t.linkEntities({fromId:l.id,toId:p,type:u,label:u==="blocked-by"?"blocked by":u}),g(e,"Cards linked","success")}}}),e.addEventListener("dblclick",r=>{const n=r.target;if(!(n instanceof Element))return;const l=n.closest("[data-map-surface]");if(ie(e)!=="select"||!l||n.closest("[data-card-id], [data-relation-id], input, textarea, select, button, form")||M(e))return;const d=mt(l,r);t.addEntity({position:{x:d.x-pe,y:d.y-ue}}),g(e,"Card added","success")}),e.addEventListener("keydown",r=>{const n=e.querySelector("[data-command-palette]");if(!n||n.hidden)return;if(r.key==="Escape"){r.preventDefault(),r.stopPropagation(),N(e);return}if(r.key!=="ArrowDown"&&r.key!=="ArrowUp"&&r.key!=="Enter")return;const l=Array.from(e.querySelectorAll("[data-command-action]"));if(l.length===0)return;const d=l.findIndex(p=>p===document.activeElement);if(r.key==="Enter"&&document.activeElement?.matches("[data-command-search]")){r.preventDefault(),l[Math.max(0,d)]?.click();return}if(r.key==="ArrowDown"||r.key==="ArrowUp"){r.preventDefault();const p=r.key==="ArrowDown"?1:-1,u=d<0?0:(d+p+l.length)%l.length;l[u]?.focus()}}),e.addEventListener("pointerdown",r=>{const n=r.target;if(!(n instanceof Element)||n.closest("[data-delete-entity], input, textarea, select, button"))return;const l=n.closest("[data-card-id]"),d=e.querySelector("[data-map-surface]"),p=ie(e);if(!l){const m=n.closest("[data-map-surface]");m&&!n.closest("[data-relation-id], form")&&Sa(e,m,r);return}const u=l.dataset.cardId;if(u){if(Te(e)){t.select(u);return}if(n.closest("[data-connect-handle]")||p==="connector")r.preventDefault(),r.stopPropagation(),Zi(e,t,d,u);else if(p==="hand"){const m=n.closest("[data-map-surface]");m&&Sa(e,m,r)}else Gi(e,t,l,u,r)}}),e.addEventListener("dragstart",r=>{const n=r.target;if(!(n instanceof Element))return;const l=n.closest("[data-roadmap-card]");if(!l)return;if(M(e)){r.preventDefault();return}const d=l.dataset.roadmapCard??"";d&&(e.dataset.roadmapDragEntity=d,l.dataset.roadmapDragging="true",r.dataTransfer?.setData("text/plain",d),r.dataTransfer&&(r.dataTransfer.effectAllowed="move"))}),e.addEventListener("dragover",r=>{const n=r.target;if(!(n instanceof Element))return;const l=n.closest("[data-roadmap-column]");!l||Te(e)||(r.preventDefault(),r.dataTransfer&&(r.dataTransfer.dropEffect="move"),Ei(e,l))}),e.addEventListener("drop",r=>{const n=r.target;if(!(n instanceof Element))return;const l=n.closest("[data-roadmap-column]");if(!l||M(e))return;r.preventDefault();const d=r.dataTransfer?.getData("text/plain")||e.dataset.roadmapDragEntity||"",p=l.dataset.roadmapColumn??"";d&&p&&(t.setEntityHorizon(d,p),t.select(d),g(e,`Moved to ${Js(Xs(p))}`,"success")),ma(e)}),e.addEventListener("dragend",()=>{ma(e)}),window.addEventListener("keydown",r=>{const n=r.key.toLowerCase(),l=r.metaKey||r.ctrlKey;if(r.key==="Escape"){i()&&r.preventDefault();return}if((r.key==="?"||r.key==="/"&&r.shiftKey)&&!l&&!Xe()){r.preventDefault(),li(e);return}if(l&&n==="k"){r.preventDefault(),va(e,t);return}l&&n==="z"&&!Xe()&&(r.preventDefault(),r.shiftKey?t.redo():t.undo())})},ss=()=>{window.location.href=os(W())},Kr=e=>{window.location.href=Aa(e,W())},Gr=(e,t,a)=>{const s=t.getState(),o=window.prompt("Rename workspace",s.workspace.name);if(o===null)return;const i=o.trim();i&&(t.renameWorkspace(i),a(),g(e,"Workspace renamed","success"))},Mt=e=>{ri(e)&&(window.location.href=os(e))},Zr=async(e,t,a)=>{const s=t.getState().workspace.room;t.destroy(),await rn(s),g(e,"Workspace deleted","success");const o=(await ft()).filter(i=>i.room!==s);a(),o[0]?Mt(o[0].room):ss()},Jr=(e,t)=>{const a=t.getState(),s=Date.now();ns(Da(a,s),uo(a,s),"application/json"),g(e,"Workspace file downloaded","success")},Xr=(e,t)=>{const a=t.getState(),s=Date.now();ns(Da(a,s).replace(/\.syncrel\.json$/,"-grid.csv"),Qs(a,Lt(e)),"text/csv"),g(e,"Current grid CSV downloaded","success")},Qr=async(e,t,a)=>{if(M(e)){a.value="";return}const s=a.files?.[0];if(s)try{t.importCsv(await s.text()),g(e,"Grid CSV imported","success")}catch{g(e,"CSV import failed: choose a grid CSV file","danger")}finally{a.value=""}},ei=async(e,t,a)=>{const s=t.files?.[0];if(s)try{const o=mo(await s.text());a(o),ai(e,o)}catch{D(e),g(e,"Import failed: choose a Syncrel workspace file","danger")}finally{t.value=""}},ti=async(e,t,a,s,o)=>{if(!s){D(e),g(e,"Choose a workspace file first","warning");return}if(a==="append"){t.setState(ho(t.getState(),s.state)),D(e),o(),g(e,"Workspace appended","success");return}const i=t.getState().workspace.room,r=await ft(),n=fo(s.state,[i,...r.map(l=>l.room)]);await Pa(n,yo(s.state,n)),D(e),g(e,"Imported as new workspace","success"),window.setTimeout(()=>Mt(n),220)},ai=(e,t)=>{const a=e.querySelector("[data-workspace-import-modal]"),s=e.querySelector("[data-workspace-import-summary]");s&&(s.textContent=si(t)),a&&(a.hidden=!1)},D=e=>{Ga(e);const t=e.querySelector("[data-workspace-import-modal]"),a=!!(t&&!t.hidden);return t&&(t.hidden=!0),a},si=e=>{const{state:t}=e;return`${t.workspace.name} (${e.sourceRoom}) - ${Se(t.entities.length,"card")}, ${Se(t.relations.length,"link")}, ${Se(t.schema.fields.length,"field")}`},Se=(e,t)=>`${e} ${t}${e===1?"":"s"}`,ns=(e,t,a)=>{const s=new Blob([t],{type:a}),o=URL.createObjectURL(s),i=document.createElement("a");i.href=o,i.download=e,i.style.display="none",document.body.append(i),i.click(),i.remove(),window.setTimeout(()=>URL.revokeObjectURL(o),0)},os=(e,t=window.location.href)=>{const a=new URL(t);return a.searchParams.set("room",e),a.searchParams.delete("access"),a.searchParams.delete("share"),a.searchParams.delete("template"),a.toString()},he=e=>e.dataset.accessMode==="view"?"view":"edit",Te=e=>he(e)==="view",ni=["[data-rename-workspace]","[data-new-workspace]","[data-delete-workspace]","[data-workspace-import-action]","[data-import-workspace-file]","[data-import-grid-csv-file]","[data-add-entity]","[data-delete-entity]","[data-delete-checked-entities]","[data-delete-relation]","[data-quick-create]","[data-quick-source]","[data-add-framework]","[data-remove-framework]","[data-add-field]","[data-add-spec-poll]","[data-remove-spec-poll]","[data-add-spec-poll-option]","[data-remove-spec-poll-option]","[data-spec-insert]","[data-undo]","[data-redo]",'[data-command-action="create:feature"]','[data-command-action^="workspace-template:"]','[data-command-action^="framework:"]','[data-tool-mode="node"]','[data-tool-mode="connector"]','[data-tool-mode="note"]',".chat-form button"].join(", "),oi=["[data-inline-title]","[data-inspector-name]","[data-inspector-type]","[data-inspector-status]","[data-inspector-field-key]","[data-grid-name]","[data-field-key]","[data-schema-label]","[data-schema-type]","[data-schema-options]","[data-schema-default]","[data-schema-required]","[data-schema-readonly]","[data-relation-type]","[data-relation-label]","[data-spec-doc]",".chat-form input"].join(", "),rs=e=>{const t=Te(e);e.querySelectorAll(ni).forEach(a=>{(a instanceof HTMLButtonElement||a instanceof HTMLInputElement)&&(a.disabled=t),Ye(a,t)}),e.querySelectorAll(oi).forEach(a=>{a instanceof HTMLInputElement?a.type==="checkbox"||a.type==="radio"||a.type==="file"?a.disabled=t:a.readOnly=t:a instanceof HTMLTextAreaElement?a.readOnly=t:a instanceof HTMLSelectElement&&(a.disabled=t),Ye(a,t)}),e.querySelectorAll("[data-connect-handle]").forEach(a=>{Ye(a,t)})},Ye=(e,t)=>{t?(e.dataset.viewOnlyDisabled="true",e.setAttribute("aria-disabled","true")):(delete e.dataset.viewOnlyDisabled,e.removeAttribute("aria-disabled"))},M=e=>Te(e)?(g(e,"Viewing mode: request an edit link to change this room","warning"),!0):!1,ri=e=>/^[a-zA-Z0-9_-]{1,64}$/.test(e),ii=(e,t)=>{const a=vn(window.location.href);if(!a)return;const s=Ct();gs(t.getState(),a.entityId,a.pollId,s)?g(e,"You already voted in this poll","warning"):(t.voteSpecPoll(a.entityId,a.pollId,a.optionId,s),g(e,"Vote recorded","success")),window.history.replaceState(null,"",kn(window.location.href))},ci=(e,t)=>{is(e,t);const a=e.querySelector("[data-share-modal]");if(!a)return;a.hidden=!1;const s=he(e)==="view"?"[data-share-view-link]":"[data-share-edit-link]";window.setTimeout(()=>e.querySelector(s)?.select(),0)},Ke=e=>{const t=e.querySelector("[data-share-modal]"),a=!!(t&&!t.hidden);return t&&(t.hidden=!0),a},li=e=>{const t=e.querySelector("[data-shortcuts-modal]");t&&(t.hidden=!1,window.setTimeout(()=>e.querySelector("[data-close-shortcuts]")?.focus(),0))},Ge=e=>{const t=e.querySelector("[data-shortcuts-modal]"),a=!!(t&&!t.hidden);return t&&(t.hidden=!0),a},is=(e,t)=>{const a=t.getState().workspace,s=a.share,o=he(e),i=Ee(a.room,"edit",window.location.href,s),r=Ee(a.room,"view",window.location.href,s),n=e.querySelector("[data-share-edit-row]"),l=e.querySelector("[data-share-edit-link]"),d=e.querySelector("[data-share-view-link]");n&&(n.hidden=o==="view"),l&&(o==="view"?l.value="":l.value=i),d&&(d.value=r)},di=(e,t,a)=>{if(a==="edit"&&he(e)==="view"){g(e,"View-only users cannot copy edit links","warning");return}is(e,t);const s=a==="view"?"[data-share-view-link]":"[data-share-edit-link]",o=e.querySelector(s),i=t.getState().workspace,r=o?.value||Ee(i.room,a,window.location.href,i.share);o?.select();const n=navigator.clipboard?.writeText(r);n?n.then(()=>g(e,`${a==="view"?"View-only":"Edit"} link copied`,"success"),()=>g(e,"Copy failed","danger")):g(e,`${a==="view"?"View-only":"Edit"} link ready`)},pi=e=>{const t=navigator.clipboard?.writeText(window.location.href);t?t.then(()=>g(e,"Workspace link copied","success"),()=>g(e,"Copy failed","danger")):g(e,"Workspace link ready")},ui=e=>{hi(e),e.dataset.chatOpen==="true"?Ce(e):cs(e)},cs=e=>{e.dataset.chatOpen="true",_t(e),window.setTimeout(()=>ls(e),0)},Ce=e=>{const t=e.dataset.chatOpen==="true";return delete e.dataset.chatOpen,_t(e),t},_t=e=>{const t=e.dataset.chatOpen==="true",a=e.querySelector("[data-chat-panel]");a&&(a.hidden=!t),e.querySelectorAll("[data-toggle-chat]").forEach(s=>{s.classList.toggle("is-active",t),s.setAttribute("aria-expanded",t?"true":"false")})},mi=e=>{Ce(e),e.dataset.syncStatusOpen=e.dataset.syncStatusOpen==="true"?"false":"true",Tt(e)},hi=e=>{const t=e.dataset.syncStatusOpen==="true";return delete e.dataset.syncStatusOpen,Tt(e),t},Tt=e=>{const t=e.dataset.syncStatusOpen==="true",a=e.querySelector("[data-toggle-sync-status]"),s=e.querySelector("[data-sync-status-popover]");if(a&&(a.classList.toggle("is-active",t),a.setAttribute("aria-expanded",t?"true":"false")),!s)return;s.hidden=!t;const o=a?.dataset.syncTitle??"Local-first workspace",i=a?.dataset.syncDescription??"This workspace is saved in this browser.",r=s.querySelector("[data-sync-status-title]"),n=s.querySelector("[data-sync-status-description]");r&&(r.textContent=o),n&&(n.textContent=i)},ls=e=>{e.querySelector("[data-chat-input]")?.focus()},fi=()=>{const e=localStorage.getItem(da);if(e)return e;const t=`Guest ${Math.random().toString(36).slice(2,6).toUpperCase()}`;return localStorage.setItem(da,t),t},Ct=()=>{const e=localStorage.getItem(pa);if(e)return e;const a=`viewer-${typeof crypto<"u"&&"randomUUID"in crypto?crypto.randomUUID():$e(22)}`;return localStorage.setItem(pa,a),a},yi=(e,t)=>{We(e,t)},Ze=(e,t)=>{We(e,t,!0)},wi=e=>e==="spec"||e==="grid"||e==="roadmap",gi=(e,t)=>t?{closePanels:!1,clearSelection:!1}:{closePanels:!wi(e),clearSelection:!0},Lt=e=>{const t=e.dataset.gridSortActiveKey,a=e.dataset.gridSortActiveDirection;return!t||a!=="asc"&&a!=="desc"?null:{key:t,direction:a}},bi=(e,t)=>{if(!t)return;const a=Lt(e);e.dataset.gridSortActiveKey=t,e.dataset.gridSortActiveDirection=a?.key===t&&a.direction==="asc"?"desc":"asc"},vi=e=>e.dataset.mapLayoutMode==="score"?"score":"manual",ki=(e,t)=>{const a=t==="score"?"score":"manual";return e.dataset.mapLayoutMode=a,a},Si=(e,t)=>t&&e.dataset.specViewMode==="read"?"read":t?"write":"read",$i=(e,t)=>{const a=t==="read"?"read":"write";return e.dataset.specViewMode=a,a},We=(e,t,a)=>{const s=e.querySelector(`[data-tool-panel="${Q(t)}"]`),o=a??!!s?.hidden;e.dataset.openToolPanel=s&&o?t:"",ds(e)},Ei=(e,t)=>{e.querySelectorAll("[data-roadmap-drag-over]").forEach(a=>{delete a.dataset.roadmapDragOver}),t.dataset.roadmapDragOver="true"},ma=e=>{delete e.dataset.roadmapDragEntity,e.querySelectorAll("[data-roadmap-drag-over], [data-roadmap-dragging]").forEach(t=>{delete t.dataset.roadmapDragOver,delete t.dataset.roadmapDragging})},Je=e=>{const t=!!e.dataset.openToolPanel;return We(e,"",!1),t},ds=e=>{const t=e.dataset.openToolPanel??"";e.querySelectorAll("[data-tool-panel]").forEach(a=>{a.hidden=a.dataset.toolPanel!==t}),e.querySelectorAll("[data-tool-toggle]").forEach(a=>{const s=!!t&&a.dataset.toolToggle===t;a.classList.toggle("is-active",s),a.setAttribute("aria-expanded",s?"true":"false")})},xi=["select","hand","node","connector","note"],ps=e=>xi.includes(e)?e:Pt,ie=e=>ps(e.dataset.activeTool),ha=(e,t)=>{e.dataset.activeTool=t,Pi(e,t),us(e,t)},Pi=(e,t)=>{e.querySelectorAll("[data-tool-mode]").forEach(a=>{const s=a.dataset.toolMode===t;a.classList.toggle("is-active",s),a.setAttribute("aria-pressed",s?"true":"false")})},us=(e,t)=>{const a=e.querySelector("[data-map-surface]");a&&(a.dataset.activeTool=t)},Mi=["text","number","currency","percent","select","multi-select","boolean","computed"],_i=e=>Mi.includes(e)?e:"text",Ti=(e,t,a,s)=>{M(e)||(s==="note"?t.addEntity({type:"note",name:"New note",status:"active",doc:`# New note

`,position:a}):t.addEntity({type:"feature",name:"New feature",position:a}),At(e,t),g(e,s==="note"?"Note added":"Card added","success"))},Ci=(e,t,a,s)=>{if(M(e))return;const o=t.getState().entities.find(n=>n.id===a);if(!o)return;const i=s==="bottom"?{x:0,y:142}:{x:238,y:0};t.addEntity({type:"feature",name:"Linked feature",position:{x:o.position.x+i.x,y:o.position.y+i.y}});const r=t.getState().workspace.selectedEntityId;r&&t.linkEntities({fromId:a,toId:r,type:"drives",label:"drives"}),At(e,t),g(e,"Linked card added","success")},At=(e,t)=>{const a=t.getState().workspace.selectedEntityId;a&&Li(e,a)},Li=(e,t)=>{window.setTimeout(()=>{const a=`[data-inline-title="${Q(t)}"], [data-inspector-name="${Q(t)}"]`,s=e.querySelector(a);s?.focus(),s?.select()},0)},pt=(e,t)=>{window.setTimeout(()=>{const a=t?`[data-spec-doc="${Q(t)}"]`:'[data-tool-panel="spec"] [data-spec-doc]';e.querySelector(a)?.focus()},0)},ms=e=>e.dataset.specOutlineExpanded==="true",Ai=e=>{const t=!ms(e);t?e.dataset.specOutlineExpanded="true":delete e.dataset.specOutlineExpanded,Ii(e,t)},Ii=(e,t)=>{const a=e.querySelector('[data-tool-panel="spec"] .spec-workspace'),s=e.querySelector('[data-tool-panel="spec"] [data-spec-outline-panel]'),o=e.querySelector('[data-tool-panel="spec"] [data-toggle-spec-outline]');!a||!s||!o||(t?(a.dataset.specOutlineExpanded="true",delete a.dataset.specOutlineCollapsed):(delete a.dataset.specOutlineExpanded,a.dataset.specOutlineCollapsed="true"),s.setAttribute("aria-hidden",t?"false":"true"),o.setAttribute("aria-expanded",t?"true":"false"),o.setAttribute("title",t?"Hide document outline":"Show document outline"),o.classList.toggle("is-active",t))},fa=(e,t,a,s)=>{const o=$i(e,s.dataset.specViewToggle);Ri(e,t),o==="read"&&z(),a(),o==="write"&&pt(e)},Ri=(e,t)=>{const a=e.querySelector('[data-tool-panel="spec"] [data-spec-doc]');if(!a)return;const s=a.dataset.specDoc;s&&(T&&(window.clearTimeout(T),T=null),It(e,a),t.patchEntity(s,{doc:a.value}))},It=(e,t)=>{const a=t.dataset.specDoc;if(!a)return;const s=e.querySelector(`[data-spec-word-count="${Q(a)}"]`);if(!s)return;const o=Oi(t.value);s.textContent=`${o} ${o===1?"word":"words"}`,s.dataset.specWordCountValue=String(o)},Oi=e=>e.trim()?e.trim().split(/\s+/).length:0,Fi=(e,t,a)=>{const s=e.querySelector('[data-tool-panel="spec"] [data-spec-doc]');if(!s)return;const o=s.dataset.specDoc;if(!o)return;const i=Ni(a),r=s.selectionStart??s.value.length,n=s.selectionEnd??s.value.length,l=r>0&&!s.value.slice(0,r).endsWith(`
`)?`

`:"",d=n<s.value.length&&!s.value.slice(n).startsWith(`
`)?`

`:"",p=`${s.value.slice(0,r)}${l}${i}${d}${s.value.slice(n)}`;s.value=p;const u=r+l.length+i.length;s.setSelectionRange(u,u),s.focus(),It(e,s),t.patchEntity(o,{doc:p})},Ni=e=>e==="h1"?`# Section
`:e==="h2"?`## Section
`:e==="decision"?`## Decision
- Decision:
- Why now:
- Tradeoffs:
`:e==="question"?`## Open Question
- Question:
- Owner:
- Needed by:
`:e==="bullet"?"- ":"",Q=e=>typeof CSS<"u"&&typeof CSS.escape=="function"?CSS.escape(e):e.replace(/["\\]/g,"\\$&"),q=e=>{const t=Number(e.dataset.mapZoom??1);return Number.isFinite(t)?Ot(t):1},ya=(e,t)=>{ut(e,q(e)+t)},ut=(e,t,a)=>{const s=e.querySelector("[data-map-surface]"),o=q(e),i=Ot(t);if(!s){e.dataset.mapZoom=String(i),hs(e,i);return}const r=s.getBoundingClientRect(),n=a?.clientX??r.left+r.width/2,l=a?.clientY??r.top+r.height/2,d=n-r.left,p=l-r.top,u=Dt(s),m=Ft(e),h=m.x+(d-u.width/2)/o,f=m.y+(p-u.height/2)/o;e.dataset.mapZoom=String(i),Nt(e,{x:h-(d-u.width/2)/i,y:f-(p-u.height/2)/i}),Rt(e,i)},Rt=(e,t)=>{const a=e.querySelector("[data-map-surface]"),s=e.querySelector("[data-map-world-frame]"),o=e.querySelector("[data-map-world]"),i=Ot(t),r=Ft(e);if(e.dataset.mapZoom=String(i),Nt(e,r),a){const n=Dt(a),l=n.width/2-r.x*i,d=n.height/2-r.y*i,p=Math.max(4,xr*i);a.dataset.zoom=String(i),a.dataset.cameraX=K(r.x),a.dataset.cameraY=K(r.y),a.style.setProperty("--map-zoom",String(i)),a.style.setProperty("--map-grid-size",`${p}px`),a.style.setProperty("--map-grid-x",`${ga(l,p)}px`),a.style.setProperty("--map-grid-y",`${ga(d,p)}px`),o&&Di(o,l,d,i)}s&&(s.style.width="",s.style.height=""),hs(e,i)},Di=(e,t,a,s)=>{const o=wa(t),i=wa(a);if(Wi()){e.style.left=`${o/s}px`,e.style.top=`${i/s}px`,e.style.transform="none",e.style.setProperty("zoom",String(s));return}e.style.left="0px",e.style.top="0px",e.style.removeProperty("zoom"),e.style.transform=`translate(${o}px, ${i}px) scale(${s})`},Wi=()=>typeof CSS<"u"&&typeof CSS.supports=="function"&&CSS.supports("zoom","1"),wa=e=>{const t=window.devicePixelRatio||1;return Math.round(e*t)/t},hs=(e,t)=>{const a=e.querySelector("[data-zoom-value]");a&&(a.textContent=`${Math.round(t*100)}%`),e.querySelectorAll("[data-zoom-out]").forEach(s=>{s.disabled=t<=Qa+.001}),e.querySelectorAll("[data-zoom-in]").forEach(s=>{s.disabled=t>=es-.001})},Ot=e=>Math.min(es,Math.max(Qa,Math.round(e*100)/100)),mt=(e,t)=>{const a=e.getBoundingClientRect(),s=Ui(e),o=Vi(e),i=Dt(e);return{x:o.x+(t.clientX-a.left-i.width/2)/s,y:o.y+(t.clientY-a.top-i.height/2)/s}},Ui=e=>{const t=Number(e.dataset.zoom??1);return Number.isFinite(t)&&t>0?t:1},fs=()=>({x:Ha/2,y:ja/2}),Ft=e=>{const t=fs(),a=Number(e.dataset.mapCameraX),s=Number(e.dataset.mapCameraY);return{x:Number.isFinite(a)?a:t.x,y:Number.isFinite(s)?s:t.y}},Nt=(e,t)=>{e.dataset.mapCameraX=K(t.x),e.dataset.mapCameraY=K(t.y);const a=e.querySelector("[data-map-surface]");a&&(a.dataset.cameraX=K(t.x),a.dataset.cameraY=K(t.y))},qi=(e,t)=>{Nt(e,t),Rt(e,q(e))},Vi=e=>{const t=fs(),a=Number(e.dataset.cameraX),s=Number(e.dataset.cameraY);return{x:Number.isFinite(a)?a:t.x,y:Number.isFinite(s)?s:t.y}},Dt=e=>{const t=e.getBoundingClientRect();return{width:t.width||e.clientWidth||1,height:t.height||e.clientHeight||1}},ga=(e,t)=>(e%t+t)%t,K=e=>String(Math.round(e*1e3)/1e3),G=(e,t,a)=>Math.min(Math.max(e,t),Math.max(t,a)),ba=(e,t,a,s=12,o=14)=>{const i=Math.max(s,a.width-t.width-s),n=e.width>=t.width+s*2?e.left+o:e.left+e.width/2-t.width/2,l=G(n,s,i),d=Math.max(s,a.height-t.height-s),p=e.bottom+o,u=e.top-t.height-o,m=p<=d,h=u>=s;let f;return m&&e.height<a.height*.55?f=p:h?f=u:m?f=p:e.height>t.height+o*2?f=e.top+o:f=e.top+e.height/2-t.height/2,{left:l,top:G(f,s,d)}},oe=[{target:"[data-new-workspace]",title:"Start with a workspace",body:"Create a new room when you want a fresh product strategy board. The room link is the workspace."},{target:"[data-tool-toggle='frameworks']",title:"Choose framework tabs",body:"Open Frameworks to activate the tabs you want and add more methods from the predefined library."},{target:"[data-add-entity]",title:"Create canvas nodes",body:"Use the toolbar node button to add a new idea, then arrange it directly on the canvas."},{target:"[data-map-surface]",title:"Ideate on the canvas",body:"Double-click empty canvas space to create a feature. Drag cards to arrange ideas and drag the plus handle to connect them."},{target:"[data-tool-toggle='grid']",title:"Open structured fields",body:"Fields, specs, and settings expand from this toolbar while the canvas stays visible."},{target:"[data-tool-toggle='spec']",title:"Add spec polls",body:"Open Spec to write the doc and add inline polls that readers can vote on after reading."},{target:"[data-tool-toggle='settings']",title:"Reveal data tools only when needed",body:"Imports and exports live in Settings & data so the normal workflow stays focused."}],Le=(e,t)=>{const a=e.querySelector("[data-tutorial-layer]"),s=e.querySelector("[data-tutorial-card]"),o=e.querySelector("[data-tutorial-spotlight]");if(!a||!s||!o)return;const i=Math.max(0,Math.min(t,oe.length-1)),r=oe[i];a.hidden=!1,a.dataset.tutorialStep=String(i),s.innerHTML=`
    <div class="tutorial-card__meta">Step ${i+1} of ${oe.length}</div>
    <h2>${c(r.title)}</h2>
    <p>${c(r.body)}</p>
    <div class="tutorial-card__actions">
      <button type="button" data-tutorial-action="close">Skip</button>
      <button type="button" data-tutorial-action="back" ${i===0?"disabled":""}>Back</button>
      <button type="button" data-tutorial-action="${i===oe.length-1?"done":"next"}">
        ${i===oe.length-1?"Finish":"Next"}
      </button>
    </div>
  `,s.style.left="0",s.style.top="0";const n=e.querySelector(r.target);n?.scrollIntoView({block:"nearest",inline:"nearest"});const l=n?.getBoundingClientRect(),d={width:window.innerWidth||document.documentElement.clientWidth||1,height:window.innerHeight||document.documentElement.clientHeight||1};if(l){o.hidden=!1;const p=G(l.left-6,4,d.width-4),u=G(l.top-6,4,d.height-4),m=G(l.right+6,4,d.width-4),h=G(l.bottom+6,4,d.height-4);o.style.left=`${p}px`,o.style.top=`${u}px`,o.style.width=`${Math.max(0,m-p)}px`,o.style.height=`${Math.max(0,h-u)}px`;const f=ba(l,{width:s.offsetWidth||Math.min(368,d.width-24),height:s.offsetHeight||168},d);s.style.left=`${f.left}px`,s.style.top=`${f.top}px`}else{o.hidden=!0;const p=ba({left:64,top:64,bottom:64,width:0,height:0},{width:s.offsetWidth||Math.min(368,d.width-24),height:s.offsetHeight||168},d);s.style.left=`${p.left}px`,s.style.top=`${p.top}px`}},Hi=(e,t)=>{const a=e.querySelector("[data-tutorial-layer]"),s=Number(a?.dataset.tutorialStep??0);t==="next"?Le(e,s+1):t==="back"?Le(e,s-1):ji(e)},ji=e=>{const t=e.querySelector("[data-tutorial-layer]");t&&(t.hidden=!0),localStorage.setItem(Xa,"1")},ys=e=>{const t=Ae(e).length,a=t%3,s=Math.floor(t/3)%4;return{x:830+a*54,y:80+s*118}},va=(e,t)=>{const a=e.querySelector("[data-command-palette]"),s=e.querySelector("[data-command-search]");!a||!s||(a.hidden=!1,s.value="",ws(e,t,""),window.setTimeout(()=>s.focus(),0))},N=e=>{const t=e.querySelector("[data-command-palette]"),a=!!(t&&!t.hidden);return t&&(t.hidden=!0),a},ws=(e,t,a)=>{const s=e.querySelector("[data-command-list]");if(!s)return;const o=a.trim().toLowerCase(),i=Bi(t.getState()).filter(r=>!o||r.label.toLowerCase().includes(o)||r.meta.toLowerCase().includes(o));s.innerHTML=i.length?i.slice(0,12).map(r=>`
      <button type="button" data-command-action="${c(r.action)}">
        <strong>${c(r.label)}</strong>
        <span>${c(r.meta)}</span>
      </button>
    `).join(""):'<div class="command-empty">No matches</div>',rs(e)},Bi=e=>[{action:"create:feature",label:"Create feature",meta:"Canvas entity"},...Re.map(t=>({action:`workspace-template:${t.id}`,label:`New ${t.label}`,meta:"Workspace template"})),...xa.map(t=>({action:`framework:${t.id}`,label:`Run ${t.shortLabel}`,meta:"Framework"})),...Ae(e).map(t=>({action:`entity:${t.id}`,label:t.name,meta:`${t.type} · ${t.status}`}))],zi=(e,t,a)=>{if(a==="create:feature"){if(M(e)){N(e);return}t.addEntity({position:ys(t.getState())}),g(e,"Card added","success")}else if(a.startsWith("entity:"))t.select(a.slice(7));else if(a.startsWith("workspace-template:")){if(M(e)){N(e);return}Kr(a.slice(19))}else if(a.startsWith("framework:")){if(M(e)){N(e);return}const s=a.slice(10);as(e,t,s),t.enableFramework(s),g(e,`${J(s)?.label??"Framework"} added`,"success")}N(e)},Xe=()=>{const e=document.activeElement;return e instanceof HTMLElement&&e.matches("input, textarea, select, [contenteditable='true']")},z=()=>{const e=document.activeElement;e instanceof HTMLElement&&e.matches("input:not([type=checkbox]):not([type=radio]), textarea, [contenteditable='true']")&&e.blur()},gs=(e,t,a,s)=>!!e.entities.find(i=>i.id===t)?.polls?.find(i=>i.id===a)?.votes.some(i=>i.viewerId===s),Yi=(e,t,a)=>{if(!t)return;const s=e.querySelector(`[data-spec-poll-option-display="${Q(t)}"]`);s&&(s.textContent=a||"Untitled option")},Ki=e=>Array.from(e.querySelectorAll("[data-export-check]:checked")).map(t=>t.value),ka=e=>{const t=e.trim();return t!==""&&Number.isFinite(Number(t))?Number(t):e},Sa=(e,t,a)=>{const s=a.clientX,o=a.clientY,i=Ft(e),r=q(e);let n=!1;const l=Za(u=>qi(e,u)),d=u=>{const m=u.clientX-s,h=u.clientY-o;!n&&Math.hypot(m,h)<Ja||(n=!0,t.dataset.justPanned="1",t.classList.add("is-panning"),l.schedule({x:i.x-m/r,y:i.y-h/r}),u.preventDefault())},p=()=>{window.removeEventListener("pointermove",d),window.removeEventListener("pointerup",p),window.removeEventListener("pointercancel",p),l.flush(),t.classList.remove("is-panning"),n&&window.setTimeout(()=>{t.dataset.justPanned==="1"&&delete t.dataset.justPanned},0)};window.addEventListener("pointermove",d),window.addEventListener("pointerup",p),window.addEventListener("pointercancel",p)},Gi=(e,t,a,s,o)=>{o.preventDefault();const i=o.clientX,r=o.clientY,n=t.getState().entities.find(f=>f.id===s);if(!n)return;const l={...n.position},d=q(e);let p=!1;const u=Za(f=>{a.style.left=`${f.x}px`,a.style.top=`${f.y}px`});try{a.setPointerCapture(o.pointerId)}catch{}const m=f=>{const y=(f.clientX-i)/d,v=(f.clientY-r)/d;!p&&Math.hypot(y,v)<Ja||(p=!0,a.classList.add("is-dragging"),u.schedule({x:l.x+y,y:l.y+v}))},h=f=>{window.removeEventListener("pointermove",m),window.removeEventListener("pointerup",h),window.removeEventListener("pointercancel",h),u.flush(),a.classList.remove("is-dragging");try{a.releasePointerCapture(f.pointerId)}catch{}p?t.moveEntity(s,{x:l.x+(f.clientX-i)/d,y:l.y+(f.clientY-r)/d}):s!==t.getState().workspace.selectedEntityId&&t.select(s)};window.addEventListener("pointermove",m),window.addEventListener("pointerup",h),window.addEventListener("pointercancel",h)},Zi=(e,t,a,s,o)=>{const i=e.querySelector(".map-links"),r=t.getState().entities.find(h=>h.id===s);if(!i||!a||!r)return;const n=r.position.x+pe,l=r.position.y+ue,d=document.createElementNS(Er,"line");d.setAttribute("class","map-temp-link"),d.setAttribute("x1",String(n)),d.setAttribute("y1",String(l)),d.setAttribute("x2",String(n)),d.setAttribute("y2",String(l)),i.appendChild(d);let p=null;const u=h=>{const f=mt(a,h);d.setAttribute("x2",String(f.x)),d.setAttribute("y2",String(f.y));const y=document.elementFromPoint(h.clientX,h.clientY),v=y instanceof HTMLElement?y.closest("[data-card-id]"):null,E=v&&v.dataset.cardId!==s?v:null;E!==p&&(p?.classList.remove("is-link-target"),p=E,p?.classList.add("is-link-target"))},m=()=>{window.removeEventListener("pointermove",u),window.removeEventListener("pointerup",m),window.removeEventListener("pointercancel",m),d.remove();const h=p?.dataset.cardId??null;if(p?.classList.remove("is-link-target"),h&&h!==s){const f=e.querySelector("[data-link-type]")?.value??"drives";t.linkEntities({fromId:s,toId:h,type:f,label:f==="blocked-by"?"blocked by":f}),g(e,"Cards linked","success")}};window.addEventListener("pointermove",u),window.addEventListener("pointerup",m),window.addEventListener("pointercancel",m)},bs=te("boot-screen__mark"),Ji=(e=window.location.href)=>{const t=new URL(e).searchParams.get("room");return t||"workspace"},Xi=(e=W())=>`?room=${encodeURIComponent(e)}`,Qi=e=>e instanceof Error?[e.name,e.message,e.stack].filter(Boolean).join(`

`):String(e??"Unknown startup error"),ec=(e="workspace")=>`
  <main class="boot-screen" aria-live="polite">
    <section class="boot-screen__card" aria-label="Opening Syncrel workspace">
      ${bs}
      <div>
        <h1>Syncrel</h1>
        <p>Opening ${c(e)}</p>
      </div>
      <span class="boot-screen__progress" aria-hidden="true"></span>
    </section>
  </main>
`,tc=(e,t=W())=>`
  <main class="boot-screen boot-screen--error" aria-live="assertive">
    <section class="boot-screen__card" aria-labelledby="boot-error-title">
      ${bs}
      <div>
        <h1 id="boot-error-title">Couldn't open this workspace</h1>
        <p>Try again, or start a fresh local workspace.</p>
      </div>
      <details>
        <summary>Technical detail</summary>
        <pre>${c(Qi(e))}</pre>
      </details>
      <div class="boot-screen__actions">
        <button type="button" data-boot-retry>Retry</button>
        <a href="${Xi(t)}">Start a fresh workspace</a>
      </div>
    </section>
  </main>
`,ac=(e,t)=>{e.querySelector("[data-boot-retry]")?.addEventListener("click",t)},sc="syncrel-start",nc="syncrel-snapshot",oc=["RICE","Story Map","Revenue","Kano","OKRs","JTBD","North Star","MoSCoW","OST","WSJF","ICE","Now Next Later"],rc=[{title:"Syncrel vs Miro and FigJam",body:"Whiteboards are blank canvas. Syncrel keeps the canvas, then ties each card to fields, specs, polls, and exportable data."},{title:"Syncrel vs Eraser",body:"Eraser is great for diagrams and docs. Syncrel starts earlier: prioritizing product bets before handoff."},{title:"Syncrel vs Fibery and Notion",body:"Fibery and Notion can model anything. Syncrel skips setup and starts with product frameworks."},{title:"Syncrel vs spreadsheets and forms",body:"Tables capture fields. Syncrel keeps messy thinking connected to structured rows."}],ic=te("landing-brand__mark"),cc="0.1.0",Qe=(e=sc,t="edit")=>{const a=encodeURIComponent(e);return t==="view"?`?room=${a}&access=view`:`?room=${a}`},lc=(e=nc)=>`?room=${encodeURIComponent(e)}&access=view&p2p=0`,dc=(e=W())=>`
  <main class="landing-shell">
    <header class="landing-header">
      <a class="landing-brand" href="/" aria-label="Syncrel home">
${ic}
        <strong>Syncrel</strong>
      </a>
      <nav class="landing-nav" aria-label="Landing navigation">
        <a href="#workflow">Workflow</a>
        <a href="#system">Product</a>
        <a href="#frameworks">Frameworks</a>
        <a href="#compare">Compare</a>
        <a href="#start">Start</a>
      </nav>
      <a class="landing-header__cta" href="${Qe(e)}" data-landing-app-link>Try it now</a>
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
          <a class="landing-button landing-button--primary" href="${Qe(e)}" data-landing-app-link>Try it now &mdash; no signup</a>
          <a class="landing-button landing-button--secondary" href="${lc()}">Open clean snapshot</a>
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
        ${oc.map(t=>`<span>${t}</span>`).join("")}
      </div>
    </section>

    <section class="landing-section" id="compare">
      <div class="landing-section__head">
        <span>Compare</span>
        <h2>Focused where incumbents sprawl.</h2>
        <p>Syncrel is not another generic whiteboard; it is technical product thinking with structure attached.</p>
      </div>
      <div class="landing-comparison">
        ${rc.map(t=>`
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
        <a class="landing-button landing-button--primary" href="${Qe(e)}" data-landing-app-link>Try it now &mdash; no signup</a>
        <a class="landing-button landing-button--secondary" href="#compare">Compare first</a>
      </div>
      <div class="landing-template-list" aria-label="Workspace templates">
        ${Re.map(t=>`
          <a href="${Aa(t.id)}" data-landing-template="${t.id}" title="${t.description}">
            <strong>${t.label}</strong>
          </a>
        `).join("")}
      </div>
    </section>

    <footer class="landing-footer" id="changelog">
      <span>Syncrel <small>v${cc}</small></span>
      <p>
        built by <a href="https://tanziro.com/" target="_blank" rel="noreferrer">tanziro.com</a>
        &middot; <a href="#changelog">changelog</a>
        &middot; <a href="https://buymeacoffee.com/tanzir" target="_blank" rel="noreferrer">buy me a coffee</a>
      </p>
    </footer>
  </main>
`,pc=(e=vs())=>Ta(e)!==null,uc=(e=vs())=>{const t=Ta(e);if(!t)return fc();const a=wn(e),s=t.options.find(o=>o.id===a)??null;return`
    <main class="vote-shell" data-vote-landing data-vote-state="${s?"thanks":"open"}">
      <header class="vote-header">
        <a class="landing-brand" href="/" aria-label="Syncrel home">
${te("landing-brand__mark")}
          <strong>Syncrel</strong>
        </a>
      </header>
      <section class="vote-card" aria-labelledby="vote-title">
        <span class="vote-card__eyebrow">Spec poll</span>
        <h1 id="vote-title">${c(t.question)}</h1>
        <p class="vote-card__source">${c(t.title)}</p>
        <blockquote>${c(t.excerpt)}</blockquote>
        ${s?hc(t,s.id,s.label):mc(t,e)}
      </section>
    </main>
  `},mc=(e,t)=>`
  <div class="vote-options" aria-label="Poll options">
    ${e.options.map(a=>`
      <a data-vote-option="${c(a.id)}" href="${c(gn(e,a.id,t))}">
        ${c(a.label)}
      </a>
    `).join("")}
  </div>
  <a class="vote-back-link" data-vote-back href="${c(e.backHref)}">Open workspace instead</a>
`,hc=(e,t,a)=>`
  <div class="vote-thanks" data-vote-thanks>
    <strong>Thanks for voting.</strong>
    <p>Your choice: <span data-vote-choice="${c(t)}">${c(a)}</span></p>
    <a class="vote-back-link" data-vote-back href="${c(bn(e,t))}">Back to workspace</a>
  </div>
`,fc=()=>`
  <main class="vote-shell" data-vote-landing data-vote-state="invalid">
    <header class="vote-header">
      <a class="landing-brand" href="/" aria-label="Syncrel home">
${te("landing-brand__mark")}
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
`,vs=()=>typeof window>"u"?"https://syncrel.local/":window.location.href,F=document.querySelector("#app");if(!F)throw new Error("Missing #app root.");const yc=()=>!new URL(window.location.href).searchParams.has("room");if(pc())document.body.dataset.route="vote",F.innerHTML=uc();else if(yc())document.body.dataset.route="landing",F.innerHTML=dc();else{const e=()=>{document.body.dataset.route="app",F.innerHTML=ec(Ji()),Et.create(void 0,{readOnly:Sn()}).then(t=>{t.setReadOnly(Ca(window.location.href,t.getState())==="view"),Mr(F,t)}).catch(t=>{F.innerHTML=tc(t),ac(F,e)})};e()}
//# sourceMappingURL=app-ByIkfvJt.js.map
