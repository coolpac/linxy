-- CreateEnum
CREATE TYPE "ProductType" AS ENUM ('PHYSICAL', 'DIGITAL');

-- CreateEnum
CREATE TYPE "DigitalDelivery" AS ENUM ('LINK', 'MANUAL');

-- DropIndex
DROP INDEX "User_activeLandingId_idx";

-- AlterTable
ALTER TABLE "Landing" ADD COLUMN     "bookingBlurOverlay" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "bookingModalVariant" TEXT NOT NULL DEFAULT 'card',
ADD COLUMN     "bookingSlotStyle" TEXT NOT NULL DEFAULT 'classic';

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "digitalDelivery" "DigitalDelivery",
ADD COLUMN     "digitalInstruction" TEXT,
ADD COLUMN     "digitalUrl" TEXT,
ADD COLUMN     "type" "ProductType" NOT NULL DEFAULT 'PHYSICAL';
