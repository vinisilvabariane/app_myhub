CREATE TABLE `entries` (
	`id` text PRIMARY KEY NOT NULL,
	`type` text NOT NULL,
	`description` text NOT NULL,
	`category` text DEFAULT 'Sem categoria' NOT NULL,
	`value` real NOT NULL,
	`start_date` text NOT NULL,
	`recurring` integer DEFAULT false NOT NULL,
	`end_date` text,
	`notes` text DEFAULT '' NOT NULL,
	`recurrence_frequency` text DEFAULT 'Mensal' NOT NULL,
	`weekdays` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `entries_start_date_idx` ON `entries` (`start_date`);--> statement-breakpoint
CREATE INDEX `entries_type_idx` ON `entries` (`type`);--> statement-breakpoint
CREATE TABLE `movements` (
	`id` text PRIMARY KEY NOT NULL,
	`reserve_id` text NOT NULL,
	`date` text NOT NULL,
	`type` text NOT NULL,
	`value` real NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`reserve_id`) REFERENCES `reserves`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `movements_reserve_idx` ON `movements` (`reserve_id`);--> statement-breakpoint
CREATE TABLE `people` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`color` text DEFAULT '#52796f' NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `reserves` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`category` text DEFAULT 'Outros' NOT NULL,
	`goal` real DEFAULT 0 NOT NULL,
	`monthly_contribution` real DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `tasks` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`status` text DEFAULT 'Pendente' NOT NULL,
	`priority` text DEFAULT 'Média' NOT NULL,
	`due_date` text,
	`category` text DEFAULT 'Pessoal' NOT NULL,
	`assignee` text DEFAULT '' NOT NULL,
	`recurrence` text DEFAULT 'Não repete' NOT NULL,
	`created_at` text NOT NULL,
	`completed_at` text
);
--> statement-breakpoint
CREATE INDEX `tasks_status_idx` ON `tasks` (`status`);--> statement-breakpoint
CREATE INDEX `tasks_due_date_idx` ON `tasks` (`due_date`);