-- Add activeLandingId to User
ALTER TABLE "User" ADD COLUMN "activeLandingId" TEXT;

-- Foreign key to Landing, nullable, set null on delete
ALTER TABLE "User"
  ADD CONSTRAINT "User_activeLandingId_fkey"
  FOREIGN KEY ("activeLandingId") REFERENCES "Landing"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

-- Optional index to speed up lookups
CREATE INDEX "User_activeLandingId_idx" ON "User"("activeLandingId");
