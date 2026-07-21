import { env } from "cloudflare:workers";
import { getChatGPTUser } from "../../chatgpt-auth";

export const dynamic = "force-dynamic";

const CREATE_PROFILES = `CREATE TABLE IF NOT EXISTS profiles (
  email TEXT PRIMARY KEY NOT NULL,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'librarian', 'user')),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
)`;

async function requireApiUser() {
  return getChatGPTUser();
}

async function ensureSchema() {
  await env.DB.prepare(CREATE_PROFILES).run();
}

export async function GET() {
  const user = await requireApiUser();
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  await ensureSchema();
  const profile = await env.DB.prepare("SELECT email, display_name AS displayName, role, created_at AS createdAt FROM profiles WHERE email = ? LIMIT 1").bind(user.email).first();
  return Response.json({ profile });
}

export async function POST(request: Request) {
  const user = await requireApiUser();
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const body = await request.json().catch(() => null) as { role?: string } | null;
  if (!body || !["admin", "librarian", "user"].includes(body.role ?? "")) return Response.json({ error: "Choose a valid account role." }, { status: 400 });
  await ensureSchema();
  const now = Date.now();
  await env.DB.prepare("INSERT INTO profiles (email, display_name, role, created_at, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(email) DO UPDATE SET display_name = excluded.display_name, updated_at = excluded.updated_at")
    .bind(user.email, user.displayName, body.role, now, now).run();
  return Response.json({ profile: { email: user.email, displayName: user.displayName, role: body.role } }, { status: 201 });
}
