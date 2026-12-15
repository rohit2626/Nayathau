import { NextRequest, NextResponse } from "next/server";
import { verifySession } from "@/lib/auth";
import {
  InvalidImageError,
  validateImageFile,
} from "@/lib/image-validation";
import {
  createOwnerStoragePath,
  releaseUploadReservation,
  reserveUpload,
  UploadQuotaError,
} from "@/lib/upload-quota";
import {
  getPublicImageUrl,
  uploadImageObject,
} from "@/lib/upload-storage";

export async function POST(request: NextRequest) {
  try {
    // Check user authentication
    const session = await verifySession();

    if (!session) {
      return NextResponse.json(
        { message: "Not authenticated." },
        { status: 401 }
      );
    }

    // Get uploaded image
    const formData = await request.formData();
    const file = formData.get("image");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { message: "Please select an image." },
        { status: 400 }
      );
    }

    const validated = await validateImageFile(file);
    const storagePath = createOwnerStoragePath(
      session.userId,
      validated.extension
    );
    const publicUrl = getPublicImageUrl(storagePath);
    const reservation = await reserveUpload({
      ownerId: session.userId,
      storagePath,
      publicUrl,
      contentType: validated.contentType,
      sizeBytes: validated.sizeBytes,
      sha256: validated.sha256,
    });

    try {
      await uploadImageObject(
        storagePath,
        validated.buffer,
        validated.contentType
      );
    } catch (error) {
      try {
        await releaseUploadReservation(
          reservation,
          session.userId
        );
      } catch (releaseError) {
        console.error(
          "Upload reservation release error:",
          releaseError
        );
      }

      console.error("Supabase upload error:", error);

      return NextResponse.json(
        { message: "Image upload failed." },
        { status: 503 }
      );
    }

    return NextResponse.json({
      message: "Image uploaded successfully.",
      imageUrl: publicUrl,
    });
  } catch (error) {
    if (error instanceof InvalidImageError) {
      return NextResponse.json(
        { message: error.message },
        { status: 400 }
      );
    }

    if (error instanceof UploadQuotaError) {
      return NextResponse.json(
        { message: error.message },
        { status: 429 }
      );
    }

    console.error("Upload error:", error);

    return NextResponse.json(
      { message: "Something went wrong while uploading image." },
      { status: 503 }
    );
  }
}