import { Node, Edge } from 'reactflow';
import { WorkflowDefinition, NodeDefinition } from './types';
import { NODE_COLORS, TRIGGER_NODE_ID } from './constants';

/**
 * WorkflowDefinition -> React Flow nodes/edges 변환
 */
export function toReactFlow(workflow: WorkflowDefinition): { nodes: Node[]; edges: Edge[] } {
  const nodes: Node[] = workflow.nodes.map((nd, i) => {
    const pos = nd.config.__position as { x: number; y: number } | undefined;
    const position = pos || { x: 100, y: 100 + i * 130 };
    const category = nd.type === 'task' ? 'task' : 'control';
    return {
      id: nd.id,
      type: `${category}Node`,
      position,
      data: {
        ...nd,
        nodeType: nd.type,
        subType: nd.task_type || nd.control_type,
        colors: NODE_COLORS[category],
      },
    };
  });

  // Add trigger node (positioned above the first node)
  const firstNodePos = workflow.nodes[0]?.config.__position as { x: number; y: number } | undefined;
  nodes.unshift({
    id: TRIGGER_NODE_ID,
    type: 'triggerNode',
    position: firstNodePos
      ? { x: firstNodePos.x, y: firstNodePos.y - 130 }
      : { x: 100, y: 0 },
    data: {
      trigger: workflow.trigger,
      name: `${workflow.trigger.type} trigger`,
      colors: NODE_COLORS.trigger,
    },
  });

  const edges: Edge[] = [];

  // Trigger -> first node
  if (workflow.nodes.length > 0) {
    edges.push({
      id: `${TRIGGER_NODE_ID}-${workflow.nodes[0].id}`,
      source: TRIGGER_NODE_ID,
      target: workflow.nodes[0].id,
    });
  }

  // Node edges from next / on_error / decision branches
  for (const nd of workflow.nodes) {
    if (nd.next) {
      edges.push({ id: `${nd.id}-${nd.next}`, source: nd.id, target: nd.next });
    }
    if (nd.on_error) {
      edges.push({
        id: `${nd.id}-err-${nd.on_error}`,
        source: nd.id,
        target: nd.on_error,
        label: 'on_error',
        style: { stroke: '#D32F2F' },
      });
    }
    // Decision branches (on_true / on_false)
    if (nd.control_type === 'decision') {
      const trueBranch = nd.config.on_true as string | undefined;
      const falseBranch = nd.config.on_false as string | undefined;
      if (trueBranch) {
        edges.push({
          id: `${nd.id}-true-${trueBranch}`,
          source: nd.id,
          target: trueBranch,
          label: 'true',
          sourceHandle: 'true',
        });
      }
      if (falseBranch) {
        edges.push({
          id: `${nd.id}-false-${falseBranch}`,
          source: nd.id,
          target: falseBranch,
          label: 'false',
          sourceHandle: 'false',
        });
      }
    }
  }

  return { nodes, edges };
}

/**
 * React Flow nodes/edges -> WorkflowDefinition 변환
 */
export function toWorkflow(
  rfNodes: Node[],
  rfEdges: Edge[],
  meta: {
    id: string;
    name: string;
    version: number;
    description?: string;
    trigger: WorkflowDefinition['trigger'];
    variables?: Record<string, unknown>;
  },
): WorkflowDefinition {
  const nodes: NodeDefinition[] = rfNodes
    .filter(n => n.id !== TRIGGER_NODE_ID)
    .map(n => {
      const data = n.data as Record<string, unknown>;
      const nd: NodeDefinition = {
        id: n.id,
        type: (data.nodeType as string) === 'control' ? 'control' : 'task',
        name: (data.name as string) || n.id,
        config: {
          ...(data.config as Record<string, unknown> | undefined),
          __position: n.position,
        },
      };
      if (data.task_type) nd.task_type = data.task_type as NodeDefinition['task_type'];
      if (data.control_type) nd.control_type = data.control_type as NodeDefinition['control_type'];
      if (data.retry) nd.retry = data.retry as NodeDefinition['retry'];
      if (data.timeout) nd.timeout = data.timeout as string;
      if (data.on_error) nd.on_error = data.on_error as string;

      // Derive `next` from edges (unlabeled edge = normal flow)
      const outEdge = rfEdges.find(e => e.source === n.id && !e.label);
      if (outEdge) nd.next = outEdge.target;

      return nd;
    });

  return { ...meta, nodes };
}

/**
 * 고유 노드 ID 생성
 */
export function generateNodeId(): string {
  return 'node_' + Math.random().toString(36).substring(2, 9);
}
