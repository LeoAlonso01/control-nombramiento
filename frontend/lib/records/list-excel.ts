import type PocketBase from "pocketbase";
import { recordCalendarDay } from "./calendar-day.ts";
import { ACTIVE_RECORDS_FILTER, RECORDS_RECEIPT_ORDER } from "./receipt-list.ts";

const PAGE_SIZE = 100;
const MAX_EXPORT_ROWS = 10_000;

const receiptColumn = { key: "fecha_recepcion", header: "Fecha de recepción", width: 23 };
const LISTS = {
  nombramientos: {
    sheet: "Nombramientos",
    columns: [
      { key: "numero_nombramiento", header: "Número", width: 22 },
      { key: "nombre_funcionario", header: "Funcionario", width: 38 },
      { key: "cargo", header: "Cargo", width: 38 },
      receiptColumn,
    ],
  },
  declaraciones: {
    sheet: "Declaraciones",
    columns: [
      { key: "nombre_declarante", header: "Declarante", width: 38 },
      { key: "tipo_declaracion", header: "Tipo", width: 25 },
      receiptColumn,
    ],
  },
} as const;

export type ExcelListResource = keyof typeof LISTS;
type ExportRow = Record<string, unknown> & { id: string };

export class ListExportLimitError extends Error {}

export async function loadListExportRows(client: PocketBase, resource: ExcelListResource, signal?: AbortSignal): Promise<ExportRow[]> {
  const records = client.collection(resource);
  const options = {
    filter: ACTIVE_RECORDS_FILTER,
    sort: RECORDS_RECEIPT_ORDER,
    fields: ["id", ...LISTS[resource].columns.map(column => column.key)].join(","),
    signal,
  };
  const first = await records.getList<ExportRow>(1, PAGE_SIZE, options);
  if (!Number.isSafeInteger(first.totalItems) || first.totalItems < 0) throw new Error("El total del listado no es válido.");
  if (first.totalItems > MAX_EXPORT_ROWS) throw new ListExportLimitError();

  const rows: ExportRow[] = [];
  const ids = new Set<string>();
  const pageCount = Math.ceil(first.totalItems / PAGE_SIZE);
  for (let page = 1; page <= Math.max(1, pageCount); page++) {
    const result = page === 1 ? first : await records.getList<ExportRow>(page, PAGE_SIZE, options);
    if (result.page !== page || result.totalItems !== first.totalItems || result.totalPages !== pageCount ||
        result.items.length !== Math.min(PAGE_SIZE, first.totalItems - (page - 1) * PAGE_SIZE)) {
      throw new Error("El listado cambió durante la exportación.");
    }
    for (const row of result.items) {
      if (!row.id || ids.has(row.id)) throw new Error("El listado cambió durante la exportación.");
      ids.add(row.id);
      rows.push(row);
    }
  }

  return rows;
}

export async function createListExcel(resource: ExcelListResource, rows: ExportRow[]): Promise<Uint8Array<ArrayBuffer>> {
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Control de Nombramientos";
  const { sheet: name, columns } = LISTS[resource];
  const sheet = workbook.addWorksheet(name, { views: [{ state: "frozen", ySplit: 1 }] });
  sheet.columns = [...columns];
  const header = sheet.getRow(1);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFA82732" } };
  header.height = 22;

  for (const row of rows) {
    sheet.addRow(columns.map(({ key }) => {
      const value = row[key];
      if (key === "fecha_recepcion") return recordCalendarDay(value) ?? "";
      return typeof value === "string" ? value : "";
    }));
  }
  sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: sheet.rowCount, column: columns.length } };
  return new Uint8Array(await workbook.xlsx.writeBuffer());
}
