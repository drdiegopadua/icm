// Edge Function: envia notificações push do app do Instituto (Web Push / VAPID).
// Só quem é admin ou coordenação no ICM consegue chamar. Secrets necessários:
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (ex.: https://institutodasmontanhas.vercel.app)
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (obj: unknown, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ erro: "Método não permitido." }, 405);

  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  const { data: userData } = await sb.auth.getUser(token);
  if (!userData?.user) return json({ erro: "Entre no sistema para enviar avisos." }, 401);
  const { data: perfil } = await sb.from("perfis").select("papel, ativo").eq("id", userData.user.id).maybeSingle();
  if (!perfil?.ativo || !["admin", "coordenacao"].includes(perfil.papel)) {
    return json({ erro: "Sem permissão para enviar avisos." }, 403);
  }

  let body: { titulo?: string; texto?: string; url?: string; alunoIds?: string[] };
  try { body = await req.json(); } catch { return json({ erro: "Corpo inválido." }, 400); }
  const titulo = (body.titulo || "").trim().slice(0, 80);
  const texto = (body.texto || "").trim().slice(0, 240);
  if (!titulo || !texto) return json({ erro: "Informe título e texto." }, 400);

  webpush.setVapidDetails(
    Deno.env.get("VAPID_SUBJECT") || "https://institutodasmontanhas.vercel.app",
    Deno.env.get("VAPID_PUBLIC_KEY")!,
    Deno.env.get("VAPID_PRIVATE_KEY")!,
  );

  // Sem alunoIds = aviso geral (todos os celulares). Com alunoIds = só as famílias desses alunos.
  let consulta = sb.from("push_inscricoes").select("endpoint, p256dh, auth");
  if (body.alunoIds && body.alunoIds.length) consulta = consulta.in("aluno_id", body.alunoIds);
  const { data: inscricoes, error } = await consulta;
  if (error) return json({ erro: "Não foi possível ler as inscrições." }, 500);

  const payload = JSON.stringify({ titulo, texto, url: body.url || "#/inicio" });
  let enviados = 0, removidos = 0, falhas = 0;
  await Promise.all((inscricoes || []).map(async (i) => {
    try {
      await webpush.sendNotification(
        { endpoint: i.endpoint, keys: { p256dh: i.p256dh, auth: i.auth } },
        payload,
        { TTL: 86400 },
      );
      enviados++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) {
        await sb.from("push_inscricoes").delete().eq("endpoint", i.endpoint);
        removidos++;
      } else {
        falhas++;
      }
    }
  }));

  return json({ enviados, removidos, falhas });
});
