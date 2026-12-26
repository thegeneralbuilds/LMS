import { useEffect, useMemo, useRef, useState } from "react";
import { Activity, Archive, ArrowDownUp, ArrowLeftRight, BarChart3, Bell, Check, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, ClipboardList, Columns3, Download, Filter, FolderKanban, Inbox, LayoutDashboard, Menu, MessageCircle, MoreHorizontal, Plus, Search, Settings2, SlidersHorizontal, Sparkles, Trash2, Upload, Users, X, Zap } from "lucide-react";
import type { AppData, Attribute, Channel, Lead, Status, TeamUser, Workspace } from "./types/domain";
import { starter } from "./data/starter-data";
import { loadInitialData } from "./data/local-storage";
import { uid } from "./lib/id";
import { initials, resolvePitch } from "./lib/lead-utils";
import { Metric } from "./components/shared/Metric";
import { useLmsPersistence } from "./hooks/useLmsPersistence";
import { selectVisibleLeads } from "./features/leads/selectors";
import { AppSidebar } from "./components/layout/AppSidebar";
import { MobileQuickActions } from "./components/layout/MobileQuickActions";

const BASE_THEME_COLORS: Record<string,string> = {
  "e9eaec": "#e9eaec",
  "090a0b": "#090a0b",
  "111315": "#111315",
  "171a1d": "#171a1d",
  "25292d": "#25292d",
  "858b92": "#858b92",
  "d7f36a": "#d7f36a",
  "b9d94e": "#b9d94e",
  "e77979": "#e77979",
  "20291a": "#20291a",
  "10120c": "#10120c",
  "0d0f10": "#0d0f10",
  "14170b": "#14170b",
  "777f86": "#777f86",
  "9ba1a7": "#9ba1a7",
  "1c2117": "#1c2117",
  "e7f6b5": "#e7f6b5",
  "343a2b": "#343a2b",
  "969da4": "#969da4",
  "5f666c": "#5f666c",
  "0c0e0fdd": "#0c0e0fdd",
  "e5e8e9": "#e5e8e9",
  "858c91": "#858c91",
  "293121": "#293121",
  "d9f28c": "#d9f28c",
  "3c4b2c": "#3c4b2c",
  "92999f": "#92999f",
  "1b1f20": "#1b1f20",
  "303538": "#303538",
  "e9f6c0": "#e9f6c0",
  "a5b77b": "#a5b77b",
  "858d92": "#858d92",
  "161a0d": "#161a0d",
  "e3ff82": "#e3ff82",
  "171a1c": "#171a1c",
  "30363a": "#30363a",
  "d5d9db": "#d5d9db",
  "697a42": "#697a42",
  "e8f5c2": "#e8f5c2",
  "2a1718": "#2a1718",
  "583031": "#583031",
  "f0a4a4": "#f0a4a4",
  "101314": "#101314",
  "2c3235": "#2c3235",
  "9ba2a6": "#9ba2a6",
  "242c1b": "#242c1b",
  "65783b": "#65783b",
  "e4f5b6": "#e4f5b6",
  "d8e9a6": "#d8e9a6",
  "1c2022": "#1c2022",
  "c5d4a1": "#c5d4a1",
  "bbd77b": "#bbd77b",
  "e5ff9a": "#e5ff9a",
  "2c3820": "#2c3820",
  "d9ef9d": "#d9ef9d",
  "2a3033": "#2a3033",
  "111416": "#111416",
  "879097": "#879097",
  "c5cbd0": "#c5cbd0",
  "151819": "#151819",
  "778087": "#778087",
  "292f31": "#292f31",
  "15191a": "#15191a",
  "101213": "#101213",
  "52623b": "#52623b",
  "6f787e": "#6f787e",
  "293220": "#293220",
  "d9eea0": "#d9eea0",
  "eef0ee": "#eef0ee",
  "7e878d": "#7e878d",
  "aebd8c": "#aebd8c",
  "252a2b": "#252a2b",
  "34412a": "#34412a",
  "1a2115": "#1a2115",
  "c8e68b": "#c8e68b",
  "29371d": "#29371d",
  "778f48": "#778f48",
  "303638": "#303638",
  "1b2117": "#1b2117",
  "c7e77b": "#c7e77b",
  "e8ece8": "#e8ece8",
  "000a": "#000a",
  "0007": "#0007",
  "9ba2a5": "#9ba2a5",
  "171b1d": "#171b1d",
  "e7eae9": "#e7eae9",
  "dce2dd": "#dce2dd",
  "959da0": "#959da0",
  "d5ed9b": "#d5ed9b",
  "222a1a": "#222a1a",
  "2d3435": "#2d3435",
  "141819": "#141819",
  "7d8788": "#7d8788",
  "353b3d": "#353b3d",
  "aaa": "#aaa",
  "607b35": "#607b35",
  "e6f7b8": "#e6f7b8",
  "ce7c7c": "#ce7c7c",
  "899196": "#899196",
  "3b432e": "#3b432e",
  "1a2015": "#1a2015",
  "b5c79a": "#b5c79a",
  "2a3032": "#2a3032",
  "121617": "#121617",
  "242d1b": "#242d1b",
  "d4ec93": "#d4ec93",
  "818a8e": "#818a8e",
  "aab0b0": "#aab0b0",
  "dce5ce": "#dce5ce",
  "252b2b": "#252b2b",
  "8c9697": "#8c9697",
  "131718": "#131718",
  "c3c9c6": "#c3c9c6",
  "171d17": "#171d17",
  "39442c": "#39442c",
  "c6df8b": "#c6df8b",
  "858e91": "#858e91",
  "d5ec96": "#d5ec96",
  "8b9495": "#8b9495",
  "e4efca": "#e4efca",
  "171b0d": "#171b0d",
  "0008": "#0008",
  "0009": "#0009",
  "15190d": "#15190d",
  "20271a": "#20271a",
  "343d2b": "#343d2b",
  "111514": "#111514",
  "000b": "#000b",
  "e3e9dc": "#e3e9dc",
  "222b1a": "#222b1a",
  "2b3330": "#2b3330",
  "111615": "#111615",
  "808b88": "#808b88",
  "303936": "#303936",
  "171d1b": "#171d1b",
  "aab5ae": "#aab5ae",
  "242d28": "#242d28",
  "9ca99d": "#9ca99d",
  "728d46": "#728d46",
  "26321d": "#26321d",
  "e2f4b6": "#e2f4b6",
  "3a4a28": "#3a4a28",
  "e1f3b1": "#e1f3b1",
  "222a1d": "#222a1d",
  "cbe69b": "#cbe69b",
  "384238": "#384238",
  "20271d": "#20271d",
  "d7e9b3": "#d7e9b3"
};
const THEME_COLOR_USAGE: Record<string,number> = {
  "e9eaec": 3,
  "090a0b": 2,
  "111315": 1,
  "171a1d": 1,
  "25292d": 1,
  "858b92": 1,
  "d7f36a": 6,
  "b9d94e": 1,
  "e77979": 1,
  "20291a": 2,
  "10120c": 1,
  "0d0f10": 1,
  "14170b": 1,
  "777f86": 2,
  "9ba1a7": 1,
  "1c2117": 1,
  "e7f6b5": 1,
  "343a2b": 1,
  "969da4": 1,
  "5f666c": 1,
  "0c0e0fdd": 1,
  "e5e8e9": 1,
  "858c91": 1,
  "293121": 1,
  "d9f28c": 1,
  "3c4b2c": 1,
  "92999f": 1,
  "1b1f20": 1,
  "303538": 1,
  "e9f6c0": 1,
  "a5b77b": 1,
  "858d92": 2,
  "161a0d": 1,
  "e3ff82": 1,
  "171a1c": 2,
  "30363a": 1,
  "d5d9db": 1,
  "697a42": 1,
  "e8f5c2": 1,
  "2a1718": 1,
  "583031": 1,
  "f0a4a4": 1,
  "101314": 6,
  "2c3235": 1,
  "9ba2a6": 1,
  "242c1b": 1,
  "65783b": 1,
  "e4f5b6": 1,
  "d8e9a6": 1,
  "1c2022": 1,
  "c5d4a1": 1,
  "bbd77b": 1,
  "e5ff9a": 1,
  "2c3820": 1,
  "d9ef9d": 1,
  "2a3033": 2,
  "111416": 2,
  "879097": 1,
  "c5cbd0": 1,
  "151819": 1,
  "778087": 1,
  "292f31": 1,
  "15191a": 1,
  "101213": 1,
  "52623b": 1,
  "6f787e": 1,
  "293220": 1,
  "d9eea0": 1,
  "eef0ee": 1,
  "7e878d": 1,
  "aebd8c": 1,
  "252a2b": 1,
  "34412a": 1,
  "1a2115": 1,
  "c8e68b": 1,
  "29371d": 1,
  "778f48": 1,
  "303638": 5,
  "1b2117": 1,
  "c7e77b": 1,
  "e8ece8": 1,
  "000a": 1,
  "0007": 1,
  "9ba2a5": 1,
  "171b1d": 3,
  "e7eae9": 2,
  "dce2dd": 1,
  "959da0": 1,
  "d5ed9b": 1,
  "222a1a": 1,
  "2d3435": 1,
  "141819": 2,
  "7d8788": 1,
  "353b3d": 1,
  "aaa": 1,
  "607b35": 1,
  "e6f7b8": 1,
  "ce7c7c": 1,
  "899196": 3,
  "3b432e": 1,
  "1a2015": 1,
  "b5c79a": 1,
  "2a3032": 1,
  "121617": 1,
  "242d1b": 2,
  "d4ec93": 1,
  "818a8e": 1,
  "aab0b0": 1,
  "dce5ce": 1,
  "252b2b": 1,
  "8c9697": 1,
  "131718": 1,
  "c3c9c6": 1,
  "171d17": 1,
  "39442c": 1,
  "c6df8b": 1,
  "858e91": 1,
  "d5ec96": 1,
  "8b9495": 1,
  "e4efca": 1,
  "171b0d": 1,
  "0008": 2,
  "0009": 2,
  "15190d": 1,
  "20271a": 1,
  "343d2b": 1,
  "111514": 1,
  "000b": 1,
  "e3e9dc": 1,
  "222b1a": 1,
  "2b3330": 1,
  "111615": 1,
  "808b88": 1,
  "303936": 1,
  "171d1b": 1,
  "aab5ae": 1,
  "242d28": 1,
  "9ca99d": 1,
  "728d46": 1,
  "26321d": 1,
  "e2f4b6": 1,
  "3a4a28": 1,
  "e1f3b1": 1,
  "222a1d": 1,
  "cbe69b": 1,
  "384238": 1,
  "20271d": 1,
  "d7e9b3": 1
};
type ThemeMode = "original" | "winter" | "custom";
function winterizeColor(hex:string){
 const raw=hex.replace("#","");
 let r=0,g=0,b=0,alpha="";
 if(raw.length===3||raw.length===4){r=parseInt(raw[0]+raw[0],16);g=parseInt(raw[1]+raw[1],16);b=parseInt(raw[2]+raw[2],16);if(raw.length===4)alpha=raw[3]+raw[3];}
 else {r=parseInt(raw.slice(0,2),16);g=parseInt(raw.slice(2,4),16);b=parseInt(raw.slice(4,6),16);if(raw.length===8)alpha=raw.slice(6,8);}
 r/=255;g/=255;b/=255;
 const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;
 let h=0,s=0,l=(max+min)/2;
 if(d){s=d/(1-Math.abs(2*l-1));if(max===r)h=60*(((g-b)/d)%6);else if(max===g)h=60*((b-r)/d+2);else h=60*((r-g)/d+4);if(h<0)h+=360;}
 if(s<.16){h=210;s=Math.min(.28,s+.14);}
 else if(h>=35&&h<=155){h=205;s=Math.min(.72,Math.max(.25,s*.82+.12));l=Math.min(.88,Math.max(.16,l+(l<.45?.035:-.015)));}
 else if(h>=155&&h<=285){h=(h+205)/2;s=Math.min(.68,s);}
 const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((h/60)%2-1)),m=l-c/2;
 let rr=0,gg=0,bb=0;
 if(h<60){rr=c;gg=x;}else if(h<120){rr=x;gg=c;}else if(h<180){gg=c;bb=x;}else if(h<240){gg=x;bb=c;}else if(h<300){rr=x;bb=c;}else{rr=c;bb=x;}
 const out=[rr,gg,bb].map(v=>Math.round((v+m)*255).toString(16).padStart(2,"0")).join("");
 return "#"+out+alpha;
}
function loadCustomThemeColors():Record<string,string>{
 try{const saved=JSON.parse(localStorage.getItem("lms-custom-theme-colors")||"{}");return {...BASE_THEME_COLORS,...(saved&&typeof saved==="object"?saved:{})};}catch{return {...BASE_THEME_COLORS};}
}

function App(){
 const [data,setData]=useState<AppData>(loadInitialData),[activeChannel,setActiveChannel]=useState<Channel>("whatsapp"),[mobileToolsOpen,setMobileToolsOpen]=useState(false),[page,setPage]=useState("Workspace"),[sidebar,setSidebar]=useState(true),[sidebarSide,setSidebarSide]=useState<"left"|"right">("left"),[mobileOpen,setMobileOpen]=useState(false),[modal,setModal]=useState(""),[selected,setSelected]=useState<Lead|null>(null),[query,setQuery]=useState(""),[sortStatus,setSortStatus]=useState(""),[sortValue,setSortValue]=useState(""),[sortMode,setSortMode]=useState<"strict"|"level">("level"),[filterStatus,setFilterStatus]=useState(""),[filterValue,setFilterValue]=useState(""),[showArchived,setShowArchived]=useState(false),[jsonText,setJsonText]=useState(""),[form,setForm]=useState<Record<string,string>>({}),[editingId,setEditingId]=useState<string|null>(null),[toast,setToast]=useState(""),[sidebarWidth,setSidebarWidth]=useState(()=>{const saved=Number(localStorage.getItem("lms-sidebar-width"));return Number.isFinite(saved)&&saved>=200&&saved<=420?saved:248;}),[sidebarResizing,setSidebarResizing]=useState(false),[themeMode,setThemeMode]=useState<ThemeMode>(()=>{const saved=localStorage.getItem("lms-theme-mode");return saved==="winter"||saved==="custom"?saved:"original";}),[customThemeColors,setCustomThemeColors]=useState<Record<string,string>>(loadCustomThemeColors),[themeSearch,setThemeSearch]=useState("");
 const fileRef=useRef<HTMLInputElement>(null);
 useLmsPersistence(data);
 useEffect(()=>{localStorage.setItem("lms-theme-mode",themeMode);},[themeMode]);
 useEffect(()=>{localStorage.setItem("lms-custom-theme-colors",JSON.stringify(customThemeColors));},[customThemeColors]);
 const themeColors=themeMode==="original"?BASE_THEME_COLORS:themeMode==="winter"?Object.fromEntries(Object.entries(BASE_THEME_COLORS).map(([key,value])=>[key,winterizeColor(value)])):customThemeColors;
 const themeStyle=Object.fromEntries(Object.entries(themeColors).map(([key,value])=>[`--palette-${key}`,value])) as React.CSSProperties;
 useEffect(()=>{Object.entries(themeColors).forEach(([key,value])=>document.documentElement.style.setProperty(`--palette-${key}`,value));},[themeMode,customThemeColors]);
 const updateThemeColor=(key:string,value:string)=>{setCustomThemeColors(colors=>({...colors,[key]:value}));setThemeMode("custom");};
 const resetCustomTheme=()=>{setCustomThemeColors({...BASE_THEME_COLORS});setThemeMode("custom");notify("Custom palette reset to the original colours");};
 useEffect(()=>{if(!sidebarResizing)localStorage.setItem("lms-sidebar-width",String(sidebarWidth));},[sidebarWidth,sidebarResizing]);
 const resizeSidebar=(event:React.PointerEvent<HTMLDivElement>)=>{if(!sidebarResizing)return;const next=sidebarSide==="left"?event.clientX:window.innerWidth-event.clientX;setSidebarWidth(Math.max(200,Math.min(420,next)));};
 const finishSidebarResize=(event:React.PointerEvent<HTMLDivElement>)=>{if(!sidebarResizing)return;setSidebarResizing(false);event.currentTarget.releasePointerCapture?.(event.pointerId);localStorage.setItem("lms-sidebar-width",String(sidebarWidth));};
 useEffect(()=>{if(!toast)return;const t=setTimeout(()=>setToast(""),2600);return()=>clearTimeout(t)},[toast]);
 const ws=data.workspaces.find(w=>w.id===data.activeId)||null;
 const updateWs=(fn:(w:Workspace)=>Workspace)=>setData(d=>({...d,workspaces:d.workspaces.map(w=>w.id===d.activeId?fn(w):w)}));
 const activeLeads=ws?.leads.filter(l=>showArchived?l.archived:!l.archived)||[];
 const visibleLeads=useMemo(()=>selectVisibleLeads({workspace:ws,showArchived,query,filterStatus,filterValue,sortStatus,sortValue,sortMode}),[ws,query,filterStatus,filterValue,sortStatus,sortValue,sortMode,showArchived]);
 const notify=(s:string)=>setToast(s);
 const openLead=(lead?:Lead)=>{setEditingId(lead?.id||null);setForm(lead?{...lead.values,...lead.statuses}:{ });setModal("lead");};
 const saveLead=()=>{if(!ws)return;const values:Record<string,string>={},statuses:Record<string,string>={};ws.attributes.forEach(a=>values[a.id]=form[a.id]||"");ws.statuses.forEach(s=>statuses[s.id]=form[s.id]||"");if(!values[ws.attributes.find(a=>a.name.toLowerCase()==="name")?.id||""]?.trim()){notify("A lead name is required");return;}updateWs(w=>({...w,leads:editingId?w.leads.map(l=>l.id===editingId?{...l,values,statuses}:l):[{id:uid(),values,statuses,createdAt:new Date().toISOString()},...w.leads]}));setModal("");notify(editingId?"Lead updated":"Lead added");};
 const addWorkspace=()=>{const name=prompt("Workspace name");if(!name?.trim())return;const w:Workspace={id:uid(),name:name.trim(),attributes:[{id:uid(),name:"Name",type:"text"},{id:uid(),name:"Phone",type:"phone"}],statuses:[{id:uid(),name:"Contact stage",values:["Not contacted","Contacted","Converted"],ordered:true}],pitches:[],leads:[],users:[]};setData(d=>({workspaces:[...d.workspaces,w],activeId:w.id}));setPage("Workspace");};
 const importJson=()=>{try{const parsed=JSON.parse(jsonText);if(!Array.isArray(parsed))throw new Error("JSON must be an array of objects");if(modal==="json-leads"){const leads:Lead[]=parsed.map((item:any)=>{const values:Record<string,string>={},statuses:Record<string,string>={};ws?.attributes.forEach(a=>{const key=Object.keys(item).find(k=>k.toLowerCase()===a.name.toLowerCase());values[a.id]=key?String(item[key]??""):""});ws?.statuses.forEach(s=>{const key=Object.keys(item).find(k=>k.toLowerCase()===s.name.toLowerCase());statuses[s.id]=key?String(item[key]??""):""});return{id:uid(),values,statuses,createdAt:new Date().toISOString(),source:"JSON import"};});updateWs(w=>({...w,leads:[...leads,...w.leads]}));notify(`Imported ${leads.length} leads`);}else{const users:TeamUser[]=parsed.map((x:any)=>({id:uid(),name:String(x.name||"New user"),phone:String(x.phone||""),username:String(x.username||x.phone||uid()),role:String(x.role||"Sales"),permissions:Array.isArray(x.permissions)?x.permissions:["view_leads","edit_leads"]}));updateWs(w=>({...w,users:[...w.users,...users]}));notify(`Added ${users.length} users`);}setModal("");setJsonText("");}catch(e){notify(e instanceof Error?e.message:"Invalid JSON");}};
 const saveUser=()=>{if(!ws||!form.userName?.trim())return;const u:TeamUser={id:editingId||uid(),name:form.userName,phone:form.userPhone||"",username:form.username||form.userPhone||uid(),role:form.role||"Sales",permissions:form.role==="Admin"?["all"]:["view_leads","edit_leads"]};updateWs(w=>({...w,users:editingId?w.users.map(x=>x.id===editingId?u:x):[...w.users,u]}));setModal("");notify("Workspace user saved");};
 const exportJson=()=>{if(!ws)return;const blob=new Blob([JSON.stringify(ws.leads.filter(l=>!l.archived).map(l=>({...Object.fromEntries(ws.attributes.map(a=>[a.name,l.values[a.id]||""])),...Object.fromEntries(ws.statuses.map(s=>[s.name,l.statuses[s.id]||""]))})),null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=`${ws.name.replace(/\W+/g,"-")}-leads.json`;a.click();URL.revokeObjectURL(url);};
 const addAttribute=()=>{const name=prompt("Attribute name");if(!name?.trim()||!ws)return;if(ws.attributes.some(a=>a.name.toLowerCase()===name.toLowerCase())){notify("Attribute already exists");return;}updateWs(w=>({...w,attributes:[...w.attributes,{id:uid(),name:name.trim(),type:name.toLowerCase().includes("phone")?"phone":"text"}]}));};
 const addStatus=()=>{if(!ws)return;const name=prompt("Activity status name");if(!name?.trim())return;const raw=prompt("Values, separated by commas","Not contacted, Contacted, Converted");if(raw===null)return;const values=raw.split(",").map(x=>x.trim()).filter(Boolean);if(!values.length)return;const ordered=confirm("Should these values represent an ordered progression?");updateWs(w=>({...w,statuses:[...w.statuses,{id:uid(),name:name.trim(),values,ordered}]}));};
 const addPitch=()=>{if(!ws)return;const name=prompt(`${activeChannel==="email"?"Email":"WhatsApp"} pitch name`);if(!name?.trim())return;updateWs(w=>({...w,pitches:[...w.pitches,{id:uid(),name:name.trim(),channel:activeChannel,message:activeChannel==="email"?"Hi $Name,\\n\\nI wanted to reach out about $Interested In.":"Hi $Name, ...",subject:activeChannel==="email"?"Following up about $Interested In":"",enabled:true}]}));};
 const deleteLead=(lead:Lead,archive:boolean)=>{if(!ws)return;updateWs(w=>({...w,leads:w.leads.map(l=>l.id===lead.id?{...l,archived:archive}:l)}));setSelected(null);notify(archive?"Lead archived":"Lead restored");};
 const modalClose=()=>{setModal("");setEditingId(null);setForm({});};
 return <div className={`app-shell ${sidebarSide==="right"?"side-right":""}`} style={themeStyle}>
  {sidebar&&<aside className={`sidebar ${mobileOpen?"mobile-open":""}`} style={{width:sidebarWidth,flexBasis:sidebarWidth}}><AppSidebar page={page} setPage={setPage} setSidebar={setSidebar} setMobileOpen={setMobileOpen} setModal={setModal} notify={notify} /></aside>}
  {sidebar&&<div className={`sidebar-resizer ${sidebarResizing?"is-resizing":""}`} role="separator" aria-label="Resize sidebar" aria-orientation="vertical" aria-valuemin={200} aria-valuemax={420} aria-valuenow={sidebarWidth} tabIndex={0} onPointerDown={e=>{if(window.matchMedia("(max-width: 760px)").matches)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);setSidebarResizing(true);}} onPointerMove={resizeSidebar} onPointerUp={finishSidebarResize} onPointerCancel={finishSidebarResize} onKeyDown={e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();const direction=e.key==="ArrowRight"?1:-1;const delta=sidebarSide==="right"?-direction:direction;setSidebarWidth(w=>Math.max(200,Math.min(420,w+delta*12)));}}}/>}
  {mobileOpen&&<button className="mobile-scrim" onClick={()=>setMobileOpen(false)} aria-label="Close navigation"/>}
  <main className="main-area">
   <header className="topbar"><div className="topbar-left">{!sidebar&&<button className="icon-btn" onClick={()=>setSidebar(true)} title="Open sidebar"><Menu size={19}/></button>}<button className="mobile-menu icon-btn" onClick={()=>setMobileOpen(true)}><Menu size={19}/></button><div className="breadcrumb">LMS <ChevronRight size={13}/><span>{page}</span></div></div><div className="topbar-actions"><span className="status-dot"/> <span className="saved-label">All changes saved</span><button className="icon-btn" onClick={()=>setSidebarSide(s=>s==="left"?"right":"left")} title="Move sidebar"><ArrowLeftRight size={17}/></button><button className="icon-btn" onClick={()=>notify("You're all caught up")}><Bell size={17}/></button><div className="avatar small">PS</div></div></header>
   <div className="page-wrap">
    {page==="Workspace"&&<><div className="page-heading"><div><div className="eyebrow">SALES ENVIRONMENT</div><h1>Workspace</h1><p>Configure your sales engine and manage every prospect.</p></div><button className="button secondary" onClick={addWorkspace}><Plus size={16}/> New workspace</button></div>
     <section className="workspace-switcher"><div className="section-kicker">YOUR WORKSPACES</div><div className="workspace-tabs">{data.workspaces.map(w=><button key={w.id} className={w.id===data.activeId?"workspace-tab selected": "workspace-tab"} onClick={()=>setData(d=>({...d,activeId:w.id}))}>{w.name}</button>)}<button className="add-workspace" onClick={addWorkspace}><Plus size={16}/></button></div></section>
     {!ws?<div className="empty-workspace"><div className="empty-icon"><FolderKanban/></div><h2>Create your first workspace</h2><p>Each workspace is an independent sales engine with its own fields, pipeline and pitches.</p><button className="button primary" onClick={addWorkspace}><Plus size={16}/> Create workspace</button></div>:<>
     <section className="workspace-toolbar"><div className="people-strip"><div className="section-kicker">TEAM <span>{ws.users.length}</span></div><div className="people-avatars">{ws.users.slice(0,4).map(u=><span className="avatar" title={u.name} key={u.id}>{initials(u.name)}</span>)}<button className="avatar add-avatar" onClick={()=>{setEditingId(null);setForm({});setModal("user")}}><Plus size={14}/></button><button className="text-action" onClick={()=>setModal("users")}>Manage users</button></div></div><div className="toolbar-actions"><button className="button secondary" onClick={()=>setModal("pitches")}><MessageCircle size={15}/> Customise Pitch <span className="count-pill">{ws.pitches.length}</span></button><button className="button secondary" onClick={()=>setModal("json-leads")}><Upload size={15}/> Add using JSON</button><button className="button primary" onClick={()=>openLead()}><Plus size={16}/> Add Lead</button></div></section>
     <div className="channel-switcher"><div><span className="section-kicker">OUTREACH CHANNEL</span><small>Choose the channel for this workspace view</small></div><div className="channel-tabs"><button className={activeChannel==="whatsapp"?"channel-tab active":"channel-tab"} onClick={()=>setActiveChannel("whatsapp")}><MessageCircle size={15}/> WhatsApp <span>{ws.pitches.filter(p=>(p.channel||"whatsapp")==="whatsapp"&&p.enabled).length}</span></button><button className={activeChannel==="email"?"channel-tab active":"channel-tab"} onClick={()=>setActiveChannel("email")}><Inbox size={15}/> Email <span>{ws.pitches.filter(p=>p.channel==="email"&&p.enabled).length}</span></button></div></div>\n     <div className="workspace-controls"><div className="control-left"><div className="searchbox"><Search size={16}/><input placeholder="Search leads..." value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button onClick={()=>setQuery("")}><X size={13}/></button>}</div><div className="control-select"><ArrowDownUp size={15}/><select value={sortStatus} onChange={e=>setSortStatus(e.target.value)}><option value="">Sort by activity</option>{ws.statuses.map(s=><option value={s.id} key={s.id}>{s.name}</option>)}</select></div>{sortStatus&&<select className="mode-select" value={sortValue} onChange={e=>setSortValue(e.target.value)}><option value="">All levels</option>{ws.statuses.find(s=>s.id===sortStatus)?.values.map(v=><option key={v}>{v}</option>)}</select>}{sortStatus&&<select className="mode-select" value={sortMode} onChange={e=>setSortMode(e.target.value as any)}><option value="strict">Strict sorting</option><option value="level">Level sorting</option></select>}<div className="control-select"><Filter size={15}/><select value={filterStatus} onChange={e=>{setFilterStatus(e.target.value);setFilterValue("")}}><option value="">All activity</option>{ws.statuses.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></div>{filterStatus&&<select className="mode-select" value={filterValue} onChange={e=>setFilterValue(e.target.value)}><option value="">All values</option>{ws.statuses.find(s=>s.id===filterStatus)?.values.map(v=><option key={v}>{v}</option>)}</select>}</div><div className="control-right"><button className="icon-btn" onClick={exportJson} title="Export leads as JSON"><Download size={16}/></button><button className="icon-btn" onClick={()=>setShowArchived(v=>!v)} title="Toggle archived"><Archive size={16}/></button><span className="result-count">{visibleLeads.length} leads</span></div></div>
     <div className="lead-grid">{visibleLeads.map(lead=>{const nameAttr=ws.attributes.find(a=>a.name.toLowerCase()==="name");const name=nameAttr?lead.values[nameAttr.id]:"Untitled lead";const lastStatus=ws.statuses.map(s=>({s,v:lead.statuses[s.id]})).filter(x=>x.v).at(-1);return <article className="lead-card" key={lead.id}><button className="lead-card-main" onClick={()=>setSelected(lead)}><div className="lead-card-top"><span className="lead-initial">{initials(name)||"?"}</span><MoreHorizontal size={17}/></div><h3>{name}</h3><div className="lead-sub">{lead.values[ws.attributes.find(a=>a.type==="phone")?.id||""]||"No phone number"}</div><div className="lead-status-line"><span className="status-dot"/><span>{lastStatus?lastStatus.v:"No activity yet"}</span></div></button><div className="lead-card-actions">{ws.pitches.filter(p=>p.enabled&&(p.channel||"whatsapp")===activeChannel).map(p=><button key={p.id} className="pitch-chip" title={p.name} onClick={()=>{const body=resolvePitch(p.message,lead,ws.attributes);if(activeChannel==="email"){const a=ws.attributes.find(x=>x.type==="email"||x.name.toLowerCase()==="email");const recipient=a?lead.values[a.id]?.trim():"";if(!recipient){notify("Add an email attribute and address to this lead first");return;}window.location.href=`mailto:${encodeURIComponent(recipient)}?subject=${encodeURIComponent(resolvePitch(p.subject||"",lead,ws.attributes))}&body=${encodeURIComponent(body)}`;}else{const phone=lead.values[ws.attributes.find(a=>a.type==="phone")?.id||""]?.replace(/\\D/g,"");if(!phone){notify("Add a phone number to this lead first");return;}window.open(`https://wa.me/${phone}?text=${encodeURIComponent(body)}`,"_blank","noopener,noreferrer")}}}>{activeChannel==="email"?<Inbox size={13}/>:<MessageCircle size={13}/>}{p.name}</button>)}</div></article>})}
     {!visibleLeads.length&&<div className="empty-state"><div className="empty-icon"><Search/></div><h3>No leads found</h3><p>Try changing your search or filters, or add a new lead.</p><button className="button primary" onClick={()=>openLead()}><Plus size={15}/> Add Lead</button></div>}</div>
     </>}
    </>}
    {page==="Dashboard"&&<><div className="page-heading"><div><div className="eyebrow">OVERVIEW</div><h1>Dashboard</h1><p>A snapshot of your sales activity.</p></div></div><div className="metric-grid"><Metric label="Total leads" value={ws?.leads.filter(l=>!l.archived).length||0} icon={<Users/>}/><Metric label="Converted" value={ws?.leads.filter(l=>!l.archived&&ws.statuses.some(s=>s.values.some(v=>/convert|sold|won/i.test(v)&&l.statuses[s.id]===v))).length||0} icon={<Zap/>}/><Metric label="Team members" value={ws?.users.length||0} icon={<Activity/>}/><Metric label="Active pitches" value={ws?.pitches.filter(p=>p.enabled).length||0} icon={<MessageCircle/>}/></div><div className="panel"><div className="panel-title"><h2>Workspace performance</h2><span className="muted">Current workspace</span></div>{ws?.statuses.map(s=><div className="bar-row" key={s.id}><span>{s.name}</span><div className="bar-track"><div className="bar-fill" style={{width:`${Math.max(4,ws.leads.filter(l=>!l.archived&&s.values.includes(l.statuses[s.id]||"")).length/Math.max(1,ws.leads.length)*100)}%`}}/></div><b>{ws.leads.filter(l=>!l.archived&&s.values.includes(l.statuses[s.id]||"")).length}</b></div>)}</div></>}
    {page==="Sheets"&&<><div className="page-heading"><div><div className="eyebrow">DATA VIEW</div><h1>Sheets</h1><p>Spreadsheet view of your current workspace leads.</p></div><button className="button secondary" onClick={exportJson}><Download size={15}/> Export JSON</button></div><div className="table-wrap"><table><thead><tr><th>Lead</th>{ws?.attributes.filter(a=>a.name.toLowerCase()!=="name").map(a=><th key={a.id}>{a.name}</th>)}{ws?.statuses.map(s=><th key={s.id}>{s.name}</th>)}</tr></thead><tbody>{ws?.leads.filter(l=>!l.archived).map(l=><tr key={l.id} onClick={()=>setSelected(l)}><td><b>{l.values[ws.attributes.find(a=>a.name.toLowerCase()==="name")?.id||""]||"Untitled"}</b></td>{ws.attributes.filter(a=>a.name.toLowerCase()!=="name").map(a=><td key={a.id}>{l.values[a.id]||"—"}</td>)}{ws.statuses.map(s=><td key={s.id}><span className="badge">{l.statuses[s.id]||"—"}</span></td>)}</tr>)}</tbody></table></div></>}
    {page==="Enquiries"&&<><div className="page-heading"><div><div className="eyebrow">INCOMING INTEREST</div><h1>Enquiries</h1><p>Review new enquiries before moving them into your sales workspace.</p></div><button className="button primary" onClick={()=>openLead()}><Plus size={15}/> Add enquiry</button></div><div className="panel"><div className="panel-title"><h2>Enquiry inbox</h2><span className="muted">{ws?.leads.filter(l=>!l.archived).length||0} records</span></div>{ws?.leads.filter(l=>!l.archived).map(l=><button className="list-row" key={l.id} onClick={()=>setSelected(l)}><span className="avatar">{initials(l.values[ws.attributes.find(a=>a.name.toLowerCase()==="name")?.id||""]||"Lead")}</span><span><b>{l.values[ws.attributes.find(a=>a.name.toLowerCase()==="name")?.id||""]}</b><small>{l.values[ws.attributes.find(a=>a.type==="phone")?.id||""]||"No contact number"}</small></span><span className="list-spacer"/><span className="badge">Open</span><ChevronRight size={16}/></button>)}</div></>}
    {page==="Leads"&&<><div className="page-heading"><div><div className="eyebrow">PROSPECT SOURCING</div><h1>Leads</h1><p>Bring prospect datasets into your sales workspaces.</p></div><button className="button primary" onClick={()=>setModal("json-leads")}><Upload size={15}/> Import dataset</button></div><div className="sourcing-grid"><div className="panel sourcing-card"><div className="sourcing-icon"><Upload/></div><h2>Import a dataset</h2><p>Bring in a JSON array of prospects. Field names are matched against the active workspace attributes.</p><button className="button secondary" onClick={()=>setModal("json-leads")}>Import JSON</button></div><div className="panel sourcing-card"><div className="sourcing-icon"><Search/></div><h2>Web prospecting</h2><p>Connect a compliant data source or scraping workflow in a later iteration. Review and respect website terms and privacy requirements.</p><button className="button secondary" onClick={()=>notify("Web prospecting connector is not part of this MVP")}>Configure source <ChevronRight size={15}/></button></div><div className="panel sourcing-card"><div className="sourcing-icon"><ClipboardList/></div><h2>Import history</h2><p>Recently imported records are stored in your current workspace.</p><b className="big-number">{ws?.leads.filter(l=>l.source==="JSON import").length||0}</b><small className="muted">JSON imported leads</small></div></div></>}
   </div>
  </main>
  {selected&&ws&&<div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setSelected(null)}}><section className="detail-panel"><div className="modal-head"><div><div className="eyebrow">LEAD PROFILE</div><h2>{selected.values[ws.attributes.find(a=>a.name.toLowerCase()==="name")?.id||""]||"Lead details"}</h2></div><button className="icon-btn" onClick={()=>setSelected(null)}><X/></button></div><div className="detail-scroll"><div className="detail-section"><h3>Attributes</h3>{ws.attributes.map(a=><div className="detail-row" key={a.id}><span>{a.name}</span><b>{selected.values[a.id]||"—"}</b></div>)}</div><div className="detail-section"><h3>Activity statuses</h3>{ws.statuses.map(s=><div className="detail-row" key={s.id}><span>{s.name}</span><b>{selected.statuses[s.id]||"Not set"}</b></div>)}</div><div className="detail-section"><h3>{activeChannel==="email"?"Email pitches":"WhatsApp pitches"}</h3><div className="detail-pitches">{ws.pitches.filter(p=>p.enabled&&(p.channel||"whatsapp")===activeChannel).map(p=><button className="button secondary" key={p.id} onClick={()=>{const body=resolvePitch(p.message,selected,ws.attributes);if(activeChannel==="email"){const a=ws.attributes.find(x=>x.type==="email"||x.name.toLowerCase()==="email");const recipient=a?selected.values[a.id]?.trim():"";if(recipient)window.location.href=`mailto:${encodeURIComponent(recipient)}?subject=${encodeURIComponent(resolvePitch(p.subject||"",selected,ws.attributes))}&body=${encodeURIComponent(body)}`;else notify("Add an email attribute and address first");}else{const phone=selected.values[ws.attributes.find(a=>a.type==="phone")?.id||""]?.replace(/\\D/g,"");if(phone)window.open(`https://wa.me/${phone}?text=${encodeURIComponent(body)}`,"_blank");else notify("Add a phone number first")}}}>{activeChannel==="email"?<Inbox size={14}/>:<MessageCircle size={14}/>}{p.name}</button>)}</div></div></div><div className="detail-actions"><button className="button secondary" onClick={()=>{setSelected(null);openLead(selected)}}>Edit lead</button><button className="button danger" onClick={()=>deleteLead(selected,true)}><Archive size={15}/> Archive</button></div></section></div>}
  {modal&&<div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget)modalClose()}}><section className="modal"><div className="modal-head"><div><div className="eyebrow">WORKSPACE CONFIGURATION</div><h2>{modal==="lead"?(editingId?"Edit lead":"Add lead"):modal==="json-leads"?"Import leads using JSON":modal==="user"?"Add workspace user":modal==="users"?"Workspace users":modal==="pitches"?"Customise Pitch":modal==="settings"?"Settings":"Import users using JSON"}</h2></div><button className="icon-btn" onClick={modalClose}><X/></button></div>
   {modal==="lead"&&ws&&<><div className="form-grid">{ws.attributes.map(a=><label className="field" key={a.id}><span>{a.name}{a.name.toLowerCase()==="name"?" *":""}</span><input type={a.type==="phone"?"tel":a.type==="email"?"email":a.type==="number"?"number":"text"} placeholder={`Enter ${a.name.toLowerCase()}`} value={form[a.id]||""} onChange={e=>setForm(f=>({...f,[a.id]:e.target.value}))}/></label>)}</div><div className="inline-action"><button className="text-action" onClick={addAttribute}><Plus size={14}/> Add / edit attributes</button></div><div className="divider"/><div className="modal-section-head"><h3>Activity status</h3><button className="text-action" onClick={addStatus}><Plus size={14}/> Add status</button></div>{ws.statuses.map(s=><label className="field" key={s.id}><span>{s.name}</span><select value={form[s.id]||""} onChange={e=>setForm(f=>({...f,[s.id]:e.target.value}))}><option value="">Not set</option>{s.values.map(v=><option key={v}>{v}</option>)}</select></label>)}<div className="modal-actions"><button className="button secondary" onClick={modalClose}>Cancel</button><button className="button primary" onClick={saveLead}><Check size={15}/> Save lead</button></div></>}
   {(modal==="json-leads"||modal==="json-users")&&<><p className="modal-copy">Paste a JSON array. {modal==="json-leads"?"Lead fields are matched to workspace attributes and status names.":"Each object should include name, phone, username and optional role."}</p><textarea className="json-area" value={jsonText} onChange={e=>setJsonText(e.target.value)} placeholder={modal==="json-leads"?'[\n  {"Name":"Jamie Lee","Phone":"919876543210","Interested In":"Product demo","Contact stage":"Contacted"}\n]':'[\n  {"name":"Jamie Lee","phone":"919876543210","username":"jamie","role":"Sales"}\n]'}/><div className="modal-actions"><button className="button secondary" onClick={modalClose}>Cancel</button><button className="button primary" onClick={importJson}><Upload size={15}/> Import JSON</button></div></>}
   {modal==="pitches"&&ws&&<><p className="modal-copy">Create reusable outreach templates for this workspace. Each pitch belongs to one channel; the Workspace view switches between channels. Use <code>$AttributeName</code> in the subject or message to insert lead data.</p><div className="pitch-channel-picker"><span>New pitch channel</span><div className="channel-tabs compact"><button className={activeChannel==="whatsapp"?"channel-tab active":"channel-tab"} onClick={()=>setActiveChannel("whatsapp")}><MessageCircle size={14}/> WhatsApp</button><button className={activeChannel==="email"?"channel-tab active":"channel-tab"} onClick={()=>setActiveChannel("email")}><Inbox size={14}/> Email</button></div></div><button className="button secondary full-button" onClick={addPitch}><Plus size={15}/> Add {activeChannel==="email"?"email":"WhatsApp"} pitch</button>{ws.pitches.map(p=><div className="pitch-editor" key={p.id}><div className="pitch-editor-head"><select className="pitch-channel-select" aria-label="Pitch channel" value={p.channel||"whatsapp"} onChange={e=>updateWs(w=>({...w,pitches:w.pitches.map(x=>x.id===p.id?{...x,channel:e.target.value as Channel}:x)}))}><option value="whatsapp">WhatsApp</option><option value="email">Email</option></select><input value={p.name} aria-label="Pitch name" onChange={e=>updateWs(w=>({...w,pitches:w.pitches.map(x=>x.id===p.id?{...x,name:e.target.value}:x)}))}/><label className="switch"><input type="checkbox" checked={p.enabled} onChange={e=>updateWs(w=>({...w,pitches:w.pitches.map(x=>x.id===p.id?{...x,enabled:e.target.checked}:x)}))}/><span/></label><button className="icon-btn danger-icon" onClick={()=>updateWs(w=>({...w,pitches:w.pitches.filter(x=>x.id!==p.id)}))}><Trash2 size={15}/></button></div>{(p.channel||"whatsapp")==="email"&&<input className="pitch-subject" value={p.subject||""} placeholder="Email subject — e.g. About $Interested In" onChange={e=>updateWs(w=>({...w,pitches:w.pitches.map(x=>x.id===p.id?{...x,subject:e.target.value}:x)}))}/>}<textarea value={p.message} aria-label="Pitch message" onChange={e=>updateWs(w=>({...w,pitches:w.pitches.map(x=>x.id===p.id?{...x,message:e.target.value}:x)}))}/><small>Variables: {ws.attributes.map(a=>"$"+a.name.replace(/\s+/g,"")).join(" · ")}</small></div>)}<div className="modal-actions"><button className="button primary" onClick={modalClose}>Done</button></div></>}
   {modal==="user"&&<><div className="form-grid"><label className="field"><span>Employee name *</span><input value={form.userName||""} onChange={e=>setForm(f=>({...f,userName:e.target.value}))} placeholder="Full name"/></label><label className="field"><span>Phone number</span><input value={form.userPhone||""} onChange={e=>setForm(f=>({...f,userPhone:e.target.value}))} placeholder="+91..."/></label><label className="field"><span>Username</span><input value={form.username||""} onChange={e=>setForm(f=>({...f,username:e.target.value}))} placeholder="Login username"/></label><label className="field"><span>Role</span><select value={form.role||"Sales"} onChange={e=>setForm(f=>({...f,role:e.target.value}))}><option>Sales</option><option>Admin</option><option>Manager</option></select></label></div><p className="hint-box">This MVP stores team profiles locally. Login credentials and server-enforced permissions require the authentication/backend phase.</p><div className="modal-actions"><button className="button secondary" onClick={modalClose}>Cancel</button><button className="button primary" onClick={saveUser}>Save user</button></div></>}
   {modal==="users"&&ws&&<><div className="users-list">{ws.users.map(u=><div className="user-row" key={u.id}><span className="avatar">{initials(u.name)}</span><span><b>{u.name}</b><small>{u.username} · {u.role}</small></span><button className="icon-btn" onClick={()=>{setEditingId(u.id);setForm({userName:u.name,userPhone:u.phone,username:u.username,role:u.role});setModal("user")}}>Edit</button><button className="icon-btn danger-icon" onClick={()=>updateWs(w=>({...w,users:w.users.filter(x=>x.id!==u.id)}))}><Trash2 size={15}/></button></div>)}</div><div className="modal-actions split"><button className="button secondary" onClick={()=>setModal("json-users")}><Upload size={14}/> Import JSON</button><button className="button primary" onClick={()=>{setEditingId(null);setForm({});setModal("user")}}><Plus size={15}/> Add user</button></div></>}
   {modal==="settings"&&<>
    <p className="modal-copy">Choose a preset or create a palette of your own. Colour slots are shared: changing one recolours every interface element that uses that exact colour.</p>
    <div className="theme-preset-grid">
     <button className={`theme-preset-card ${themeMode==="original"?"selected":""}`} onClick={()=>setThemeMode("original")}><span className="theme-swatch original-swatch"><i/><i/><i/></span><b>Original</b><small>Charcoal · olive · lime</small></button>
     <button className={`theme-preset-card ${themeMode==="winter"?"selected":""}`} onClick={()=>setThemeMode("winter")}><span className="theme-swatch winter-swatch"><i/><i/><i/></span><b>Winter</b><small>Snow · ice · midnight blue</small></button>
     <button className={`theme-preset-card ${themeMode==="custom"?"selected":""}`} onClick={()=>setThemeMode("custom")}><span className="theme-swatch custom-swatch"><i/><i/><i/></span><b>Custom</b><small>Your own colour system</small></button>
    </div>
    <div className="theme-editor-heading"><div><b>Colour editor</b><small>{Object.keys(BASE_THEME_COLORS).length} shared colour slots · changes apply instantly</small></div><button className="text-action" onClick={resetCustomTheme}>Reset custom palette</button></div>
    <input className="theme-search" value={themeSearch} onChange={e=>setThemeSearch(e.target.value)} placeholder="Find a colour by hex value..."/>
    <div className="theme-colour-grid">{Object.entries(BASE_THEME_COLORS).filter(([key])=>!themeSearch||key.includes(themeSearch.toLowerCase().replace("#",""))).map(([key,original])=>{const current=themeColors[key]||original;const picker=current.length===4?"#"+current[1]+current[1]+current[2]+current[2]+current[3]+current[3]:current.length===5?"#"+current[1]+current[1]+current[2]+current[2]+current[3]+current[3]:current.length===9?current.slice(0,7):current;return <label className="theme-colour-item" key={key}><input type="color" value={picker} onChange={e=>{const alpha=current.length===9?current.slice(7):current.length===5?current[4].repeat(2):"";updateThemeColor(key,e.target.value+alpha)}}/><span><b>{original.toUpperCase()}</b><small>{THEME_COLOR_USAGE[key]||1} use{(THEME_COLOR_USAGE[key]||1)===1?"":"s"}</small></span></label>})}</div>
    <p className="theme-editor-note">Tip: identical colours are grouped into one slot. If multiple components share a colour, they will always update together.</p>
    <div className="divider"/>
    <p className="modal-copy">LMS is running in local prototype mode. Your workspaces, leads and settings are saved in this browser.</p>
    <button className="button secondary" onClick={()=>{if(confirm("Reset all local data to the demo workspace?")){setData(starter);notify("Demo data restored");modalClose()}}}>Reset demo data</button>
    <div className="modal-actions"><button className="button primary" onClick={modalClose}>Close</button></div>
   </>}
  </section></div>}
   <MobileQuickActions open={mobileToolsOpen} setOpen={setMobileToolsOpen} openLead={() => openLead()} setModal={setModal} setPage={setPage} />
  {toast&&<div className="toast"><Check size={15}/>{toast}</div>}
 </div>;
}

export default App;
