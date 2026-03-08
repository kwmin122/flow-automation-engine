'use client';
import { useCallback, useRef, DragEvent, KeyboardEvent } from 'react';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  ReactFlowInstance,
  Node,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { useEditorStore } from '@/hooks/useEditorStore';
import { TriggerNode } from './nodes/TriggerNode';
import { TaskNode } from './nodes/TaskNode';
import { ControlNode } from './nodes/ControlNode';
import { generateNodeId } from '@/lib/flow-utils';

const nodeTypes = {
  triggerNode: TriggerNode,
  taskNode: TaskNode,
  controlNode: ControlNode,
};

export function FlowCanvas() {
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const rfInstance = useRef<ReactFlowInstance | null>(null);

  const { nodes, edges, onNodesChange, onEdgesChange, onConnect, selectNode, addNode, deleteNode } =
    useEditorStore();

  const onInit = useCallback((instance: ReactFlowInstance) => {
    rfInstance.current = instance;
  }, []);

  const onNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      selectNode(node.id);
    },
    [selectNode],
  );

  const onPaneClick = useCallback(() => {
    selectNode(null);
  }, [selectNode]);

  const onDrop = useCallback(
    (event: DragEvent) => {
      event.preventDefault();
      const raw = event.dataTransfer.getData('application/flow-node');
      if (!raw || !rfInstance.current || !reactFlowWrapper.current) return;

      let parsed: { value: string; label: string; category: string };
      try {
        parsed = JSON.parse(raw);
        if (typeof parsed.value !== 'string' || typeof parsed.label !== 'string' || typeof parsed.category !== 'string') return;
      } catch {
        return;
      }
      const { value, label, category } = parsed;
      const bounds = reactFlowWrapper.current.getBoundingClientRect();
      const position = rfInstance.current.screenToFlowPosition({
        x: event.clientX - bounds.left,
        y: event.clientY - bounds.top,
      });

      const nodeId = generateNodeId();
      const nodeTypeMap: Record<string, string> = {
        trigger: 'triggerNode',
        task: 'taskNode',
        control: 'controlNode',
      };

      const newNode: Node = {
        id: nodeId,
        type: nodeTypeMap[category] || 'taskNode',
        position,
        data: {
          id: nodeId,
          name: label,
          nodeType:
            category === 'trigger'
              ? 'trigger'
              : category === 'control'
                ? 'control'
                : 'task',
          subType: value,
          task_type: category === 'task' ? value : undefined,
          control_type: category === 'control' ? value : undefined,
          trigger:
            category === 'trigger'
              ? { type: value, config: {} }
              : undefined,
          config: {},
        },
      };

      addNode(newNode);
    },
    [addNode],
  );

  const onDragOver = useCallback((event: DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      const { selectedNodeId, undo, redo } = useEditorStore.getState();
      if (event.key === 'Delete' || event.key === 'Backspace') {
        if (selectedNodeId) deleteNode(selectedNodeId);
      }
      if ((event.ctrlKey || event.metaKey) && event.key === 'z') {
        if (event.shiftKey) {
          redo();
        } else {
          undo();
        }
      }
      if ((event.ctrlKey || event.metaKey) && event.key === 'd') {
        event.preventDefault();
        if (selectedNodeId) {
          const { nodes: currentNodes } = useEditorStore.getState();
          const source = currentNodes.find(n => n.id === selectedNodeId);
          if (source) {
            const newId = generateNodeId();
            const clone: Node = {
              ...source,
              id: newId,
              position: { x: source.position.x + 40, y: source.position.y + 40 },
              data: { ...source.data, id: newId, name: `${(source.data as Record<string, unknown>).name} (copy)` },
              selected: false,
            };
            addNode(clone);
            selectNode(newId);
          }
        }
      }
    },
    [deleteNode, addNode, selectNode],
  );

  return (
    <div
      ref={reactFlowWrapper}
      className="flex-1 h-full"
      tabIndex={0}
      onKeyDown={onKeyDown}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onInit={onInit}
        onNodeClick={onNodeClick}
        onPaneClick={onPaneClick}
        onDrop={onDrop}
        onDragOver={onDragOver}
        nodeTypes={nodeTypes}
        fitView
        className="bg-[#F5F3F0]"
      >
        <Background gap={20} size={1} color="#E8E4DF" />
        <Controls />
        <MiniMap
          nodeColor={(n) => {
            if (n.type === 'triggerNode') return '#7C9082';
            if (n.type === 'controlNode') return '#9B8EC4';
            return '#E8A87C';
          }}
          maskColor="rgba(250,248,245,0.7)"
          className="!bg-white !border !border-border !rounded-input"
        />
      </ReactFlow>
    </div>
  );
}
