'use client';
import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ReactFlowProvider } from 'reactflow';
import { useEditorStore } from '@/hooks/useEditorStore';
import { useSaveFlow, useExecuteFlow } from '@/hooks/useFlows';
import { useToast } from '@/components/shared/ToastProvider';
import { toReactFlow, toWorkflow } from '@/lib/flow-utils';
import { WorkflowDefinition } from '@/lib/types';
import { useI18n } from '@/lib/i18n';
import { EditorTopBar } from './EditorTopBar';
import { NodePalette } from './NodePalette';
import { FlowCanvas } from './FlowCanvas';
import { PropertiesPanel } from './PropertiesPanel';
import { ImportJsonModal } from './ImportJsonModal';
import { AiGenerateModal } from './AiGenerateModal';
import { TemplatesModal } from './TemplatesModal';

interface WorkflowEditorProps {
  workflow?: WorkflowDefinition;
}

export function WorkflowEditor({ workflow }: WorkflowEditorProps) {
  const router = useRouter();
  const { toast } = useToast();
  const { lang } = useI18n();
  const saveFlow = useSaveFlow();
  const executeFlow = useExecuteFlow();
  const { setNodes, setEdges, nodes, edges, setDirty, selectedNodeId, pushHistory } = useEditorStore();

  const [name, setName] = useState(workflow?.name || 'Untitled Workflow');
  const [id] = useState(() => workflow?.id || `wf_${crypto.randomUUID().slice(0, 12)}`);
  const [version] = useState(workflow?.version || 1);
  const trigger = useMemo(
    () => workflow?.trigger || { type: 'manual' as const, config: {} },
    [workflow?.trigger],
  );

  // C2: useRef to prevent stale closures in handleSave
  const latestRef = useRef({ nodes, edges, id, name, version, trigger });
  latestRef.current = { nodes, edges, id, name, version, trigger };

  useEffect(() => {
    if (workflow) {
      const { nodes: rfNodes, edges: rfEdges } = toReactFlow(workflow);
      setNodes(rfNodes);
      setEdges(rfEdges);
      pushHistory();
      setDirty(false);
    }
  }, [workflow, setNodes, setEdges, pushHistory, setDirty]);

  const handleSave = useCallback(async () => {
    const { nodes: n, edges: e, id: i, name: nm, version: v, trigger: t } = latestRef.current;
    const wf = toWorkflow(n, e, { id: i, name: nm, version: v, trigger: t });
    try {
      await saveFlow.mutateAsync(wf);
      setDirty(false);
      toast('Workflow saved');
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : 'Save failed', 'error');
    }
  }, [saveFlow, setDirty, toast]);

  const handleRun = useCallback(async () => {
    const { isDirty } = useEditorStore.getState();
    if (isDirty) await handleSave();
    try {
      const result = await executeFlow.mutateAsync({ id });
      toast(`Execution started: ${result.execution_id}`);
      router.push(`/executions/${result.execution_id}`);
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : 'Run failed', 'error');
    }
  }, [handleSave, id, executeFlow, toast, router]);

  const [showJsonModal, setShowJsonModal] = useState(false);
  const [showAiModal, setShowAiModal] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);

  const handleImportWorkflow = useCallback((wf: WorkflowDefinition) => {
    const { nodes: rfNodes, edges: rfEdges } = toReactFlow(wf);
    setNodes(rfNodes);
    setEdges(rfEdges);
    pushHistory();
    setDirty(true);
    setShowJsonModal(false);
    setShowAiModal(false);
    setShowTemplates(false);
    toast(lang === 'ko' ? '워크플로우를 불러왔습니다' : 'Workflow imported');
  }, [setNodes, setEdges, pushHistory, setDirty, toast, lang]);

  // Ctrl+S
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [handleSave]);

  return (
    <div className="h-[calc(100vh-72px)] flex flex-col">
      <EditorTopBar
        name={name}
        version={version}
        onNameChange={setName}
        onSave={handleSave}
        onRun={handleRun}
        onOpenJson={() => setShowJsonModal(true)}
        onOpenAi={() => setShowAiModal(true)}
        onOpenTemplates={() => setShowTemplates(true)}
      />
      <ReactFlowProvider>
        <div className="flex flex-1 overflow-hidden">
          <NodePalette />
          <FlowCanvas />
          {selectedNodeId && <PropertiesPanel />}
        </div>
      </ReactFlowProvider>
      {showJsonModal && (
        <ImportJsonModal onImport={handleImportWorkflow} onClose={() => setShowJsonModal(false)} />
      )}
      {showAiModal && (
        <AiGenerateModal onGenerate={handleImportWorkflow} onClose={() => setShowAiModal(false)} />
      )}
      {showTemplates && (
        <TemplatesModal onSelect={handleImportWorkflow} onClose={() => setShowTemplates(false)} />
      )}
    </div>
  );
}
