import { Columns3, FolderKanban, Inbox, LayoutDashboard, Search } from "lucide-react";

export const navItems = [
  ["Workspace", FolderKanban],
  ["Dashboard", LayoutDashboard],
  ["Sheets", Columns3],
  ["Enquiries", Inbox],
  ["Leads", Search],
] as const;
