# Stack2Heap

Interactive platform for learning **Data Structures and Algorithms** through step-by-step visualizers, an interactive **C Stack vs Heap Memory Lab**, **4-Zone DSA Arcade games**, **MDX lessons**, **16-episode animated video course**, **300 curated problems**, and a **zero-config multi-language Web IDE**.

Repository: [github.com/prasoon1313/Stack2Heap](https://github.com/prasoon1313/Stack2Heap)

## Key Features

- **Visualization Engine & 21 Visualizers (`/visualizers`)**: Bubble, Selection, Insertion, Merge, Quick, and Heap Sort (with side-by-side Race Mode), Arrays, Stacks, Queues, Singly/Doubly Linked Lists, Hash Tables, BST, AVL rotations, Min/Max Heap, Trie, BFS, DFS, Dijkstra, Topological Sort, Union-Find, and **C Stack vs Heap Memory Visualizer**.
- **Interactive Multi-Language Web IDE (`/playground`, `/ide`, & `/problems/[slug]`)**: Monaco Editor with zero-config local compilation/execution (`Python 3`, `JavaScript`, `TypeScript`, `C++`, `C`, `Go`, `Ruby`, `Swift`), Browser Web Worker sandbox fallback, custom `stdin`/`stdout` console, auto-harnessing for copied/LeetCode-style solutions, and optional Piston/Judge0 support.
- **30-Topic Practice Roadmap & 300 Problems (`/roadmap`, `/problems`)**: Original Striver & LeetCode-aligned problem catalog with progressive hints, starter code templates, complexity notes, bookmarks, and localStorage progress persistence.
- **DSA Arcade (`/arcade`) & Story Mode (`/why-dsa`, `/intro`)**: Playable game zones teaching Sliding Window, Two Pointers, Stack, Queue, Binary Search, Sorting, and Hashing with XP, streaks, duels, and code reveals.
- **Lessons & Video Course (`/lessons`, `/videos`, `/topics`)**: MDX lessons with embedded visualizers, runnable code tabs, and deep-dive animated pseudocode walkthroughs.

## Tech Stack

- **Framework**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4
- **State & Editor**: Zustand (`localStorage` persistence), Monaco Editor
- **Animations**: Framer Motion, GSAP, custom SVG renderers
- **Tests**: Vitest

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Optional Cloud Code Runner (`.env.local`)

Local runtimes installed on your machine (`python3`, `node`, `g++`, `gcc`, `go`, `ruby`, `swiftc`) work automatically with no setup. To enable remote execution for additional languages, copy `.env.example` to `.env.local` and set `PISTON_API_URL` or `JUDGE0_API_URL`.

## Scripts

- `npm run dev` — Start development server
- `npm run build` — Production build
- `npm run lint` — Run ESLint
- `npm test` — Run Vitest test suite
