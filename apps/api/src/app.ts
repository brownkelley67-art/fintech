import { randomUUID } from "node:crypto";
import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import helmet from "helmet";
import { z } from "zod";
import { getPrisma } from "./prisma";

const app = express();
const allowedOrigin = process.env.FRONTEND_ORIGIN ?? "http://localhost:3000";

app.use(helmet());
app.use(cors({ origin: allowedOrigin }));
app.use(express.json({ limit: "10kb" }));

type AdminRequest = Request & { adminUserId?: string };

async function requireAdmin(request: AdminRequest, response: Response, next: NextFunction) {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_ANON_KEY;
  const adminUserIds = (process.env.SUPABASE_ADMIN_USER_IDS ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);

  if (!supabaseUrl || !supabaseKey || adminUserIds.length === 0) {
    response.status(503).json({ error: "Admin authentication is not configured." });
    return;
  }

  const token = request.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) {
    response.status(401).json({ error: "Sign-in is required." });
    return;
  }

  try {
    const identityResponse = await fetch(`${supabaseUrl.replace(/\/$/, "")}/auth/v1/user`, {
      headers: { apikey: supabaseKey, Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(5000),
    });

    if (!identityResponse.ok) {
      response.status(401).json({ error: "Your session is invalid or has expired." });
      return;
    }

    const identity = z.object({ id: z.string().uuid() }).safeParse(await identityResponse.json());
    if (!identity.success) {
      response.status(401).json({ error: "Unable to verify your sign-in." });
      return;
    }
    if (!adminUserIds.includes(identity.data.id)) {
      response.status(403).json({ error: "This account is not authorized for administration." });
      return;
    }

    request.adminUserId = identity.data.id;
    next();
  } catch (error) {
    response.status(503).json({
      error: error instanceof Error && error.name === "TimeoutError"
        ? "Identity verification timed out."
        : "Identity verification is unavailable.",
    });
  }
}

function handleError(error: unknown, response: Response) {
  if (error instanceof z.ZodError) {
    response.status(400).json({ error: "Invalid request.", details: error.flatten().fieldErrors });
    return;
  }
  if (error instanceof Error && error.message === "DATABASE_URL is not configured.") {
    response.status(503).json({ error: "Database access is not configured." });
    return;
  }
  console.error("Admin API request failed:", error);
  response.status(500).json({ error: "The request could not be completed." });
}

const createAccountSchema = z.object({
  name: z.string().trim().min(2).max(100),
  currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/).default("USD"),
});
const statusSchema = z.object({
  status: z.enum(["ACTIVE", "RESTRICTED", "CLOSED"]),
  reason: z.string().trim().min(3).max(240),
});
const ledgerAdjustmentSchema = z.object({
  type: z.enum(["CREDIT", "DEBIT"]),
  amount: z.string().regex(/^(?:0\.(?:0[1-9]|[1-9]\d)|[1-9]\d{0,8}(?:\.\d{1,2})?)$/),
  reason: z.string().trim().min(3).max(240),
  idempotencyKey: z.string().uuid(),
});
const normalizeAmount = (value: string) => {
  const [whole, fraction = ""] = value.split(".");
  return `${whole}.${fraction.padEnd(2, "0")}`;
};

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok", financialMode: "internal-ledger-only" });
});

app.use("/api/admin", requireAdmin);

app.get("/api/admin/overview", async (_request, response) => {
  try {
    const prisma = getPrisma();
    const [accountCount, activeAccounts, balances, transactionCount, restrictedAccounts] = await Promise.all([
      prisma.account.count(),
      prisma.account.count({ where: { status: "ACTIVE" } }),
      prisma.account.groupBy({ by: ["currency"], _sum: { balance: true }, orderBy: { currency: "asc" } }),
      prisma.transaction.count(),
      prisma.account.count({ where: { status: "RESTRICTED" } }),
    ]);

    response.json({
      accountCount,
      activeAccounts,
      restrictedAccounts,
      internalLedgerBalances: balances.map(({ currency, _sum }) => ({
        currency,
        balance: _sum.balance?.toString() ?? "0.00",
      })),
      transactionCount,
    });
  } catch (error) {
    handleError(error, response);
  }
});

app.get("/api/admin/accounts", async (_request, response) => {
  try {
    const accounts = await getPrisma().account.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, ownerId: true, name: true, currency: true, balance: true, status: true, createdAt: true },
    });
    response.json(accounts.map((account) => ({ ...account, balance: account.balance.toString() })));
  } catch (error) {
    handleError(error, response);
  }
});

app.post("/api/admin/accounts", async (request: AdminRequest, response) => {
  try {
    const input = createAccountSchema.parse(request.body);
    const prisma = getPrisma();
    const account = await prisma.$transaction(async (transaction) => {
      const created = await transaction.account.create({
        data: {
          ownerId: `CUS-${randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase()}`,
          name: input.name,
          currency: input.currency,
          balance: "0.00",
          status: "ACTIVE",
        },
      });
      await transaction.adminAuditLog.create({
        data: { actorId: request.adminUserId!, action: "ACCOUNT_CREATED", entityId: created.id, details: input.name },
      });
      return created;
    });
    response.status(201).json({ ...account, balance: account.balance.toString() });
  } catch (error) {
    handleError(error, response);
  }
});

app.patch("/api/admin/accounts/:id/status", async (request: AdminRequest, response) => {
  try {
    const accountId = z.string().min(1).parse(request.params.id);
    const { status, reason } = statusSchema.parse(request.body);
    const prisma = getPrisma();
    const account = await prisma.$transaction(async (transaction) => {
      const update = await transaction.account.updateMany({
        where: { id: accountId, status: { not: "CLOSED" } },
        data: { status },
      });
      if (update.count !== 1) {
        const existing = await transaction.account.findUnique({ where: { id: accountId } });
        if (!existing) throw new Error("ACCOUNT_NOT_FOUND");
        throw new Error("ACCOUNT_CLOSED");
      }
      const updated = await transaction.account.findUniqueOrThrow({ where: { id: accountId } });
      await transaction.adminAuditLog.create({
        data: {
          actorId: request.adminUserId!,
          action: "ACCOUNT_STATUS_CHANGED",
          entityId: updated.id,
          details: `${status}: ${reason}`,
        },
      });
      return updated;
    });
    response.json({ ...account, balance: account.balance.toString() });
  } catch (error) {
    if (error instanceof Error && error.message === "ACCOUNT_NOT_FOUND") {
      response.status(404).json({ error: "Account not found." });
      return;
    }
    if (error instanceof Error && error.message === "ACCOUNT_CLOSED") {
      response.status(409).json({ error: "Closed accounts cannot be changed." });
      return;
    }
    handleError(error, response);
  }
});

app.post("/api/admin/accounts/:id/ledger-adjustments", async (request: AdminRequest, response) => {
  try {
    const accountId = z.string().min(1).parse(request.params.id);
    const input = ledgerAdjustmentSchema.parse(request.body);
    const prisma = getPrisma();
    const result = await prisma.$transaction(async (transaction) => {
      const amount = normalizeAmount(input.amount);
      const existing = await transaction.transaction.findUnique({
        where: { idempotencyKey: input.idempotencyKey },
      });
      if (existing) {
        if (existing.accountId !== accountId || existing.type !== input.type || existing.amount.toFixed(2) !== amount || existing.description !== input.reason) {
          throw new Error("IDEMPOTENCY_KEY_REUSED");
        }
        const account = await transaction.account.findUniqueOrThrow({ where: { id: accountId } });
        return { account, entry: existing };
      }
      const update = await transaction.account.updateMany({
        where: {
          id: accountId,
          status: "ACTIVE",
          ...(input.type === "DEBIT" ? { balance: { gte: amount } } : {}),
        },
        data: { balance: input.type === "CREDIT" ? { increment: amount } : { decrement: amount } },
      });

      if (update.count !== 1) {
        const account = await transaction.account.findUnique({ where: { id: accountId } });
        if (!account) throw new Error("ACCOUNT_NOT_FOUND");
        if (account.status !== "ACTIVE") throw new Error("ACCOUNT_NOT_ACTIVE");
        throw new Error("INSUFFICIENT_BALANCE");
      }

      const entry = await transaction.transaction.create({
        data: {
          accountId,
          description: input.reason,
          category: "ADMIN_ADJUSTMENT",
          amount,
          type: input.type,
          status: "POSTED",
          idempotencyKey: input.idempotencyKey,
        },
      });
      await transaction.ledgerEntry.create({
        data: {
          accountId,
          transactionId: entry.id,
          amount: input.type === "CREDIT" ? amount : `-${amount}`,
        },
      });
      await transaction.adminAuditLog.create({
        data: {
          actorId: request.adminUserId!,
          action: `LEDGER_${input.type}`,
          entityId: accountId,
          details: `${amount} ${input.reason}`,
        },
      });
      const account = await transaction.account.findUniqueOrThrow({ where: { id: accountId } });
      return { account, entry };
    });

    response.status(201).json({
      transaction: result.entry,
      account: { ...result.account, balance: result.account.balance.toString() },
    });
  } catch (error) {
    if (error instanceof Error) {
      const expectedErrors: Record<string, [number, string]> = {
        ACCOUNT_NOT_FOUND: [404, "Account not found."],
        ACCOUNT_NOT_ACTIVE: [409, "Only active accounts can be adjusted."],
        INSUFFICIENT_BALANCE: [409, "The account does not have enough internal ledger balance."],
        IDEMPOTENCY_KEY_REUSED: [409, "That request key was already used for a different adjustment."],
      };
      const expected = expectedErrors[error.message];
      if (expected) {
        response.status(expected[0]).json({ error: expected[1] });
        return;
      }
    }
    handleError(error, response);
  }
});

app.get("/api/admin/transactions", async (_request, response) => {
  try {
    const transactions = await getPrisma().transaction.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { account: { select: { name: true, ownerId: true, currency: true } } },
    });
    response.json(transactions.map((entry) => ({ ...entry, amount: entry.amount.toString() })));
  } catch (error) {
    handleError(error, response);
  }
});

app.get("/api/admin/audit-log", async (_request, response) => {
  try {
    const entries = await getPrisma().adminAuditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    response.json(entries);
  } catch (error) {
    handleError(error, response);
  }
});

app.use((error: unknown, _request: Request, response: Response, _next: NextFunction) => {
  handleError(error, response);
});

export default app;
