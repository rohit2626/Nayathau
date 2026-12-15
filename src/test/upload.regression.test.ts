import type { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  verifySession: vi.fn(),
  upload: vi.fn(),
  getPublicUrl: vi.fn(),
  from: vi.fn(),
  reserveUpload: vi.fn(),
  releaseUploadReservation: vi.fn(),
  createOwnerStoragePath: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  verifySession: mocks.verifySession,
}));
vi.mock("@/lib/supabase", () => ({
  supabaseAdmin: {
    storage: {
      from: mocks.from,
    },
  },
}));
vi.mock("@/lib/upload-quota", () => {
  class UploadQuotaError extends Error {}

  return {
    reserveUpload: mocks.reserveUpload,
    releaseUploadReservation: mocks.releaseUploadReservation,
    createOwnerStoragePath: mocks.createOwnerStoragePath,
    UploadQuotaError,
  };
});

import { POST as uploadImage } from "@/app/api/upload/route";

function uploadRequest(file: File) {
  const formData = new FormData();
  formData.append("image", file);

  return new Request("http://localhost/api/upload", {
    method: "POST",
    body: formData,
  }) as unknown as NextRequest;
}

describe("upload regression baseline", () => {
  beforeEach(() => {
    mocks.verifySession.mockResolvedValue({ userId: "user-1" });
    mocks.from.mockReturnValue({
      upload: mocks.upload,
      getPublicUrl: mocks.getPublicUrl,
    });
    mocks.upload.mockResolvedValue({ error: null });
    mocks.getPublicUrl.mockReturnValue({
      data: {
        publicUrl: "https://example.com/listing-images/test.png",
      },
    });
    mocks.createOwnerStoragePath.mockReturnValue(
      "listing-images/user-1/test.png"
    );
    mocks.reserveUpload.mockResolvedValue({
      id: "upload-1",
      storagePath: "listing-images/user-1/test.png",
    });
    mocks.releaseUploadReservation.mockResolvedValue(undefined);
  });

  it("rejects unauthenticated uploads", async () => {
    mocks.verifySession.mockResolvedValue(null);

    const response = await uploadImage(
      uploadRequest(
        new File(
          [
            new Uint8Array([
              0x89,
              0x50,
              0x4e,
              0x47,
              0x0d,
              0x0a,
              0x1a,
              0x0a,
            ]),
          ],
          "test.png",
          { type: "image/png" }
        )
      )
    );

    expect(response.status).toBe(401);
  });

  it("rejects unsupported MIME types", async () => {
    const response = await uploadImage(
      uploadRequest(new File(["image"], "test.svg", { type: "image/svg+xml" }))
    );

    expect(response.status).toBe(400);
    expect(mocks.upload).not.toHaveBeenCalled();
  });

  it("rejects files larger than 5 MB", async () => {
    const oversizedFile = new File(
      [new Uint8Array(5 * 1024 * 1024 + 1)],
      "test.png",
      { type: "image/png" }
    );

    const response = await uploadImage(uploadRequest(oversizedFile));

    expect(response.status).toBe(400);
    expect(mocks.upload).not.toHaveBeenCalled();
  });

  it("uploads a valid MIME file and returns a public URL", async () => {
    const response = await uploadImage(
      uploadRequest(
        new File(
          [
            new Uint8Array([
              0x89,
              0x50,
              0x4e,
              0x47,
              0x0d,
              0x0a,
              0x1a,
              0x0a,
            ]),
          ],
          "test.png",
          { type: "image/png" }
        )
      )
    );

    expect(response.status).toBe(200);
    expect(mocks.upload).toHaveBeenCalledOnce();
    expect(mocks.reserveUpload).toHaveBeenCalledOnce();
    expect(mocks.getPublicUrl).toHaveBeenCalledOnce();
    await expect(response.json()).resolves.toEqual({
      message: "Image uploaded successfully.",
      imageUrl: "https://example.com/listing-images/test.png",
    });
  });
});
