CREATE TABLE `agenda_events` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`date` text NOT NULL,
	`time` text DEFAULT '' NOT NULL,
	`category` text DEFAULT 'Pessoal' NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`recurrence` text DEFAULT 'Não repete' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `agenda_events_date_idx` ON `agenda_events` (`date`);