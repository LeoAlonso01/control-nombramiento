import "server-only";

import { ClientResponseError, type RecordModel } from "pocketbase";
import { hasPermission } from "@/lib/auth/authorization";
import { noStoreJson } from "@/lib/auth/http";
import { getVerifiedSessionContext } from "@/lib/auth/server";
import { exportPocketBaseAuthCookie } from "@/lib/pocketbase/server";
import { recordDocumentName } from "./document-name";

const INLINE_EXTENSIONS = new Map([
  ["application/pdf", "pdf"],
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);

export async function serveRecordDocument(
  request: Request,
  collection: "nombramientos" | "declaraciones",
  id: string,
): Promise<Response> {
  try {
    const context = await getVerifiedSessionContext(request.headers.get("cookie"));
    if (!context.authenticated) return noStoreJson({ error: "Se requiere una sesión activa." }, 401);

    const role = context.session.user.role;
    if (!role || !hasPermission(role, collection, "read_document")) {
      return noStoreJson({ error: "No tienes permiso para consultar el documento." }, 403);
    }

    if (!/^[a-zA-Z0-9_-]+$/.test(id)) {
      return noStoreJson({ error: "No se encontró un documento disponible." }, 404);
    }

    const pb = context.pocketBase;
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(30_000)]);
    const record = await pb.collection(collection).getOne<RecordModel>(id, {
      fields: "id,collectionId,documento,delete_at",
      signal,
    });
    const filename = recordDocumentName(record.documento);
    if (record.id !== id || !filename || (typeof record.delete_at === "string" && record.delete_at.trim())) {
      return noStoreJson({ error: "No se encontró un documento disponible." }, 404);
    }

    // El token de archivo se usa exclusivamente entre Next.js y PocketBase.
    const token = await pb.files.getToken({ signal });
    if (!token) return noStoreJson({ error: "No fue posible obtener el documento." }, 502);

    const url = pb.files.getUrl(record, filename, { token });
    const file = await fetch(url, { cache: "no-store", redirect: "error", signal });
    if (file.status !== 200 || !file.body) {
      await file.body?.cancel();
      if (file.status === 404) return noStoreJson({ error: "No se encontró un documento disponible." }, 404);
      if (file.status === 401 || file.status === 403) {
        return noStoreJson({ error: "PocketBase denegó el acceso al documento." }, 403);
      }
      return noStoreJson({ error: "No fue posible obtener el documento." }, 502);
    }

    const mimeType = file.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() ?? "";
    const inlineExtension = INLINE_EXTENSIONS.get(mimeType);
    const extension = inlineExtension ?? /\.([a-z0-9]{1,10})$/i.exec(filename)?.[1];
    const safeName = extension ? `documento.${extension}` : "documento";
    return new Response(file.body, {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Type": inlineExtension ? mimeType : "application/octet-stream",
        "Content-Disposition": `${inlineExtension ? "inline" : "attachment"}; filename="${safeName}"`,
        "X-Content-Type-Options": "nosniff",
        "Cross-Origin-Resource-Policy": "same-origin",
        "Set-Cookie": exportPocketBaseAuthCookie(pb),
      },
    });
  } catch (error) {
    if (error instanceof ClientResponseError && error.status === 404) {
      return noStoreJson({ error: "No se encontró un documento disponible." }, 404);
    }
    if (error instanceof ClientResponseError && (error.status === 401 || error.status === 403)) {
      return noStoreJson({ error: "PocketBase denegó el acceso al documento." }, 403);
    }
    return noStoreJson({ error: "No fue posible obtener el documento." }, 503);
  }
}
