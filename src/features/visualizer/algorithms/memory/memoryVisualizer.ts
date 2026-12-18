import type { InteractiveVisualizerDefinition } from "../../engine/interactiveTypes";
import type {
  HeapBlockView,
  MemoryDataState,
  RawStep,
  StackFrameView,
} from "../../engine/types";

interface MemoryCtx {
  preset: "pointers-malloc" | "recursion-factorial" | "heap-linked-nodes";
  stackFrames: StackFrameView[];
  heapBlocks: HeapBlockView[];
  stdout: string[];
  nextHeapAddr: number;
  nextStackAddr: number;
  nextId: number;
}

function cloneMemory(
  frames: StackFrameView[],
  heap: HeapBlockView[],
  stdout: string[]
): MemoryDataState {
  return {
    kind: "memory",
    stackFrames: frames.map((f) => ({
      ...f,
      variables: f.variables.map((v) => ({ ...v })),
    })),
    heapBlocks: heap.map((h) => ({ ...h })),
    stdout: [...stdout],
  };
}

function buildPointersMallocSteps(): RawStep<MemoryDataState>[] {
  const steps: RawStep<MemoryDataState>[] = [];
  const fMain: StackFrameView = { id: "f-main", fnName: "main()", variables: [] };
  const heap: HeapBlockView[] = [];
  const out: string[] = [];

  steps.push({
    dataState: cloneMemory([fMain], heap, out),
    highlightedPseudocodeLine: 1,
    explanation: "OS pushes main() Stack frame before executing line 1.",
    complexityCounters: { comparisons: 0, swaps: 0, operations: 1 },
  });

  fMain.variables.push({
    name: "count",
    type: "int",
    address: "0x7ff8",
    value: "10",
    state: "allocated",
  });
  steps.push({
    dataState: cloneMemory([fMain], heap, out),
    highlightedPseudocodeLine: 2,
    explanation: "int count = 10; allocates 4 bytes on main()'s Stack frame at 0x7ff8.",
    complexityCounters: { comparisons: 0, swaps: 0, operations: 2 },
  });

  fMain.variables[0].state = "default";
  const h1: HeapBlockView = {
    id: "h-1",
    address: "0x20a0",
    sizeBytes: 4,
    value: "uninit",
    label: "*ptr",
    freed: false,
    state: "allocated",
  };
  heap.push(h1);
  fMain.variables.push({
    name: "ptr",
    type: "int*",
    address: "0x7ff0",
    value: "0x20a0",
    pointsToId: "h-1",
    state: "allocated",
  });
  steps.push({
    dataState: cloneMemory([fMain], heap, out),
    highlightedPseudocodeLine: 3,
    explanation: "int* ptr = malloc(sizeof(int)); reserves 4 bytes on the Heap at 0x20a0 and stores that address inside ptr.",
    complexityCounters: { comparisons: 0, swaps: 0, operations: 3 },
  });

  h1.value = "30";
  h1.state = "found";
  fMain.variables[1].state = "comparing";
  steps.push({
    dataState: cloneMemory([fMain], heap, out),
    highlightedPseudocodeLine: 4,
    explanation: "*ptr = count * 3; follows ptr -> 0x20a0 and writes 30 into Heap memory.",
    complexityCounters: { comparisons: 0, swaps: 0, operations: 4 },
  });

  h1.state = "default";
  fMain.variables[1].state = "default";
  fMain.variables.push({
    name: "alias",
    type: "int*",
    address: "0x7fe8",
    value: "0x20a0",
    pointsToId: "h-1",
    state: "allocated",
  });
  out.push("*alias = 30");
  steps.push({
    dataState: cloneMemory([fMain], heap, out),
    highlightedPseudocodeLine: 5,
    explanation: "int* alias = ptr; copies address 0x20a0—now two Stack pointers alias the same Heap block.",
    complexityCounters: { comparisons: 0, swaps: 0, operations: 5 },
  });

  fMain.variables[1].state = "freed";
  fMain.variables[2].state = "freed";
  h1.freed = true;
  h1.state = "freed";
  h1.value = "freed";
  steps.push({
    dataState: cloneMemory([fMain], heap, out),
    highlightedPseudocodeLine: 6,
    explanation: "free(ptr); releases Heap block 0x20a0. Notice alias is now a dangling pointer unless set to NULL!",
    complexityCounters: { comparisons: 0, swaps: 0, operations: 6 },
  });

  return steps;
}

function buildRecursionSteps(): RawStep<MemoryDataState>[] {
  const steps: RawStep<MemoryDataState>[] = [];
  const frames: StackFrameView[] = [
    {
      id: "f-main",
      fnName: "main()",
      variables: [
        { name: "ans", type: "int", address: "0x7ff8", value: "?", state: "default" },
      ],
    },
  ];
  const out: string[] = [];

  steps.push({
    dataState: cloneMemory(frames, [], out),
    highlightedPseudocodeLine: 1,
    explanation: "main() calls fact(3). A new Stack frame will be pushed for each recursive call.",
    complexityCounters: { comparisons: 0, swaps: 0, operations: 1 },
  });

  const calls = [3, 2, 1];
  for (let i = 0; i < calls.length; i++) {
    const n = calls[i];
    const addr = `0x7f${(0xe0 - i * 16).toString(16)}`;
    frames.push({
      id: `f-fact-${n}`,
      fnName: `fact(${n})`,
      variables: [
        { name: "n", type: "int", address: addr, value: String(n), state: "allocated" },
      ],
    });
    steps.push({
      dataState: cloneMemory(frames, [], out),
      highlightedPseudocodeLine: n === 1 ? 2 : 3,
      explanation:
        n === 1
          ? "Pushed fact(1): hits base case n <= 1 -> returning 1."
          : `Pushed fact(${n}) frame onto the Call Stack; waiting on fact(${n - 1}).`,
      complexityCounters: { comparisons: i + 1, swaps: 0, operations: i + 2 },
    });
  }

  // Unwind stack frames
  const results = [1, 2, 6];
  for (let i = 0; i < 3; i++) {
    const popped = frames.pop()!;
    const retVal = results[i];
    const parent = frames[frames.length - 1];
    if (parent.id === "f-main") {
      parent.variables[0].value = String(retVal);
      parent.variables[0].state = "found";
      out.push(`ans = ${retVal}`);
    } else {
      parent.variables.push({
        name: "ret",
        type: "int",
        address: "reg",
        value: `${parent.variables[0].value} * ${results[i - 1]} = ${retVal}`,
        state: "found",
      });
    }
    steps.push({
      dataState: cloneMemory(frames, [], out),
      highlightedPseudocodeLine: 4,
      explanation: `Popped ${popped.fnName} frame; returned ${retVal} to caller ${parent.fnName}.`,
      complexityCounters: { comparisons: 3, swaps: 0, operations: 5 + i },
    });
  }

  return steps;
}

function buildHeapNodesSteps(): RawStep<MemoryDataState>[] {
  const steps: RawStep<MemoryDataState>[] = [];
  const fMain: StackFrameView = { id: "f-main", fnName: "main()", variables: [] };
  const heap: HeapBlockView[] = [];
  const out: string[] = [];

  const n1: HeapBlockView = {
    id: "node-1",
    address: "0x3010",
    sizeBytes: 16,
    value: "val: 10 | next: NULL",
    label: "Node A",
    freed: false,
    state: "allocated",
  };
  heap.push(n1);
  fMain.variables.push({
    name: "head",
    type: "Node*",
    address: "0x7ff0",
    value: "0x3010",
    pointsToId: "node-1",
    state: "allocated",
  });
  steps.push({
    dataState: cloneMemory([fMain], heap, out),
    highlightedPseudocodeLine: 3,
    explanation: "Allocated Node A on the Heap at 0x3010 and stored its pointer in head.",
    complexityCounters: { comparisons: 0, swaps: 0, operations: 1 },
  });

  n1.state = "default";
  fMain.variables[0].state = "default";
  const n2: HeapBlockView = {
    id: "node-2",
    address: "0x3040",
    sizeBytes: 16,
    value: "val: 20 | next: NULL",
    label: "Node B",
    freed: false,
    state: "allocated",
  };
  heap.push(n2);
  fMain.variables.push({
    name: "second",
    type: "Node*",
    address: "0x7fe8",
    value: "0x3040",
    pointsToId: "node-2",
    state: "allocated",
  });
  steps.push({
    dataState: cloneMemory([fMain], heap, out),
    highlightedPseudocodeLine: 3,
    explanation: "Allocated Node B on the Heap at 0x3040 (non-contiguous from Node A).",
    complexityCounters: { comparisons: 0, swaps: 0, operations: 2 },
  });

  n1.value = "val: 10 | next: 0x3040";
  n1.state = "found";
  n2.state = "found";
  out.push("10 -> 20 -> NULL");
  steps.push({
    dataState: cloneMemory([fMain], heap, out),
    highlightedPseudocodeLine: 4,
    explanation: "head->next = second; links Heap block 0x3010 to 0x3040.",
    complexityCounters: { comparisons: 0, swaps: 0, operations: 3 },
  });

  return steps;
}

export const memoryVisualizerDefinition: InteractiveVisualizerDefinition<MemoryCtx> =
  {
    slug: "memory-visualizer",
    title: "C Stack vs Heap Memory Visualizer",
    phase: "E",
    category: "Memory Architecture",
    description:
      "Stack vs Heap RAM diagram for C programs—trace local variables, pointer arrows, malloc/free lifecycle, and recursive call-stack frames.",
    pseudocode: [
      "int main() {",
      "  int count = 10; // Stack frame",
      "  int* ptr = malloc(sizeof(int)); // Heap",
      "  *ptr = count * 3; // Dereference arrow",
      "  int* alias = ptr; // Shared heap target",
      "  free(ptr); // Release heap block",
      "}",
    ],
    timeComplexity: {
      best: "O(1) stack push/pop",
      average: "O(1) pointer deref",
      worst: "O(depth) recursion stack",
    },
    spaceComplexity: "O(frames + heap blocks)",
    whenToUse: [
      "Understanding why local stack variables vanish on return while heap allocations persist until free().",
      "Visualizing pointer aliasing, dangling pointers, and recursion call-stack unwinding.",
    ],
    relatedLesson: {
      slug: "pointers-and-memory",
      title: "Pointers, Addresses & Stack vs Heap",
    },
    relatedProblems: [
      { slug: "reverse-linked-list", title: "Reverse Linked Sequence" },
      { slug: "staircase-ways", title: "Staircase Step Ways" },
    ],
    legendStates: ["default", "allocated", "comparing", "found", "freed"],
    presets: [
      { id: "pointers-malloc", label: "Pointers & malloc/free" },
      { id: "recursion-factorial", label: "Recursion fact(3)" },
      { id: "heap-linked-nodes", label: "Heap Linked Nodes" },
    ],
    operations: [
      { id: "malloc", label: "malloc(int)", needsValue: true, valuePlaceholder: "Val (e.g. 42)" },
      { id: "write-ptr", label: "*ptr = val", needsValue: true, valuePlaceholder: "New val" },
      { id: "free", label: "free(last)" },
      { id: "push-frame", label: "Call fn()", needsValue: true, valuePlaceholder: "Fn name" },
      { id: "pop-frame", label: "Return" },
    ],
    createInitialContext: () => ({
      preset: "pointers-malloc",
      stackFrames: [
        {
          id: "f-main",
          fnName: "main()",
          variables: [
            { name: "count", type: "int", address: "0x7ff8", value: "10", state: "default" },
            { name: "ptr", type: "int*", address: "0x7ff0", value: "0x20a0", pointsToId: "h-1", state: "default" },
          ],
        },
      ],
      heapBlocks: [
        {
          id: "h-1",
          address: "0x20a0",
          sizeBytes: 4,
          value: "30",
          label: "*ptr",
          freed: false,
          state: "default",
        },
      ],
      stdout: [],
      nextHeapAddr: 0x20b0,
      nextStackAddr: 0x7fe8,
      nextId: 2,
    }),
    executeOperation: (ctx, opId, payload) => {
      if (opId === "init" || opId === "preset") {
        const presetId = (payload.presetId ?? ctx.preset) as MemoryCtx["preset"];
        const steps =
          presetId === "recursion-factorial"
            ? buildRecursionSteps()
            : presetId === "heap-linked-nodes"
            ? buildHeapNodesSteps()
            : buildPointersMallocSteps();
        const finalState = steps[steps.length - 1].dataState;
        return {
          nextContext: {
            ...ctx,
            preset: presetId,
            stackFrames: finalState.stackFrames,
            heapBlocks: finalState.heapBlocks,
            stdout: finalState.stdout,
          },
          steps,
        };
      }

      const frames: StackFrameView[] = ctx.stackFrames.map((f) => ({
        ...f,
        variables: f.variables.map((v) => ({ ...v, state: "default" })),
      }));
      const heap: HeapBlockView[] = ctx.heapBlocks.map((h) => ({
        ...h,
        state: h.freed ? "freed" : "default",
      }));
      const stdout = [...ctx.stdout];
      let nextHeapAddr = ctx.nextHeapAddr;
      let nextStackAddr = ctx.nextStackAddr;
      let nextId = ctx.nextId;

      if (opId === "malloc") {
        const val = (payload.value || "42").trim();
        const blockId = `h-${nextId}`;
        const ptrName = `p${nextId}`;
        const hAddr = `0x${nextHeapAddr.toString(16)}`;
        const sAddr = `0x${nextStackAddr.toString(16)}`;
        nextHeapAddr += 16;
        nextStackAddr -= 8;
        nextId++;

        heap.push({
          id: blockId,
          address: hAddr,
          sizeBytes: 4,
          value: val,
          label: `*${ptrName}`,
          freed: false,
          state: "allocated",
        });

        const topFrame = frames[frames.length - 1];
        topFrame.variables.push({
          name: ptrName,
          type: "int*",
          address: sAddr,
          value: hAddr,
          pointsToId: blockId,
          state: "allocated",
        });

        return {
          nextContext: {
            ...ctx,
            stackFrames: frames,
            heapBlocks: heap,
            stdout,
            nextHeapAddr,
            nextStackAddr,
            nextId,
          },
          steps: [
            {
              dataState: cloneMemory(frames, heap, stdout),
              highlightedPseudocodeLine: 3,
              explanation: `malloc(sizeof(int)) allocated ${hAddr} on Heap with value ${val} and stored pointer ${ptrName} on ${topFrame.fnName}.`,
              complexityCounters: { comparisons: 0, swaps: 0, operations: 1 },
            },
          ],
        };
      }

      if (opId === "write-ptr") {
        const activeBlock = [...heap].reverse().find((h) => !h.freed);
        if (!activeBlock) {
          return {
            nextContext: ctx,
            steps: [
              {
                dataState: cloneMemory(frames, heap, stdout),
                highlightedPseudocodeLine: 4,
                explanation: "No active (non-freed) Heap block to dereference.",
                complexityCounters: { comparisons: 0, swaps: 0, operations: 0 },
              },
            ],
          };
        }
        activeBlock.value = (payload.value || "99").trim();
        activeBlock.state = "found";
        return {
          nextContext: { ...ctx, stackFrames: frames, heapBlocks: heap, stdout },
          steps: [
            {
              dataState: cloneMemory(frames, heap, stdout),
              highlightedPseudocodeLine: 4,
              explanation: `Dereferenced pointer to ${activeBlock.address} and wrote ${activeBlock.value}.`,
              complexityCounters: { comparisons: 0, swaps: 0, operations: 1 },
            },
          ],
        };
      }

      if (opId === "free") {
        const activeBlock = [...heap].reverse().find((h) => !h.freed);
        if (!activeBlock) {
          return {
            nextContext: ctx,
            steps: [
              {
                dataState: cloneMemory(frames, heap, stdout),
                highlightedPseudocodeLine: 6,
                explanation: "All Heap blocks are already freed.",
                complexityCounters: { comparisons: 0, swaps: 0, operations: 0 },
              },
            ],
          };
        }
        activeBlock.freed = true;
        activeBlock.state = "freed";
        activeBlock.value = "freed";
        for (const f of frames) {
          for (const v of f.variables) {
            if (v.pointsToId === activeBlock.id) v.state = "freed";
          }
        }
        return {
          nextContext: { ...ctx, stackFrames: frames, heapBlocks: heap, stdout },
          steps: [
            {
              dataState: cloneMemory(frames, heap, stdout),
              highlightedPseudocodeLine: 6,
              explanation: `Freed Heap block at ${activeBlock.address}. Any Stack pointer holding ${activeBlock.address} is now dangling.`,
              complexityCounters: { comparisons: 0, swaps: 0, operations: 1 },
            },
          ],
        };
      }

      if (opId === "push-frame") {
        if (frames.length >= 4) {
          return {
            nextContext: ctx,
            steps: [
              {
                dataState: cloneMemory(frames, heap, stdout),
                highlightedPseudocodeLine: 1,
                explanation: "Stack frame view capped at 4 active frames.",
                complexityCounters: { comparisons: 0, swaps: 0, operations: 0 },
              },
            ],
          };
        }
        const fnName = (payload.value || `helper${nextId}`).trim();
        const sAddr = `0x${nextStackAddr.toString(16)}`;
        nextStackAddr -= 16;
        nextId++;
        frames.push({
          id: `f-${nextId}`,
          fnName: fnName.endsWith(")") ? fnName : `${fnName}()`,
          variables: [
            { name: "arg", type: "int", address: sAddr, value: String(frames.length * 5), state: "allocated" },
          ],
        });
        return {
          nextContext: { ...ctx, stackFrames: frames, heapBlocks: heap, stdout, nextStackAddr, nextId },
          steps: [
            {
              dataState: cloneMemory(frames, heap, stdout),
              highlightedPseudocodeLine: 1,
              explanation: `Pushed Stack frame ${frames[frames.length - 1].fnName} onto Call Stack.`,
              complexityCounters: { comparisons: 0, swaps: 0, operations: 1 },
            },
          ],
        };
      }

      if (opId === "pop-frame") {
        if (frames.length <= 1) {
          return {
            nextContext: ctx,
            steps: [
              {
                dataState: cloneMemory(frames, heap, stdout),
                highlightedPseudocodeLine: 7,
                explanation: "Cannot pop main() while program is running.",
                complexityCounters: { comparisons: 0, swaps: 0, operations: 0 },
              },
            ],
          };
        }
        const popped = frames.pop()!;
        return {
          nextContext: { ...ctx, stackFrames: frames, heapBlocks: heap, stdout },
          steps: [
            {
              dataState: cloneMemory(frames, heap, stdout),
              highlightedPseudocodeLine: 7,
              explanation: `Returned from ${popped.fnName}; its local Stack variables were automatically reclaimed.`,
              complexityCounters: { comparisons: 0, swaps: 0, operations: 1 },
            },
          ],
        };
      }

      return {
        nextContext: ctx,
        steps: [
          {
            dataState: cloneMemory(frames, heap, stdout),
            highlightedPseudocodeLine: 1,
            explanation: "Memory state ready.",
            complexityCounters: { comparisons: 0, swaps: 0, operations: 0 },
          },
        ],
      };
    },
  };
