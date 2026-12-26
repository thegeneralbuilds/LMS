import type { Lead, Workspace } from "../../types/domain";

export type LeadInput = {
  values: Record<string, string>;
  statuses: Record<string, string>;
};

export class LeadValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LeadValidationError";
  }
}

export function buildLead(workspace: Workspace, input: LeadInput, id: string, now = new Date().toISOString()): Lead {
  const values: Record<string, string> = {};
  const statuses: Record<string, string> = {};

  for (const attribute of workspace.attributes) {
    values[attribute.id] = String(input.values[attribute.id] ?? "").trim();
  }
  for (const status of workspace.statuses) {
    const selected = String(input.statuses[status.id] ?? "").trim();
    if (selected && !status.values.includes(selected)) {
      throw new LeadValidationError(`"${selected}" is not a valid value for ${status.name}.`);
    }
    statuses[status.id] = selected;
  }

  const nameAttribute = workspace.attributes.find((attribute) => attribute.name.trim().toLowerCase() === "name");
  if (!nameAttribute || !values[nameAttribute.id]) {
    throw new LeadValidationError("A lead name is required. Add a Name attribute or provide a name.");
  }

  return { id, values, statuses, createdAt: now };
}

export function upsertLead(workspace: Workspace, input: LeadInput, id: string, now?: string): Workspace {
  const lead = buildLead(workspace, input, id, now);
  const exists = workspace.leads.some((item) => item.id === id);
  return {
    ...workspace,
    leads: exists
      ? workspace.leads.map((item) => item.id === id ? { ...item, values: lead.values, statuses: lead.statuses } : item)
      : [lead, ...workspace.leads],
  };
}

export function setLeadArchived(workspace: Workspace, leadId: string, archived: boolean): Workspace {
  if (!workspace.leads.some((lead) => lead.id === leadId)) return workspace;
  return {
    ...workspace,
    leads: workspace.leads.map((lead) => lead.id === leadId ? { ...lead, archived } : lead),
  };
}

export function mapImportedLead(record: unknown, workspace: Workspace, id: string, now = new Date().toISOString()): Lead {
  if (typeof record !== "object" || record === null || Array.isArray(record)) {
    throw new LeadValidationError("Each imported lead must be a JSON object.");
  }
  const row = record as Record<string, unknown>;
  const findValue = (label: string): string => {
    const key = Object.keys(row).find((candidate) => candidate.trim().toLowerCase() === label.trim().toLowerCase());
    const value = key ? row[key] : "";
    return value === null || value === undefined ? "" : String(value).trim();
  };
  const values: Record<string, string> = {};
  const statuses: Record<string, string> = {};
  for (const attribute of workspace.attributes) values[attribute.id] = findValue(attribute.name);
  for (const status of workspace.statuses) {
    const value = findValue(status.name);
    if (value && !status.values.includes(value)) {
      throw new LeadValidationError(`"${value}" is not a valid value for ${status.name}.`);
    }
    statuses[status.id] = value;
  }
  const lead = buildLead(workspace, { values, statuses }, id, now);
  const source = findValue("source");
  const createdAt = findValue("createdAt");
  const archived = row.archived === true || String(row.archived).toLowerCase() === "true";
  return {
    ...lead,
    ...(createdAt && !Number.isNaN(Date.parse(createdAt)) ? { createdAt } : {}),
    ...(archived ? { archived: true } : {}),
    source: source || "JSON import",
  };
}

export function importLeadRecords(workspace: Workspace, records: unknown[], createId: () => string) {
  if (records.length > 5000) throw new LeadValidationError("Import is limited to 5,000 leads per batch.");
  const imported = records.map((record) => mapImportedLead(record, workspace, createId()));
  const existingIds = new Set(workspace.leads.map((lead) => lead.id));
  if (imported.some((lead) => existingIds.has(lead.id))) {
    throw new LeadValidationError("The import generated a duplicate lead identifier. Please retry.");
  }
  return { ...workspace, leads: [...imported, ...workspace.leads] };
}

export function serializeLeads(workspace: Workspace, archivedOnly = false): string {
  const rows = workspace.leads
    .filter((lead) => archivedOnly ? Boolean(lead.archived) : !lead.archived)
    .map((lead) => ({
      id: lead.id,
      ...Object.fromEntries(workspace.attributes.map((attribute) => [attribute.name, lead.values[attribute.id] ?? ""])),
      ...Object.fromEntries(workspace.statuses.map((status) => [status.name, lead.statuses[status.id] ?? ""])),
      createdAt: lead.createdAt,
      ...(lead.archived ? { archived: true } : {}),
      ...(lead.source ? { source: lead.source } : {}),
    }));
  return JSON.stringify(rows, null, 2);
}
