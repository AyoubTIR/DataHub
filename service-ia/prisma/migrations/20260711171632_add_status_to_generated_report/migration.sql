-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('PENDING', 'ANALYZING', 'READY', 'FAILED');

-- AlterTable
ALTER TABLE "generated_reports" ADD COLUMN     "status" "ReportStatus" NOT NULL DEFAULT 'PENDING',
ALTER COLUMN "stats" DROP NOT NULL;
