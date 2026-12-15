import { Worker } from "node:worker_threads";

import {
  heartbeatBcrypt,
  releaseBcrypt,
  reserveBcrypt,
  type BcryptReservation,
} from "@/lib/bcrypt-reservation";

const WORKER_CODE = `
const { parentPort } = require("node:worker_threads");
const { compare } = require("bcryptjs");

parentPort.on("message", async ({ password, passwordHash }) => {
  try {
    const matches = await compare(password, passwordHash);
    parentPort.postMessage({ matches });
  } catch (error) {
    parentPort.postMessage({
      error: error instanceof Error ? error.message : "Bcrypt failed.",
    });
  }
});
`;

function runWorker(
  password: string,
  passwordHash: string,
  reservation: BcryptReservation
) {
  return new Promise<boolean>((resolve, reject) => {
    const worker = new Worker(WORKER_CODE, {
      eval: true,
      workerData: null,
    });

    let settled = false;

    const finish = (callback: () => void) => {
      if (settled) return;

      settled = true;
      clearInterval(heartbeat);
      clearTimeout(timeout);
      void worker.terminate();
      callback();
    };

    const heartbeat = setInterval(() => {
      heartbeatBcrypt(reservation).catch(() => {
        finish(() => {
          reject(
            new Error(
              "Unable to heartbeat bcrypt reservation."
            )
          );
        });
      });
    }, 2000);

    const timeout = setTimeout(() => {
      finish(() => {
        reject(new Error("Bcrypt operation timed out."));
      });
    }, 10000);

    worker.on("message", (message: {
      matches?: boolean;
      error?: string;
    }) => {
      if (message.error) {
        finish(() => reject(new Error(message.error)));
        return;
      }

      finish(() => resolve(Boolean(message.matches)));
    });

    worker.on("error", (error) => {
      finish(() => reject(error));
    });

    worker.on("exit", (code) => {
      if (!settled) {
        finish(() => {
          reject(
            new Error(
              `Bcrypt worker exited unexpectedly (${code}).`
            )
          );
        });
      }
    });

    worker.postMessage({ password, passwordHash });
  });
}

export async function comparePasswordWithReservation(
  password: string,
  passwordHash: string,
  accountKey: string
) {
  const reservation = await reserveBcrypt(accountKey);

  try {
    return await runWorker(password, passwordHash, reservation);
  } finally {
    await releaseBcrypt(reservation);
  }
}
