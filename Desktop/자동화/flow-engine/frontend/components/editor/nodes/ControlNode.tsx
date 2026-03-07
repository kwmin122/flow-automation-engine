import { memo } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';

export const ControlNode = memo(function ControlNode({ data, selected }: NodeProps) {
  const isDecision = data.control_type === 'decision';

  return (
    <div className={`bg-white rounded-badge border-2 px-4 py-3 min-w-[180px] ${
      selected ? 'border-purple shadow-lg ring-2 ring-purple/30' : 'border-purple'
    }`}>
      <Handle type="target" position={Position.Top} className="!bg-purple !w-3 !h-3" />
      {isDecision ? (
        <>
          <Handle type="source" position={Position.Bottom} id="true" className="!bg-success-green !w-3 !h-3 !left-[30%]" />
          <Handle type="source" position={Position.Bottom} id="false" className="!bg-error-red !w-3 !h-3 !left-[70%]" />
        </>
      ) : (
        <Handle type="source" position={Position.Bottom} className="!bg-purple !w-3 !h-3" />
      )}
      <div className="text-[9px] font-bold tracking-wider text-purple mb-1">CONTROL</div>
      <div className="text-sm font-semibold text-primary">{data.name}</div>
      <div className="text-xs text-secondary mt-0.5">{data.subType}</div>
    </div>
  );
});
