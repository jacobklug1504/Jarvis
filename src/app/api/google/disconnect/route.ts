import { getUser } from "@/lib/cloud/auth-server";
import { disconnect } from "@/lib/google/server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const r = await getUser(req);
  if ("response" in r) return r.response;
  await disconnect(r.user.id);
  return Response.json({ ok: true });
}
