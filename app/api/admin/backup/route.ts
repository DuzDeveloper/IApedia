import {
  backupFilename,
  buildMediaManifestCsv,
  collectBackup,
  type BackupPayload,
} from "@/lib/backup";
import { serverError } from "@/lib/validation";

const CHUNK_SIZE = 64 * 1024;

function streamText(
  text: string,
  contentType: string,
  filename: string,
): Response {
  const encoder = new TextEncoder();
  let offset = 0;

  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (offset >= text.length) {
        controller.close();
        return;
      }
      controller.enqueue(encoder.encode(text.slice(offset, offset + CHUNK_SIZE)));
      offset += CHUNK_SIZE;
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function serializeBackup(backup: BackupPayload): string {
  return JSON.stringify(backup, null, 2);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const format = searchParams.get("format") === "csv" ? "csv" : "json";

  try {
    const backup = await collectBackup();
    const filename = backupFilename(backup.generatedAt, format);

    if (format === "csv") {
      return streamText(
        buildMediaManifestCsv(backup.mediaManifest),
        "text/csv; charset=utf-8",
        filename,
      );
    }

    return streamText(
      serializeBackup(backup),
      "application/json; charset=utf-8",
      filename,
    );
  } catch {
    return serverError("No se pudo generar el backup");
  }
}
