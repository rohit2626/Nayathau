import { NextResponse } from "next/server";

import { processEmailOutbox } from "@/lib/email-outbox";

export async function POST(request: Request) {
  const expectedSecret =
    process.env.EMAIL_OUTBOX_WORKER_SECRET;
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
    const processed = await processEmailOutbox();

    return NextResponse.json({
      processed,
    });
  } catch (error) {
    console.error("Email outbox cleanup error:", error);

    return NextResponse.json(
      { message: "Unable to process email outbox." },
      { status: 503 }
    );
  }
}
