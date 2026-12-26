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
  return    <div className="page-wrap">;
}
