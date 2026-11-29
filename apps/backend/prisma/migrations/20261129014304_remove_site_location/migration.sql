/*
  Warnings:

  - You are about to drop the column `boundary` on the `sites` table. All the data in the column will be lost.
  - You are about to drop the column `lat` on the `sites` table. All the data in the column will be lost.
  - You are about to drop the column `lng` on the `sites` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "sites" DROP COLUMN "boundary",
DROP COLUMN "lat",
DROP COLUMN "lng";
