import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_gallery_review" AS ENUM('approved', 'waiting', 'declined');
  ALTER TABLE "gallery" ADD COLUMN "review" "enum_gallery_review" DEFAULT 'approved' NOT NULL;
  ALTER TABLE "gallery" ADD COLUMN "shared_by" varchar;
  ALTER TABLE "gallery" ADD COLUMN "shared_by_email" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "gallery" DROP COLUMN "review";
  ALTER TABLE "gallery" DROP COLUMN "shared_by";
  ALTER TABLE "gallery" DROP COLUMN "shared_by_email";
  DROP TYPE "public"."enum_gallery_review";`)
}
