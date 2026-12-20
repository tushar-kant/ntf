import { ProjectTabs } from "@/components/websites/project-tabs";

export default async function ProjectSectionLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;

  return (
    <div>
      <ProjectTabs projectId={projectId} />
      {children}
    </div>
  );
}
