import { randomUUID } from "node:crypto";

import { prisma } from "@/lib/prisma";

export class BcryptReservationUnavailableError extends Error {
  constructor(message = "Bcrypt reservation is unavailable.") {
    super(message);
    this.name = "BcryptReservationUnavailableError";
  }
}

export type BcryptReservation = {
  globalId: string;
  accountId: string;
  globalWorkerId: string;
  accountWorkerId: string;
};

export async function reserveBcrypt(accountKey: string) {
  const workerId = randomUUID();
  const globalWorkerId = `${workerId}-global`;
  const accountWorkerId = `${workerId}-account`;
  const ownerProcessId = String(process.pid);

  try {
    return await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`
        SELECT pg_advisory_xact_lock(
          hashtextextended('bcrypt-global', 0)
        )
      `;

      await tx.$executeRaw`
        SELECT pg_advisory_xact_lock(
          hashtextextended(${accountKey}, 0)
        )
      `;

      const globalRows = await tx.$queryRaw<
        Array<{ count: number }>
      >`
        SELECT COUNT(*)::int AS count
        FROM "BcryptReservation"
        WHERE "scope" = 'GLOBAL'::"BcryptReservationScope"
      `;

      const accountRows = await tx.$queryRaw<
        Array<{ count: number }>
      >`
        SELECT COUNT(*)::int AS count
        FROM "BcryptReservation"
        WHERE "scope" = 'ACCOUNT'::"BcryptReservationScope"
          AND "key" = ${accountKey}
      `;

      if ((globalRows[0]?.count ?? 0) >= 8) {
        throw new BcryptReservationUnavailableError(
          "Global bcrypt concurrency limit reached."
        );
      }

      if ((accountRows[0]?.count ?? 0) >= 1) {
        throw new BcryptReservationUnavailableError(
          "Account bcrypt concurrency limit reached."
        );
      }

      const heartbeatAt = new Date();

      const globalReservation =
        await tx.bcryptReservation.create({
          data: {
            scope: "GLOBAL",
            key: "global",
            ownerProcessId,
            workerId: globalWorkerId,
            heartbeatAt,
          },
        });

      const accountReservation =
        await tx.bcryptReservation.create({
          data: {
            scope: "ACCOUNT",
            key: accountKey,
            ownerProcessId,
            workerId: accountWorkerId,
            heartbeatAt,
          },
        });

      return {
        globalId: globalReservation.id,
        accountId: accountReservation.id,
        globalWorkerId,
        accountWorkerId,
      };
    });
  } catch (error) {
    if (error instanceof BcryptReservationUnavailableError) {
      throw error;
    }

    throw new BcryptReservationUnavailableError(
      "Unable to reserve bcrypt operation."
    );
  }
}

export async function heartbeatBcrypt(
  reservation: BcryptReservation
) {
  const result = await prisma.bcryptReservation.updateMany({
    where: {
      id: {
        in: [reservation.globalId, reservation.accountId],
      },
      workerId: {
        in: [
          reservation.globalWorkerId,
          reservation.accountWorkerId,
        ],
      },
    },
    data: {
      heartbeatAt: new Date(),
    },
  });

  if (result.count !== 2) {
    throw new BcryptReservationUnavailableError(
      "Unable to heartbeat bcrypt reservations."
    );
  }
}

export async function releaseBcrypt(
  reservation: BcryptReservation
) {
  const result = await prisma.bcryptReservation.deleteMany({
    where: {
      id: {
        in: [reservation.globalId, reservation.accountId],
      },
      workerId: {
        in: [
          reservation.globalWorkerId,
          reservation.accountWorkerId,
        ],
      },
    },
  });

  if (result.count !== 2) {
    throw new BcryptReservationUnavailableError(
      "Unable to release bcrypt reservations."
    );
  }
}
