import { memo } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';

export const TriggerNode = memo(function TriggerNode({ data, selected }: NodeProps) {
  return (
    <div className={`bg-white rounded-badge border-2 px-4 py-3 min-w-[180px] ${
      selected ? 'border-sage shadow-lg ring-2 ring-sage/30' : 'border-sage'
    }`}>
      <Handle type="source" position={Position.Bottom} className="!bg-sage !w-3 !h-3" />
      <div className="text-[9px] font-bold tracking-wider text-sage mb-1">TRIGGER</div>
      <div className="text-sm font-semibold text-primary">{data.name}</div>
      <div className="text-xs text-secondary mt-0.5">{data.trigger?.type}</div>
    </div>
  );
});
