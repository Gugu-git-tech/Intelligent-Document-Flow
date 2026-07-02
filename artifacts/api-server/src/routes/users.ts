import { Router } from "express";
import { getAuth } from "@clerk/express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, getOrCreateUser } from "../lib/auth";
import {
  GetCurrentUserResponse,
  ListUsersResponse,
  UpdateUserRoleParams,
  UpdateUserRoleBody,
} from "@workspace/api-zod";

const router = Router();

router.get("/me", requireAuth, async (req, res) => {
  try {
    const user = await getOrCreateUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const parsed = GetCurrentUserResponse.parse({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      createdAt: user.createdAt?.toISOString() ?? null,
    });
    res.json(parsed);
  } catch (err) {
    req.log.error(err, "Failed to get current user");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/", requireAuth, async (req, res) => {
  try {
    const { userId } = getAuth(req);
    const currentUser = await db.select().from(usersTable).where(eq(usersTable.id, userId!)).limit(1);
    if (currentUser.length === 0 || currentUser[0].role !== "admin") {
      res.status(403).json({ error: "Admin only" });
      return;
    }
    const users = await db.select().from(usersTable);
    const parsed = ListUsersResponse.parse(users.map(u => ({
      id: u.id,
      email: u.email,
      name: u.name,
      role: u.role,
      createdAt: u.createdAt?.toISOString() ?? null,
    })));
    res.json(parsed);
  } catch (err) {
    req.log.error(err, "Failed to list users");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/:userId/role", requireAuth, async (req, res) => {
  try {
    const { userId: currentUserId } = getAuth(req);
    const currentUser = await db.select().from(usersTable).where(eq(usersTable.id, currentUserId!)).limit(1);
    if (currentUser.length === 0 || currentUser[0].role !== "admin") {
      res.status(403).json({ error: "Admin only" });
      return;
    }

    const params = UpdateUserRoleParams.parse(req.params);
    const body = UpdateUserRoleBody.parse(req.body);

    const [updated] = await db.update(usersTable)
      .set({ role: body.role })
      .where(eq(usersTable.id, params.userId))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    res.json({
      id: updated.id,
      email: updated.email,
      name: updated.name,
      role: updated.role,
      createdAt: updated.createdAt?.toISOString() ?? null,
    });
  } catch (err) {
    req.log.error(err, "Failed to update user role");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
