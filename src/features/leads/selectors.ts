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

/**
 * Derives the visible lead set without allocating multiple intermediate
 * searchable arrays for every row. This remains synchronous and deterministic.
 */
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
  if (!workspace?.leads.length) return [];

  const normalizedQuery = query.trim().toLocaleLowerCase();
  const status = sortStatus ? workspace.statuses.find((item) => item.id === sortStatus) : undefined;
  const target = status && sortValue ? status.values.indexOf(sortValue) : -1;
  const statusOrder = status ? new Map(status.values.map((value, index) => [value, index])) : null;

  const rows: Lead[] = [];
  for (const lead of workspace.leads) {
    if (showArchived ? !lead.archived : Boolean(lead.archived)) continue;
    if (filterStatus && filterValue && lead.statuses[filterStatus] !== filterValue) continue;

    if (normalizedQuery) {
      const searchable = Object.values(lead.values).join("\n") + "\n" +
        Object.values(lead.statuses).join("\n") + "\n" +
        (lead.source ?? "") + "\n" + lead.id;
      if (!searchable.toLocaleLowerCase().includes(normalizedQuery)) continue;
    }

    if (status && target >= 0) {
      const index = statusOrder?.get(lead.statuses[sortStatus] || "") ?? -1;
      if (sortMode === "strict" ? index !== target : status.ordered ? index < target : index !== target) continue;
    }
    rows.push(lead);
  }

  if (status && target < 0) {
    rows.sort((a, b) => {
      const aIndex = statusOrder?.get(a.statuses[sortStatus] || "") ?? -1;
      const bIndex = statusOrder?.get(b.statuses[sortStatus] || "") ?? -1;
      return bIndex - aIndex || a.createdAt.localeCompare(b.createdAt);
    });
  }
  return rows;
}
