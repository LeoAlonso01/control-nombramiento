import type { ReactNode } from "react";
import { AlertCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

type DataStateProps =
  | { state: "loading"; message?: string }
  | { state: "empty"; title: string; description?: string }
  | { state: "error"; title?: string; description?: string }
  | { state: "ready"; children: ReactNode };

/** Mensajes accesibles y consistentes para cargas de datos, listas vacías y errores. */
export function DataState(props: DataStateProps) {
  if (props.state === "ready") return props.children;

  if (props.state === "loading") {
    return (
      <div role="status" aria-live="polite" aria-atomic="true" className="flex flex-col items-center justify-center px-5 py-12 text-center">
        <p className="sr-only">{props.message ?? "Cargando información…"}</p>
        <div aria-hidden="true" className="grid w-full gap-x-6 gap-y-5 text-left sm:grid-cols-2">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="space-y-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-8 w-full" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const isError = props.state === "error";
  const title = isError ? props.title ?? "No se pudo consultar la información" : props.title;
  const description = props.description;
  return (
    <div role={isError ? "alert" : "status"} aria-live={isError ? "assertive" : "polite"} className="px-5 py-12 text-center">
      {isError && <AlertCircle aria-hidden="true" className="mx-auto mb-3 size-5 text-red-700" />}
      <p className="text-sm font-medium text-slate-800">{title}</p>
      {description && <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-500">{description}</p>}
    </div>
  );
}

export function TableLoadingRows({ columns, message }: { columns: number; message: string }) {
  return Array.from({ length: 5 }, (_, row) => (
    <tr key={row} className="border-t border-slate-100">
      {Array.from({ length: columns }, (_, column) => (
        <td key={column} className="px-5 py-3">
          {row === 0 && column === 0 && <span role="status" className="sr-only">{message}</span>}
          <Skeleton className={column === columns - 1 ? "ml-auto h-8 w-24" : "h-4 w-4/5"} />
        </td>
      ))}
    </tr>
  ));
}
