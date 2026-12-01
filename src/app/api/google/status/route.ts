import { getUser } from "@/lib/cloud/auth-server";
import { googleConfigured, status } from "@/lib/google/server";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const r = await getUser(req);
  if ("response" in r) return r.response;
  if (!googleConfigured()) return Response.json({ configured: false, connected: false });
  return Response.json({ configured: true, ...(await status(r.user.id)) });
}
