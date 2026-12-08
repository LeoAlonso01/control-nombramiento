"use client";

import { useEffect, useState } from "react";
import { DataState, TableLoadingRows } from "@/components/data-state";
import { ListExcelHeader } from "@/components/list-excel-header";
import { RecordRowActions } from "@/components/record-row-actions";
import { useAppRole } from "@/app/app-shell";
import { recordCalendarDay } from "@/lib/records/calendar-day";
import type { NombramientoPage } from "@/lib/records/nombramientos";

export function NombramientosTable() {
  const role = useAppRole() ?? "auditor";
  const [data, setData] = useState<NombramientoPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [page, setPage] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/nombramientos?page=${page}&perPage=20`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("request_failed");
        return response.json() as Promise<NombramientoPage>;
      })
      .then((result) => {
        if (!controller.signal.aborted) setData(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [page, reloadToken]);

  async function handleSoftDelete(recordId: string) {
    if (deletingId) return;

    const confirmed = window.confirm(
      "¿Deseas eliminar este nombramiento? La acción es reversible solo por administración.",
    );
    if (!confirmed) return;

    setDeletingId(recordId);
    try {
      const response = await fetch(`/api/nombramientos/${recordId}`, {
        method: "DELETE",
        cache: "no-store",
      });
      if (!response.ok) throw new Error("delete_failed");
      setLoading(true);
      setFailed(false);
      setReloadToken((value) => value + 1);
    } catch {
      setFailed(true);
    } finally {
      setDeletingId(null);
    }
  }

  let content;
  if (loading) {
    content = <TableLoadingRows columns={5} message="Cargando nombramientos…" />;
  } else if (failed) {
    content = (
      <tr>
        <td colSpan={5}>
          <DataState
            state="error"
            title="No se pudieron consultar los nombramientos"
            description="Revisa tu sesión y los permisos de PocketBase para esta colección."
          />
        </td>
      </tr>
    );
  } else if (!data?.items.length) {
    content = (
      <tr>
        <td colSpan={5}>
          <DataState
            state="empty"
            title="No hay expedientes disponibles"
            description="No se encontraron nombramientos para esta consulta."
          />
        </td>
      </tr>
    );
  } else {
    content = data.items.map((item) => (
      <tr key={item.id} className="border-t border-slate-100">
        <td className="px-5 py-3">{item.numero_nombramiento ?? "—"}</td>
        <td className="px-5 py-3">{item.nombre_funcionario ?? "—"}</td>
        <td className="px-5 py-3">{item.cargo ?? "—"}</td>
        <td className="px-5 py-3">{recordCalendarDay(item.fecha_recepcion) ?? "—"}</td>
        <td className="px-5 py-3 text-right">
          <RecordRowActions
            resource="nombramientos"
            role={role}
            recordId={item.id}
            hasDocument={item.tiene_documento}
            isDeleting={deletingId === item.id}
            onDelete={handleSoftDelete}
          />
        </td>
      </tr>
    ));
  }

  return (
    <section aria-labelledby="appointments-title" className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200/80">
      <ListExcelHeader resource="nombramientos" titleId="appointments-title" title="Listado de nombramientos" disabled={!data?.totalItems || loading || failed || !!deletingId} />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th scope="col" className="px-5 py-3">Número</th>
              <th scope="col" className="px-5 py-3">Funcionario</th>
              <th scope="col" className="px-5 py-3">Cargo</th>
              <th scope="col" className="px-5 py-3">Fecha de recepción</th>
              <th scope="col" className="w-52 min-w-52 px-5 py-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>{content}</tbody>
          {data && data.totalPages > 1 && (
            <tfoot>
              <tr>
                <td colSpan={5} className="border-t border-slate-100 px-5 py-3">
                  <nav
                    aria-label="Paginación de nombramientos"
                    className="flex items-center justify-between"
                  >
                    <span className="text-xs text-slate-500">
                      Página {data.page} de {data.totalPages}
                    </span>
                    <span className="flex gap-2">
                      <button
                        type="button"
                        disabled={page <= 1 || loading}
                        onClick={() => {
                          setLoading(true);
                          setFailed(false);
                          setPage((value) => value - 1);
                        }}
                        className="rounded border border-slate-300 px-3 py-1 text-sm disabled:opacity-50"
                      >
                        Anterior
                      </button>
                      <button
                        type="button"
                        disabled={page >= data.totalPages || loading}
                        onClick={() => {
                          setLoading(true);
                          setFailed(false);
                          setPage((value) => value + 1);
                        }}
                        className="rounded border border-slate-300 px-3 py-1 text-sm disabled:opacity-50"
                      >
                        Siguiente
                      </button>
                    </span>
                  </nav>
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </section>
  );
}
