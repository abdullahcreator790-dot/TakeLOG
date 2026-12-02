import React, { Suspense } from 'react';
import { ProjectWorkspaceClient } from '@/components/ProjectWorkspaceClient';

export function generateStaticParams() {
  return [{ id: 'sample_proj_after_tide' }];
}

export default async function ProjectWorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-neutral-500">
          Loading project workspace...
        </div>
      }
    >
      <ProjectWorkspaceClient initialProjectId={id} />
    </Suspense>
  );
}
