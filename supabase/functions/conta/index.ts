// Servir: cadastro sem e-mail de confirmação e redefinição de senha feita pelo líder.
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

const URL_ = Deno.env.get("SUPABASE_URL")!;
const admin = createClient(URL_, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function tempPass() {
  const abc = "abcdefghjkmnpqrstuvwxyz23456789";
  const b = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(b, (x) => abc[x % abc.length]).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Método não permitido." }, 405);
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Pedido inválido." }, 400); }

  if (body.action === "signup") {
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const name = String(body.name || "").trim().slice(0, 80);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 200)
      return json({ error: "E-mail inválido." }, 400);
    if (password.length < 6 || password.length > 72)
      return json({ error: "A senha precisa ter de 6 a 72 caracteres." }, 400);
    const { error } = await admin.auth.admin.createUser({
      email, password, email_confirm: true, user_metadata: { name },
    });
    if (error) {
      const dup = /already|registered|exists/i.test(error.message);
      return json({ error: dup ? "Este e-mail já tem conta. Entre com sua senha." : error.message }, dup ? 409 : 400);
    }
    return json({ ok: true });
  }

  if (body.action === "reset") {
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: u, error: ue } = await admin.auth.getUser(token);
    if (ue || !u?.user) return json({ error: "Entre na sua conta de novo." }, 401);
    const church = String(body.church_id || ""), target = String(body.user_id || "");
    if (!church || !target || target === u.user.id) return json({ error: "Pedido inválido." }, 400);
    const { data: rows, error: me } = await admin.from("members").select("user_id,role")
      .eq("church_id", church).in("user_id", [u.user.id, target]);
    if (me) return json({ error: me.message }, 500);
    const caller = rows?.find((r) => r.user_id === u.user.id);
    const tgt = rows?.find((r) => r.user_id === target);
    if (caller?.role !== "leader") return json({ error: "Só líderes podem redefinir senhas." }, 403);
    if (!tgt) return json({ error: "Essa pessoa não está na sua igreja." }, 404);
    if (tgt.role === "leader") return json({ error: "Não dá para redefinir a senha de outro líder." }, 403);
    const { count } = await admin.from("members").select("church_id", { count: "exact", head: true })
      .eq("user_id", target).neq("church_id", church);
    if (count) return json({ error: "Essa pessoa também participa de outra igreja; ela precisa recuperar a senha sozinha." }, 403);
    const password = tempPass();
    const { data: tu, error: te } = await admin.auth.admin.updateUserById(target, { password });
    if (te) return json({ error: te.message }, 400);
    return json({ ok: true, password, email: tu.user?.email || "" });
  }

  return json({ error: "Ação desconhecida." }, 400);
});
