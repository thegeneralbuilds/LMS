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

function latestActivity(lead: Lead): number {
  return (lead.activity ?? []).reduce(
    (latest, event) => Math.max(latest, Date.parse(event.at) || 0),
    Date.parse(lead.createdAt) || 0,
  );
}

/** Selects leads by shared lead changes and optionally channel-specific pitch activity. */
export function selectVisibleLeads({
  workspace,
  showArchived,
  query,
  filterStatus,
  filterValue,
  sortStatus,
  sortValue,
  sortMode,
  activityChannel = "all",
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

    if (activityChannel === "common") {
      if (!(lead.activity ?? []).some((event) => event.kind === "created" || event.kind === "updated")) continue;
    } else if (activityChannel !== "all") {
      const hasChannelActivity = (lead.activity ?? []).some(
        (event) => event.kind === "pitch_clicked" && event.channel === activityChannel,
      );
      const hasCommonActivity = (lead.activity ?? []).some(
        (event) => event.kind === "created" || event.kind === "updated",
      );
      if (!hasChannelActivity && !hasCommonActivity) continue;
    }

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

  rows.sort((a, b) => {
    if (status && target < 0) {
      const aIndex = statusOrder?.get(a.statuses[sortStatus] || "") ?? -1;
      const bIndex = statusOrder?.get(b.statuses[sortStatus] || "") ?? -1;
      if (bIndex !== aIndex) return bIndex - aIndex;
    }
    return latestActivity(b) - latestActivity(a) || b.createdAt.localeCompare(a.createdAt);
  });
  return rows;
}
