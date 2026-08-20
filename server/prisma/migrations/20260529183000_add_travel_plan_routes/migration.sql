ALTER TABLE `TravelPlan`
  ADD COLUMN `routeMode` VARCHAR(191) NOT NULL DEFAULT 'mixed' AFTER `references`,
  ADD COLUMN `routeStops` TEXT NULL AFTER `routeMode`,
  ADD COLUMN `routeSegments` TEXT NULL AFTER `routeStops`;

UPDATE `TravelPlan`
SET
  `routeStops` = '[]',
  `routeSegments` = '[]'
WHERE `routeStops` IS NULL OR `routeSegments` IS NULL;

ALTER TABLE `TravelPlan`
  MODIFY `routeStops` TEXT NOT NULL,
  MODIFY `routeSegments` TEXT NOT NULL;
