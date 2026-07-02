import { type Request, type Response, type NextFunction } from "express";
import { getAuth } from "@clerk/express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
}

export async function getOrCreateUser(req: Request) {
  const { userId } = getAuth(req);
  if (!userId) return null;

  const existing = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
  if (existing.length > 0) return existing[0];

  const clerkUser = (req as any).auth?.sessionClaims;
  const email = clerkUser?.email ?? `${userId}@unknown.com`;
  const name = clerkUser?.name ?? clerkUser?.firstName ?? "User";

  const [created] = await db.insert(usersTable).values({
    id: userId,
    email,
    name,
    role: "viewer",
  }).returning();
  return created;
}

export function requireRole(roles: string[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const { userId } = getAuth(req);
    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const user = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
    if (user.length === 0 || !roles.includes(user[0].role)) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
    next();
  };
}
