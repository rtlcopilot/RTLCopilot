import React from "react";
import { useWorkbenchTheme } from "./workbench/ThemeProvider";
import {
  InputNode,
  OutputNode,
  ConstNode,
  CombNode,
  MuxNode,
  RegisterNode,
  SplitterNode,
  ConcatenatorNode,
  FsmStateNode,
  MathNode,
  MemoryNode,
  CounterNode,
  ShiftRegNode,
  SyncNode,
  FifoNode,
  EncoderNode,
  DecoderNode,
  ProbeNode,
  PriorityEncoderNode,
  EdgeDetectorNode,
  DualPortRamNode,
  CfgCounterNode,
  MacNode,
  CordicNode,
} from "./components/nodes/index.jsx";
import { CustomBlockNode } from "./components/nodes/CustomBlockNode.jsx";
import FsmEdge from "./components/edges/FsmEdge.jsx";

const types = {
  input: InputNode,
  output: OutputNode,
  const: ConstNode,
  comb: CombNode,
  mux: MuxNode,
  reg: RegisterNode,
  splitter: SplitterNode,
  concatenator: ConcatenatorNode,
  fsm_state: FsmStateNode,
  math: MathNode,
  macro_rom: MemoryNode,
  macro_counter: CounterNode,
  macro_shiftreg: ShiftRegNode,
  macro_sync: SyncNode,
  macro_fifo: FifoNode,
  encoder: EncoderNode,
  decoder: DecoderNode,
  probe: ProbeNode,
  macro_penc: PriorityEncoderNode,
  macro_edgedet: EdgeDetectorNode,
  macro_dpram: DualPortRamNode,
  macro_cfgcounter: CfgCounterNode,
  macro_mac: MacNode,
  macro_cordic: CordicNode,
  custom_block: CustomBlockNode,
};

// ReactFlow memoizes nodes independently of App. Subscribe each renderer to
// the theme without changing its key, so local editor state survives toggles.
function themed(Renderer) {
  return function ThemedRenderer(props) {
    useWorkbenchTheme();
    return React.createElement(Renderer, props);
  };
}
export const nodeTypes = Object.fromEntries(
  Object.entries(types).map(([type, Renderer]) => [type, themed(Renderer)]),
);
export const edgeTypes = { fsm: themed(FsmEdge) };
