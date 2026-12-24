-- No modifica ventas históricas: la parte QR solo es necesaria para pagos mixtos.
ALTER TABLE "Sales" ADD COLUMN IF NOT EXISTS "MixedQrAmount" bigint;
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CK_Sales_MixedPayment' AND conrelid = 'public."Sales"'::regclass) THEN
        ALTER TABLE "Sales" ADD CONSTRAINT "CK_Sales_MixedPayment" CHECK (
            ("Payment" = 'MIXTO' AND "MixedQrAmount" IS NOT NULL AND "MixedQrAmount" > 0 AND "MixedQrAmount" < "Total")
            OR ("Payment" <> 'MIXTO' AND "MixedQrAmount" IS NULL)
        );
    END IF;
END $$;
INSERT INTO "GozoSchemaVersions" ("Version","AppliedUtc") VALUES ('006-mixed-payments',CURRENT_TIMESTAMP::text) ON CONFLICT ("Version") DO NOTHING;
