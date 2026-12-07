import { createHash } from "node:crypto";

const MAX_IMAGE_BYTES = Number(process.env.MAX_IMAGE_MB ?? 10) * 1024 * 1024;
const MAX_VIDEO_BYTES = Number(process.env.MAX_VIDEO_MB ?? 100) * 1024 * 1024;

export async function POST(request: Request) {
  const url = new URL(request.url);
  const kind = url.searchParams.get("type") === "video" ? "video" : "image";

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    return Response.json(
      { error: "Cloudinary no está configurado en el servidor." },
      { status: 500 },
    );
  }

  const folder = process.env.CLOUDINARY_FOLDER || "iapedia";
  const timestamp = Math.floor(Date.now() / 1000);
  const paramsToSign = `folder=${folder}&timestamp=${timestamp}`;
  const signature = createHash("sha1")
    .update(paramsToSign + apiSecret)
    .digest("hex");

  return Response.json({
    cloudName,
    apiKey,
    timestamp,
    folder,
    signature,
    resourceType: kind,
    uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/${kind}/upload`,
    maxBytes: kind === "video" ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES,
  });
}
