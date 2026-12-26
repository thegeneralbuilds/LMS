import type { Lead, Workspace } from "../../types/domain";

export type LeadSortMode = "strict" | "level";

interface LeadSelectionOptions {
  workspace: Workspace | null;
  showArchived: boolean;
  query: string;
  filterStatus: string;
  filterValue: string;
  sortStatus: string;
  sortValue: string;
  sortMode: LeadSortMode;
}

export function selectVisibleLeads({
  workspace,
  showArchived,
  query,
  filterStatus,
  filterValue,
  sortStatus,
  sortValue,
  sortMode,
}: LeadSelectionOptions): Lead[] {
  if (!workspace) return [];

  let rows = [...workspace.leads.filter((lead) =>
    showArchived ? lead.archived : !lead.archived
  )];

  if (query.trim()) {
    const normalizedQuery = query.toLowerCase();
    rows = rows.filter((lead) =>
      Object.values(lead.values).some((value) =>
        value.toLowerCase().includes(normalizedQuery)
      )
    );
  }

  if (filterStatus && filterValue) {
    rows = rows.filter((lead) => lead.statuses[filterStatus] === filterValue);
  }

  if (sortStatus) {
    const status = workspace.statuses.find((item) => item.id === sortStatus);
    const target = status?.values.indexOf(sortValue) ?? -1;

    if (sortValue && target >= 0) {
      rows = rows.filter((lead) => {
        const index = status?.values.indexOf(lead.statuses[sortStatus] || "") ?? -1;
        return sortMode === "strict"
          ? index === target
          : status?.ordered
            ? index >= target
            : index === target;
      });
    } else {
      const indexOf = (lead: Lead) =>
        status?.values.indexOf(lead.statuses[sortStatus] || "") ?? -1;
      rows.sort((a, b) => indexOf(b) - indexOf(a));
    }
  }

  return rows;
}
