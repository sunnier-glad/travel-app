ALTER TABLE `Post`
  ADD COLUMN `isRecruiting` BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN `tripStartDate` VARCHAR(191) NOT NULL DEFAULT '',
  ADD COLUMN `tripPeopleLimit` VARCHAR(191) NOT NULL DEFAULT '',
  ADD COLUMN `tripBudget` VARCHAR(191) NOT NULL DEFAULT '',
  ADD COLUMN `tripPreference` VARCHAR(500) NOT NULL DEFAULT '';

ALTER TABLE `Draft`
  ADD COLUMN `isRecruiting` BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN `tripStartDate` VARCHAR(191) NOT NULL DEFAULT '',
  ADD COLUMN `tripPeopleLimit` VARCHAR(191) NOT NULL DEFAULT '',
  ADD COLUMN `tripBudget` VARCHAR(191) NOT NULL DEFAULT '',
  ADD COLUMN `tripPreference` VARCHAR(500) NOT NULL DEFAULT '';

CREATE TABLE `TripMateRequest` (
  `id` VARCHAR(191) NOT NULL,
  `postId` VARCHAR(191) NOT NULL,
  `authorId` VARCHAR(191) NOT NULL,
  `requesterId` VARCHAR(191) NOT NULL,
  `message` VARCHAR(500) NOT NULL DEFAULT '',
  `status` VARCHAR(191) NOT NULL DEFAULT 'pending',
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  UNIQUE INDEX `TripMateRequest_postId_requesterId_key`(`postId`, `requesterId`),
  INDEX `TripMateRequest_authorId_idx`(`authorId`),
  INDEX `TripMateRequest_requesterId_idx`(`requesterId`),
  INDEX `TripMateRequest_status_idx`(`status`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `TripMateRequest` ADD CONSTRAINT `TripMateRequest_postId_fkey` FOREIGN KEY (`postId`) REFERENCES `Post`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `TripMateRequest` ADD CONSTRAINT `TripMateRequest_authorId_fkey` FOREIGN KEY (`authorId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `TripMateRequest` ADD CONSTRAINT `TripMateRequest_requesterId_fkey` FOREIGN KEY (`requesterId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
