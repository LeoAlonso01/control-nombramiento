"use client";

import { Tooltip } from "@base-ui/react/tooltip";
import { Eye, FileText, SquarePen, Trash2 } from "lucide-react";
import Link from "next/link";
import { ActionTooltip } from "@/components/ui/action-tooltip";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { hasPermission, type AppRole } from "@/lib/auth/authorization";

const linkClass = buttonVariants({
  variant: "outline",
  size: "icon-lg",
  className: "rounded-md text-slate-700",
});

type RecordRowActionsProps = {
  resource: "nombramientos" | "declaraciones";
  role: AppRole;
  recordId: string;
  hasDocument: boolean;
  isDeleting: boolean;
  onDelete: (recordId: string) => void;
};

export function RecordRowActions({ resource, role, recordId, hasDocument, isDeleting, onDelete }: RecordRowActionsProps) {
  const recordPath = `/${resource}/${encodeURIComponent(recordId)}`;

  return (
    <Tooltip.Provider delay={250}>
      <span className="inline-flex flex-wrap justify-end gap-1">
        {hasDocument && hasPermission(role, resource, "read_document") && (
          <ActionTooltip label="Ver archivo (abre en otra pestaña)">
            <a className={linkClass} href={`/api${recordPath}/documento`} target="_blank" rel="noopener noreferrer">
              <FileText aria-hidden="true" />
            </a>
          </ActionTooltip>
        )}
        {hasPermission(role, resource, "correct") && (
          <ActionTooltip label="Editar expediente">
            <Link className={linkClass} href={`${recordPath}/editar`}>
              <SquarePen aria-hidden="true" />
            </Link>
          </ActionTooltip>
        )}
        {hasPermission(role, resource, "read") && (
          <ActionTooltip label="Ver detalle">
            <Link className={linkClass} href={recordPath}>
              <Eye aria-hidden="true" />
            </Link>
          </ActionTooltip>
        )}
        {hasPermission(role, resource, "soft_delete") && (
          <ActionTooltip label={isDeleting ? "Eliminando expediente…" : "Eliminar expediente"}>
            <Button
              type="button"
              variant="outline"
              size="icon-lg"
              disabled={isDeleting}
              onClick={() => onDelete(recordId)}
              className="rounded-md text-red-700 hover:text-red-800"
            >
              {isDeleting ? <Skeleton className="size-4 bg-red-200" /> : <Trash2 aria-hidden="true" />}
            </Button>
          </ActionTooltip>
        )}
      </span>
    </Tooltip.Provider>
  );
}
