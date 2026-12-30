import { getDb } from "./db";
import { RequestService } from "./service";

const globalForSvc = globalThis as unknown as { __bacSvc?: RequestService };

export function getRequestService(): RequestService {
  if (!globalForSvc.__bacSvc) globalForSvc.__bacSvc = new RequestService(getDb());
  return globalForSvc.__bacSvc;
}

/** Null where there is no local file to keep it in (the live site): the queue predates Event Access and was never live. */
export function requestServiceOrNull(): RequestService | null {
  try {
    return getRequestService();
  } catch {
    return null;
  }
}

export { DomainError, RequestService } from "./service";
