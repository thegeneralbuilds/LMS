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

  let rows = workspace.leads.filter((lead) => showArchived ? Boolean(lead.archived) : !lead.archived);

  const normalizedQuery = query.trim().toLocaleLowerCase();
  if (normalizedQuery) {
    rows = rows.filter((lead) => {
      const searchable = [
        ...Object.values(lead.values),
        ...Object.values(lead.statuses),
        lead.source ?? "",
        lead.id,
      ];
      return searchable.some((value) => value.toLocaleLowerCase().includes(normalizedQuery));
    });
  }

  if (filterStatus && filterValue) {
    rows = rows.filter((lead) => lead.statuses[filterStatus] === filterValue);
  }

  if (sortStatus) {
    const status = workspace.statuses.find((item) => item.id === sortStatus);
    if (status) {
      const target = status.values.indexOf(sortValue);
      if (sortValue && target >= 0) {
        rows = rows.filter((lead) => {
          const index = status.values.indexOf(lead.statuses[sortStatus] || "");
          return sortMode === "strict"
            ? index === target
            : status.ordered ? index >= target : index === target;
        });
      } else {
        rows = [...rows].sort((a, b) => {
          const aIndex = status.values.indexOf(a.statuses[sortStatus] || "");
          const bIndex = status.values.indexOf(b.statuses[sortStatus] || "");
          return bIndex - aIndex || a.createdAt.localeCompare(b.createdAt);
        });
      }
    }
  }

  return rows;
}
