import { BarChart3, MessageCircle, Plus, Sparkles, Upload, X } from "lucide-react";
import type { Dispatch, SetStateAction } from "react";

interface MobileQuickActionsProps {
  open: boolean;
  setOpen: Dispatch<SetStateAction<boolean>>;
  openLead: () => void;
  setModal: (modal: string) => void;
  setPage: (page: string) => void;
}

export function MobileQuickActions({ open, setOpen, openLead, setModal, setPage }: MobileQuickActionsProps) {
  return (
    <div className="mobile-quick-widget">
      {open && <div className="mobile-quick-menu" role="group" aria-label="Quick actions">
        <button onClick={() => { setOpen(false); openLead(); }}><Plus size={16}/> Add lead</button>
        <button onClick={() => { setOpen(false); setModal("json-leads"); }}><Upload size={16}/> Import JSON</button>
        <button onClick={() => { setOpen(false); setModal("pitches"); }}><MessageCircle size={16}/> Customise pitches</button>
        <button onClick={() => { setOpen(false); setPage("Dashboard"); }}><BarChart3 size={16}/> Dashboard</button>
      </div>}
      <button className={`mobile-quick-trigger ${open ? "is-open" : ""}`} onClick={() => setOpen((value) => !value)} aria-label={open ? "Close quick actions" : "Open quick actions"} aria-expanded={open}>
        {open ? <X size={21}/> : <Sparkles size={21}/>}
      </button>
    </div>
  );
}
