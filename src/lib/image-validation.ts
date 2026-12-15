import { createHash } from "node:crypto";

export class InvalidImageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidImageError";
  }
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function startsWith(buffer: Buffer, signature: number[]) {
  return signature.every(
    (byte, index) => buffer[index] === byte
  );
}

export function detectImageType(buffer: Buffer) {
  if (
    startsWith(buffer, [0xff, 0xd8, 0xff])
  ) {
    return {
      contentType: "image/jpeg" as const,
      extension: "jpg",
    };
  }

  if (
    startsWith(buffer, [
      0x89,
      0x50,
      0x4e,
      0x47,
      0x0d,
      0x0a,
      0x1a,
      0x0a,
    ])
  ) {
    return {
      contentType: "image/png" as const,
      extension: "png",
    };
  }

  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return {
      contentType: "image/webp" as const,
      extension: "webp",
    };
  }

  throw new InvalidImageError(
    "Unsupported image content."
  );
}

export async function validateImageFile(file: File) {
  if (file.size <= 0) {
    throw new InvalidImageError(
      "The selected image is empty."
    );
  }

  if (file.size > MAX_IMAGE_BYTES) {
    throw new InvalidImageError(
      "Image size must be less than 5 MB."
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const detected = detectImageType(buffer);

  if (file.type && file.type !== detected.contentType) {
    throw new InvalidImageError(
      "The declared image type does not match its content."
    );
  }

  return {
    buffer,
    contentType: detected.contentType,
    extension: detected.extension,
    sizeBytes: buffer.length,
    sha256: createHash("sha256")
      .update(buffer)
      .digest("hex"),
  };
}
