'use client';
import { useParams } from 'next/navigation';
import { useFlow } from '@/hooks/useFlows';
import { WorkflowEditor } from '@/components/editor/WorkflowEditor';

export default function EditWorkflowPage() {
  const { id } = useParams<{ id: string }>();
  const { data: workflow, isLoading } = useFlow(id);

  if (isLoading) return <div className="p-8 text-secondary">Loading...</div>;
  if (!workflow) return <div className="p-8 text-error-red">Workflow not found</div>;

  return <WorkflowEditor workflow={workflow} />;
}
