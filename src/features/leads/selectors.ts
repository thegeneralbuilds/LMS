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
  activityChannel?: string;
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

    if (activityChannel !== "all" && activityChannel !== "common") {\n      const hasChannelActivity = (lead.activity ?? []).some((event) => event.kind === "pitch_clicked" && event.channel === activityChannel);\n      const hasCommonActivity = (lead.activity ?? []).some((event) => event.kind === "created" || event.kind === "updated");\n      if (!hasChannelActivity && !hasCommonActivity) continue;\n    } else if (activityChannel === "common" && !(lead.activity ?? []).some((event) => event.kind === "created" || event.kind === "updated")) {\n      continue;\n    }\n\n    if (normalizedQuery) {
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

  if (!status || target < 0) {
    rows.sort((a, b) => {
      const aIndex = statusOrder?.get(a.statuses[sortStatus] || "") ?? -1;
      const bIndex = statusOrder?.get(b.statuses[sortStatus] || "") ?? -1;
      if (status && target < 0 && bIndex !== aIndex) return bIndex - aIndex;\n      const aLatest = (a.activity ?? []).reduce((latest, event) => Math.max(latest, Date.parse(event.at) || 0), Date.parse(a.createdAt) || 0);\n      const bLatest = (b.activity ?? []).reduce((latest, event) => Math.max(latest, Date.parse(event.at) || 0), Date.parse(b.createdAt) || 0);\n      return bLatest - aLatest || b.createdAt.localeCompare(a.createdAt);
    });
  }
  return rows;
}
