import { addEntity } from "../data/mutations";
import { activeFrameworkFields } from "./framework-fields";
import { frameworkViewState } from "./framework-scope";
import { migrateLegacyFieldReferences } from "./state-migrations";
import {
  cloneState,
  type EntityStatus,
  type EntityType,
  type FieldType,
  type SchemaField,
  type SyncrelEntity,
  type SyncrelState,
} from "./types";

const BASE_HEADERS = ["id", "type", "name", "status", "doc", "positionX", "positionY"] as const;
const BASE_HEADER_SET = new Set<string>(BASE_HEADERS);
const ENTITY_TYPES: EntityType[] = ["goal", "actor", "impact", "feature", "note", "feedback", "deliverable"];
const ENTITY_STATUSES: EntityStatus[] = ["active", "planned", "done", "archived"];

export interface GridCsvSort {
  key: string;
  direction: "asc" | "desc";
}

export const exportGridCsv = (state: SyncrelState, entityIds: string[] = []): string => {
  const selected = entityIds.length > 0 ? new Set(entityIds) : null;
  const entities = selected ? state.entities.filter((entity) => selected.has(entity.id)) : state.entities;
  const fieldKeys = collectFieldKeys(state, entities);
  return exportEntitiesCsv(entities, fieldKeys);
};

export const exportCurrentGridCsv = (
  state: SyncrelState,
  sort: GridCsvSort | null = null,
): string => {
  const cleanState = migrateLegacyFieldReferences(state);
  const view = frameworkViewState(cleanState);
  const fieldKeys = collectCurrentGridFieldKeys(view);
  const entities = sortCurrentGridEntities(view.entities, fieldKeys, sort);
  return exportEntitiesCsv(entities, fieldKeys);
};

const exportEntitiesCsv = (entities: SyncrelEntity[], fieldKeys: string[]): string => {
  const headers = [...BASE_HEADERS, ...fieldKeys];
  const rows = [
    headers,
    ...entities.map((entity) => [
      entity.id,
      entity.type,
      entity.name,
      entity.status,
      entity.doc,
      String(entity.position.x),
      String(entity.position.y),
      ...fieldKeys.map((key) => fieldToCsv(entity.fields[key])),
    ]),
  ];
  return rows.map((row) => row.map(encodeCell).join(",")).join("\n");
};

export const importGridCsv = (state: SyncrelState, csv: string, now = Date.now()): SyncrelState => {
  const rows = parseCsv(csv).filter((row) => row.some((cell) => cell.trim() !== ""));
  if (rows.length <= 1) return state;

  const headers = rows[0].map((header) => header.trim());
  const fieldHeaders = headers.filter((header) => header && !BASE_HEADER_SET.has(header));
  const schemaFields = inferSchemaFields(state, fieldHeaders, rows.slice(1), headers);
  let next = cloneState(state);
  next.schema.fields = mergeSchemaFields(next.schema.fields, schemaFields);

  rows.slice(1).forEach((row, index) => {
    const record = recordFromRow(headers, row);
    const name = record.name?.trim() || "Imported entity";
    const position = {
      x: numberFromCell(record.positionX, 180 + index * 28),
      y: numberFromCell(record.positionY, 160 + index * 28),
    };
    const fields = Object.fromEntries(
      fieldHeaders
        .filter((key) => record[key]?.trim() !== "")
        .map((key) => [key, coerceFieldValue(record[key] ?? "", schemaFields.get(key)?.type)]),
    );
    next = addEntity(next, {
      id: record.id?.trim() || undefined,
      type: parseEntityType(record.type),
      name,
      status: parseEntityStatus(record.status),
      doc: record.doc?.trim() || `# ${name}\n`,
      position,
      fields,
    }, now + index);
  });

  next.workspace.updatedAt = now;
  return next;
};

const collectFieldKeys = (state: SyncrelState, entities: SyncrelEntity[]): string[] => {
  const keys: string[] = [];
  const add = (key: string) => {
    if (!BASE_HEADER_SET.has(key) && !keys.includes(key)) keys.push(key);
  };
  state.schema.fields.forEach((field) => add(field.key));
  entities.forEach((entity) => Object.keys(entity.fields).forEach(add));
  return keys;
};

const collectCurrentGridFieldKeys = (state: SyncrelState): string[] => {
  const keys: string[] = [];
  const add = (key: string) => {
    if (!BASE_HEADER_SET.has(key) && !keys.includes(key)) keys.push(key);
  };
  activeFrameworkFields(state).forEach((field) => add(field.key));
  state.entities.forEach((entity) => Object.keys(entity.fields).forEach(add));
  return keys;
};

const sortCurrentGridEntities = (
  entities: SyncrelEntity[],
  fieldKeys: string[],
  sort: GridCsvSort | null,
): SyncrelEntity[] => {
  if (!sort) return entities;
  const sortableKeys = new Set<string>([...BASE_HEADERS, ...fieldKeys]);
  if (!sortableKeys.has(sort.key)) return entities;

  const direction = sort.direction === "desc" ? -1 : 1;
  return entities
    .map((entity, index) => ({ entity, index }))
    .sort((a, b) => {
      const aValue = csvSortValue(a.entity, sort.key);
      const bValue = csvSortValue(b.entity, sort.key);
      const emptyCompared = compareCsvEmptiness(aValue, bValue);
      if (emptyCompared !== 0) return emptyCompared;
      const compared = compareCsvValues(aValue, bValue);
      if (compared !== 0) return compared * direction;
      return a.index - b.index;
    })
    .map((item) => item.entity);
};

const csvSortValue = (entity: SyncrelEntity, key: string): unknown => {
  if (key === "id") return entity.id;
  if (key === "type") return entity.type;
  if (key === "name") return entity.name;
  if (key === "status") return entity.status;
  if (key === "doc") return entity.doc;
  if (key === "positionX") return entity.position.x;
  if (key === "positionY") return entity.position.y;
  return entity.fields[key];
};

const compareCsvValues = (a: unknown, b: unknown): number => {
  const emptyCompared = compareCsvEmptiness(a, b);
  if (emptyCompared !== 0) return emptyCompared;

  if (isEmptyCsvValue(a) && isEmptyCsvValue(b)) return 0;

  if (typeof a === "number" && typeof b === "number") return a - b;
  if (typeof a === "boolean" && typeof b === "boolean") return Number(a) - Number(b);

  const aNumber = typeof a === "string" && a.trim() !== "" ? Number(a) : NaN;
  const bNumber = typeof b === "string" && b.trim() !== "" ? Number(b) : NaN;
  if (Number.isFinite(aNumber) && Number.isFinite(bNumber)) return aNumber - bNumber;

  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: "base" });
};

const compareCsvEmptiness = (a: unknown, b: unknown): number => {
  const aEmpty = a === null || a === undefined || a === "";
  const bEmpty = b === null || b === undefined || b === "";
  if (aEmpty && bEmpty) return 0;
  if (aEmpty) return 1;
  if (bEmpty) return -1;
  return 0;
};

const isEmptyCsvValue = (value: unknown): boolean => {
  return value === null || value === undefined || value === "";
};

export const encodeCell = (value: string): string => {
  if (!/[",\n\r]/.test(value)) return value;
  return `"${value.replaceAll('"', '""')}"`;
};

const fieldToCsv = (value: unknown): string => {
  if (value === null || value === undefined) return "";
  if (typeof value === "boolean") return value ? "true" : "false";
  return String(value);
};

export const parseCsv = (csv: string): string[][] => {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let index = 0; index < csv.length; index += 1) {
    const char = csv[index];
    const next = csv[index + 1];

    if (quoted) {
      if (char === '"' && next === '"') {
        cell += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
      }
      continue;
    }

    if (char === '"' && cell === "") {
      quoted = true;
    } else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (char === "\r") {
      if (next === "\n") index += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }

  row.push(cell);
  rows.push(row);
  return rows;
};

const recordFromRow = (headers: string[], row: string[]): Record<string, string> => Object.fromEntries(
  headers.map((header, index) => [header, row[index] ?? ""]),
);

const parseEntityType = (value: string | undefined): EntityType => {
  const normalized = value?.trim() as EntityType | undefined;
  return normalized && ENTITY_TYPES.includes(normalized) ? normalized : "feature";
};

const parseEntityStatus = (value: string | undefined): EntityStatus => {
  const normalized = value?.trim() as EntityStatus | undefined;
  return normalized && ENTITY_STATUSES.includes(normalized) ? normalized : "planned";
};

const numberFromCell = (value: string | undefined, fallback: number): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const coerceFieldValue = (value: string, type: FieldType | undefined): unknown => {
  const trimmed = value.trim();
  if (type === "boolean") return /^(true|yes|1)$/i.test(trimmed);
  if (type === "number" || type === "currency" || type === "percent" || type === "computed") {
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : trimmed;
  }
  if (/^(true|false)$/i.test(trimmed)) return /^true$/i.test(trimmed);
  const parsed = Number(trimmed);
  return trimmed !== "" && Number.isFinite(parsed) ? parsed : value;
};

const inferSchemaFields = (
  state: SyncrelState,
  fieldHeaders: string[],
  rows: string[][],
  headers: string[],
): Map<string, SchemaField> => {
  const existing = new Map(state.schema.fields.map((field) => [field.key, field]));
  const inferred = new Map<string, SchemaField>();
  fieldHeaders.forEach((key) => {
    const existingField = existing.get(key);
    if (existingField) {
      inferred.set(key, existingField);
      return;
    }
    const values = rows.map((row) => row[headers.indexOf(key)] ?? "").filter((value) => value.trim() !== "");
    inferred.set(key, {
      key,
      label: labelFromKey(key),
      type: inferFieldType(values),
    });
  });
  return inferred;
};

const mergeSchemaFields = (fields: SchemaField[], inferred: Map<string, SchemaField>): SchemaField[] => {
  const keys = new Set(fields.map((field) => field.key));
  const additions = Array.from(inferred.values()).filter((field) => !keys.has(field.key));
  return [...fields, ...additions];
};

const inferFieldType = (values: string[]): FieldType => {
  if (values.length > 0 && values.every((value) => /^(true|false|yes|no|0|1)$/i.test(value.trim()))) {
    return "boolean";
  }
  if (values.length > 0 && values.every((value) => Number.isFinite(Number(value)))) return "number";
  return "text";
};

const labelFromKey = (key: string): string => key
  .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
  .replace(/[_-]+/g, " ")
  .replace(/\b\w/g, (char) => char.toUpperCase());
