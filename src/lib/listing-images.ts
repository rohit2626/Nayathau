import type { Prisma } from "@/generated/prisma/client";

export class ListingImageOwnershipError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ListingImageOwnershipError";
  }
}

export async function attachListingImages(
  tx: Prisma.TransactionClient,
  ownerId: string,
  listingId: string,
  publicUrls: string[]
) {
  if (publicUrls.length === 0) {
    return;
  }

  const uniqueUrls = [...new Set(publicUrls)];

  if (uniqueUrls.length !== publicUrls.length) {
    throw new ListingImageOwnershipError(
      "Duplicate listing image."
    );
  }

  await tx.$executeRaw`
    SELECT pg_advisory_xact_lock(
      hashtextextended(${ownerId}, 0)
    )
  `;

  const activeCount = await tx.uploadedImage.count({
    where: {
      ownerId,
      status: "ATTACHED",
    },
  });

  if (activeCount + uniqueUrls.length > 100) {
    throw new ListingImageOwnershipError(
      "Active image limit reached."
    );
  }

  const result = await tx.uploadedImage.updateMany({
    where: {
      publicUrl: { in: uniqueUrls },
      ownerId,
      status: "PENDING",
      expiresAt: { gt: new Date() },
    },
    data: {
      status: "ATTACHED",
      listingId,
      attachedAt: new Date(),
      expiresAt: null,
    },
  });

  if (result.count !== uniqueUrls.length) {
    throw new ListingImageOwnershipError(
      "One or more listing images are invalid."
    );
  }
}

export async function updateListingImages(
  tx: Prisma.TransactionClient,
  ownerId: string,
  listingId: string,
  requestedUrls: string[]
) {
  const uniqueUrls = [...new Set(requestedUrls)];

  if (uniqueUrls.length !== requestedUrls.length) {
    throw new ListingImageOwnershipError(
      "Duplicate listing image."
    );
  }

  await tx.$executeRaw`
    SELECT pg_advisory_xact_lock(
      hashtextextended(${ownerId}, 0)
    )
  `;

  const existing = await tx.uploadedImage.findMany({
    where: {
      ownerId,
      listingId,
      status: "ATTACHED",
    },
    select: {
      publicUrl: true,
    },
  });

  const existingUrls = new Set(
    existing.map((image) => image.publicUrl)
  );
  const requestedSet = new Set(uniqueUrls);

  const removedUrls = [...existingUrls].filter(
    (url) => !requestedSet.has(url)
  );

  const newUrls = uniqueUrls.filter(
    (url) => !existingUrls.has(url)
  );

  if (newUrls.length > 0) {
    const activeCount = await tx.uploadedImage.count({
      where: {
        ownerId,
        status: "ATTACHED",
      },
    });

    if (activeCount + newUrls.length > 100) {
      throw new ListingImageOwnershipError(
        "Active image limit reached."
      );
    }

    const attached = await tx.uploadedImage.updateMany({
      where: {
        publicUrl: { in: newUrls },
        ownerId,
        status: "PENDING",
        expiresAt: { gt: new Date() },
      },
      data: {
        status: "ATTACHED",
        listingId,
        attachedAt: new Date(),
        expiresAt: null,
      },
    });

    if (attached.count !== newUrls.length) {
      throw new ListingImageOwnershipError(
        "One or more listing images are invalid."
      );
    }
  }

  if (removedUrls.length > 0) {
    await tx.uploadedImage.updateMany({
      where: {
        publicUrl: { in: removedUrls },
        ownerId,
        listingId,
        status: "ATTACHED",
      },
      data: {
        status: "ORPHANED",
        listingId: null,
        attachedAt: null,
        expiresAt: new Date(),
      },
    });
  }
}
