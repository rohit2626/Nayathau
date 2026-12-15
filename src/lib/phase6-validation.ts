import { z } from "zod";

const adminPaginationSchema = z.object({
  page: z.coerce.number().int().min(1).max(100000),
  limit: z.coerce.number().int().min(1).max(50),
});

export function parseAdminPagination(
  searchParams: URLSearchParams
) {
  const result = adminPaginationSchema.safeParse({
    page: searchParams.get("page") ?? "1",
    limit: searchParams.get("limit") ?? "20",
  });

  return result.success ? result.data : null;
}

export const adminUserActionSchema = z.object({
  userId: z.string().cuid(),
  action: z.enum(["SUSPEND", "REACTIVATE"]),
});

export const adminListingDecisionSchema = z
  .object({
    listingId: z.string().cuid(),
    status: z.enum(["APPROVED", "REJECTED"]),
    rejectionReason: z.string().trim().max(1000).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.status === "REJECTED" && !data.rejectionReason) {
      ctx.addIssue({
        code: "custom",
        path: ["rejectionReason"],
        message: "A rejection reason is required.",
      });
    }
  });

export const adminListingBulkSchema = z
  .object({
    listingIds: z.array(z.string().cuid()).min(1).max(50),
    status: z.enum(["APPROVED", "REJECTED"]),
    rejectionReason: z.string().trim().max(1000).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.status === "REJECTED" && !data.rejectionReason) {
      ctx.addIssue({
        code: "custom",
        path: ["rejectionReason"],
        message: "A rejection reason is required.",
      });
    }
  });
