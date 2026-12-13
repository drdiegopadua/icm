// Edge Function: avisa as famílias quando a van está chegando ao ponto (Web Push / VAPID).
// Chamada a cada minuto pelo pg_cron (ver supabase/icm_v27_van_chegando.sql). Não exige login:
// ela só envia o que o banco já decidiu (van a menos de 800 m do ponto, um aviso por dia e por parada).
// Publique com: supabase functions deploy push-van --no-verify-jwt
// Secrets: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (já usados pelo push-enviar).
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

Deno.serve(async () => {
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data, error } = await sb.rpc("van_chegando_pendentes");
  if (error) return new Response(JSON.stringify({ erro: "Falha ao consultar os avisos." }), { status: 500 });
  if (!data || !data.length) return new Response(JSON.stringify({ enviados: 0 }), { headers: { "Content-Type": "application/json" } });

  webpush.setVapidDetails(
    Deno.env.get("VAPID_SUBJECT") || "https://institutodasmontanhas.vercel.app",
    Deno.env.get("VAPID_PUBLIC_KEY")!,
    Deno.env.get("VAPID_PRIVATE_KEY")!,
  );

  let enviados = 0, removidos = 0, falhas = 0;
  await Promise.all(data.map(async (i: { endpoint: string; p256dh: string; auth: string; titulo: string; texto: string; url: string }) => {
    try {
      await webpush.sendNotification(
        { endpoint: i.endpoint, keys: { p256dh: i.p256dh, auth: i.auth } },
        JSON.stringify({ titulo: i.titulo, texto: i.texto, url: i.url }),
        { TTL: 600 },
      );
      enviados++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) { await sb.from("push_inscricoes").delete().eq("endpoint", i.endpoint); removidos++; }
      else falhas++;
    }
  }));

  return new Response(JSON.stringify({ enviados, removidos, falhas }), { headers: { "Content-Type": "application/json" } });
});
