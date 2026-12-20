CREATE TABLE "roadmaps" (
  "id" TEXT NOT NULL,
  "projectId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "position" INTEGER NOT NULL DEFAULT 0,
  "targetDate" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "roadmaps_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "roadmaps_projectId_position_idx" ON "roadmaps"("projectId", "position");
ALTER TABLE "roadmaps" ADD CONSTRAINT "roadmaps_projectId_fkey"
  FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "tasks" ADD COLUMN "roadmapId" TEXT;
CREATE INDEX "tasks_roadmapId_idx" ON "tasks"("roadmapId");
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_roadmapId_fkey"
  FOREIGN KEY ("roadmapId") REFERENCES "roadmaps"("id") ON DELETE CASCADE ON UPDATE CASCADE;
