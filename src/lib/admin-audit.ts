import type { Prisma } from "@/generated/prisma/client";
import type {
  AdminAction,
  ListingStatus,
} from "@/generated/prisma/enums";

export async function createAdminAuditLog(
  tx: Prisma.TransactionClient,
  input: {
    actorId: string;
    action: AdminAction;
    targetType: string;
    targetId: string;
    metadata?: Prisma.InputJsonValue;
  }
) {
  await tx.adminAuditLog.create({
    data: {
      actorId: input.actorId,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId,
      metadata: input.metadata,
    },
  });
}

export async function createListingStatusHistory(
  tx: Prisma.TransactionClient,
  input: {
    listingId: string;
    actorId: string;
    fromStatus: ListingStatus;
    toStatus: ListingStatus;
    rejectionReason?: string | null;
  }
) {
  await tx.listingStatusHistory.create({
    data: {
      listingId: input.listingId,
      actorId: input.actorId,
      fromStatus: input.fromStatus,
      toStatus: input.toStatus,
      rejectionReason: input.rejectionReason ?? null,
    },
  });
}
