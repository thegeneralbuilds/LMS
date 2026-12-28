import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { testSupabaseConnection, type SupabaseConfig } from "./lib/supabase";
import { Activity, Archive, ArrowDownUp, ArrowLeftRight, BarChart3, Bell, Check, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, ClipboardList, Columns3, Download, Filter, FolderKanban, Inbox, LayoutDashboard, Menu, MessageCircle, MoreHorizontal, Plus, Search, Settings2, SlidersHorizontal, Sparkles, RefreshCw, Trash2, Upload, Users, X, Zap } from "lucide-react";
import type { AppData, Attribute, Channel, Lead, Status, TeamUser, Workspace } from "./types/domain";
import { loadInitialData, STORAGE_KEY } from "./data/local-storage";
import { uid } from "./lib/id";
import { initials, resolvePitch } from "./lib/lead-utils";
import { Metric } from "./components/shared/Metric";
import { useLmsPersistence } from "./hooks/useLmsPersistence";
import { getRecentLmsLogs, logLmsError } from "./lib/logger";
import { selectVisibleLeads } from "./features/leads/selectors";
import { importLeadRecords, serializeLeads, setLeadArchived, upsertLead } from "./features/leads/operations";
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
const CORE_THEME_COLORS = { background:"#090a0b", surface:"#111315", raised:"#171a1d", border:"#303538", muted:"#858b92", text:"#e9eaec", accent:"#d7f36a", accentDeep:"#697a42", danger:"#e77979", overlay:"#000a" };
const WINTER_THEME_COLORS = { background:"#f5faff", surface:"#ffffff", raised:"#edf6ff", border:"#d7e9f8", muted:"#7892a8", text:"#19364f", accent:"#4d9fcf", accentDeep:"#326f98", danger:"#df8294", overlay:"#24445d55" };
type ThemeMode = "original" | "winter" | "custom";

function readStoredValue(key:string):string|null{try{return window.localStorage.getItem(key);}catch{return null;}}
function writeStoredValue(key:string,value:string):boolean{try{window.localStorage.setItem(key,value);return true;}catch{return false;}}
function removeStoredValue(key:string):boolean{try{window.localStorage.removeItem(key);return true;}catch{return false;}}
function loadCustomThemeColors():Record<string,string>{try{const saved=JSON.parse(readStoredValue("lms-custom-theme-colors")||"{}");return Object.fromEntries(Object.keys(CORE_THEME_COLORS).map(key=>[key,typeof saved?.[key]==="string"?saved[key]:CORE_THEME_COLORS[key as keyof typeof CORE_THEME_COLORS]]));}catch{return {...CORE_THEME_COLORS};}}
function hexLightness(hex:string){const raw=hex.replace("#","");let r=0,g=0,b=0;if(raw.length===3||raw.length===4){r=parseInt(raw[0]+raw[0],16);g=parseInt(raw[1]+raw[1],16);b=parseInt(raw[2]+raw[2],16);}else{r=parseInt(raw.slice(0,2),16);g=parseInt(raw.slice(2,4),16);b=parseInt(raw.slice(4,6),16);}const v=[r,g,b].map(n=>{n/=255;return n<=.04045?n/12.92:Math.pow((n+.055)/1.055,2.4)});return .2126*v[0]+.7152*v[1]+.0722*v[2];}
function themeRole(hex:string){const raw=hex.replace("#","");if((raw.length===4||raw.length===8)&&parseInt(raw.slice(0,2),16)===0&&parseInt(raw.slice(2,4),16)===0&&parseInt(raw.slice(4,6),16)===0)return "overlay";const short=raw.length<=4;const r=parseInt(short?raw[0]+raw[0]:raw.slice(0,2),16),g=parseInt(short?raw[1]+raw[1]:raw.slice(2,4),16),b=parseInt(short?raw[2]+raw[2]:raw.slice(4,6),16);const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;let h=0,s=0;if(d){s=d/max;if(max===r)h=60*(((g-b)/d)%6);else if(max===g)h=60*((b-r)/d+2);else h=60*((r-g)/d+4);if(h<0)h+=360;}const l=hexLightness(hex);if(s>.18&&(h<32||h>335))return "danger";if(s>.14&&h>=32&&h<=155)return l<.30?"accentDeep":"accent";if(s<=.14){const channel=(r+g+b)/3;if(channel<20)return "background";if(channel<36)return "surface";if(channel<58)return "raised";if(channel<100)return "border";if(channel<205)return "muted";return "text";}if(l<.035)return "background";if(l<.12)return "surface";if(l<.22)return "raised";if(l<.38)return "border";if(l<.68)return "muted";return "text";}
function deriveThemePalette(core:Record<string,string>):Record<string,string>{return Object.fromEntries(Object.entries(BASE_THEME_COLORS).map(([key,original])=>{const role=themeRole(original);if(role==="overlay")return [`--palette-${key}`,core.overlay];const delta=hexLightness(original)-hexLightness(CORE_THEME_COLORS[role as keyof typeof CORE_THEME_COLORS]);if(Math.abs(delta)<.025)return [`--palette-${key}`,`var(--theme-${role})`];const amount=Math.min(46,Math.round(Math.abs(delta)*100*1.12));const shadeToward=(role==="accent"||role==="accentDeep")?"black":(delta>0?"white":"black");return [`--palette-${key}`,`color-mix(in srgb, var(--theme-${role}) ${100-amount}%, ${shadeToward} ${amount}%)`];}));}
function App(){
 const [data,setData]=useState<AppData>(loadInitialData),[activeChannel,setActiveChannel]=useState<Channel>("whatsapp"),[mobileToolsOpen,setMobileToolsOpen]=useState(false),[page,setPage]=useState("Workspace"),[sidebar,setSidebar]=useState(true),[sidebarSide,setSidebarSide]=useState<"left"|"right">("left"),[mobileOpen,setMobileOpen]=useState(false),[modal,setModal]=useState(""),[selected,setSelected]=useState<Lead|null>(null),[query,setQuery]=useState(""),[sortStatus,setSortStatus]=useState(""),[sortValue,setSortValue]=useState(""),[sortMode,setSortMode]=useState<"strict"|"level">("level"),[filterStatus,setFilterStatus]=useState(""),[filterValue,setFilterValue]=useState(""),[showArchived,setShowArchived]=useState(false),[jsonText,setJsonText]=useState(""),[form,setForm]=useState<Record<string,string>>({}),[editingId,setEditingId]=useState<string|null>(null),[toast,setToast]=useState(""),[sidebarWidth,setSidebarWidth]=useState(()=>{const saved=Number(readStoredValue("lms-sidebar-width"));return Number.isFinite(saved)&&saved>=200&&saved<=420?saved:248;}),[sidebarResizing,setSidebarResizing]=useState(false),[themeMode,setThemeMode]=useState<ThemeMode>(()=>{const saved=readStoredValue("lms-theme-mode");return saved==="winter"||saved==="custom"?saved:"original";}),[customThemeColors,setCustomThemeColors]=useState<Record<string,string>>(loadCustomThemeColors);
 const [leadPage,setLeadPage]=useState(0),[leadLimit,setLeadLimit]=useState("5"),[customRangeStart,setCustomRangeStart]=useState("1"),[customRangeEnd,setCustomRangeEnd]=useState("25"),[activityChannel,setActivityChannel]=useState("all");
 const [sheetPage,setSheetPage]=useState(0);
 const SHEET_PAGE_SIZE=50;
 const fileRef=useRef<HTMLInputElement>(null);
 const [persistenceStatus,setPersistenceStatus]=useState<"saved"|"error">("saved");
 const [persistenceMessage,setPersistenceMessage]=useState("");
 useEffect(()=>{const onExternalStorageChange=(event:StorageEvent)=>{if(event.key!==STORAGE_KEY)return;try{setData(loadInitialData());setSelected(null);setToast("Workspace refreshed from another tab");}catch(error){logLmsError("CROSS_TAB_REFRESH_FAILED",error);}};window.addEventListener("storage",onExternalStorageChange);return()=>window.removeEventListener("storage",onExternalStorageChange);},[]);
 useEffect(()=>{const onStatus=(event:Event)=>{const detail=(event as CustomEvent<{status:string;message?:string}>).detail;setPersistenceStatus(detail?.status==="error"?"error":"saved");setPersistenceMessage(detail?.message||"");};window.addEventListener("lms-persistence-status",onStatus);return()=>window.removeEventListener("lms-persistence-status",onStatus);},[]);

 const [settingsTab,setSettingsTab]=useState<"themes"|"configurations">("themes");
 const [supabaseConfig,setSupabaseConfig]=useState<SupabaseConfig>(()=>{try{return JSON.parse(readStoredValue("lms-supabase-config")||"null")||{url:"",publishableKey:""};}catch{return {url:"",publishableKey:""};}});
 const [supabaseStatus,setSupabaseStatus]=useState<"idle"|"testing"|"connected"|"error">("idle");
 const [supabaseMessage,setSupabaseMessage]=useState("");
 const supabaseConfigured=Boolean(supabaseConfig.url.trim()&&supabaseConfig.publishableKey.trim());
 useLmsPersistence(data);
 useEffect(()=>{writeStoredValue("lms-theme-mode",themeMode);},[themeMode]);
 useEffect(()=>{writeStoredValue("lms-custom-theme-colors",JSON.stringify(customThemeColors));},[customThemeColors]);
 const themeColors:Record<string,string>=themeMode==="original"?CORE_THEME_COLORS:themeMode==="winter"?WINTER_THEME_COLORS:customThemeColors;
 const themeStyle={...Object.fromEntries(Object.entries(themeColors).map(([key,value])=>[`--theme-${key}`,value])),...deriveThemePalette(themeColors)} as React.CSSProperties;
 useEffect(()=>{Object.entries(themeStyle).forEach(([key,value])=>document.documentElement.style.setProperty(key,String(value)));},[themeMode,customThemeColors]);
 const updateThemeColor=(key:string,value:string)=>{setCustomThemeColors({...themeColors,[key]:value});setThemeMode("custom");};
 const resetCustomTheme=()=>{setCustomThemeColors({...CORE_THEME_COLORS});setThemeMode("custom");notify("Custom palette reset to the original colours");};
 useEffect(()=>{if(!sidebarResizing)writeStoredValue("lms-sidebar-width",String(sidebarWidth));},[sidebarWidth,sidebarResizing]);
 const resizeSidebar=(event:React.PointerEvent<HTMLDivElement>)=>{if(!sidebarResizing)return;const next=sidebarSide==="left"?event.clientX:window.innerWidth-event.clientX;setSidebarWidth(Math.max(200,Math.min(420,next)));};
 const finishSidebarResize=(event:React.PointerEvent<HTMLDivElement>)=>{if(!sidebarResizing)return;setSidebarResizing(false);event.currentTarget.releasePointerCapture?.(event.pointerId);writeStoredValue("lms-sidebar-width",String(sidebarWidth));};
 useEffect(()=>{if(!toast)return;const t=setTimeout(()=>setToast(""),2600);return()=>clearTimeout(t)},[toast]);
 const ws=data.workspaces.find(w=>w.id===data.activeId)||null;
 const deferredQuery=useDeferredValue(query);

 const updateWs=(fn:(w:Workspace)=>Workspace)=>setData(d=>({...d,workspaces:d.workspaces.map(w=>w.id===d.activeId?fn(w):w)}));

 const visibleLeads=useMemo(()=>selectVisibleLeads({workspace:ws,showArchived,query:deferredQuery,filterStatus,filterValue,sortStatus,sortValue,sortMode,activityChannel}),[ws,deferredQuery,filterStatus,filterValue,sortStatus,sortValue,sortMode,showArchived,activityChannel]);
 const pagedLeads=useMemo(()=>{if(leadLimit==="all")return visibleLeads;if(leadLimit==="custom"){const start=Math.max(1,Number(customRangeStart)||1),end=Math.max(start,Number(customRangeEnd)||start);return visibleLeads.slice(start-1,end);}const size=Number(leadLimit)||5;return visibleLeads.slice(leadPage*size,(leadPage+1)*size);},[visibleLeads,leadPage,leadLimit,customRangeStart,customRangeEnd]);
 const activityChannels=useMemo(()=>Array.from(new Set(ws?.pitches.map(pitch=>pitch.channel||"whatsapp")||[])),[ws?.pitches]);
 const sheetRows=useMemo(()=>ws?.leads.filter(lead=>!lead.archived)||[],[ws]);
 const pagedSheetRows=useMemo(()=>sheetRows.slice(sheetPage*SHEET_PAGE_SIZE,(sheetPage+1)*SHEET_PAGE_SIZE),[sheetRows,sheetPage]);
 const jsonImportPreview=useMemo(()=>{if(!jsonText.trim())return {state:"empty" as const,count:0};try{const parsed:unknown=JSON.parse(jsonText);if(!Array.isArray(parsed))return {state:"invalid" as const,message:"Top-level JSON must be an array."};const invalidIndex=parsed.findIndex(record=>typeof record!=="object"||record===null||Array.isArray(record));if(invalidIndex!==-1)return {state:"invalid" as const,message:"Record "+(invalidIndex+1)+" must be a JSON object."};return {state:"valid" as const,count:parsed.length};}catch(error){return {state:"invalid" as const,message:error instanceof Error?error.message:"Invalid JSON"};}},[jsonText]);
 const leadNameAttribute=ws?.attributes.find(attribute=>attribute.name.toLowerCase()==="name");
 const leadPhoneAttribute=ws?.attributes.find(attribute=>attribute.type==="phone");
 const activePitches=useMemo(()=>ws?.pitches.filter(pitch=>pitch.enabled&&(pitch.channel||"whatsapp")===activeChannel)||[],[ws?.pitches,activeChannel]);
 const dashboardStats=useMemo(()=>{if(!ws)return {total:0,converted:0,team:0,pitches:0,statusCounts:{} as Record<string,number>};const statusSets=ws.statuses.map(status=>({id:status.id,values:new Set(status.values),conversionValues:new Set(status.values.filter(value=>/convert|sold|won/i.test(value)))}));const statusCounts=Object.fromEntries(statusSets.map(status=>[status.id,0]));let total=0,converted=0;for(const lead of ws.leads){if(lead.archived)continue;total++;let isConverted=false;for(const status of statusSets){const value=lead.statuses[status.id]||"";if(status.values.has(value))statusCounts[status.id]++;if(status.conversionValues.has(value))isConverted=true;}if(isConverted)converted++;}return {total,converted,team:ws.users.length,pitches:ws.pitches.filter(pitch=>pitch.enabled).length,statusCounts};},[ws]);
 useEffect(()=>{setLeadPage(0);},[ws?.id,deferredQuery,filterStatus,filterValue,sortStatus,sortValue,showArchived]);
 useEffect(()=>{setSheetPage(0);},[ws?.id]);
 useEffect(()=>{setSheetPage(page=>Math.min(page,Math.max(0,Math.ceil(sheetRows.length/SHEET_PAGE_SIZE)-1)));},[sheetRows.length]);
 const notify=(s:string)=>setToast(s);
 const trackPitchUse=(lead:Lead,pitch:Workspace["pitches"][number])=>{const at=new Date().toISOString();updateWs(w=>({...w,leads:w.leads.map(item=>item.id===lead.id?{...item,activity:[...(item.activity||[]),{id:uid(),at,kind:"pitch_clicked" as const,channel:pitch.channel||"whatsapp",pitchId:pitch.id}].slice(-100)}:item)}));};
 const openLead=(lead?:Lead)=>{setEditingId(lead?.id||null);setForm(lead?{...lead.values,...lead.statuses}:{ });setModal("lead");};
 const saveLead=()=>{if(!ws)return;try{updateWs(w=>upsertLead(w,{values:form,statuses:form},editingId||uid()));setModal("");notify(editingId?"Lead updated":"Lead added");}catch(error){notify(error instanceof Error?error.message:"Lead could not be saved");}};
 const addWorkspace=()=>{const name=prompt("Workspace name");if(!name?.trim())return;const w:Workspace={id:uid(),name:name.trim(),attributes:[{id:uid(),name:"Name",type:"text"},{id:uid(),name:"Phone",type:"phone"}],statuses:[{id:uid(),name:"Contact stage",values:["Not contacted","Contacted","Converted"],ordered:true}],pitches:[],leads:[],users:[]};setData(d=>({workspaces:[...d.workspaces,w],activeId:w.id}));setPage("Workspace");};
 const importJson=()=>{try{let parsed:unknown;try{parsed=JSON.parse(jsonText);}catch(error){const message=error instanceof Error?error.message:"Invalid JSON";const position=message.match(/position\s+(\d+)/i);if(position){const offset=Number(position[1]);const before=jsonText.slice(0,offset);const line=before.split("\n").length;const column=offset-(before.lastIndexOf("\n")+1)+1;throw new Error("Invalid JSON at line "+line+", column "+column+". Check commas, quotes and brackets.");}throw new Error("Invalid JSON: "+message);}if(!Array.isArray(parsed))throw new Error("JSON must be an array of objects.");if(modal==="json-leads"){if(!ws)throw new Error("Select a workspace before importing leads.");const next=importLeadRecords(ws,parsed,uid);const count=next.leads.length-ws.leads.length;const addedAttributes=next.attributes.length-ws.attributes.length;updateWs(()=>next);notify("Imported "+count+" leads and added "+addedAttributes+" workspace fields");}else{const users:TeamUser[]=parsed.map((x:any)=>({id:uid(),name:String(x.name||"New user"),phone:String(x.phone||""),username:String(x.username||x.phone||uid()),role:String(x.role||"Sales"),permissions:Array.isArray(x.permissions)?x.permissions:["view_leads","edit_leads"]}));updateWs(w=>({...w,users:[...w.users,...users]}));notify("Added "+users.length+" users");}setModal("");setJsonText("");}catch(e){notify(e instanceof Error?e.message:"Invalid JSON");}};
 const loadJsonFile=async(event:React.ChangeEvent<HTMLInputElement>)=>{const file=event.target.files?.[0];if(!file)return;try{const text=await file.text();setJsonText(text);notify("Loaded "+file.name+". Review the JSON, then click Import JSON.");}catch{notify("Could not read that file.");}finally{event.target.value="";}};
 const saveUser=()=>{if(!ws||!form.userName?.trim())return;const u:TeamUser={id:editingId||uid(),name:form.userName,phone:form.userPhone||"",username:form.username||form.userPhone||uid(),role:form.role||"Sales",permissions:form.role==="Admin"?["all"]:["view_leads","edit_leads"]};updateWs(w=>({...w,users:editingId?w.users.map(x=>x.id===editingId?u:x):[...w.users,u]}));setModal("");notify("Workspace user saved");};
 const exportDiagnostics=()=>{const report={generatedAt:new Date().toISOString(),application:"LMS",logs:getRecentLmsLogs()};const blob=new Blob([JSON.stringify(report,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=`lms-diagnostics-${new Date().toISOString().slice(0,10)}.json`;a.click();URL.revokeObjectURL(url);notify("Diagnostic log exported");};
 const exportJson=()=>{if(!ws)return;const blob=new Blob([serializeLeads(ws,showArchived)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=`${ws.name.replace(/\W+/g,"-")}-leads.json`;a.click();URL.revokeObjectURL(url);};
 const addAttribute=()=>{const name=prompt("Attribute name");if(!name?.trim()||!ws)return;if(ws.attributes.some(a=>a.name.toLowerCase()===name.toLowerCase())){notify("Attribute already exists");return;}updateWs(w=>({...w,attributes:[...w.attributes,{id:uid(),name:name.trim(),type:name.toLowerCase().includes("phone")?"phone":"text"}]}));};
 const addStatus=()=>{if(!ws)return;const name=prompt("Activity status name");if(!name?.trim())return;const raw=prompt("Values, separated by commas","Not contacted, Contacted, Converted");if(raw===null)return;const values=raw.split(",").map(x=>x.trim()).filter(Boolean);if(!values.length)return;const ordered=confirm("Should these values represent an ordered progression?");updateWs(w=>({...w,statuses:[...w.statuses,{id:uid(),name:name.trim(),values,ordered}]}));};
 const [pitchNameOpen,setPitchNameOpen]=useState(false);
 const [pitchName,setPitchName]=useState("");
 const addPitch=()=>{setPitchName("");setPitchNameOpen(true);};
 const savePitchName=()=>{const name=pitchName.trim();if(!ws||!name)return;updateWs(w=>({...w,pitches:[...w.pitches,{id:uid(),name,channel:activeChannel,message:activeChannel==="email"?"Hi $Name,\\n\\nI wanted to reach out about $Interested In.":"Hi $Name, ...",subject:activeChannel==="email"?"Following up about $Interested In":"",enabled:true}]}));setPitchNameOpen(false);setPitchName("");};
 const deleteLead=(lead:Lead,archive:boolean)=>{if(!ws)return;updateWs(w=>setLeadArchived(w,lead.id,archive));setSelected(null);notify(archive?"Lead archived":"Lead restored");};
 const modalClose=()=>{setModal("");setEditingId(null);setForm({});};
 return <div className={`app-shell ${sidebarSide==="right"?"side-right":""} ${themeMode==="winter"?"theme-winter":""}`} style={themeStyle}>
  {sidebar&&<aside className={`sidebar ${mobileOpen?"mobile-open":""}`} style={{width:sidebarWidth,flexBasis:sidebarWidth}}><AppSidebar page={page} setPage={setPage} setSidebar={setSidebar} setMobileOpen={setMobileOpen} setModal={setModal} notify={notify} /></aside>}
  {sidebar&&<div className={`sidebar-resizer ${sidebarResizing?"is-resizing":""}`} role="separator" aria-label="Resize sidebar" aria-orientation="vertical" aria-valuemin={200} aria-valuemax={420} aria-valuenow={sidebarWidth} tabIndex={0} onPointerDown={e=>{if(window.matchMedia("(max-width: 760px)").matches)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);setSidebarResizing(true);}} onPointerMove={resizeSidebar} onPointerUp={finishSidebarResize} onPointerCancel={finishSidebarResize} onKeyDown={e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();const direction=e.key==="ArrowRight"?1:-1;const delta=sidebarSide==="right"?-direction:direction;setSidebarWidth(w=>Math.max(200,Math.min(420,w+delta*12)));}}}/>}
  {mobileOpen&&<button className="mobile-scrim" onClick={()=>setMobileOpen(false)} aria-label="Close navigation"/>}
  <main className="main-area">
   <header className="topbar"><div className="topbar-left">{!sidebar&&<button className="icon-btn" onClick={()=>setSidebar(true)} title="Open sidebar"><Menu size={19}/></button>}<button className="mobile-menu icon-btn" onClick={()=>setMobileOpen(true)}><Menu size={19}/></button><div className="breadcrumb">LMS <ChevronRight size={13}/><span>{page}</span></div></div><div className="topbar-actions"><span className="status-dot" style={persistenceStatus==="error"?{background:"var(--danger)"}:undefined}/> <span className="saved-label" title={persistenceMessage}>{persistenceStatus==="error"?"Save failed":"All changes saved"}</span><button className="icon-btn" onClick={()=>setSidebarSide(s=>s==="left"?"right":"left")} title="Move sidebar"><ArrowLeftRight size={17}/></button><button className="icon-btn" onClick={()=>window.location.reload()} title="Refresh app" aria-label="Refresh app"><RefreshCw size={17}/></button><button className="icon-btn" onClick={()=>notify("You're all caught up")}><Bell size={17}/></button><div className="avatar small">PS</div></div></header>
   <div className="page-wrap">
    {page==="Workspace"&&<><div className="page-heading"><div><div className="eyebrow">SALES ENVIRONMENT</div><h1>Workspace</h1><p>Configure your sales engine and manage every prospect.</p></div><button className="button secondary" onClick={addWorkspace}><Plus size={16}/> New workspace</button></div>
     <section className="workspace-switcher"><div className="section-kicker">YOUR WORKSPACES</div><div className="workspace-tabs">{data.workspaces.map(w=><button key={w.id} className={w.id===data.activeId?"workspace-tab selected": "workspace-tab"} onClick={()=>setData(d=>({...d,activeId:w.id}))}>{w.name}</button>)}<button className="add-workspace" onClick={addWorkspace}><Plus size={16}/></button></div></section>
     {!ws?<div className="empty-workspace"><div className="empty-icon"><FolderKanban/></div><h2>Create your first workspace</h2><p>Each workspace is an independent sales engine with its own fields, pipeline and pitches.</p><button className="button primary" onClick={addWorkspace}><Plus size={16}/> Create workspace</button></div>:<>
     <section className="workspace-toolbar"><div className="people-strip"><div className="section-kicker">TEAM <span>{ws.users.length}</span></div><div className="people-avatars">{ws.users.slice(0,4).map(u=><span className="avatar" title={u.name} key={u.id}>{initials(u.name)}</span>)}<button className="avatar add-avatar" onClick={()=>{setEditingId(null);setForm({});setModal("user")}}><Plus size={14}/></button><button className="text-action" onClick={()=>setModal("users")}>Manage users</button></div></div><div className="toolbar-actions"><button className="button secondary" onClick={()=>setModal("pitches")}><MessageCircle size={15}/> Customise Pitch <span className="count-pill">{ws.pitches.length}</span></button><button className="button secondary" onClick={()=>setModal("json-leads")}><Upload size={15}/> Add using JSON</button><button className="button primary" onClick={()=>openLead()}><Plus size={16}/> Add Lead</button></div></section>
     <div className="channel-switcher"><div><span className="section-kicker">OUTREACH CHANNEL</span><small>Choose the channel for this workspace view</small></div><div className="channel-tabs"><button className={activeChannel==="whatsapp"?"channel-tab active":"channel-tab"} onClick={()=>setActiveChannel("whatsapp")}><MessageCircle size={15}/> WhatsApp <span>{ws.pitches.filter(p=>(p.channel||"whatsapp")==="whatsapp"&&p.enabled).length}</span></button><button className={activeChannel==="email"?"channel-tab active":"channel-tab"} onClick={()=>setActiveChannel("email")}><Inbox size={15}/> Email <span>{ws.pitches.filter(p=>p.channel==="email"&&p.enabled).length}</span></button></div></div>
     <div className="workspace-controls"><div className="control-left"><div className="searchbox"><Search size={16}/><input placeholder="Search leads..." value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button onClick={()=>setQuery("")}><X size={13}/></button>}</div><div className="control-select"><ArrowDownUp size={15}/><select value={sortStatus} onChange={e=>setSortStatus(e.target.value)}><option value="">Sort by activity</option>{ws.statuses.map(s=><option value={s.id} key={s.id}>{s.name}</option>)}</select></div>{sortStatus&&<select className="mode-select" value={sortValue} onChange={e=>setSortValue(e.target.value)}><option value="">All levels</option>{ws.statuses.find(s=>s.id===sortStatus)?.values.map(v=><option key={v}>{v}</option>)}</select>}{sortStatus&&<select className="mode-select" value={sortMode} onChange={e=>setSortMode(e.target.value as any)}><option value="strict">Strict sorting</option><option value="level">Level sorting</option></select>}<div className="control-select"><Filter size={15}/><select value={filterStatus} onChange={e=>{setFilterStatus(e.target.value);setFilterValue("")}}><option value="">All activity</option>{ws.statuses.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></div>{filterStatus&&<select className="mode-select" value={filterValue} onChange={e=>setFilterValue(e.target.value)}><option value="">All values</option>{ws.statuses.find(s=>s.id===filterStatus)?.values.map(v=><option key={v}>{v}</option>)}</select>}</div><div className="control-right"><label className="control-select" title="Filter channel-specific pitch activity"><Activity size={15}/><select aria-label="Activity filter" value={activityChannel} onChange={e=>{setActivityChannel(e.target.value);setLeadPage(0);}}><option value="all">All activity</option><option value="common">Lead changes</option>{activityChannels.map(channel=><option value={channel} key={channel}>{channel.charAt(0).toUpperCase()+channel.slice(1)} activity</option>)}</select></label><label className="control-select"><span>Show</span><select aria-label="Number of leads to show" value={leadLimit} onChange={e=>{setLeadLimit(e.target.value);setLeadPage(0);}}><option value="5">5 leads</option><option value="25">25 leads</option><option value="custom">Custom range</option><option value="all">All leads</option></select></label>{leadLimit==="custom"&&<div className="lead-range-control"><label>From <input aria-label="First lead number" type="number" min="1" max={Math.max(visibleLeads.length,1)} value={customRangeStart} onChange={e=>setCustomRangeStart(e.target.value)}/></label><label>To <input aria-label="Last lead number" type="number" min={Math.max(1,Number(customRangeStart)||1)} max={Math.max(visibleLeads.length,1)} value={customRangeEnd} onChange={e=>setCustomRangeEnd(e.target.value)}/></label></div>}<button className="icon-btn" onClick={exportJson} title="Export leads as JSON"><Download size={16}/></button><button className="icon-btn" onClick={()=>setShowArchived(v=>!v)} title="Toggle archived"><Archive size={16}/></button><span className="result-count">{visibleLeads.length} leads</span></div></div>
     <div className="lead-grid">{pagedLeads.map(lead=>{const name=leadNameAttribute?lead.values[leadNameAttribute.id]:"Untitled lead";const lastStatus=ws.statuses.map(s=>lead.statuses[s.id]).filter(Boolean).at(-1);return <article className="lead-card" key={lead.id}><button className="lead-card-main" onClick={()=>setSelected(lead)}><div className="lead-card-top"><span className="lead-initial">{initials(name)||"?"}</span><MoreHorizontal size={17}/></div><h3>{name}</h3><div className="lead-sub">{lead.values[leadPhoneAttribute?.id||""]||"No phone number"}</div><div className="lead-status-line"><span className="status-dot"/><span>{lastStatus||"No activity yet"}</span></div></button><div className="lead-card-actions">{activePitches.map(p=><button key={p.id} className="pitch-chip" title={p.name} onClick={()=>{trackPitchUse(lead,p);const body=resolvePitch(p.message,lead,ws.attributes);if(activeChannel==="email"){const a=ws.attributes.find(x=>x.type==="email"||x.name.toLowerCase()==="email");const recipient=a?lead.values[a.id]?.trim():"";if(!recipient){notify("Add an email attribute and address to this lead first");return;}window.location.href=`mailto:${encodeURIComponent(recipient)}?subject=${encodeURIComponent(resolvePitch(p.subject||"",lead,ws.attributes))}&body=${encodeURIComponent(body)}`;}else{const phone=lead.values[ws.attributes.find(a=>a.type==="phone")?.id||""]?.replace(/\\D/g,"");if(!phone){notify("Add a phone number to this lead first");return;}window.open(`https://wa.me/${phone}?text=${encodeURIComponent(body)}`,"_blank","noopener,noreferrer")}}}>{activeChannel==="email"?<Inbox size={13}/>:<MessageCircle size={13}/>}{p.name}</button>)}</div></article>})}
     {visibleLeads.length>0&&<div className="lead-pagination"><span>{leadLimit==="all"?"Showing all "+visibleLeads.length+" leads":leadLimit==="custom"?"Showing "+Math.max(1,Number(customRangeStart)||1)+"–"+Math.min(Math.max(1,Number(customRangeEnd)||1),visibleLeads.length)+" of "+visibleLeads.length:"Showing "+(leadPage*Number(leadLimit)+1)+"–"+Math.min((leadPage+1)*Number(leadLimit),visibleLeads.length)+" of "+visibleLeads.length}</span>{leadLimit!=="all"&&leadLimit!=="custom"&&<div><button className="button secondary" disabled={leadPage===0} onClick={()=>setLeadPage(page=>Math.max(0,page-1))}>Previous</button><button className="button secondary" disabled={(leadPage+1)*Number(leadLimit)>=visibleLeads.length} onClick={()=>setLeadPage(page=>page+1)}>Next</button></div>}</div>}
     {!visibleLeads.length&&<div className="empty-state"><div className="empty-icon"><Search/></div><h3>No leads found</h3><p>Try changing your search or filters, or add a new lead.</p><button className="button primary" onClick={()=>openLead()}><Plus size={15}/> Add Lead</button></div>}</div>
     </>}
    </>}
    {page==="Dashboard"&&<><div className="page-heading"><div><div className="eyebrow">OVERVIEW</div><h1>Dashboard</h1><p>A snapshot of your sales activity.</p></div></div><div className="metric-grid"><Metric label="Total leads" value={dashboardStats.total} icon={<Users/>}/><Metric label="Converted" value={dashboardStats.converted} icon={<Zap/>}/><Metric label="Team members" value={dashboardStats.team} icon={<Activity/>}/><Metric label="Active pitches" value={dashboardStats.pitches} icon={<MessageCircle/>}/></div><div className="panel"><div className="panel-title"><h2>Workspace performance</h2><span className="muted">Current workspace</span></div>{ws?.statuses.map(s=><div className="bar-row" key={s.id}><span>{s.name}</span><div className="bar-track"><div className="bar-fill" style={{width:`${Math.max(4,(dashboardStats.statusCounts[s.id]||0)/Math.max(1,dashboardStats.total)*100)}%`}}/></div><b>{dashboardStats.statusCounts[s.id]||0}</b></div>)}</div></>}
    {page==="Sheets"&&ws&&<><div className="page-heading"><div><div className="eyebrow">DATA VIEW</div><h1>Sheets</h1><p>Spreadsheet view of your current workspace leads.</p></div><button className="button secondary" onClick={exportJson}><Download size={15}/> Export JSON</button></div><div className="table-wrap"><table><thead><tr><th>Lead</th>{ws?.attributes.filter(a=>a.name.toLowerCase()!=="name").map(a=><th key={a.id}>{a.name}</th>)}{ws?.statuses.map(s=><th key={s.id}>{s.name}</th>)}</tr></thead><tbody>{pagedSheetRows.map(l=><tr key={l.id} tabIndex={0} role="button" aria-label={`Open lead ${l.values[ws?.attributes.find(a=>a.name.toLowerCase()==="name")?.id||""]||"Untitled"}`} onClick={()=>setSelected(l)} onKeyDown={event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();setSelected(l);}}}><td><b>{l.values[leadNameAttribute?.id||""]||"Untitled"}</b></td>{ws.attributes.filter(a=>a.name.toLowerCase()!=="name").map(a=><td key={a.id}>{l.values[a.id]||"—"}</td>)}{ws.statuses.map(s=><td key={s.id}><span className="badge">{l.statuses[s.id]||"—"}</span></td>)}</tr>)}</tbody></table></div>{sheetRows.length>0&&<div className="lead-pagination" aria-label="Sheets pagination"><span>Showing {sheetPage*SHEET_PAGE_SIZE+1}–{Math.min((sheetPage+1)*SHEET_PAGE_SIZE,sheetRows.length)} of {sheetRows.length}</span><div><button className="button secondary" disabled={sheetPage===0} onClick={()=>setSheetPage(page=>Math.max(0,page-1))}>Previous</button><button className="button secondary" disabled={(sheetPage+1)*SHEET_PAGE_SIZE>=sheetRows.length} onClick={()=>setSheetPage(page=>page+1)}>Next</button></div></div>}</> }
    {page==="Enquiries"&&ws&&<><div className="page-heading"><div><div className="eyebrow">INCOMING INTEREST</div><h1>Enquiries</h1><p>Review new enquiries before moving them into your sales workspace.</p></div><button className="button primary" onClick={()=>openLead()}><Plus size={15}/> Add enquiry</button></div><div className="panel"><div className="panel-title"><h2>Enquiry inbox</h2><span className="muted">{sheetRows.length} records</span></div>{pagedSheetRows.map(l=><button className="list-row" key={l.id} onClick={()=>setSelected(l)}><span className="avatar">{initials(l.values[leadNameAttribute?.id||""]||"Lead")}</span><span><b>{l.values[leadNameAttribute?.id||""]}</b><small>{l.values[leadPhoneAttribute?.id||""]||"No contact number"}</small></span><span className="list-spacer"/><span className="badge">Open</span><ChevronRight size={16}/></button>)}{sheetRows.length>0&&<div className="lead-pagination" aria-label="Enquiries pagination"><span>Showing {sheetPage*SHEET_PAGE_SIZE+1}–{Math.min((sheetPage+1)*SHEET_PAGE_SIZE,sheetRows.length)} of {sheetRows.length}</span><div><button className="button secondary" disabled={sheetPage===0} onClick={()=>setSheetPage(page=>Math.max(0,page-1))}>Previous</button><button className="button secondary" disabled={(sheetPage+1)*SHEET_PAGE_SIZE>=sheetRows.length} onClick={()=>setSheetPage(page=>page+1)}>Next</button></div></div>}</div></>}
    {page==="Leads"&&<><div className="page-heading"><div><div className="eyebrow">PROSPECT SOURCING</div><h1>Leads</h1><p>Bring prospect datasets into your sales workspaces.</p></div><button className="button primary" onClick={()=>setModal("json-leads")}><Upload size={15}/> Import dataset</button></div><div className="sourcing-grid"><div className="panel sourcing-card"><div className="sourcing-icon"><Upload/></div><h2>Import a dataset</h2><p>Bring in a JSON array of prospects. Field names are matched against the active workspace attributes.</p><button className="button secondary" onClick={()=>setModal("json-leads")}>Import JSON</button></div><div className="panel sourcing-card"><div className="sourcing-icon"><Search/></div><h2>Web prospecting</h2><p>Connect a compliant data source or scraping workflow in a later iteration. Review and respect website terms and privacy requirements.</p><button className="button secondary" onClick={()=>notify("Web prospecting connector is not part of this MVP")}>Configure source <ChevronRight size={15}/></button></div><div className="panel sourcing-card"><div className="sourcing-icon"><ClipboardList/></div><h2>Import history</h2><p>Recently imported records are stored in your current workspace.</p><b className="big-number">{ws?.leads.filter(l=>l.source==="JSON import").length||0}</b><small className="muted">JSON imported leads</small></div></div></>}
   </div>
  </main>
  {selected&&ws&&<div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setSelected(null)}}><section className="detail-panel"><div className="modal-head"><div><div className="eyebrow">LEAD PROFILE</div><h2>{selected.values[ws.attributes.find(a=>a.name.toLowerCase()==="name")?.id||""]||"Lead details"}</h2></div><button className="icon-btn" onClick={()=>setSelected(null)}><X/></button></div><div className="detail-scroll"><div className="detail-section"><h3>Attributes</h3>{ws.attributes.map(a=><div className="detail-row" key={a.id}><span>{a.name}</span><b>{selected.values[a.id]||"—"}</b></div>)}</div><div className="detail-section"><h3>Activity statuses</h3>{ws.statuses.map(s=><div className="detail-row" key={s.id}><span>{s.name}</span><b>{selected.statuses[s.id]||"Not set"}</b></div>)}</div><div className="detail-section"><h3>{activeChannel==="email"?"Email pitches":"WhatsApp pitches"}</h3><div className="detail-pitches">{ws.pitches.filter(p=>p.enabled&&(p.channel||"whatsapp")===activeChannel).map(p=><button className="button secondary" key={p.id} onClick={()=>{trackPitchUse(selected,p);const body=resolvePitch(p.message,selected,ws.attributes);if(activeChannel==="email"){const a=ws.attributes.find(x=>x.type==="email"||x.name.toLowerCase()==="email");const recipient=a?selected.values[a.id]?.trim():"";if(recipient)window.location.href=`mailto:${encodeURIComponent(recipient)}?subject=${encodeURIComponent(resolvePitch(p.subject||"",selected,ws.attributes))}&body=${encodeURIComponent(body)}`;else notify("Add an email attribute and address first");}else{const phone=selected.values[ws.attributes.find(a=>a.type==="phone")?.id||""]?.replace(/\\D/g,"");if(phone)window.open(`https://wa.me/${phone}?text=${encodeURIComponent(body)}`,"_blank");else notify("Add a phone number first")}}}>{activeChannel==="email"?<Inbox size={14}/>:<MessageCircle size={14}/>}{p.name}</button>)}</div></div></div><div className="detail-actions"><button className="button secondary" onClick={()=>{setSelected(null);openLead(selected)}}>Edit lead</button><button className="button danger" onClick={()=>deleteLead(selected,true)}><Archive size={15}/> Archive</button></div></section></div>}
  {modal&&<div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget)modalClose()}}><section className={modal==="pitches"?"modal pitch-modal":"modal"}><div className="modal-head"><div><div className="eyebrow">WORKSPACE CONFIGURATION</div><h2>{modal==="lead"?(editingId?"Edit lead":"Add lead"):modal==="json-leads"?"Import leads using JSON":modal==="user"?"Add workspace user":modal==="users"?"Workspace users":modal==="pitches"?"Customise Pitch":modal==="settings"?"Settings":"Import users using JSON"}</h2></div><button className="icon-btn" onClick={modalClose}><X/></button></div>
   {modal==="lead"&&ws&&<><div className="form-grid">{ws.attributes.map(a=><label className="field" key={a.id}><span>{a.name}{a.name.toLowerCase()==="name"?" *":""}</span><input type={a.type==="phone"?"tel":a.type==="email"?"email":a.type==="number"?"number":"text"} placeholder={`Enter ${a.name.toLowerCase()}`} value={form[a.id]||""} onChange={e=>setForm(f=>({...f,[a.id]:e.target.value}))}/></label>)}</div><div className="inline-action"><button className="text-action" onClick={addAttribute}><Plus size={14}/> Add / edit attributes</button></div><div className="divider"/><div className="modal-section-head"><h3>Activity status</h3><button className="text-action" onClick={addStatus}><Plus size={14}/> Add status</button></div>{ws.statuses.map(s=><label className="field" key={s.id}><span>{s.name}</span><select value={form[s.id]||""} onChange={e=>setForm(f=>({...f,[s.id]:e.target.value}))}><option value="">Not set</option>{s.values.map(v=><option key={v}>{v}</option>)}</select></label>)}<div className="modal-actions"><button className="button secondary" onClick={modalClose}>Cancel</button><button className="button primary" onClick={saveLead}><Check size={15}/> Save lead</button></div></>}
   {(modal==="json-leads"||modal==="json-users")&&<><p className="modal-copy">{modal==="json-leads"?"Import a JSON array of lead objects. New properties are automatically added as shared workspace fields; missing or null values stay blank.":"Each object should include name, phone, username and optional role."}</p>{modal==="json-leads"&&<><input ref={fileRef} type="file" accept=".json,application/json" style={{display:"none"}} onChange={loadJsonFile}/><div className="inline-action"><button className="button secondary" onClick={()=>fileRef.current?.click()}><Upload size={14}/> Choose JSON file</button><span className="muted">or paste JSON below</span></div></>}<textarea className="json-area" value={jsonText} onChange={e=>setJsonText(e.target.value)} placeholder={modal==="json-leads"?"[\n  {\"Name\":\"Jamie Lee\",\"Phone\":\"919876543210\",\"City\":\"Siliguri\",\"Website\":null}\n]":"[\n  {\"name\":\"Jamie Lee\",\"phone\":\"919876543210\",\"username\":\"jamie\",\"role\":\"Sales\"}\n]"}/>{modal==="json-leads"&&<div className={jsonImportPreview.state==="invalid"?"json-input-status invalid":"json-input-status"} aria-live="polite">{jsonText.length.toLocaleString()} characters · {jsonImportPreview.state==="valid"?jsonImportPreview.count.toLocaleString()+" complete records":jsonImportPreview.state==="empty"?"waiting for JSON": "JSON incomplete or invalid — "+jsonImportPreview.message}</div>}<div className="modal-actions"><button className="button secondary" onClick={modalClose}>Cancel</button><button className="button primary" onClick={importJson}><Upload size={15}/> Import JSON</button></div></>}
   {modal==="pitches"&&ws&&<><p className="modal-copy">Create reusable outreach templates for this workspace. Each pitch belongs to one channel; the Workspace view switches between channels. Use <code>$AttributeName</code> in the subject or message to insert lead data.</p><div className="pitch-channel-picker"><span>New pitch channel</span><div className="channel-tabs compact"><button className={activeChannel==="whatsapp"?"channel-tab active":"channel-tab"} onClick={()=>setActiveChannel("whatsapp")}><MessageCircle size={14}/> WhatsApp</button><button className={activeChannel==="email"?"channel-tab active":"channel-tab"} onClick={()=>setActiveChannel("email")}><Inbox size={14}/> Email</button></div></div><button className="button secondary full-button" onClick={addPitch}><Plus size={15}/> Add {activeChannel==="email"?"email":"WhatsApp"} pitch</button>{ws.pitches.map(p=><div className="pitch-editor" key={p.id}><div className="pitch-editor-head"><select className="pitch-channel-select" aria-label="Pitch channel" value={p.channel||"whatsapp"} onChange={e=>updateWs(w=>({...w,pitches:w.pitches.map(x=>x.id===p.id?{...x,channel:e.target.value as Channel}:x)}))}><option value="whatsapp">WhatsApp</option><option value="email">Email</option></select><input value={p.name} aria-label="Pitch name" onChange={e=>updateWs(w=>({...w,pitches:w.pitches.map(x=>x.id===p.id?{...x,name:e.target.value}:x)}))}/><label className="switch"><input type="checkbox" checked={p.enabled} onChange={e=>updateWs(w=>({...w,pitches:w.pitches.map(x=>x.id===p.id?{...x,enabled:e.target.checked}:x)}))}/><span/></label><button className="icon-btn danger-icon" onClick={()=>updateWs(w=>({...w,pitches:w.pitches.filter(x=>x.id!==p.id)}))}><Trash2 size={15}/></button></div>{(p.channel||"whatsapp")==="email"&&<input className="pitch-subject" value={p.subject||""} placeholder="Email subject — e.g. About $Interested In" onChange={e=>updateWs(w=>({...w,pitches:w.pitches.map(x=>x.id===p.id?{...x,subject:e.target.value}:x)}))}/>}<textarea value={p.message} aria-label="Pitch message" onChange={e=>updateWs(w=>({...w,pitches:w.pitches.map(x=>x.id===p.id?{...x,message:e.target.value}:x)}))}/><small>Variables: {ws.attributes.map(a=>"$"+a.name.replace(/\s+/g,"")).join(" · ")}</small></div>)}<div className="modal-actions"><button className="button primary" onClick={modalClose}>Done</button></div>{pitchNameOpen&&<div className="pitch-name-overlay" onMouseDown={event=>{if(event.target===event.currentTarget)setPitchNameOpen(false);}}><form className="pitch-name-dialog" onSubmit={event=>{event.preventDefault();savePitchName();}}><div className="pitch-name-eyebrow">NEW {activeChannel==="email"?"EMAIL":"WHATSAPP"} PITCH</div><h3>Name this pitch</h3><p>Give this reusable {activeChannel==="email"?"email":"WhatsApp"} template a name so you can recognise it later.</p><label htmlFor="new-pitch-name">Pitch name</label><input id="new-pitch-name" autoFocus value={pitchName} onChange={event=>setPitchName(event.target.value)} placeholder={activeChannel==="email"?"e.g. Initial email":"e.g. First outreach"} /><div className="pitch-name-actions"><button type="button" className="button secondary" onClick={()=>setPitchNameOpen(false)}>Cancel</button><button type="submit" className="button primary" disabled={!pitchName.trim()}>Create pitch</button></div></form></div>}</>}
   {modal==="user"&&<><div className="form-grid"><label className="field"><span>Employee name *</span><input value={form.userName||""} onChange={e=>setForm(f=>({...f,userName:e.target.value}))} placeholder="Full name"/></label><label className="field"><span>Phone number</span><input value={form.userPhone||""} onChange={e=>setForm(f=>({...f,userPhone:e.target.value}))} placeholder="+91..."/></label><label className="field"><span>Username</span><input value={form.username||""} onChange={e=>setForm(f=>({...f,username:e.target.value}))} placeholder="Login username"/></label><label className="field"><span>Role</span><select value={form.role||"Sales"} onChange={e=>setForm(f=>({...f,role:e.target.value}))}><option>Sales</option><option>Admin</option><option>Manager</option></select></label></div><p className="hint-box">This MVP stores team profiles locally. Login credentials and server-enforced permissions require the authentication/backend phase.</p><div className="modal-actions"><button className="button secondary" onClick={modalClose}>Cancel</button><button className="button primary" onClick={saveUser}>Save user</button></div></>}
   {modal==="users"&&ws&&<><div className="users-list">{ws.users.map(u=><div className="user-row" key={u.id}><span className="avatar">{initials(u.name)}</span><span><b>{u.name}</b><small>{u.username} · {u.role}</small></span><button className="icon-btn" onClick={()=>{setEditingId(u.id);setForm({userName:u.name,userPhone:u.phone,username:u.username,role:u.role});setModal("user")}}>Edit</button><button className="icon-btn danger-icon" onClick={()=>updateWs(w=>({...w,users:w.users.filter(x=>x.id!==u.id)}))}><Trash2 size={15}/></button></div>)}</div><div className="modal-actions split"><button className="button secondary" onClick={()=>setModal("json-users")}><Upload size={14}/> Import JSON</button><button className="button primary" onClick={()=>{setEditingId(null);setForm({});setModal("user")}}><Plus size={15}/> Add user</button></div></>}
   {modal==="settings"&&<>
    <div className="settings-tabs"><button className={settingsTab==="themes"?"settings-tab active":"settings-tab"} onClick={()=>setSettingsTab("themes")}><Sparkles size={14}/> Themes</button><button className={settingsTab==="configurations"?"settings-tab active":"settings-tab"} onClick={()=>setSettingsTab("configurations")}><Settings2 size={14}/> Configurations</button></div>
    {settingsTab==="themes"&&<>
     <p className="modal-copy">Choose a preset, then adjust the core colours. Related interface shades are automatically derived, so one edit updates the whole colour family while preserving depth and contrast.</p>
     <div className="theme-preset-grid">
      <button className={`theme-preset-card ${themeMode==="original"?"selected":""}`} onClick={()=>setThemeMode("original")}><span className="theme-swatch original-swatch"><i/><i/><i/></span><b>Original</b><small>Charcoal · olive · lime</small></button>
      <button className={`theme-preset-card ${themeMode==="winter"?"selected":""}`} onClick={()=>setThemeMode("winter")}><span className="theme-swatch winter-swatch"><i/><i/><i/></span><b>Snowfall</b><small>Snow white · ice blue · navy</small></button>
      <button className={`theme-preset-card ${themeMode==="custom"?"selected":""}`} onClick={()=>setThemeMode("custom")}><span className="theme-swatch custom-swatch"><i/><i/><i/></span><b>Custom</b><small>Your own core palette</small></button>
     </div>
     <div className="theme-editor-heading"><div><b>Core colours</b><small>10 controls · related shades update automatically</small></div><button className="text-action" onClick={resetCustomTheme}>Reset palette</button></div>
     <div className="theme-colour-grid core-theme-grid">{Object.keys(CORE_THEME_COLORS).map(key=>{const current=themeColors[key]||CORE_THEME_COLORS[key as keyof typeof CORE_THEME_COLORS];const picker=current.length===4?"#"+current[1]+current[1]+current[2]+current[2]+current[3]+current[3]:current.length===5?"#"+current[1]+current[1]+current[2]+current[2]+current[3]+current[3]:current.length===9?current.slice(0,7):current;return <label className="theme-colour-item" key={key}><input type="color" value={picker} onChange={e=>{const alpha=current.length===9?current.slice(7):current.length===5?current[4].repeat(2):"";updateThemeColor(key,e.target.value+alpha)}}/><span><b>{key.replace(/([A-Z])/g," $1").replace(/^./,c=>c.toUpperCase())}</b><small>{current.toUpperCase()}</small></span></label>})}</div>
     <p className="theme-editor-note">Background, surfaces, text, accents and danger colours each control a family of related shades. Lighter and darker variants are generated automatically.</p>
    </>}
    {settingsTab==="configurations"&&<>
     <div className="configuration-section"><div className="configuration-title"><div><b>Supabase</b><small>Connect this LMS instance to your Supabase project.</small></div><span className={supabaseConfigured?"connection-pill configured":"connection-pill"}>{supabaseConfigured?"Configured":"Not configured"}</span></div>
      <p className="modal-copy">Enter your project URL and browser-safe publishable key. Saving activates Supabase authentication on this browser; users must sign in before accessing the app. Lead, workspace and team data remain local until the separate data-sync implementation is completed.</p>
      <label className="field"><span>Project URL</span><input type="url" placeholder="https://your-project.supabase.co" value={supabaseConfig.url} onChange={e=>{setSupabaseConfig(c=>({...c,url:e.target.value}));setSupabaseStatus("idle");setSupabaseMessage("");}}/></label>
      <label className="field"><span>Publishable key (or legacy anon key)</span><input type="password" autoComplete="off" placeholder="sb_publishable_..." value={supabaseConfig.publishableKey} onChange={e=>{setSupabaseConfig(c=>({...c,publishableKey:e.target.value}));setSupabaseStatus("idle");setSupabaseMessage("");}}/></label>
      <p className="configuration-warning">Never paste a secret key or service_role key here. Those keys bypass Row Level Security and must stay on a trusted server.</p>
      {supabaseMessage&&<p className={supabaseStatus==="error"?"configuration-result error":"configuration-result"}>{supabaseMessage}</p>}
      <div className="configuration-actions"><button className="button secondary" disabled={!supabaseConfig.url.trim()||!supabaseConfig.publishableKey.trim()||supabaseStatus==="testing"} onClick={async()=>{setSupabaseStatus("testing");setSupabaseMessage("Checking Supabase project…");const result=await testSupabaseConnection(supabaseConfig);setSupabaseStatus(result.ok?"connected":"error");setSupabaseMessage(result.message);}}>{supabaseStatus==="testing"?"Testing…":"Test connection"}</button><button className="button primary" disabled={!supabaseConfig.url.trim()||!supabaseConfig.publishableKey.trim()} onClick={()=>{const next={url:supabaseConfig.url.trim().replace(/\/$/,""),publishableKey:supabaseConfig.publishableKey.trim()};const existing=readStoredValue("lms-supabase-config");if(existing&&existing!==JSON.stringify(next)&&!confirm("Replace the currently saved Supabase project configuration? This changes the target project for future integration. No database records will be migrated."))return;if(!writeStoredValue("lms-supabase-config",JSON.stringify(next))){setSupabaseStatus("error");setSupabaseMessage("Browser storage is unavailable. Supabase configuration was not saved.");return;}window.dispatchEvent(new Event("lms-supabase-config-changed"));setSupabaseConfig(next);setSupabaseStatus("idle");setSupabaseMessage("Supabase configuration saved. Authentication will activate for this browser.");notify("Supabase configuration saved");}}>Save configuration</button></div>
      {supabaseConfigured&&<button className="button danger configuration-remove" onClick={()=>{if(!confirm("Disconnect this Supabase project from this browser? This only removes the saved connection details; it does not delete anything in Supabase."))return;if(!removeStoredValue("lms-supabase-config")){setSupabaseStatus("error");setSupabaseMessage("Browser storage is unavailable. Supabase configuration could not be removed.");return;}window.dispatchEvent(new Event("lms-supabase-config-changed"));setSupabaseConfig({url:"",publishableKey:""});setSupabaseStatus("idle");setSupabaseMessage("");notify("Supabase configuration removed");}}>Disconnect Supabase</button>}
     </div>
     <div className="hint-box">Connection status only checks that the project URL and API key can reach Supabase Auth. It does not verify database tables, permissions, RLS policies, or data synchronisation.</div>
     <div className="configuration-section"><div className="configuration-title"><div><b>Application diagnostics</b><small>Export recent, privacy-filtered application errors for troubleshooting.</small></div></div><p className="modal-copy">The in-memory diagnostic buffer holds at most 100 recent events and is cleared when this page is reloaded. Logs are not sent to a third party.</p><button className="button secondary" onClick={exportDiagnostics}>Export diagnostic log</button></div>
    </>}
    <div className="divider"/>
    <p className="modal-copy">LMS data is currently stored locally in this browser. Resetting demo data is separate from Supabase configuration.</p>
    <div className="modal-actions"><button className="button primary" onClick={modalClose}>Close</button></div>
   </>}
  </section></div>}
   <MobileQuickActions open={mobileToolsOpen} setOpen={setMobileToolsOpen} openLead={() => openLead()} setModal={setModal} setPage={setPage} />
  {toast&&<div className="toast"><Check size={15}/>{toast}</div>}
 </div>;
}

export default App;
