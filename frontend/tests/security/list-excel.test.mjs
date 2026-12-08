import test from "node:test";
import assert from "node:assert/strict";
import ExcelJS from "exceljs";
import {
  ListExportLimitError,
  createListExcel,
  loadListExportRows,
} from "../../lib/records/list-excel.ts";

const firstPage = Array.from({ length: 100 }, (_, index) => ({ id: `ficticio-${index + 1}` }));

function simulatedPocketBase(pages, calls = [], resource = "nombramientos") {
  return {
    collection(name) {
      assert.equal(name, resource);
      return {
        async getList(page, perPage, options) {
          calls.push({ page, perPage, ...options });
          return { page, ...pages[page - 1] };
        },
      };
    },
  };
}

test("reads all pages using the active-record filter and only the export fields", async () => {
  const calls = [];
  const rows = await loadListExportRows(simulatedPocketBase([
    { items: firstPage, totalItems: 101, totalPages: 2 },
    { items: [{ id: "ficticio-101" }], totalItems: 101, totalPages: 2 },
  ], calls), "nombramientos");
  assert.equal(rows.length, 101);
  assert.equal(rows.at(-1).id, "ficticio-101");
  assert.deepEqual(calls.map(call => call.page), [1, 2]);
  for (const call of calls) {
    assert.match(call.filter, /delete_at = ""/);
    assert.equal(call.sort, "-fecha_recepcion,-id");
    assert.equal(call.fields, "id,numero_nombramiento,nombre_funcionario,cargo,fecha_recepcion");
  }
});

test("rejects a partial or duplicated listing and exports beyond the limit", async () => {
  const first = { items: firstPage, totalItems: 101, totalPages: 2 };
  for (const last of [[], [{ id: "ficticio-1" }]]) {
    await assert.rejects(loadListExportRows(simulatedPocketBase([
      first, { items: last, totalItems: 101, totalPages: 2 },
    ]), "nombramientos"), /El listado cambió/);
  }
  await assert.rejects(loadListExportRows(simulatedPocketBase([
    { items: firstPage, totalItems: 10_001, totalPages: 101 },
  ]), "nombramientos"), ListExportLimitError);
});

test("creates a real XLSX with the four visible fields and treats text as text", async () => {
  const bytes = await createListExcel("nombramientos", [{
    id: "ficticio",
    numero_nombramiento: "0012",
    nombre_funcionario: "Persona ficticia",
    cargo: "=1+1",
    fecha_recepcion: "2026-11-10 00:00:00.000Z",
    estado_proceso: "pendiente",
    documento: "ficticio.pdf",
  }]);
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(Buffer.from(bytes));
  const sheet = workbook.getWorksheet("Nombramientos");
  assert.deepEqual(sheet.getRow(1).values.slice(1), ["Número", "Funcionario", "Cargo", "Fecha de recepción"]);
  assert.deepEqual(sheet.getRow(2).values.slice(1), ["0012", "Persona ficticia", "=1+1", "2026-11-10"]);
  assert.equal(sheet.getCell("C2").type, ExcelJS.ValueType.String);
  assert.equal(sheet.autoFilter, "A1:D2");
});

test("declarations export requests and includes only name, type and receipt date", async () => {
  const calls = [];
  const rows = await loadListExportRows(simulatedPocketBase([
    { items: [{
      id: "ficticio",
      nombre_declarante: "Persona ficticia",
      tipo_declaracion: "inicio",
      fecha_recepcion: "2026-11-10 00:00:00.000Z",
      curp_declarante: "FICTICIA",
      documento: "ficticio.pdf",
      estado_proceso: "pendiente",
    }], totalItems: 1, totalPages: 1 },
  ], calls, "declaraciones"), "declaraciones");
  assert.equal(calls[0].fields, "id,nombre_declarante,tipo_declaracion,fecha_recepcion");
  assert.match(calls[0].filter, /delete_at = ""/);
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(Buffer.from(await createListExcel("declaraciones", rows)));
  const sheet = workbook.getWorksheet("Declaraciones");
  assert.deepEqual(sheet.getRow(1).values.slice(1), ["Declarante", "Tipo", "Fecha de recepción"]);
  assert.deepEqual(sheet.getRow(2).values.slice(1), ["Persona ficticia", "inicio", "2026-11-10"]);
  assert.equal(sheet.autoFilter, "A1:C2");
});
