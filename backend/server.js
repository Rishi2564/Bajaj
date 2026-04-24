const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("BFHL API is live 🚀");
});

/* -------------------- HELPERS -------------------- */

// Validate edge format
function isValidEdge(edge) {
  if (typeof edge !== "string") return false;
  const trimmed = edge.trim();
  return /^[A-Z]->[A-Z]$/.test(trimmed) && trimmed[0] !== trimmed[3];
}

// Parse input
function parseInput(data) {
  const graph = {};
  const childNodes = new Set();
  const nodes = new Set();

  const seenEdges = new Set();
  const duplicateSet = new Set();

  const invalid = [];
  const duplicates = [];

  for (let raw of data) {
    if (!isValidEdge(raw)) {
      invalid.push(raw);
      continue;
    }

    const edge = raw.trim();

    if (seenEdges.has(edge)) {
      if (!duplicateSet.has(edge)) {
        duplicateSet.add(edge);
        duplicates.push(edge);
      }
      continue;
    }

    seenEdges.add(edge);

    const [parent, child] = edge.split("->");

    nodes.add(parent);
    nodes.add(child);

    if (!graph[parent]) graph[parent] = [];

    // Multi-parent rule
    if (childNodes.has(child)) continue;

    graph[parent].push(child);
    childNodes.add(child);
  }

  return { graph, nodes, childNodes, invalid, duplicates };
}

// Find connected component
function collectComponent(start, graph) {
  const stack = [start];
  const component = new Set();

  while (stack.length) {
    const node = stack.pop();
    if (component.has(node)) continue;

    component.add(node);

    // forward edges
    (graph[node] || []).forEach(n => stack.push(n));

    // reverse edges
    Object.entries(graph).forEach(([parent, children]) => {
      if (children.includes(node)) stack.push(parent);
    });
  }

  return component;
}

// Cycle detection
function hasCycleDFS(node, graph, visited, path, component) {
  if (path.has(node)) return true;
  if (visited.has(node)) return false;

  visited.add(node);
  path.add(node);

  for (let next of graph[node] || []) {
    if (!component.has(next)) continue;
    if (hasCycleDFS(next, graph, visited, path, component)) return true;
  }

  path.delete(node);
  return false;
}

// Build tree
function createTree(node, graph, component) {
  const subtree = {};
  for (let child of graph[node] || []) {
    if (!component.has(child)) continue;
    subtree[child] = createTree(child, graph, component);
  }
  return subtree;
}

// Compute depth
function computeDepth(node, graph, component) {
  const children = (graph[node] || []).filter(c => component.has(c));

  if (children.length === 0) return 1;

  let max = 0;
  for (let child of children) {
    max = Math.max(max, computeDepth(child, graph, component));
  }
  return max + 1;
}

/* -------------------- MAIN ROUTE -------------------- */

app.post("/bfhl", (req, res) => {
  const data = req.body.data || [];

  const {
    graph,
    nodes,
    childNodes,
    invalid,
    duplicates
  } = parseInput(data);

  const visitedGlobal = new Set();
  const hierarchies = [];

  let totalTrees = 0;
  let totalCycles = 0;
  let bestRoot = "";
  let bestDepth = 0;

  for (let node of nodes) {
    if (visitedGlobal.has(node)) continue;

    const component = collectComponent(node, graph);
    component.forEach(n => visitedGlobal.add(n));

    const roots = [...component].filter(n => !childNodes.has(n));

    let root =
      roots.length > 0
        ? roots[0]
        : [...component].sort()[0]; // cycle fallback

    const isCycle = hasCycleDFS(
      root,
      graph,
      new Set(),
      new Set(),
      component
    );

    if (isCycle) {
      hierarchies.push({
        root,
        tree: {},
        has_cycle: true
      });
      totalCycles++;
    } else {
      const depth = computeDepth(root, graph, component);

      hierarchies.push({
        root,
        tree: { [root]: createTree(root, graph, component) },
        depth
      });

      totalTrees++;

      if (
        depth > bestDepth ||
        (depth === bestDepth && root < bestRoot)
      ) {
        bestDepth = depth;
        bestRoot = root;
      }
    }
  }

  res.json({
    user_id: "rishabhpradhan_31072005",
    email_id: "rp8960@srmist.edu.in",
    college_roll_number: "RA2311003010524",
    hierarchies,
    invalid_entries: invalid,
    duplicate_edges: duplicates,
    summary: {
      total_trees: totalTrees,
      total_cycles: totalCycles,
      largest_tree_root: bestRoot
    }
  });
});

/* -------------------- SERVER -------------------- */

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on ${PORT}`);
});
