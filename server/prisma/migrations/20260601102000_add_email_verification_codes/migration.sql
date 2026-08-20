CREATE TABLE `EmailVerificationCode` (
  `id` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) NULL,
  `email` VARCHAR(191) NOT NULL,
  `code` VARCHAR(6) NOT NULL,
  `purpose` VARCHAR(40) NOT NULL DEFAULT 'register',
  `expiresAt` DATETIME(3) NOT NULL,
  `usedAt` DATETIME(3) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

  INDEX `EmailVerificationCode_email_purpose_createdAt_idx`(`email`, `purpose`, `createdAt`),
  INDEX `EmailVerificationCode_expiresAt_idx`(`expiresAt`),
  PRIMARY KEY (`id`),
  CONSTRAINT `EmailVerificationCode_userId_fkey`
    FOREIGN KEY (`userId`) REFERENCES `User`(`id`)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
