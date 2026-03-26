/**
 * Node type registry for graph visualization.
 * Exports all custom React Flow node types.
 */

import StartNode from './nodes/StartNode';
import OperationNode from './nodes/OperationNode';
import BranchNode from './nodes/BranchNode';
import LoopNode from './nodes/LoopNode';
import ParallelNode from './nodes/ParallelNode';
import SwitchNode from './nodes/SwitchNode';
import HaltNode from './nodes/HaltNode';

export const nodeTypes = {
  START: StartNode,
  SEARCH: OperationNode,
  READ: OperationNode,
  VERIFY: OperationNode,
  SUMMARIZE: OperationNode,
  OUTPUT: OperationNode,
  CHAT: OperationNode,
  TOOL: OperationNode,
  CALL: OperationNode,
  BRANCH: BranchNode,
  LOOP_START: LoopNode,
  PARALLEL: ParallelNode,
  SWITCH: SwitchNode,
  HALT: HaltNode,
};
