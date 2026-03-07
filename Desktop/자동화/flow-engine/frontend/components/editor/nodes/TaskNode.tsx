import { memo } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';

export const TaskNode = memo(function TaskNode({ data, selected }: NodeProps) {
  return (
    <div className={`bg-white rounded-badge border-2 px-4 py-3 min-w-[180px] ${
      selected ? 'border-orange shadow-lg ring-2 ring-orange/30' : 'border-orange'
    }`}>
      <Handle type="target" position={Position.Top} className="!bg-orange !w-3 !h-3" />
      <Handle type="source" position={Position.Bottom} className="!bg-orange !w-3 !h-3" />
      <div className="text-[9px] font-bold tracking-wider text-orange mb-1">TASK</div>
      <div className="text-sm font-semibold text-primary">{data.name}</div>
      <div className="text-xs text-secondary mt-0.5">{data.subType}</div>
    </div>
  );
});
