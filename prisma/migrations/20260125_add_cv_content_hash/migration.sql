-- Add contentHash and parsingVersion columns to cvs table
ALTER TABLE "cvs" ADD COLUMN "contentHash" TEXT;
ALTER TABLE "cvs" ADD COLUMN "parsingVersion" TEXT;

-- Create indexes for content hash lookups
CREATE INDEX "cvs_contentHash_idx" ON "cvs"("contentHash");
CREATE INDEX "cvs_userId_contentHash_idx" ON "cvs"("userId", "contentHash");
