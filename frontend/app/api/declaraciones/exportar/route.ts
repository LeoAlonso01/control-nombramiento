import { serveListExcel } from "@/lib/records/serve-list-excel";

export function GET(request: Request) {
  return serveListExcel(request, "declaraciones");
}
