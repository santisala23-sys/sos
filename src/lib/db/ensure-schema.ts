import { getSql } from "@/lib/db/index";

let deferredMigrationsReady: Promise<void> | null = null;

/**
 * Aplica en caliente migraciones 031/032 si aún no corrieron en prod.
 * Idempotente: seguro llamarlo antes de leer qr_profiles o guardar ubicaciones.
 */
export function ensureDeferredMigrations(): Promise<void> {
  if (!deferredMigrationsReady) {
    deferredMigrationsReady = applyDeferredMigrations().catch((error) => {
      deferredMigrationsReady = null;
      throw error;
    });
  }
  return deferredMigrationsReady;
}

async function applyDeferredMigrations(): Promise<void> {
  const sql = getSql();

  await sql`
    ALTER TABLE qr_profiles
      ADD COLUMN IF NOT EXISTS pet_breed TEXT,
      ADD COLUMN IF NOT EXISTS pet_birth_date DATE
  `;

  await sql`
    DO $$ BEGIN
      ALTER TABLE qr_profiles
        ADD CONSTRAINT qr_profiles_pet_breed_len
        CHECK (pet_breed IS NULL OR char_length(btrim(pet_breed)) BETWEEN 1 AND 120);
    EXCEPTION
      WHEN duplicate_object THEN NULL;
    END $$
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS pet_weight_entries (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      pet_id UUID NOT NULL REFERENCES qr_profiles (id) ON DELETE CASCADE,
      weight_kg NUMERIC(6, 2) NOT NULL,
      recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      source TEXT NOT NULL,
      visit_id UUID REFERENCES pet_vet_visits (id) ON DELETE SET NULL,
      notes TEXT NOT NULL DEFAULT '',
      vet_name TEXT,
      CONSTRAINT pet_weight_entries_source_check
        CHECK (source IN ('tutor', 'vet')),
      CONSTRAINT pet_weight_entries_kg_range
        CHECK (weight_kg > 0 AND weight_kg <= 200),
      CONSTRAINT pet_weight_entries_notes_len
        CHECK (char_length(notes) <= 500)
    )
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS pet_weight_entries_pet_id_idx
      ON pet_weight_entries (pet_id, recorded_at DESC)
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS object_saved_locations (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      profile_id UUID NOT NULL REFERENCES qr_profiles(id) ON DELETE CASCADE,
      latitude NUMERIC NOT NULL,
      longitude NUMERIC NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS idx_object_saved_locations_profile_created
      ON object_saved_locations (profile_id, created_at DESC)
  `;

  await sql`
    ALTER TABLE qr_profiles DROP CONSTRAINT IF EXISTS qr_profiles_slug_format
  `;

  await sql`
    DO $$ BEGIN
      ALTER TABLE qr_profiles
        ADD CONSTRAINT qr_profiles_slug_format CHECK (
          slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
          OR slug ~ '^[A-Za-z0-9_-]{21}$'
        );
    EXCEPTION
      WHEN duplicate_object THEN NULL;
    END $$
  `;

  await sql`
    ALTER TABLE qr_profiles
      ADD COLUMN IF NOT EXISTS health_insurance TEXT
  `;

  await sql`
    DO $$ BEGIN
      ALTER TABLE qr_profiles
        ADD CONSTRAINT qr_profiles_health_insurance_len
        CHECK (
          health_insurance IS NULL
          OR char_length(btrim(health_insurance)) BETWEEN 1 AND 200
        );
    EXCEPTION
      WHEN duplicate_object THEN NULL;
    END $$
  `;

  await sql`
    ALTER TABLE users
      ADD COLUMN IF NOT EXISTS password_reset_token_hash TEXT,
      ADD COLUMN IF NOT EXISTS password_reset_expires_at TIMESTAMPTZ,
      ADD COLUMN IF NOT EXISTS password_reset_sent_at TIMESTAMPTZ
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS profile_shares (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      profile_id UUID NOT NULL REFERENCES qr_profiles (id) ON DELETE CASCADE,
      owner_user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
      shared_with_user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
      can_receive_alerts BOOLEAN NOT NULL DEFAULT TRUE,
      can_view_profile BOOLEAN NOT NULL DEFAULT FALSE,
      can_edit_profile BOOLEAN NOT NULL DEFAULT FALSE,
      can_view_health_book BOOLEAN NOT NULL DEFAULT FALSE,
      can_save_location BOOLEAN NOT NULL DEFAULT FALSE,
      expires_at TIMESTAMPTZ,
      revoked_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      CONSTRAINT profile_shares_not_self CHECK (owner_user_id <> shared_with_user_id),
      CONSTRAINT profile_shares_unique_active UNIQUE (profile_id, shared_with_user_id)
    )
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS profile_shares_profile_id_idx
      ON profile_shares (profile_id)
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS profile_shares_shared_with_idx
      ON profile_shares (shared_with_user_id)
  `;

  await sql`
    ALTER TABLE profile_shares
      ADD COLUMN IF NOT EXISTS display_name TEXT
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS profile_share_invites (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      profile_id UUID NOT NULL REFERENCES qr_profiles (id) ON DELETE CASCADE,
      owner_user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
      token TEXT NOT NULL UNIQUE,
      can_receive_alerts BOOLEAN NOT NULL DEFAULT TRUE,
      can_view_profile BOOLEAN NOT NULL DEFAULT FALSE,
      can_edit_profile BOOLEAN NOT NULL DEFAULT FALSE,
      can_view_health_book BOOLEAN NOT NULL DEFAULT FALSE,
      can_save_location BOOLEAN NOT NULL DEFAULT FALSE,
      share_expires_at TIMESTAMPTZ,
      invite_expires_at TIMESTAMPTZ NOT NULL,
      redeemed_by_user_id UUID REFERENCES users (id) ON DELETE SET NULL,
      redeemed_at TIMESTAMPTZ,
      revoked_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS profile_share_invites_profile_id_idx
      ON profile_share_invites (profile_id)
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS profile_share_invites_token_idx
      ON profile_share_invites (token)
  `;

  await sql`
    ALTER TABLE profile_share_invites
      ADD COLUMN IF NOT EXISTS invitee_name TEXT,
      ADD COLUMN IF NOT EXISTS invitee_email TEXT,
      ADD COLUMN IF NOT EXISTS invitee_phone TEXT,
      ADD COLUMN IF NOT EXISTS is_secondary_contact BOOLEAN NOT NULL DEFAULT FALSE,
      ADD COLUMN IF NOT EXISTS last_sent_at TIMESTAMPTZ,
      ADD COLUMN IF NOT EXISTS send_count INT NOT NULL DEFAULT 0
  `;

  // 045: historial de dosis; lo ya cargado pasa a ser la primera.
  await sql`
    CREATE TABLE IF NOT EXISTS pet_preventive_doses (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      item_id UUID NOT NULL REFERENCES pet_preventive_items (id) ON DELETE CASCADE,
      applied_at DATE NOT NULL,
      source TEXT NOT NULL DEFAULT 'tutor',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      CONSTRAINT pet_preventive_doses_source_check CHECK (source IN ('tutor', 'vet')),
      CONSTRAINT pet_preventive_doses_unique UNIQUE (item_id, applied_at)
    )
  `;

  await sql`
    INSERT INTO pet_preventive_doses (item_id, applied_at)
    SELECT i.id, i.last_applied_at
    FROM pet_preventive_items i
    WHERE i.last_applied_at IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM pet_preventive_doses d WHERE d.item_id = i.id)
    ON CONFLICT DO NOTHING
  `;

  // 046: precisión de la ubicación compartida.
  await sql`
    ALTER TABLE scan_logs
      ADD COLUMN IF NOT EXISTS location_accuracy_m INTEGER
  `;

  await applyProfilePro();
  await applySupportAndSales();
  await applyStoreCombos();
  await applyStoreCheckout();
  await applyContentManager();
  await applySellers();

  // 059: sesiones revocables.
  await sql`
    ALTER TABLE users ADD COLUMN IF NOT EXISTS session_version INTEGER NOT NULL DEFAULT 0
  `;

  // 062: quién de la familia escribió cada mensaje.
  await sql`
    ALTER TABLE scan_messages
      ADD COLUMN IF NOT EXISTS sender_user_id UUID REFERENCES users (id) ON DELETE SET NULL
  `;

  // 052: para quién es el perfil de persona.
  await sql`
    ALTER TABLE qr_profiles
      ADD COLUMN IF NOT EXISTS holder_relation TEXT
      CHECK (holder_relation IN ('self', 'other'))
  `;
}

/** Plan Pro por perfil (migración 047). */
async function applyProfilePro(): Promise<void> {
  const sql = getSql();

  await sql`
    ALTER TABLE qr_profiles ADD COLUMN IF NOT EXISTS pro_extended_until TIMESTAMPTZ
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS qr_activations_profile_idx ON qr_activations (profile_id)
  `;

  await sql`
    CREATE OR REPLACE FUNCTION profile_pro_until(p_profile UUID) RETURNS TIMESTAMPTZ
    LANGUAGE sql STABLE AS $$
      SELECT GREATEST(
        qp.pro_extended_until,
        (SELECT MAX(qa.claimed_at) + INTERVAL '12 months'
           FROM qr_activations qa
          WHERE qa.profile_id = qp.id AND qa.status = 'claimed')
      )
      FROM qr_profiles qp WHERE qp.id = p_profile
    $$
  `;

  await sql`
    CREATE OR REPLACE FUNCTION profile_pro_active(p_profile UUID) RETURNS BOOLEAN
    LANGUAGE sql STABLE AS $$
      SELECT COALESCE(profile_pro_until(p_profile) > NOW(), TRUE)
    $$
  `;

  await sql`
    CREATE OR REPLACE VIEW effective_profile_shares AS
    SELECT ps.*
    FROM profile_shares ps
    WHERE ps.revoked_at IS NULL
      AND (ps.expires_at IS NULL OR ps.expires_at > NOW())
      AND (
        profile_pro_active(ps.profile_id)
        OR (
          SELECT COUNT(*) FROM profile_shares older
          WHERE older.profile_id = ps.profile_id
            AND older.revoked_at IS NULL
            AND (older.expires_at IS NULL OR older.expires_at > NOW())
            AND (older.created_at, older.id) < (ps.created_at, ps.id)
        ) < 2
      )
  `;
}

/** Reportes de problemas y ventas manuales (migración 048). */
async function applySupportAndSales(): Promise<void> {
  const sql = getSql();

  await sql`
    CREATE TABLE IF NOT EXISTS support_tickets (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      ticket_number SERIAL,
      user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
      category TEXT NOT NULL DEFAULT 'otro'
        CHECK (category IN ('qr', 'alertas', 'cuenta', 'compra', 'otro')),
      message TEXT NOT NULL CHECK (char_length(message) BETWEEN 10 AND 2000),
      contact_phone TEXT CHECK (char_length(contact_phone) <= 40),
      page_path TEXT CHECK (char_length(page_path) <= 200),
      status TEXT NOT NULL DEFAULT 'nuevo'
        CHECK (status IN ('nuevo', 'en_curso', 'resuelto')),
      admin_note TEXT NOT NULL DEFAULT '' CHECK (char_length(admin_note) <= 2000),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS support_tickets_status_idx ON support_tickets (status, created_at DESC)
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS manual_sales (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      customer_name TEXT NOT NULL CHECK (char_length(customer_name) BETWEEN 1 AND 120),
      product_name TEXT NOT NULL CHECK (char_length(product_name) BETWEEN 1 AND 160),
      unit_price_cents BIGINT NOT NULL CHECK (unit_price_cents >= 0),
      quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 10000),
      created_by UUID REFERENCES users (id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS manual_sales_created_idx ON manual_sales (created_at DESC)
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS expenses (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      concept TEXT NOT NULL CHECK (char_length(concept) BETWEEN 1 AND 160),
      category TEXT NOT NULL DEFAULT 'otros'
        CHECK (category IN ('produccion', 'insumos', 'envios', 'publicidad', 'software', 'otros')),
      supplier TEXT CHECK (char_length(supplier) <= 120),
      unit_cost_cents BIGINT NOT NULL CHECK (unit_cost_cents >= 0),
      quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 100000),
      spent_on DATE NOT NULL DEFAULT CURRENT_DATE,
      note TEXT NOT NULL DEFAULT '' CHECK (char_length(note) <= 500),
      created_by UUID REFERENCES users (id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS expenses_spent_on_idx ON expenses (spent_on DESC, created_at DESC)
  `;
}

/** Combos de la tienda (migración 049). Corre una sola vez para no pisar lo editado en el admin. */
async function applyStoreCombos(): Promise<void> {
  const sql = getSql();

  await sql`
    DO $$ BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'store_products' AND column_name = 'compare_price_cents'
      ) THEN
        ALTER TABLE store_products ADD COLUMN compare_price_cents INT;

        ALTER TABLE store_products DROP CONSTRAINT IF EXISTS store_products_product_type_check;
        ALTER TABLE store_products ADD CONSTRAINT store_products_product_type_check
          CHECK (product_type IN ('collar', 'colgante', 'iman', 'credencial', 'sticker', 'combo', 'otro'));

        INSERT INTO store_products
          (name, slug, product_type, description, price_cents, compare_price_cents, image_url, gallery_urls, sort_order)
        VALUES
          ('Combo Mascota doble', 'combo-mascota-doble', 'combo',
           '2 collares Patita, celeste o rosa a elección (nos decís los colores por WhatsApp).',
           2600000, 3000000, '/images/products/collar-patita-celeste-frente.jpg',
           '["/images/products/collar-patita-celeste-frente.jpg", "/images/products/collar-patita-rosa-frente.jpg"]'::jsonb, 1),
          ('Combo Vos y tu mascota', 'combo-vos-y-tu-mascota', 'combo',
           '1 collar Patita + 1 tarjeta credencial + pack de 4 stickers.',
           2700000, 3000000, '/images/products/collar-patita-celeste-frente.jpg',
           '["/images/products/collar-patita-celeste-frente.jpg", "/images/products/tarjeta-credencial-qr-tarjeta.jpg", "/images/products/sticker-qr-casco.jpg"]'::jsonb, 2),
          ('Combo Familia', 'combo-familia', 'combo',
           '1 collar Patita + 1 collar Huesito + 1 tarjeta credencial.',
           3000000, 3500000, '/images/products/collar-patita-rosa-frente.jpg',
           '["/images/products/collar-patita-rosa-frente.jpg", "/images/products/collar-hueso-violeta-frente.jpg", "/images/products/tarjeta-credencial-qr-tarjeta.jpg"]'::jsonb, 3),
          ('Combo Moto en pareja', 'combo-moto-en-pareja', 'combo',
           '2 tarjetas credencial + 2 packs de 4 stickers.',
           2600000, 3000000, '/images/products/sticker-qr-casco.jpg',
           '["/images/products/sticker-qr-casco.jpg", "/images/products/tarjeta-credencial-qr-tarjeta.jpg"]'::jsonb, 4)
        ON CONFLICT (slug) DO NOTHING;

        UPDATE store_products
        SET name = 'Pack 4 stickers QR',
            description = 'Los cuatro llevan al mismo perfil. Elegí cuál va en el casco y usá los otros en la bici, la valija o donde quieras; si cambiás de casco, tenés repuesto. Quien escanee cualquiera ve los datos que cargues.',
            updated_at = NOW()
        WHERE slug = 'sticker-qr';
      END IF;
    END $$
  `;
}

/** Checkout de la tienda (migración 050). */
async function applyStoreCheckout(): Promise<void> {
  const sql = getSql();

  await sql`
    ALTER TABLE store_orders ADD COLUMN IF NOT EXISTS order_number SERIAL
  `;

  await sql`
    ALTER TABLE store_orders ADD COLUMN IF NOT EXISTS public_token TEXT
  `;

  await sql`
    ALTER TABLE store_orders ADD COLUMN IF NOT EXISTS delivery_method TEXT
  `;

  await sql`
    ALTER TABLE store_orders ADD COLUMN IF NOT EXISTS payment_method TEXT
  `;

  await sql`
    ALTER TABLE store_orders ADD COLUMN IF NOT EXISTS subtotal_cents INT
  `;

  await sql`
    ALTER TABLE store_orders ADD COLUMN IF NOT EXISTS discount_cents INT NOT NULL DEFAULT 0
  `;

  await sql`
    ALTER TABLE store_orders ADD COLUMN IF NOT EXISTS shipping_cents INT
  `;

  await sql`
    ALTER TABLE store_orders ADD COLUMN IF NOT EXISTS total_cents INT
  `;

  await sql`
    ALTER TABLE store_orders ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ
  `;

  await sql`
    ALTER TABLE store_orders ADD COLUMN IF NOT EXISTS mp_payment_id TEXT
  `;

  await sql`
    CREATE UNIQUE INDEX IF NOT EXISTS store_orders_public_token_idx ON store_orders (public_token)
  `;

  await sql`
    DO $$ BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'store_orders_status_check' AND pg_get_constraintdef(oid) LIKE '%awaiting_payment%'
      ) THEN
        ALTER TABLE store_orders DROP CONSTRAINT IF EXISTS store_orders_status_check;
        ALTER TABLE store_orders ADD CONSTRAINT store_orders_status_check CHECK (status IN (
          'pending', 'contacted', 'confirmed', 'quoting', 'awaiting_payment',
          'paid', 'preparing', 'shipped', 'delivered', 'cancelled'
        ));
      END IF;
    END $$
  `;

  await sql`
    ALTER TABLE store_order_items ADD COLUMN IF NOT EXISTS unit_price_cents INT
  `;

  await sql`
    ALTER TABLE manual_sales ADD COLUMN IF NOT EXISTS order_id UUID REFERENCES store_orders (id) ON DELETE CASCADE
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS manual_sales_order_idx ON manual_sales (order_id)
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS store_settings (
      id INT PRIMARY KEY CHECK (id = 1),
      transfer_alias TEXT NOT NULL DEFAULT '',
      transfer_cbu TEXT NOT NULL DEFAULT '',
      transfer_holder TEXT NOT NULL DEFAULT '',
      transfer_discount_percent INT NOT NULL DEFAULT 5 CHECK (transfer_discount_percent BETWEEN 0 AND 50),
      mp_enabled BOOLEAN NOT NULL DEFAULT FALSE,
      mp_token_encrypted TEXT,
      mp_token_hint TEXT,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    INSERT INTO store_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS store_withdrawals (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      code TEXT NOT NULL UNIQUE,
      customer_name TEXT NOT NULL CHECK (char_length(customer_name) BETWEEN 1 AND 120),
      customer_email TEXT NOT NULL CHECK (char_length(customer_email) BETWEEN 3 AND 200),
      order_reference TEXT NOT NULL DEFAULT '' CHECK (char_length(order_reference) <= 60),
      message TEXT NOT NULL DEFAULT '' CHECK (char_length(message) <= 1000),
      resolved BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
}

/** CM: piezas de redes sincronizadas desde la Mac (migración 051). */
async function applyContentManager(): Promise<void> {
  const sql = getSql();

  await sql`
    CREATE TABLE IF NOT EXISTS cm_pieces (
      id TEXT PRIMARY KEY,
      month TEXT NOT NULL,
      data JSONB NOT NULL,
      media JSONB NOT NULL,
      pending JSONB,
      rev INT NOT NULL DEFAULT 0,
      synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS cm_pieces_month_idx ON cm_pieces (month)
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS cm_state (
      id INT PRIMARY KEY CHECK (id = 1),
      token_hash TEXT,
      guiones JSONB NOT NULL DEFAULT '{}'::jsonb,
      last_sync_at TIMESTAMPTZ
    )
  `;

  await sql`
    INSERT INTO cm_state (id) VALUES (1) ON CONFLICT (id) DO NOTHING
  `;

  // Resultado de lo que publica la web (migración 058).
  await sql`
    CREATE TABLE IF NOT EXISTS cm_publish (
      piece_id TEXT PRIMARY KEY,
      instagram JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
}

/** Vendedores y pedidos de contenido (migración 055). */
async function applySellers(): Promise<void> {
  const sql = getSql();

  await sql`
    CREATE TABLE IF NOT EXISTS sellers (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name TEXT NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 60),
      coupon_code TEXT NOT NULL UNIQUE CHECK (coupon_code ~ '^[A-Z0-9]{3,20}$'),
      access_token_hash TEXT NOT NULL UNIQUE,
      active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      last_seen_at TIMESTAMPTZ
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS content_requests (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      title TEXT NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
      intro TEXT NOT NULL DEFAULT '' CHECK (char_length(intro) <= 500),
      kind TEXT NOT NULL DEFAULT 'video' CHECK (kind IN ('video', 'foto')),
      suggested_date DATE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS content_request_steps (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      request_id UUID NOT NULL REFERENCES content_requests (id) ON DELETE CASCADE,
      position INT NOT NULL CHECK (position BETWEEN 1 AND 20),
      title TEXT NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
      instruction TEXT NOT NULL DEFAULT '' CHECK (char_length(instruction) <= 400),
      example_drive_id TEXT CHECK (char_length(example_drive_id) <= 120),
      UNIQUE (request_id, position)
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS seller_requests (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      request_id UUID NOT NULL REFERENCES content_requests (id) ON DELETE CASCADE,
      seller_id UUID NOT NULL REFERENCES sellers (id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'todo'
        CHECK (status IN ('todo', 'uploaded', 'editing', 'review', 'ready', 'published', 'redo')),
      note TEXT NOT NULL DEFAULT '' CHECK (char_length(note) <= 500),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (request_id, seller_id)
    )
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS seller_requests_seller_idx ON seller_requests (seller_id, status)
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS seller_uploads (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      seller_request_id UUID NOT NULL REFERENCES seller_requests (id) ON DELETE CASCADE,
      step_id UUID NOT NULL REFERENCES content_request_steps (id) ON DELETE CASCADE,
      drive_file_id TEXT NOT NULL CHECK (char_length(drive_file_id) <= 120),
      mime TEXT NOT NULL DEFAULT '',
      size_bytes BIGINT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (seller_request_id, step_id)
    )
  `;

  // 056: pieza final para compartir.
  await sql`
    ALTER TABLE seller_requests
      ADD COLUMN IF NOT EXISTS final_drive_id TEXT CHECK (char_length(final_drive_id) <= 120),
      ADD COLUMN IF NOT EXISTS final_caption TEXT NOT NULL DEFAULT '' CHECK (char_length(final_caption) <= 2000)
  `;

  // 057: plan mensual de vendedores.
  await sql`
    ALTER TABLE content_requests ADD COLUMN IF NOT EXISTS plan_key TEXT UNIQUE
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS seller_share_items (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      plan_key TEXT NOT NULL UNIQUE CHECK (char_length(plan_key) BETWEEN 1 AND 80),
      month TEXT NOT NULL CHECK (month ~ '^[0-9]{4}-[0-9]{2}$'),
      day DATE NOT NULL,
      title TEXT NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
      caption TEXT NOT NULL DEFAULT '' CHECK (char_length(caption) <= 2000),
      piece_id TEXT,
      media JSONB NOT NULL DEFAULT '[]'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS seller_share_items_day_idx ON seller_share_items (day)
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS seller_share_done (
      seller_id UUID NOT NULL REFERENCES sellers (id) ON DELETE CASCADE,
      item_id UUID NOT NULL REFERENCES seller_share_items (id) ON DELETE CASCADE,
      done_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (seller_id, item_id)
    )
  `;

  // 060: equipo y repetir un corte puntual.
  await sql`
    ALTER TABLE sellers ADD COLUMN IF NOT EXISTS team BOOLEAN NOT NULL DEFAULT FALSE
  `;
  await sql`
    ALTER TABLE seller_uploads
      ADD COLUMN IF NOT EXISTS redo_note TEXT NOT NULL DEFAULT '' CHECK (char_length(redo_note) <= 300)
  `;

  // 061: veterinarias para activación de mascotas.
  await sql`
    CREATE TABLE IF NOT EXISTS veterinarians (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name TEXT NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 160),
      address TEXT NOT NULL DEFAULT '' CHECK (char_length(address) <= 200),
      phone TEXT NOT NULL DEFAULT '' CHECK (char_length(phone) <= 40),
      sort_order INT NOT NULL DEFAULT 0,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS veterinarians_active_sort_idx
      ON veterinarians (is_active, sort_order, name)
  `;

  await sql`
    ALTER TABLE qr_profiles
      ADD COLUMN IF NOT EXISTS veterinary_id UUID REFERENCES veterinarians (id) ON DELETE SET NULL
  `;

  // 063: lotes que se le dejaron a una veterinaria.
  await sql`
    ALTER TABLE qr_product_batches
      ADD COLUMN IF NOT EXISTS veterinary_id UUID REFERENCES veterinarians (id) ON DELETE SET NULL
  `;
}
