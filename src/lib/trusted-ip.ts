import { isIP } from "node:net";

export class TrustedIpUnavailableError extends Error {
  constructor() {
    super("Trusted client IP is unavailable.");
    this.name = "TrustedIpUnavailableError";
  }
}

function parseIp(value: string | null) {
  if (!value) {
    throw new TrustedIpUnavailableError();
  }

  const firstValue = value.split(",")[0]?.trim();

  if (!firstValue || isIP(firstValue) === 0) {
    throw new TrustedIpUnavailableError();
  }

  return firstValue;
}

export function getTrustedIp(request: Request) {
  if (process.env.NODE_ENV !== "production") {
    return "127.0.0.1";
  }

  const mode = process.env.TRUSTED_PROXY_MODE;

  let headerName: string | null = null;

  if (mode === "VERCEL") {
    headerName = "x-vercel-forwarded-for";
  } else if (mode === "CLOUDFLARE") {
    headerName = "cf-connecting-ip";
  } else if (mode === "NGINX") {
    headerName = "x-real-ip";
  } else if (mode === "CUSTOM") {
    headerName = process.env.TRUSTED_IP_HEADER || null;
  }

  if (!headerName) {
    throw new TrustedIpUnavailableError();
  }

  return parseIp(request.headers.get(headerName));
}
