import type { InteractiveVisualizerDefinition } from "../../engine/interactiveTypes";
import type { HashTableDataState, RawStep } from "../../engine/types";

interface HashEntry {
  id: string;
  key: string;
  value: string;
}

interface HashTableCtx {
  size: number;
  mode: "chaining" | "open-addressing";
  buckets: HashEntry[][];
}

function hashKey(key: string, size: number): number {
  let sum = 0;
  for (let i = 0; i < key.length; i++) {
    sum = (sum * 31 + key.charCodeAt(i)) % size;
  }
  return Math.abs(sum) % size;
}

function toHashState(
  ctx: HashTableCtx,
  highlightKey?: string,
  highlightBucket?: number,
  state: "comparing" | "found" | "allocated" | "freed" = "comparing"
): HashTableDataState {
  return {
    kind: "hash-table",
    mode: ctx.mode,
    buckets: ctx.buckets.map((entries, index) => ({
      index,
      entries: entries.map((e) => ({
        ...e,
        state:
          highlightKey && e.key === highlightKey
            ? state
            : highlightBucket === index && entries.length === 0
            ? state
            : "default",
      })),
    })),
  };
}

export const hashTableDefinition: InteractiveVisualizerDefinition<HashTableCtx> =
  {
    slug: "hash-table",
    title: "Hash Table (Chaining & Open Addressing)",
    phase: "B",
    category: "Linear Structures",
    description:
      "Maps keys to bucket indices via hash(key) % size, resolving collisions using either linked bucket chains or linear probing.",
    pseudocode: [
      "idx = hash(key) % capacity",
      "chaining: append/search inside buckets[idx]",
      "openAddressing: probe (idx + step) % capacity until match or empty",
      "delete(key): locate key and remove / tombstone",
    ],
    timeComplexity: {
      best: "O(1)",
      average: "O(1) expected",
      worst: "O(n) all collide",
    },
    spaceComplexity: "O(n)",
    whenToUse: [
      "O(1) average dictionary lookups, frequency counts, and memoization caches.",
      "Prefer chaining when load factors fluctuate; open addressing for cache locality.",
    ],
    relatedLesson: { slug: "big-o-notation", title: "Big-O & Asymptotic Complexity" },
    relatedProblems: [
      { slug: "pair-sum-indices", title: "Pair Sum Indices" },
      { slug: "frequency-anagram-check", title: "Frequency Anagram Check" },
    ],
    legendStates: ["default", "allocated", "comparing", "found", "freed"],
    modes: [
      { id: "chaining", label: "Separate Chaining" },
      { id: "open-addressing", label: "Linear Probing" },
    ],
    operations: [
      {
        id: "insert",
        label: "Insert",
        needsValue: true,
        valuePlaceholder: "Key (e.g. cat)",
        needsSecondValue: true,
        secondPlaceholder: "Val",
      },
      { id: "search", label: "Search", needsValue: true, valuePlaceholder: "Key" },
      { id: "delete", label: "Delete", needsValue: true, valuePlaceholder: "Key" },
    ],
    createInitialContext: () => {
      const size = 7;
      const buckets: HashEntry[][] = Array.from({ length: size }, () => []);
      const seed = [
        ["stack", "LIFO"],
        ["heap", "malloc"],
        ["ptr", "0x20a0"],
        ["tree", "BST"],
      ];
      for (const [k, v] of seed) {
        const idx = hashKey(k, size);
        buckets[idx].push({ id: `ht-${k}`, key: k, value: v });
      }
      return { size, mode: "chaining", buckets };
    },
    executeOperation: (ctx, opId, payload) => {
      const nextMode =
        payload.mode === "open-addressing" || payload.mode === "chaining"
          ? payload.mode
          : ctx.mode;

      // Rehash if mode switched
      let buckets = ctx.buckets.map((b) => [...b]);
      if (nextMode !== ctx.mode) {
        const all = buckets.flat();
        buckets = Array.from({ length: ctx.size }, () => []);
        for (const entry of all) {
          let idx = hashKey(entry.key, ctx.size);
          if (nextMode === "open-addressing") {
            let probe = 0;
            while (buckets[idx].length > 0 && probe < ctx.size) {
              idx = (idx + 1) % ctx.size;
              probe++;
            }
          }
          buckets[idx].push(entry);
        }
      }

      const nextCtx: HashTableCtx = { size: ctx.size, mode: nextMode, buckets };
      const steps: RawStep<HashTableDataState>[] = [];

      if (opId === "init" || opId === "mode-change") {
        steps.push({
          dataState: toHashState(nextCtx),
          highlightedPseudocodeLine: nextMode === "chaining" ? 2 : 3,
          explanation: `Hash Table (${nextMode === "chaining" ? "Separate Chaining" : "Open Addressing / Linear Probing"}) with ${ctx.size} buckets.`,
          complexityCounters: { comparisons: 0, swaps: 0, operations: 0 },
        });
        return { nextContext: nextCtx, steps };
      }

      const key = (payload.value || "node").trim();
      const val = (payload.secondValue || "1").trim();
      const startIdx = hashKey(key, ctx.size);
      let comps = 0;

      if (nextMode === "chaining") {
        steps.push({
          dataState: toHashState(nextCtx, undefined, startIdx, "comparing"),
          highlightedPseudocodeLine: 1,
          explanation: `Computed hash("${key}") % ${ctx.size} = bucket ${startIdx}.`,
          complexityCounters: { comparisons: 0, swaps: 0, operations: 1 },
        });

        const chain = buckets[startIdx];
        if (opId === "insert") {
          const existing = chain.find((e) => e.key === key);
          if (existing) {
            existing.value = val;
          } else {
            chain.push({ id: `ht-${key}-${Date.now()}`, key, value: val });
          }
          steps.push({
            dataState: toHashState(nextCtx, key, startIdx, "allocated"),
            highlightedPseudocodeLine: 2,
            explanation: `Stored ("${key}": "${val}") in bucket ${startIdx}'s chain.`,
            complexityCounters: { comparisons: chain.length, swaps: 0, operations: 2 },
          });
          return { nextContext: nextCtx, steps };
        }

        for (let i = 0; i < chain.length; i++) {
          comps++;
          const match = chain[i].key === key;
          steps.push({
            dataState: toHashState(
              nextCtx,
              chain[i].key,
              startIdx,
              match ? (opId === "delete" ? "freed" : "found") : "comparing"
            ),
            highlightedPseudocodeLine: opId === "delete" ? 4 : 2,
            explanation: match
              ? `Found "${key}" in bucket ${startIdx} (value "${chain[i].value}").`
              : `Collision chain check: "${chain[i].key}" != "${key}".`,
            complexityCounters: { comparisons: comps, swaps: 0, operations: comps + 1 },
          });
          if (match) {
            if (opId === "delete") {
              buckets[startIdx] = chain.filter((e) => e.key !== key);
              steps.push({
                dataState: toHashState(nextCtx),
                highlightedPseudocodeLine: 4,
                explanation: `Removed "${key}" from bucket ${startIdx}.`,
                complexityCounters: { comparisons: comps, swaps: 0, operations: comps + 2 },
              });
            }
            return { nextContext: nextCtx, steps };
          }
        }

        steps.push({
          dataState: toHashState(nextCtx),
          highlightedPseudocodeLine: 2,
          explanation: `Key "${key}" not found in bucket ${startIdx}.`,
          complexityCounters: { comparisons: comps, swaps: 0, operations: comps + 1 },
        });
        return { nextContext: nextCtx, steps };
      }

      // Open addressing (linear probing)
      for (let step = 0; step < ctx.size; step++) {
        const probeIdx = (startIdx + step) % ctx.size;
        const slot = buckets[probeIdx];
        comps++;

        if (opId === "insert") {
          if (slot.length === 0 || slot[0].key === key) {
            buckets[probeIdx] = [{ id: `ht-${key}-${Date.now()}`, key, value: val }];
            steps.push({
              dataState: toHashState(nextCtx, key, probeIdx, "allocated"),
              highlightedPseudocodeLine: 3,
              explanation: `Probed slot ${probeIdx} (${step} collision${step === 1 ? "" : "s"}) and placed ("${key}": "${val}").`,
              complexityCounters: { comparisons: comps, swaps: 0, operations: comps },
            });
            return { nextContext: nextCtx, steps };
          }
          steps.push({
            dataState: toHashState(nextCtx, slot[0].key, probeIdx, "comparing"),
            highlightedPseudocodeLine: 3,
            explanation: `Slot ${probeIdx} occupied by "${slot[0].key}" — probing next slot.`,
            complexityCounters: { comparisons: comps, swaps: 0, operations: comps },
          });
        } else {
          if (slot.length === 0) {
            steps.push({
              dataState: toHashState(nextCtx, undefined, probeIdx, "comparing"),
              highlightedPseudocodeLine: 3,
              explanation: `Hit empty slot ${probeIdx}; "${key}" is not in table.`,
              complexityCounters: { comparisons: comps, swaps: 0, operations: comps },
            });
            return { nextContext: nextCtx, steps };
          }
          const match = slot[0].key === key;
          steps.push({
            dataState: toHashState(
              nextCtx,
              slot[0].key,
              probeIdx,
              match ? (opId === "delete" ? "freed" : "found") : "comparing"
            ),
            highlightedPseudocodeLine: opId === "delete" ? 4 : 3,
            explanation: match
              ? `Found "${key}" at slot ${probeIdx}!`
              : `Slot ${probeIdx} holds "${slot[0].key}" != "${key}", continue probing.`,
            complexityCounters: { comparisons: comps, swaps: 0, operations: comps },
          });
          if (match) {
            if (opId === "delete") {
              buckets[probeIdx] = [];
              steps.push({
                dataState: toHashState(nextCtx),
                highlightedPseudocodeLine: 4,
                explanation: `Deleted "${key}" from slot ${probeIdx}.`,
                complexityCounters: { comparisons: comps, swaps: 0, operations: comps + 1 },
              });
            }
            return { nextContext: nextCtx, steps };
          }
        }
      }

      steps.push({
        dataState: toHashState(nextCtx),
        highlightedPseudocodeLine: 3,
        explanation: "Table is full; no open slot available.",
        complexityCounters: { comparisons: comps, swaps: 0, operations: comps },
      });
      return { nextContext: nextCtx, steps };
    },
  };
