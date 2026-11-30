/* Immo Finanz Pilot – Verbindungsdaten
   Nur öffentliche Angaben! Der "publishable key" darf öffentlich sein; geschützt wird über Row Level Security (supabase/01_einrichtung.sql).
   NIE den "secret key" / "service_role key" hier eintragen. */
window.IFP = window.IFP || {};
IFP.KONFIG = {
  supabaseUrl: "https://xagqmqpnortkotfuojhk.supabase.co",
  supabaseKey: "sb_publishable_sJ7JayWR_3yUr7aT5q8Hqg_ZgzggG4N",
  /* KI-Workflow (Woche 10): Make-Szenario „IFP – KI-Workflow“. Adresse und Zeichen sind ÖFFENTLICH –
     Schutz über Make-Filter (Zeichen, Größe) und das Gemini-Guthaben (5 €, kein Aufladen). */
  makeWebhook: "https://hook.eu1.make.com/meav63rs2xviwubov81ph9n8mmdry2w8",
  makeToken: "ifp-k7m4q9x2",
  kiZeitlimitMs: 45000,
  kiMaxZeichen: 60000
};
