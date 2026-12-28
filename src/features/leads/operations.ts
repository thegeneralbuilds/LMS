import type { Attribute, Lead, Workspace } from "../../types/domain";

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

const normalizeKey = (value: string) => value.trim().toLocaleLowerCase();
const RESERVED_IMPORT_KEYS = new Set(["id", "createdat", "archived", "source"]);

function toImportString(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return JSON.stringify(value);
}

function inferAttributeType(name: string): Attribute["type"] {
  const key = normalizeKey(name);
  if (/e-?mail/.test(key)) return "email";
  if (/phone|mobile|telephone|whatsapp|contact number/.test(key)) return "phone";
  if (/rating|review count|count|employees|staff|year|price|amount|revenue/.test(key)) return "number";
  return "text";
}

export function buildLead(workspace: Workspace, input: LeadInput, id: string, now = new Date().toISOString()): Lead {
  const values: Record<string, string> = {};
  const statuses: Record<string, string> = {};
  for (const attribute of workspace.attributes) values[attribute.id] = String(input.values[attribute.id] ?? "").trim();
  for (const status of workspace.statuses) {
    const selected = String(input.statuses[status.id] ?? "").trim();
    if (selected && !status.values.includes(selected)) {
      throw new LeadValidationError('"' + selected + '" is not a valid value for ' + status.name + ".");
    }
    statuses[status.id] = selected;
  }
  const nameAttribute = workspace.attributes.find((attribute) => normalizeKey(attribute.name) === "name");
  if (!nameAttribute || !values[nameAttribute.id]) {
    throw new LeadValidationError("A lead name is required. Include a Name field in every record or add a Name attribute.");
  }
  return { id, values, statuses, createdAt: now, activity: [{ id: id + "-created", at: now, kind: "created" }] };
}

export function upsertLead(workspace: Workspace, input: LeadInput, id: string, now?: string): Workspace {
  const lead = buildLead(workspace, input, id, now);
  const exists = workspace.leads.some((item) => item.id === id);
  return {
    ...workspace,
    leads: exists
      ? workspace.leads.map((item) => item.id === id ? { ...item, values: lead.values, statuses: lead.statuses, activity: [...(item.activity ?? []), { id: id + "-updated-" + (now ?? new Date().toISOString()), at: now ?? new Date().toISOString(), kind: "updated" as const }].slice(-100) } : item)
      : [lead, ...workspace.leads],
  };
}

export function setLeadArchived(workspace: Workspace, leadId: string, archived: boolean): Workspace {
  if (!workspace.leads.some((lead) => lead.id === leadId)) return workspace;
  return { ...workspace, leads: workspace.leads.map((lead) => lead.id === leadId ? { ...lead, archived } : lead) };
}

function getRecordValue(row: Record<string, unknown>, label: string): unknown {
  const key = Object.keys(row).find((candidate) => normalizeKey(candidate) === normalizeKey(label));
  return key === undefined ? undefined : row[key];
}

export function mapImportedLead(record: unknown, workspace: Workspace, id: string, now = new Date().toISOString()): Lead {
  if (typeof record !== "object" || record === null || Array.isArray(record)) {
    throw new LeadValidationError("Each imported lead must be a JSON object.");
  }
  const row = record as Record<string, unknown>;
  const values: Record<string, string> = {};
  const statuses: Record<string, string> = {};
  for (const attribute of workspace.attributes) values[attribute.id] = toImportString(getRecordValue(row, attribute.name));
  for (const status of workspace.statuses) {
    const value = toImportString(getRecordValue(row, status.name));
    if (value && !status.values.includes(value)) {
      throw new LeadValidationError('"' + value + '" is not a valid value for ' + status.name + ".");
    }
    statuses[status.id] = value;
  }
  const lead = buildLead(workspace, { values, statuses }, id, now);
  const source = toImportString(getRecordValue(row, "source"));
  const createdAt = toImportString(getRecordValue(row, "createdAt"));
  const archivedValue = getRecordValue(row, "archived");
  const archived = archivedValue === true || String(archivedValue).toLowerCase() === "true";
  return {
    ...lead,
    ...(createdAt && !Number.isNaN(Date.parse(createdAt)) ? { createdAt } : {}),
    ...(archived ? { archived: true } : {}),
    source: source || "JSON import",
  };
}

/**
 * Schema-on-write import: unknown JSON properties become workspace attributes.
 * Every lead shares that workspace schema; missing/null values are stored blank.
 */
export function importLeadRecords(workspace: Workspace, records: unknown[], createId: () => string) {
  if (records.length > 5000) throw new LeadValidationError("Import is limited to 5,000 leads per batch.");
  if (!records.length) throw new LeadValidationError("The JSON array is empty.");
  const rows = records.map((record, index) => {
    if (typeof record !== "object" || record === null || Array.isArray(record)) {
      throw new LeadValidationError("Record " + (index + 1) + ": each imported lead must be a JSON object.");
    }
    return record as Record<string, unknown>;
  });

  const existingNames = new Set(workspace.attributes.map((attribute) => normalizeKey(attribute.name)));
  const statusNames = new Set(workspace.statuses.map((status) => normalizeKey(status.name)));
  const discovered = new Map<string, string>();
  for (const row of rows) {
    for (const rawName of Object.keys(row)) {
      const name = rawName.trim();
      const key = normalizeKey(name);
      if (!name || RESERVED_IMPORT_KEYS.has(key) || statusNames.has(key) || existingNames.has(key)) continue;
      if (!discovered.has(key)) discovered.set(key, name);
    }
  }

  const dynamicAttributes: Attribute[] = Array.from(discovered.values()).map((name) => ({
    id: createId(),
    name,
    type: inferAttributeType(name),
  }));
  const importWorkspace: Workspace = { ...workspace, attributes: [...workspace.attributes, ...dynamicAttributes] };
  const imported = rows.map((row, index) => {
    try {
      return mapImportedLead(row, importWorkspace, createId());
    } catch (error) {
      if (error instanceof LeadValidationError) {
        throw new LeadValidationError("Record " + (index + 1) + ": " + error.message);
      }
      throw error;
    }
  });
  const existingIds = new Set(workspace.leads.map((lead) => lead.id));
  if (imported.some((lead) => existingIds.has(lead.id))) {
    throw new LeadValidationError("The import generated a duplicate lead identifier. Please retry.");
  }
  return { ...importWorkspace, leads: [...imported, ...workspace.leads] };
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
