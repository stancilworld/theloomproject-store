import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261207184247 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "exhibition" drop constraint if exists "exhibition_handle_unique";`);
    this.addSql(`alter table if exists "designer" drop constraint if exists "designer_handle_unique";`);
    this.addSql(`alter table if exists "chapter" drop constraint if exists "chapter_handle_unique";`);
    this.addSql(`create table if not exists "chapter" ("id" text not null, "title" text not null, "handle" text not null, "eyebrow" text null, "body" text not null default '', "images" jsonb null, "rank" integer not null default 0, "is_published" boolean not null default true, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "chapter_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_chapter_handle_unique" ON "chapter" ("handle") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_chapter_deleted_at" ON "chapter" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "designer" ("id" text not null, "name" text not null, "handle" text not null, "role" text null, "location" text null, "since" text null, "portrait_url" text null, "bio" text not null default '', "website_url" text null, "instagram_url" text null, "rank" integer not null default 0, "is_published" boolean not null default true, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "designer_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_designer_handle_unique" ON "designer" ("handle") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_designer_deleted_at" ON "designer" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "exhibition" ("id" text not null, "title" text not null, "handle" text not null, "venue" text null, "city" text null, "country" text null, "year" integer null, "starts_on" timestamptz null, "ends_on" timestamptz null, "cover_url" text null, "images" jsonb null, "body" text not null default '', "rank" integer not null default 0, "is_published" boolean not null default true, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "exhibition_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_exhibition_handle_unique" ON "exhibition" ("handle") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_exhibition_deleted_at" ON "exhibition" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "chapter" cascade;`);

    this.addSql(`drop table if exists "designer" cascade;`);

    this.addSql(`drop table if exists "exhibition" cascade;`);
  }

}
