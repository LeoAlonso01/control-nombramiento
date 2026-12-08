import { DataState } from "@/components/data-state";
import { Skeleton } from "@/components/ui/skeleton";

/** Indicador visual para navegación y cargas de datos reales. */
export function ModuleLoader({ message = "Preparando el módulo…" }: { message?: string }) {
  return (
    <div className="mx-auto min-h-[52vh] w-full max-w-[1440px] space-y-6 px-5 py-6 sm:px-8 sm:py-8">
      <div aria-hidden="true" className="space-y-3">
        <Skeleton className="h-6 w-48 max-w-full" />
        <Skeleton className="h-3 w-72 max-w-full" />
      </div>
      <section className="rounded-xl bg-white shadow-sm ring-1 ring-slate-200/80">
        <DataState state="loading" message={message} />
      </section>
    </div>
  );
}
