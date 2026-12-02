import React, { Suspense } from 'react';
import { ProjectWorkspaceClient } from '@/components/ProjectWorkspaceClient';

export default function ProjectWorkspaceViewPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-neutral-500">
          Loading project workspace...
        </div>
      }
    >
      <ProjectWorkspaceClient />
    </Suspense>
  );
}
