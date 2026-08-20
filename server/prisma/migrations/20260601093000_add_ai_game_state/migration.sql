CREATE TABLE `AiGameState` (
  `userId` VARCHAR(191) NOT NULL,
  `aiPlanCredits` INTEGER NOT NULL DEFAULT 0,
  `dailyGameLimit` INTEGER NOT NULL DEFAULT 5,
  `dailyGamePlayed` INTEGER NOT NULL DEFAULT 0,
  `dailyGameWon` INTEGER NOT NULL DEFAULT 0,
  `dailyResetDate` VARCHAR(20) NOT NULL DEFAULT '',
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

  PRIMARY KEY (`userId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `AiGameRound` (
  `id` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) NOT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'started',
  `startedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `finishedAt` DATETIME(3) NULL,
  `won` BOOLEAN NULL,
  `durationMs` INTEGER NULL,
  `rewardCredits` INTEGER NOT NULL DEFAULT 0,

  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE INDEX `AiGameRound_userId_startedAt_idx` ON `AiGameRound`(`userId`, `startedAt`);
CREATE INDEX `AiGameRound_status_idx` ON `AiGameRound`(`status`);

ALTER TABLE `AiGameState`
  ADD CONSTRAINT `AiGameState_userId_fkey`
  FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `AiGameRound`
  ADD CONSTRAINT `AiGameRound_userId_fkey`
  FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
