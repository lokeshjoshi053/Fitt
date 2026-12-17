CREATE TYPE "public"."item_type" AS ENUM('supplement', 'meal', 'workout', 'sleep', 'water', 'habit');--> statement-breakpoint
CREATE TYPE "public"."meal_slot" AS ENUM('Pre-gym', 'Meal 1', 'Snack', 'Meal 2', 'Meal 3', 'Other');--> statement-breakpoint
CREATE TABLE "custom_day_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"date" date NOT NULL,
	"label" text NOT NULL,
	"type" "item_type" NOT NULL,
	"supplement_id" integer,
	"checked_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "daily_checks" (
	"id" serial PRIMARY KEY NOT NULL,
	"date" date NOT NULL,
	"routine_item_id" integer NOT NULL,
	"checked_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "daily_metrics" (
	"date" date PRIMARY KEY NOT NULL,
	"water_ml" integer DEFAULT 0 NOT NULL,
	"steps" integer,
	"bed_time" text,
	"wake_time" text,
	"notes" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "favourite_meals" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slot" "meal_slot" DEFAULT 'Other' NOT NULL,
	"kcal" integer NOT NULL,
	"protein_g" real DEFAULT 0 NOT NULL,
	"carbs_g" real DEFAULT 0 NOT NULL,
	"fat_g" real DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "food_entries" (
	"id" serial PRIMARY KEY NOT NULL,
	"date" date NOT NULL,
	"slot" "meal_slot" NOT NULL,
	"image_url" text,
	"kcal" integer NOT NULL,
	"protein_g" real DEFAULT 0 NOT NULL,
	"carbs_g" real DEFAULT 0 NOT NULL,
	"fat_g" real DEFAULT 0 NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "routine_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"label" text NOT NULL,
	"time" text NOT NULL,
	"type" "item_type" NOT NULL,
	"supplement_id" integer,
	"optional" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"added_on" date NOT NULL,
	"removed_on" date
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"kcal_target" integer DEFAULT 1850 NOT NULL,
	"protein_target" integer DEFAULT 125 NOT NULL,
	"water_target_ml" integer DEFAULT 3000 NOT NULL,
	"steps_target" integer DEFAULT 8000 NOT NULL,
	"sleep_start" text DEFAULT '03:00' NOT NULL,
	"sleep_end" text DEFAULT '10:30' NOT NULL,
	"height_cm" real DEFAULT 172 NOT NULL,
	"start_weight_kg" real DEFAULT 87 NOT NULL,
	"goal_weight_kg" real DEFAULT 78 NOT NULL,
	"start_date" date NOT NULL,
	"day_start_hour" integer DEFAULT 10 NOT NULL,
	"units" text DEFAULT 'metric' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "supplements" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"brand" text DEFAULT '' NOT NULL,
	"dose" text DEFAULT '' NOT NULL,
	"timing" text DEFAULT '' NOT NULL,
	"purpose" text DEFAULT '' NOT NULL,
	"caffeine_mg" integer,
	"sodium_mg" integer,
	"warning" text DEFAULT '' NOT NULL,
	"max_per_day" integer
);
--> statement-breakpoint
CREATE TABLE "weekly_reports" (
	"id" serial PRIMARY KEY NOT NULL,
	"week_start" date NOT NULL,
	"score" integer NOT NULL,
	"grade" text NOT NULL,
	"payload" jsonb NOT NULL,
	CONSTRAINT "weekly_reports_week_start_unique" UNIQUE("week_start")
);
--> statement-breakpoint
CREATE TABLE "weights" (
	"id" serial PRIMARY KEY NOT NULL,
	"date" date NOT NULL,
	"weight_kg" real NOT NULL,
	"waist_cm" real,
	"body_fat_pct" real,
	CONSTRAINT "weights_date_unique" UNIQUE("date")
);
--> statement-breakpoint
ALTER TABLE "custom_day_items" ADD CONSTRAINT "custom_day_items_supplement_id_supplements_id_fk" FOREIGN KEY ("supplement_id") REFERENCES "public"."supplements"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "daily_checks" ADD CONSTRAINT "daily_checks_routine_item_id_routine_items_id_fk" FOREIGN KEY ("routine_item_id") REFERENCES "public"."routine_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "routine_items" ADD CONSTRAINT "routine_items_supplement_id_supplements_id_fk" FOREIGN KEY ("supplement_id") REFERENCES "public"."supplements"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "custom_day_items_date" ON "custom_day_items" USING btree ("date");--> statement-breakpoint
CREATE UNIQUE INDEX "daily_checks_date_item" ON "daily_checks" USING btree ("date","routine_item_id");--> statement-breakpoint
CREATE INDEX "food_entries_date" ON "food_entries" USING btree ("date");