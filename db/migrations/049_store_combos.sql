-- Combos de la tienda, precio de referencia tachado y sticker como pack de 4.
-- Todo corre una sola vez: si después se editan o borran productos desde el admin, no se pisan.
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
END $$;
