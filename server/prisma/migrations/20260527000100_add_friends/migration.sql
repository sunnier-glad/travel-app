CREATE TABLE `FriendRequest` (
  `id` VARCHAR(191) NOT NULL,
  `requesterId` VARCHAR(191) NOT NULL,
  `addresseeId` VARCHAR(191) NOT NULL,
  `status` VARCHAR(191) NOT NULL DEFAULT 'pending',
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  UNIQUE INDEX `FriendRequest_requesterId_addresseeId_key`(`requesterId`, `addresseeId`),
  INDEX `FriendRequest_addresseeId_idx`(`addresseeId`),
  INDEX `FriendRequest_status_idx`(`status`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `Friendship` (
  `id` VARCHAR(191) NOT NULL,
  `userAId` VARCHAR(191) NOT NULL,
  `userBId` VARCHAR(191) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

  UNIQUE INDEX `Friendship_userAId_userBId_key`(`userAId`, `userBId`),
  INDEX `Friendship_userBId_idx`(`userBId`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `FriendRequest`
  ADD CONSTRAINT `FriendRequest_requesterId_fkey`
  FOREIGN KEY (`requesterId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `FriendRequest`
  ADD CONSTRAINT `FriendRequest_addresseeId_fkey`
  FOREIGN KEY (`addresseeId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `Friendship`
  ADD CONSTRAINT `Friendship_userAId_fkey`
  FOREIGN KEY (`userAId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `Friendship`
  ADD CONSTRAINT `Friendship_userBId_fkey`
  FOREIGN KEY (`userBId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
