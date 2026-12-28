import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
const headers = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info" };
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  const url = Deno.env.get("SUPABASE_URL")!;
  const moi = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } });
  const { data: admin } = await moi.rpc("is_admin");
  if (admin !== true) return new Response("Interdit", { status: 403, headers });
  const { titre, message } = await req.json();
  webpush.setVapidDetails("https://v75eur.github.io/vitrino/", Deno.env.get("VAPID_PUBLIC")!, Deno.env.get("VAPID_PRIVATE")!);
  const db = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data } = await db.from("push_subs").select("*");
  let envoyes = 0;
  for (const l of data ?? []) {
    try { await webpush.sendNotification(l.sub, JSON.stringify({ titre, message })); envoyes++; }
    catch (e) { if (e.statusCode === 404 || e.statusCode === 410) await db.from("push_subs").delete().eq("endpoint", l.endpoint); }
  }
  return Response.json({ envoyes }, { headers });
});
