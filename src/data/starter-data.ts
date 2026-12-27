import type { AppData } from "../types/domain";

// Empty first-run workspace: schema defaults only, with no sample records or users.
export const starter: AppData = {
  activeId: "ws-main",
  workspaces: [{
    id: "ws-main",
    name: "My Workspace",
    attributes: [
      { id: "a-name", name: "Name", type: "text" },
      { id: "a-phone", name: "Phone", type: "phone" },
      { id: "a-email", name: "Email", type: "email" },
    ],
    statuses: [
      { id: "s-contact", name: "Contact stage", values: ["Not contacted", "Contacted", "Qualified", "Converted"], ordered: true },
    ],
    pitches: [],
    leads: [],
    users: [],
  }],
};
