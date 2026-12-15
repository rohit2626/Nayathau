import { NextResponse } from "next/server";

import { processUploadCleanup } from "@/lib/upload-cleanup";

export async function POST(request: Request) {
  const expectedSecret =
    process.env.UPLOAD_CLEANUP_SECRET;
  const authorization =
    request.headers.get("authorization");

  if (
    !expectedSecret ||
    authorization !== `Bearer ${expectedSecret}`
  ) {
    return NextResponse.json(
      { message: "Unauthorized." },
      { status: 401 }
    );
  }

  try {
    const processed = await processUploadCleanup();

    return NextResponse.json({ processed });
  } catch (error) {
    console.error("Upload cleanup error:", error);

    return NextResponse.json(
      { message: "Unable to clean uploads." },
      { status: 503 }
    );
  }
}
