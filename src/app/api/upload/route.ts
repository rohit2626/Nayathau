import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { verifySession } from "@/lib/auth";
import { randomUUID } from "crypto";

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

    // Validate image type
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { message: "Only JPG, PNG and WEBP images are allowed." },
        { status: 400 }
      );
    }

    // Maximum size: 5 MB
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { message: "Image size must be less than 5 MB." },
        { status: 400 }
      );
    }

    // Generate unique file name
    const extension = file.type.split("/")[1];
    const fileName = `${randomUUID()}.${extension}`;

    const fileBuffer = Buffer.from(await file.arrayBuffer());

    // Upload image to Supabase Storage
    const { error } = await supabaseAdmin.storage
      .from("listing-images")
      .upload(fileName, fileBuffer, {
        contentType: file.type,
        upsert: false,
      });

    if (error) {
      console.error("Supabase upload error:", error);

      return NextResponse.json(
        { message: "Image upload failed." },
        { status: 500 }
      );
    }

    // Get public image URL
    const { data } = supabaseAdmin.storage
      .from("listing-images")
      .getPublicUrl(fileName);

    return NextResponse.json({
      message: "Image uploaded successfully.",
      imageUrl: data.publicUrl,
    });
  } catch (error) {
    console.error("Upload error:", error);

    return NextResponse.json(
      { message: "Something went wrong while uploading image." },
      { status: 500 }
    );
  }
}