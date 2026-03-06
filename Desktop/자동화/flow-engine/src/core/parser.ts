import { WorkflowDefinition, NodeDefinition, FlowDAG, Edge } from '../types';

export class ParserError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ParserError';
  }
}

export class FlowParser {
  parse(definition: WorkflowDefinition): FlowDAG {
    this.validateBasic(definition);

    const nodeMap = this.buildNodeMap(definition.nodes);
    const edges = this.extractEdges(definition.nodes, nodeMap);

    this.validateReferences(definition.nodes, nodeMap);
    this.validateNoCycles(nodeMap, edges);

    const startNodeId = this.findStartNode(definition.nodes, edges);

    return {
      id: definition.id,
      name: definition.name,
      trigger: definition.trigger,
      nodes: nodeMap,
      edges,
      variables: definition.variables || {},
      startNodeId,
    };
  }

  private validateBasic(def: WorkflowDefinition): void {
    if (!def.id) throw new ParserError('Workflow id is required');
    if (!def.nodes || def.nodes.length === 0) {
      throw new ParserError('Workflow must have at least one node');
    }
    if (!def.trigger) throw new ParserError('Workflow trigger is required');
  }

  private buildNodeMap(nodes: NodeDefinition[]): Map<string, NodeDefinition> {
    const map = new Map<string, NodeDefinition>();
    for (const node of nodes) {
      if (map.has(node.id)) {
        throw new ParserError(`Duplicate node id: ${node.id}`);
      }
      map.set(node.id, node);
    }
    return map;
  }

  private extractEdges(nodes: NodeDefinition[], nodeMap: Map<string, NodeDefinition>): Edge[] {
    const edges: Edge[] = [];

    for (const node of nodes) {
      if (node.next) {
        edges.push({ from: node.id, to: node.next });
      }

      if (node.on_error) {
        edges.push({ from: node.id, to: node.on_error, condition: 'error' });
      }

      if (node.control_type === 'decision' && node.config.conditions) {
        for (const cond of node.config.conditions) {
          if (cond.then) {
            edges.push({ from: node.id, to: cond.then, condition: cond.if || 'else' });
          }
          if (cond.else) {
            edges.push({ from: node.id, to: cond.else, condition: 'else' });
          }
        }
      }

      if (node.control_type === 'switch' && node.config.cases) {
        for (const c of node.config.cases) {
          edges.push({ from: node.id, to: c.then, condition: `== ${c.value}` });
        }
        if (node.config.default) {
          edges.push({ from: node.id, to: node.config.default, condition: 'default' });
        }
      }

      if (node.control_type === 'loop' && node.config.body) {
        for (const bodyNodeId of node.config.body) {
          edges.push({ from: node.id, to: bodyNodeId, condition: 'loop_body' });
        }
      }

      if (node.control_type === 'parallel' && node.config.branches) {
        for (const branchId of node.config.branches) {
          edges.push({ from: node.id, to: branchId, condition: 'parallel' });
        }
      }
    }

    return edges;
  }

  private validateReferences(nodes: NodeDefinition[], nodeMap: Map<string, NodeDefinition>): void {
    for (const node of nodes) {
      if (node.next && !nodeMap.has(node.next)) {
        throw new ParserError(`Node "${node.id}" references nonexistent node "${node.next}"`);
      }
      if (node.on_error && !nodeMap.has(node.on_error)) {
        throw new ParserError(`Node "${node.id}" on_error references nonexistent node "${node.on_error}"`);
      }

      if (node.control_type === 'decision' && node.config.conditions) {
        for (const cond of node.config.conditions) {
          if (cond.then && !nodeMap.has(cond.then)) {
            throw new ParserError(`Decision "${node.id}" references nonexistent node "${cond.then}"`);
          }
          if (cond.else && !nodeMap.has(cond.else)) {
            throw new ParserError(`Decision "${node.id}" references nonexistent node "${cond.else}"`);
          }
        }
      }

      if (node.control_type === 'switch' && node.config.cases) {
        for (const c of node.config.cases) {
          if (c.then && !nodeMap.has(c.then)) {
            throw new ParserError(`Switch "${node.id}" references nonexistent node "${c.then}"`);
          }
        }
        if (node.config.default && !nodeMap.has(node.config.default)) {
          throw new ParserError(`Switch "${node.id}" default references nonexistent node "${node.config.default}"`);
        }
      }

      if (node.control_type === 'loop' && node.config.body) {
        for (const bodyId of node.config.body) {
          if (!nodeMap.has(bodyId)) {
            throw new ParserError(`Loop "${node.id}" references nonexistent body node "${bodyId}"`);
          }
        }
      }

      if (node.control_type === 'parallel' && node.config.branches) {
        for (const branchId of node.config.branches) {
          if (!nodeMap.has(branchId)) {
            throw new ParserError(`Parallel "${node.id}" references nonexistent branch "${branchId}"`);
          }
        }
      }
    }
  }

  private validateNoCycles(nodeMap: Map<string, NodeDefinition>, edges: Edge[]): void {
    const inDegree = new Map<string, number>();
    const adjacency = new Map<string, string[]>();

    for (const id of nodeMap.keys()) {
      inDegree.set(id, 0);
      adjacency.set(id, []);
    }

    for (const edge of edges) {
      if (nodeMap.has(edge.from) && nodeMap.has(edge.to)) {
        adjacency.get(edge.from)!.push(edge.to);
        inDegree.set(edge.to, (inDegree.get(edge.to) || 0) + 1);
      }
    }

    const queue: string[] = [];
    for (const [id, degree] of inDegree) {
      if (degree === 0) queue.push(id);
    }

    let visited = 0;
    while (queue.length > 0) {
      const current = queue.shift()!;
      visited++;
      for (const neighbor of adjacency.get(current) || []) {
        const newDegree = (inDegree.get(neighbor) || 0) - 1;
        inDegree.set(neighbor, newDegree);
        if (newDegree === 0) queue.push(neighbor);
      }
    }

    if (visited !== nodeMap.size) {
      throw new ParserError('Workflow contains a cycle — DAG validation failed');
    }
  }

  private findStartNode(nodes: NodeDefinition[], edges: Edge[]): string {
    const targetNodes = new Set(edges.map(e => e.to));
    const startNodes = nodes.filter(n => !targetNodes.has(n.id));

    if (startNodes.length === 0) {
      throw new ParserError('Cannot find start node — all nodes are targets');
    }

    return startNodes[0].id;
  }
}
