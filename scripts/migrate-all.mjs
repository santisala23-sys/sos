import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { Pool, neonConfig } from "@neondatabase/serverless";
import ws from "ws";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const envPath = join(root, ".env.local");

if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    if (!process.env[key]) process.env[key] = value;
  }
}

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL no está configurada");
  process.exit(1);
}

neonConfig.webSocketConstructor = ws;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const migrations = [
  "001_initial_schema.sql",
  "002_scan_logs_notes_and_read.sql",
  "003_secondary_contacts_and_push.sql",
  "004_scan_messages.sql",
  "005_allergies_and_clinical_pdf.sql",
  "006_profile_type.sql",
  "007_google_auth.sql",
  "008_scanner_push_and_session.sql",
  "008_blood_type.sql",
  "009_security_and_admin.sql",
  "010_legal_consent.sql",
  "011_registration_eligibility.sql",
  "012_freemium_and_product_qr.sql",
  "013_store_products_orders.sql",
  "014_legal_entity_settings.sql",
  "014_store_product_images.sql",
  "015_account_self_service_and_purge.sql",
  "016_print_templates.sql",
  "017_print_template_white_canvas.sql",
  "018_scan_message_media.sql",
  "019_email_verification.sql",
  "020_profile_avatar.sql",
  "021_pet_medical_records_and_vet_tokens.sql",
  "022_pet_vet_visits.sql",
  "023_pet_preventive_and_attachments.sql",
  "024_object_saved_location.sql",
  "025_colgante_product_image.sql",
  "026_scan_log_approximate_location.sql",
  "027_push_subscription_device.sql",
  "028_batch_profile_type.sql",
  "029_preventive_reminders.sql",
  "030_preventive_checkup_kind.sql",
  "031_object_location_history.sql",
  "032_pet_profile_ficha.sql",
  "033_slug_nanoid.sql",
  "034_human_health_fields.sql",
  "035_password_reset.sql",
  "036_profile_shares.sql",
  "037_profile_share_invites.sql",
  "044_tutor_invites.sql",
  "045_preventive_doses.sql",
  "046_scan_log_accuracy.sql",
];

for (const file of migrations) {
  const path = join(root, "db/migrations", file);
  const sql = readFileSync(path, "utf8");
  process.stdout.write(`Aplicando ${file}... `);
  try {
    await pool.query(sql);
    console.log("OK");
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (
      message.includes("already exists") ||
      message.includes("duplicate_object")
    ) {
      console.log("omitido (ya aplicada)");
    } else {
      console.error("FALLÓ");
      console.error(message);
      await pool.end();
      process.exit(1);
    }
  }
}

await pool.end();
console.log("\nTodas las migraciones procesadas.");
