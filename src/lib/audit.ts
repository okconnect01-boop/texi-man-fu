import { db } from "@/db";
import { auditLogs } from "@/db/schema";

/** Records a security or business event (sign-in, role change, ride completion, pricing change...). */
export async function logAudit(actorId: number | null, action: string, details?: string): Promise<void> {
  await db.insert(auditLogs).values({ actorId, action, details: details ?? null });
}
