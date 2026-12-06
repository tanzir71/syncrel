import{d as n}from"./db-CLEkuRh5.js";import"./_commonjsHelpers-Cpj98o6Y.js";const c=async a=>{try{const t=await n().seen.get(a);return t?{cards:t.cards,links:t.links,at:t.at}:null}catch{return null}},e=async(a,t)=>{try{await n().seen.put({key:a,cards:t.cards,links:t.links,at:t.at})}catch{}};export{c as loadSeen,e as saveSeen};
//# sourceMappingURL=seen-BVEKFyo5.js.map
