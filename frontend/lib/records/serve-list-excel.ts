import "server-only";

import { ClientResponseError } from "pocketbase";
import { hasPermission } from "@/lib/auth/authorization";
import { noStoreJson } from "@/lib/auth/http";
import { getVerifiedSessionContext } from "@/lib/auth/server";
import { exportPocketBaseAuthCookie } from "@/lib/pocketbase/server";
import { createListExcel, ListExportLimitError, loadListExportRows, type ExcelListResource } from "./list-excel";

export async function serveListExcel(request: Request, resource: ExcelListResource) {
  try {
    const context = await getVerifiedSessionContext(request.headers.get("cookie"));
    if (!context.authenticated) return noStoreJson({ error: "Se requiere una sesión activa." }, 401);
    const role = context.session.user.role;
    if (!role || !hasPermission(role, resource, "read")) {
      return noStoreJson({ error: `No tienes permiso para consultar ${resource}.` }, 403);
    }

    const rows = await loadListExportRows(context.pocketBase, resource, request.signal);
    if (!rows.length) return noStoreJson({ error: `No hay ${resource} para descargar.` }, 404);
    const excel = await createListExcel(resource, rows);
    return new Response(excel, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${resource}.xlsx"`,
        "Cache-Control": "private, no-store",
        "Set-Cookie": exportPocketBaseAuthCookie(context.pocketBase),
      },
    });
  } catch (error) {
    if (error instanceof ListExportLimitError) {
      return noStoreJson({ error: `El listado supera 10 000 ${resource}. No se generó un archivo parcial.` }, 422);
    }
    if (error instanceof ClientResponseError && (error.status === 401 || error.status === 403)) {
      return noStoreJson({ error: `PocketBase denegó el acceso al listado de ${resource}.` }, 403);
    }
    return noStoreJson({ error: "No se pudo completar la descarga. Inténtalo de nuevo." }, 503);
  }
}
