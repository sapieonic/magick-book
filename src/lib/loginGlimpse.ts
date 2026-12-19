import "server-only";
import { isDemoLoginAllowed } from "@/lib/auth/config";
import { connectDB } from "@/lib/db";
import { Account, Invoice, Lead, Workspace, type IAccount, type IInvoice, type ILead, type IWorkspace } from "@/lib/models";
import { PIPELINE_STAGES, type InvoiceStatus, type PipelineStage } from "@/lib/constants";
import { displayStatus } from "@/lib/receivables";

export interface LoginGlimpseInvoice {
  id: string;
  no: number;
  account: string;
  amount: number;
  status: InvoiceStatus;
}

export interface LoginGlimpseData {
  workspaceName: string;
  pipeline: Record<PipelineStage, number>;
  invoices: LoginGlimpseInvoice[];
}

/**
 * Public sign-in figures are allowed only for a local demo: demo login on,
 * Firebase off, and either no persistent database or an explicit demo flag.
 * A Firebase or Atlas deploy must not publish workspace data on /login.
 */
function firebaseClientConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
      process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN &&
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  );
}

export function loginGlimpseAllowed(): boolean {
  if (!isDemoLoginAllowed() || firebaseClientConfigured()) return false;
  const uri = process.env.MONGODB_URI?.trim();
  if (uri && process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO_LOGIN !== "true") return false;
  return true;
}

/**
 * Live pipeline and invoices for the sign-in screen, scoped to the single
 * demo workspace. More than one workspace hides the glimpse rather than
 * mixing tenants.
 */
export async function loadLoginGlimpse(): Promise<LoginGlimpseData | null> {
  if (!loginGlimpseAllowed()) return null;
  await connectDB();

  const workspaceCount = await Workspace.countDocuments();
  if (workspaceCount !== 1) return null;

  const workspace = await Workspace.findOne().select("name").lean<Pick<IWorkspace, "_id" | "name">>();
  if (!workspace) return null;
  const workspaceId = workspace._id;

  const pipeline = Object.fromEntries(PIPELINE_STAGES.map((s) => [s, 0])) as Record<PipelineStage, number>;
  const leads = await Lead.find({ workspaceId, deletedAt: null, stage: { $in: [...PIPELINE_STAGES] } })
    .select("stage estValue")
    .lean<Pick<ILead, "stage" | "estValue">[]>();
  for (const lead of leads) {
    if (lead.stage in pipeline) pipeline[lead.stage as PipelineStage] += lead.estValue || 0;
  }

  const accounts = await Account.find({ workspaceId, deletedAt: null })
    .select("name")
    .lean<Pick<IAccount, "_id" | "name">[]>();
  const liveIds = accounts.map((a) => a._id);
  const names = new Map(accounts.map((a) => [String(a._id), a.name]));
  const rows = await Invoice.find({
    workspaceId,
    deletedAt: null,
    status: { $in: ["sent", "overdue", "paid"] },
    accountId: { $in: liveIds },
  })
    .sort({ issuedAt: -1 })
    .limit(3)
    .lean<Pick<IInvoice, "_id" | "accountId" | "number" | "amount" | "status" | "issuedAt" | "dueAt">[]>();
  const now = new Date();

  return {
    workspaceName: workspace.name,
    pipeline,
    invoices: rows.flatMap((inv) => {
      const account = names.get(String(inv.accountId));
      if (!account) return [];
      return [
        {
          id: String(inv._id),
          no: inv.number,
          account,
          amount: inv.amount,
          status: displayStatus(inv, now),
        },
      ];
    }),
  };
}
