CREATE TABLE `Checkin` (
  `id` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) NOT NULL,
  `title` VARCHAR(191) NOT NULL,
  `location` VARCHAR(191) NOT NULL,
  `destination` VARCHAR(191) NOT NULL DEFAULT '',
  `stage` VARCHAR(191) NOT NULL DEFAULT '景点',
  `note` TEXT NOT NULL,
  `coverImage` VARCHAR(1000) NOT NULL DEFAULT '',
  `visitedAt` DATETIME(3) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

  INDEX `Checkin_userId_idx`(`userId`),
  INDEX `Checkin_visitedAt_idx`(`visitedAt`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `Checkin`
  ADD CONSTRAINT `Checkin_userId_fkey`
  FOREIGN KEY (`userId`) REFERENCES `User`(`id`)
  ON DELETE CASCADE ON UPDATE CASCADE;
