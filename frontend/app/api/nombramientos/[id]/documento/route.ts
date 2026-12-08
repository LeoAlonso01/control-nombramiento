import { serveRecordDocument } from "@/lib/records/serve-document";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return serveRecordDocument(request, "nombramientos", id);
}
