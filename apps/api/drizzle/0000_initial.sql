CREATE TABLE `courses` (
	`id` text PRIMARY KEY NOT NULL,
	`position` integer NOT NULL,
	`title_tr` text NOT NULL,
	`title_en` text NOT NULL,
	`description_tr` text NOT NULL,
	`description_en` text NOT NULL,
	`start_location_tr` text NOT NULL,
	`start_location_en` text NOT NULL,
	`finish_location_tr` text NOT NULL,
	`finish_location_en` text NOT NULL,
	`distance_meters` integer NOT NULL,
	`time_limit_seconds` integer,
	`minimum_age` integer NOT NULL,
	`maximum_age` integer,
	`mandatory_buoy` integer NOT NULL,
	`timed` integer NOT NULL,
	`teams` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `entrants` (
	`bib` integer PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`course_id` text NOT NULL,
	`sex` text NOT NULL,
	`age` integer NOT NULL,
	FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "entrants_sex" CHECK("entrants"."sex" in ('women', 'men')),
	CONSTRAINT "entrants_age" CHECK("entrants"."age" between 0 and 120)
);
--> statement-breakpoint
CREATE TABLE `event` (
	`id` integer PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`time_zone` text NOT NULL,
	`friday` text NOT NULL,
	`saturday` text NOT NULL,
	`sunday` text NOT NULL,
	`registration_closes` text NOT NULL,
	`start_lists_published` text NOT NULL,
	CONSTRAINT "event_single_row" CHECK("event"."id" = 1)
);
--> statement-breakpoint
CREATE TABLE `results` (
	`bib` integer PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`course_id` text NOT NULL,
	`status` text NOT NULL,
	`finish_seconds` integer,
	FOREIGN KEY (`bib`) REFERENCES `entrants`(`bib`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "results_status" CHECK("results"."status" in ('finished', 'DNF', 'DNS', 'DSQ', 'OTL')),
	CONSTRAINT "results_finish_time" CHECK(("results"."status" = 'finished') = ("results"."finish_seconds" is not null)),
	CONSTRAINT "results_finish_seconds" CHECK("results"."finish_seconds" is null or "results"."finish_seconds" >= 0)
);
--> statement-breakpoint
CREATE TABLE `schedule_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`position` integer NOT NULL,
	`day` text NOT NULL,
	`time` text,
	`title_tr` text NOT NULL,
	`title_en` text NOT NULL,
	`location_tr` text NOT NULL,
	`location_en` text NOT NULL,
	`course_id` text,
	FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "schedule_sessions_day" CHECK("schedule_sessions"."day" in ('friday', 'saturday', 'sunday'))
);
--> statement-breakpoint
CREATE TABLE `untimed_finishers` (
	`bib` integer PRIMARY KEY NOT NULL,
	`course_id` text NOT NULL,
	FOREIGN KEY (`bib`) REFERENCES `entrants`(`bib`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON UPDATE no action ON DELETE no action
);
