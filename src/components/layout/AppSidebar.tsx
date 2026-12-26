import { ChevronLeft, CircleHelp, MoreHorizontal, Settings2 } from "lucide-react";
import { navItems } from "../../config/navigation";

interface AppSidebarProps {
  page: string;
  setPage: (page: string) => void;
  setSidebar: (visible: boolean) => void;
  setMobileOpen: (visible: boolean) => void;
  setModal: (modal: string) => void;
  notify: (message: string) => void;
}

export function AppSidebar({ page, setPage, setSidebar, setMobileOpen, setModal, notify }: AppSidebarProps) {
  return <><div className="brand"><div className="brand-mark">L</div><div><b>LMS</b><small>SALES OPERATIONS</small></div><button className="icon-btn collapse" onClick={()=>setSidebar(false)} title="Close sidebar"><ChevronLeft size={17}/></button></div><div className="nav-label">WORKSPACE</div><nav>{navItems.map(([label,Icon])=><button key={label} className={`nav-item ${page===label?"active":""}`} onClick={()=>{setPage(label);setMobileOpen(false)}}><Icon size={17}/><span>{label}</span>{label==="Leads"&&<span className="nav-count">02</span>}</button>)}</nav><div className="sidebar-bottom"><div className="workspace-mini"><div className="avatar">PS</div><div><b>Personal workspace</b><small>Owner account</small></div><MoreHorizontal size={16}/></div><div className="sidebar-links"><button onClick={()=>setModal("settings")}><Settings2 size={16}/> Settings</button><button onClick={()=>notify("Help centre coming soon")}><CircleHelp size={16}/> Help</button></div><div className="sidebar-foot">LOCAL MVP · DATA STAYS IN THIS BROWSER</div></div></>;
}
