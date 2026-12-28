import type { AppData, Attribute, Lead, Pitch, Status, TeamUser, Workspace } from "../../types/domain";
import { LmsDataError } from "./contracts";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isString = (value: unknown): value is string => typeof value === "string";
const isStringRecord = (value: unknown): value is Record<string, string> =>
  isRecord(value) && Object.values(value).every(isString);

function assertArray<T>(value: unknown, predicate: (item: unknown) => item is T, label: string): asserts value is T[] {
  if (!Array.isArray(value) || !value.every(predicate)) {
    throw new LmsDataError("INVALID_DATA", `Stored LMS data contains an invalid ${label} collection.`);
  }
}

const isAttribute = (value: unknown): value is Attribute =>
  isRecord(value) && isString(value.id) && isString(value.name) &&
  ["text", "phone", "email", "number"].includes(String(value.type));

const isStatus = (value: unknown): value is Status =>
  isRecord(value) && isString(value.id) && isString(value.name) &&
  Array.isArray(value.values) && value.values.every(isString) && typeof value.ordered === "boolean";

const isPitch = (value: unknown): value is Pitch =>
  isRecord(value) && isString(value.id) && isString(value.name) &&
  isString(value.message) && typeof value.enabled === "boolean" &&
  (value.channel === undefined || isString(value.channel)) &&
  (value.subject === undefined || isString(value.subject));

const isLead = (value: unknown): value is Lead =>
  isRecord(value) && isString(value.id) && isStringRecord(value.values) &&
  isStringRecord(value.statuses) && isString(value.createdAt) &&
  (value.archived === undefined || typeof value.archived === "boolean") &&
  (value.source === undefined || isString(value.source)) &&
  (value.activity === undefined || (Array.isArray(value.activity) && value.activity.every((item) => isRecord(item) && isString(item.id) && isString(item.at) && ["created", "updated", "pitch_clicked"].includes(String(item.kind)) && (item.channel === undefined || isString(item.channel)) && (item.pitchId === undefined || isString(item.pitchId)))));

const isTeamUser = (value: unknown): value is TeamUser =>
  isRecord(value) && isString(value.id) && isString(value.name) &&
  isString(value.phone) && isString(value.username) && isString(value.role) &&
  Array.isArray(value.permissions) && value.permissions.every(isString);

const isWorkspace = (value: unknown): value is Workspace => {
  if (!isRecord(value) || !isString(value.id) || !isString(value.name)) return false;
  try {
    assertArray(value.attributes, isAttribute, "attribute");
    assertArray(value.statuses, isStatus, "status");
    assertArray(value.pitches, isPitch, "pitch");
    assertArray(value.leads, isLead, "lead");
    assertArray(value.users, isTeamUser, "team user");
    return true;
  } catch {
    return false;
  }
};

export function validateAppData(value: unknown): AppData {
  if (!isRecord(value) || !(value.activeId === null || isString(value.activeId))) {
    throw new LmsDataError("INVALID_DATA", "Stored LMS data has an invalid workspace selection.");
  }
  assertArray(value.workspaces, isWorkspace, "workspace");
  const ids = new Set(value.workspaces.map((workspace) => workspace.id));
  if (value.activeId !== null && !ids.has(value.activeId)) {
    throw new LmsDataError("INVALID_DATA", "The selected workspace does not exist in stored LMS data.");
  }
  return value as unknown as AppData;
}
