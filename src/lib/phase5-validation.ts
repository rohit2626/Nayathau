import { z } from "zod";

export const enquirySchema = z.object({
  listingId: z.string().cuid(),
  subject: z.string().trim().min(3).max(120),
  message: z.string().trim().min(10).max(2000),
  contactPreference: z.enum([
    "PHONE",
    "WHATSAPP",
    "EMAIL",
    "IN_APP",
  ]),
});

export const enquiryStatusSchema = z
  .object({
    status: z.enum(["READ", "REPLIED", "CLOSED"]),
    ownerResponse: z.string().trim().max(2000).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.status === "REPLIED" && !data.ownerResponse) {
      ctx.addIssue({
        code: "custom",
        path: ["ownerResponse"],
        message: "A reply is required.",
      });
    }
  });

export const reportSchema = z.object({
  listingId: z.string().cuid(),
  reason: z.enum([
    "SUSPICIOUS",
    "MISLEADING",
    "DUPLICATE",
    "EXPIRED",
    "INAPPROPRIATE",
    "OTHER",
  ]),
  description: z.string().trim().max(1000).optional(),
});

export const verificationRequestSchema = z.object({
  listingId: z.string().cuid(),
  requestMessage: z.string().trim().max(1000).optional(),
});

export const adminReportSchema = z
  .object({
    reportId: z.string().cuid(),
    status: z.enum(["REVIEWED", "RESOLVED", "DISMISSED"]),
    resolutionNote: z.string().trim().max(1000).optional(),
  })
  .superRefine((data, ctx) => {
    if (
      data.status !== "REVIEWED" &&
      !data.resolutionNote
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["resolutionNote"],
        message: "A resolution note is required.",
      });
    }
  });

export const adminVerificationSchema = z
  .object({
    requestId: z.string().cuid(),
    status: z.enum(["APPROVED", "REJECTED"]),
    reviewNote: z.string().trim().max(1000).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.status === "REJECTED" && !data.reviewNote) {
      ctx.addIssue({
        code: "custom",
        path: ["reviewNote"],
        message: "A rejection reason is required.",
      });
    }
  });

export const notificationReadSchema = z
  .object({
    notificationId: z.string().cuid().optional(),
    markAll: z.boolean().optional(),
  })
  .refine(
    (data) =>
      Boolean(data.notificationId) ||
      data.markAll === true,
    "A notification or markAll is required."
  );
