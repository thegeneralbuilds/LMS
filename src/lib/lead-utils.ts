import type { Attribute, Lead } from "../types/domain";

export const initials=(s:string)=>s.split(/\s+/).slice(0,2).map(x=>x[0]||"").join("").toUpperCase();
export const resolvePitch=(text:string,lead:Lead,attrs:Attribute[])=>text.replace(/\$([\w-]+(?:\s+[\w-]+)*)/g,(_,key:string)=>{const normalized=key.replace(/\s+/g,"").toLowerCase();const a=attrs.find(x=>x.name.replace(/\s+/g,"").toLowerCase()===normalized);return a?(lead.values[a.id]||""): "";}).replace(/\s+/g," ").trim();
