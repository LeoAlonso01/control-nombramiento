"use client";

import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PendingSkeleton } from "@/components/ui/skeleton";
import type { ExcelListResource } from "@/lib/records/list-excel";

export function ListExcelHeader({ resource, titleId, title, disabled }: {
  resource: ExcelListResource;
  titleId: string;
  title: string;
  disabled: boolean;
}) {
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const exportRequest = useRef<AbortController | null>(null);

  useEffect(() => () => exportRequest.current?.abort(), []);

  async function downloadExcel() {
    if (exportRequest.current || disabled) return;
    const controller = new AbortController();
    exportRequest.current = controller;
    setExporting(true);
    setExportError("");
    try {
      const response = await fetch(`/api/${resource}/exportar`, { cache: "no-store", signal: controller.signal });
      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        throw new Error(typeof payload?.error === "string" ? payload.error : "No se pudo descargar el Excel.");
      }

      const file = await response.blob();
      if (controller.signal.aborted) return;
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${resource}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
    } catch (error) {
      if (!controller.signal.aborted) {
        setExportError(error instanceof Error && !(error instanceof TypeError) ? error.message : "No se pudo descargar el Excel.");
      }
    } finally {
      exportRequest.current = null;
      if (!controller.signal.aborted) setExporting(false);
    }
  }

  return (
    <div className="border-b border-slate-100 px-5 py-5 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={titleId} className="text-base font-semibold">{title}</h2>
        <Button type="button" variant="outline" disabled={disabled || exporting} onClick={downloadExcel} className="h-9 rounded-md px-3">
          {exporting ? <PendingSkeleton message="Generando Excel…" /> : <><Download aria-hidden="true" />Descargar Excel</>}
        </Button>
      </div>
      {exportError && <p role="alert" className="mt-3 text-sm text-red-700">{exportError}</p>}
    </div>
  );
}
