-- CreateEnum
CREATE TYPE "OfferType" AS ENUM ('LESSON', 'SERVICE');

-- AlterTable
ALTER TABLE "agreements" ADD COLUMN     "deliveryFileKey" TEXT,
ADD COLUMN     "deliveryFileMime" TEXT,
ADD COLUMN     "deliveryFileName" TEXT,
ADD COLUMN     "deliveryFileSize" INTEGER,
ADD COLUMN     "deliveryNote" TEXT,
ADD COLUMN     "type" "OfferType" NOT NULL DEFAULT 'SERVICE';

-- AlterTable
ALTER TABLE "requests" ADD COLUMN     "offerLessonAt" TIMESTAMP(3),
ADD COLUMN     "offerType" "OfferType";
