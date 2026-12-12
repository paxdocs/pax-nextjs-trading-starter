import "server-only";
import { PaxClient, PaxError } from "@predictasiax/api";
import { config } from "./config";

let client: PaxClient | null = null;

/** One client per server process. Your API key never leaves the server. */
export function pax(): PaxClient {
  if (!client) {
    client = new PaxClient({ apiKey: config.apiKey, userAgent: "pax-nextjs-trading-starter/0.1.0" });
  }
  return client;
}

/** The `data` of an API envelope, or the value itself when it has none. */
export function data<T = any>(res: unknown): T {
  if (res && typeof res === "object" && "data" in (res as Record<string, unknown>)) {
    return (res as { data: T }).data;
  }
  return res as T;
}

export type ApiError = { code: string; message: string; status: number };

export function toApiError(e: unknown): ApiError {
  if (e instanceof PaxError) return { code: e.code, message: e.message, status: e.httpStatus || 500 };
  return { code: "INTERNAL_ERROR", message: "Something went wrong. Please try again.", status: 500 };
}
