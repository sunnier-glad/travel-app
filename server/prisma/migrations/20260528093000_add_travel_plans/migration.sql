CREATE TABLE `TravelPlan` (
  `id` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) NOT NULL,
  `title` VARCHAR(191) NOT NULL,
  `destination` VARCHAR(191) NOT NULL,
  `fromCity` VARCHAR(191) NOT NULL,
  `budget` VARCHAR(191) NOT NULL,
  `days` INTEGER NOT NULL,
  `people` VARCHAR(191) NOT NULL,
  `transport` VARCHAR(191) NOT NULL,
  `stay` VARCHAR(191) NOT NULL,
  `preferences` TEXT NOT NULL,
  `summary` TEXT NOT NULL,
  `itinerary` TEXT NOT NULL,
  `references` TEXT NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  PRIMARY KEY (`id`),
  INDEX `TravelPlan_userId_idx`(`userId`),
  INDEX `TravelPlan_destination_idx`(`destination`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `TravelPlan`
  ADD CONSTRAINT `TravelPlan_userId_fkey`
  FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
