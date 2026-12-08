import { CreateLink } from "@/app/create-link";
import { DeclaracionesTable } from "@/app/(sistema)/declaraciones/declaraciones-table";

export default function DeclaracionesPage() {
  return (
    <>
      <header className="border-b border-slate-200 bg-white px-5 py-6 sm:px-8 lg:px-10">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div><p className="mb-1 text-xs font-medium text-slate-500">Módulos / Declaraciones</p><h1 className="text-2xl font-semibold tracking-tight">Declaraciones</h1><p className="mt-1 text-sm text-slate-600">Consulta y captura las declaraciones patrimoniales recibidas.</p></div>
          <CreateLink resource="declaraciones" href="/captura-declaracion">Registrar declaración</CreateLink>
        </div>
      </header>
      <div className="mx-auto max-w-[1440px] px-5 py-6 sm:px-8 sm:py-8 lg:px-10">
        <DeclaracionesTable />
      </div>
    </>
  );
}
