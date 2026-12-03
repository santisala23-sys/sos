-- Radio de error (en metros) de la ubicación que compartió quien escaneó.
ALTER TABLE scan_logs
  ADD COLUMN IF NOT EXISTS location_accuracy_m INTEGER;
