const MAX_VALUES = 15;

function insertIntoBst(root, value) {
  if (!root) {
    return {
      root: { value, left: null, right: null },
      message: `Tree is empty, so ${value} becomes the root.`
    };
  }

  const path = [];
  let current = root;

  while (true) {
    if (value < current.value) {
      path.push(`${current.value} -> left`);
      if (!current.left) {
        current.left = { value, left: null, right: null };
        return {
          root,
          message: `Insertion path: ${path.join(" | ")} | insert ${value}.`
        };
      }
      current = current.left;
    } else if (value > current.value) {
      path.push(`${current.value} -> right`);
      if (!current.right) {
        current.right = { value, left: null, right: null };
        return {
          root,
          message: `Insertion path: ${path.join(" | ")} | insert ${value}.`
        };
      }
      current = current.right;
    } else {
      return {
        root,
        message: "This value already exists in the inserted list.",
        duplicate: true
      };
    }
  }
}

function getTreeHint(treeType) {
  if (treeType === "splay") {
    return "Splay note: after access or insertion, the touched node is moved to the root.";
  }
  if (treeType === "red-black") {
    return "Red-Black note: balancing is restored using recoloring and rotations.";
  }
  return "BST note: position is based on left-smaller and right-greater rule.";
}

function randomValue() {
  return Math.floor(Math.random() * 100) + 1;
}

function setupTrySection(section) {
  const treeType = section.dataset.treeType || "bst";
  const input = section.querySelector(".try-input");
  const status = section.querySelector(".try-status");
  const summary = section.querySelector(".try-summary");
  const list = section.querySelector(".value-list");
  const buttons = section.querySelectorAll(".try-btn");
  const values = [];
  let root = null;
  const isRedBlack = treeType === "red-black";
  const isSplay = treeType === "splay";

  function render() {
    summary.textContent = `Inserted Values (${values.length}/${MAX_VALUES}):`;
    if (!values.length) {
      list.innerHTML = '<span class="value-pill muted">None</span>';
      document.dispatchEvent(
        new CustomEvent("tree:values-updated", {
          detail: { treeType, values: values.slice() }
        })
      );
      return;
    }
    list.innerHTML = values
      .map((value) => `<span class="value-pill">${value}</span>`)
      .join("");

    document.dispatchEvent(
      new CustomEvent("tree:values-updated", {
        detail: { treeType, values: values.slice() }
      })
    );
  }

  function setStatus(message) {
    status.textContent = message;
  }

  function insertValue(rawValue) {
    if (values.length >= MAX_VALUES) {
      setStatus("Limit reached. Reset or continue with the same 15 values.");
      return;
    }

    const parsed = String(rawValue).trim();
    if (!parsed) {
      setStatus("Please enter a number first.");
      return;
    }

    const value = Number(parsed);
    if (Number.isNaN(value) || !Number.isInteger(value)) {
      setStatus("Please enter a valid whole number.");
      return;
    }

    if (values.includes(value)) {
      setStatus("That value is already inserted. Try a different number.");
      return;
    }

    const insertResult = insertIntoBst(root, value);
    root = insertResult.root;
    values.push(value);
    if (isSplay) {
      setStatus(`${insertResult.message} Splay note: the inserted node would then be rotated to the root.`);
    } else if (isRedBlack) {
      setStatus(`${insertResult.message} Red-Black note: recoloring and rotations may follow.`);
    } else {
      setStatus(`${insertResult.message} ${getTreeHint(treeType)}`);
    }
    render();
  }

  function addRandomOne() {
    if (values.length >= MAX_VALUES) {
      setStatus("Limit reached. Reset to generate more random values.");
      return;
    }

    let candidate = randomValue();
    let tries = 0;
    while (values.includes(candidate) && tries < 50) {
      candidate = randomValue();
      tries += 1;
    }
    insertValue(candidate);
  }

  function resetAll() {
    values.length = 0;
    root = null;
    if (input) {
      input.value = "";
    }
    setStatus("All values cleared.");
    render();
  }

  document.addEventListener("tree:request-reset", (event) => {
    if (!event.detail || event.detail.treeType !== treeType) {
      return;
    }
    resetAll();
  });

  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      const action = button.dataset.action;
      if (action === "insert") {
        insertValue(input ? input.value : "");
        if (input) {
          input.value = "";
          input.focus();
        }
      } else if (action === "random-one") {
        addRandomOne();
      } else if (action === "reset") {
        resetAll();
      }
    });
  });

  if (input) {
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        insertValue(input.value);
        input.value = "";
      }
    });
  }

  render();
}

document.querySelectorAll(".try-section").forEach(setupTrySection);

function setupTreeBoard(section) {
  if (!section) {
    return;
  }

  const boardType = section.dataset.treeBoard || "bst";

  const nodeLayer = section.querySelector(".bst-node-layer");
  const linesLayer = section.querySelector(".bst-line-layer");
  const stage = section.querySelector(".bst-stage");
  const result = section.querySelector(".bst-board-result");
  const focusMessage = section.querySelector(".bst-focus-message");
  const overlay = section.querySelector(".bst-board-overlay");
  const overlayTitle = section.querySelector(".bst-overlay-title");
  const overlayCopy = section.querySelector(".bst-overlay-copy");
  const overlayContent = section.querySelector(".bst-overlay-content");
  const overlayTryAgain = section.querySelector('[data-bst-action="try-again"]');
  const overlayShowAnswer = section.querySelector('[data-bst-action="show-answer"]');
  const connectButton = section.querySelector('[data-bst-tool="connect"]');
  const eraseButton = section.querySelector('[data-bst-tool="erase"]');
  const clearButton = section.querySelector('[data-bst-tool="clear"]');
  const paintButton = section.querySelector('[data-bst-tool="paint"]');
  const colorButtons = section.querySelectorAll("[data-rb-color]");
  const autoColorButton = section.querySelector("[data-rb-action='auto-color']");
  const submitButton = section.querySelector(".bst-submit-button");

  const NODE_SIZE = 56;
  const NODE_MARGIN = 16;
  let values = [];
  let nodePositions = new Map();
  let connections = [];
  let selectedNodeValue = null;
  let selectedLineKey = null;
  let mode = "connect";
  let dragState = null;
  let suppressClickValue = null;
  let overlayMode = "";
  let isShowingAnswer = false;
  let answerTimerId = null;
  let playbackState = null;
  let isAutoPlaying = false;
  let isPlaybackBusy = false;
  let lastManualStepAt = 0;
  let nodeColors = new Map();
  let selectedPaintColor = "red";

  const autoPlayButton = document.createElement("button");
  autoPlayButton.type = "button";
  autoPlayButton.className = "bst-autoplay-btn";
  autoPlayButton.hidden = true;
  autoPlayButton.textContent = "Auto Play";
  stage.appendChild(autoPlayButton);

  function runSubmitAnimation(kind) {
    const classes = ["animate-submit", "animate-success", "animate-error"];
    classes.forEach((className) => submitButton.classList.remove(className));
    void submitButton.offsetWidth;
    submitButton.classList.add(kind);
  }

  function edgeKey(left, right) {
    return [left, right].sort((a, b) => a - b).join("|");
  }

  function buildBstAnswer(valuesList) {
    const edges = [];
    const steps = [];
    const parentEdgeByValue = {};
    const states = [];
    let bstRoot = null;

    function cloneTree(node) {
      if (!node) {
        return null;
      }

      return {
        value: node.value,
        left: cloneTree(node.left),
        right: cloneTree(node.right)
      };
    }

    function collectEdges(node, edgeList) {
      if (!node) {
        return;
      }

      if (node.left) {
        edgeList.push(edgeKey(node.value, node.left.value));
        collectEdges(node.left, edgeList);
      }

      if (node.right) {
        edgeList.push(edgeKey(node.value, node.right.value));
        collectEdges(node.right, edgeList);
      }
    }

    function insert(value) {
      if (!bstRoot) {
        bstRoot = { value, left: null, right: null };
        return;
      }

      let current = bstRoot;
      while (true) {
        if (value < current.value) {
          if (!current.left) {
            current.left = { value, left: null, right: null };
            const edge = edgeKey(current.value, value);
            edges.push(edge);
            parentEdgeByValue[value] = edge;
            return;
          }
          current = current.left;
        } else if (value > current.value) {
          if (!current.right) {
            current.right = { value, left: null, right: null };
            const edge = edgeKey(current.value, value);
            edges.push(edge);
            parentEdgeByValue[value] = edge;
            return;
          }
          current = current.right;
        } else {
          return;
        }
      }
    }

    valuesList.forEach((value, index) => {
      if (index === 0) {
        steps.push(`1. Start with ${value} as the root.`);
      } else {
        const path = [];
        let current = bstRoot;
        while (current) {
          if (value < current.value) {
            path.push(`${current.value} go left`);
            if (!current.left) {
              break;
            }
            current = current.left;
          } else if (value > current.value) {
            path.push(`${current.value} go right`);
            if (!current.right) {
              break;
            }
            current = current.right;
          } else {
            break;
          }
        }
        steps.push(`${index + 1}. Insert ${value} by following: ${path.join(" -> ")}.`);
      }

      insert(value);

      const snapshotEdges = [];
      collectEdges(bstRoot, snapshotEdges);
      states.push({
        root: cloneTree(bstRoot),
        edges: new Set(snapshotEdges),
        presentValues: valuesList.slice(0, index + 1),
        stepText: steps[steps.length - 1] || ""
      });
    });

    return {
      edges: new Set(edges),
      steps,
      states,
      insertionOrder: valuesList.slice(),
      parentEdgeByValue,
      root: bstRoot
    };
  }

  function createNode(value) {
    return {
      value,
      left: null,
      right: null,
      parent: null,
      color: "red"
    };
  }

  function rotateLeft(rootRef, pivot) {
    const child = pivot.right;
    if (!child) {
      return rootRef.root;
    }

    pivot.right = child.left;
    if (child.left) {
      child.left.parent = pivot;
    }

    child.parent = pivot.parent;
    if (!pivot.parent) {
      rootRef.root = child;
    } else if (pivot === pivot.parent.left) {
      pivot.parent.left = child;
    } else {
      pivot.parent.right = child;
    }

    child.left = pivot;
    pivot.parent = child;
    return rootRef.root;
  }

  function rotateRight(rootRef, pivot) {
    const child = pivot.left;
    if (!child) {
      return rootRef.root;
    }

    pivot.left = child.right;
    if (child.right) {
      child.right.parent = pivot;
    }

    child.parent = pivot.parent;
    if (!pivot.parent) {
      rootRef.root = child;
    } else if (pivot === pivot.parent.left) {
      pivot.parent.left = child;
    } else {
      pivot.parent.right = child;
    }

    child.right = pivot;
    pivot.parent = child;
    return rootRef.root;
  }

  function cloneTree(node) {
    if (!node) {
      return null;
    }

    return {
      value: node.value,
      color: node.color || "black",
      left: cloneTree(node.left),
      right: cloneTree(node.right)
    };
  }

  function collectEdgesFromTree(node, edgeList) {
    if (!node) {
      return;
    }

    if (node.left) {
      edgeList.push(edgeKey(node.value, node.left.value));
      collectEdgesFromTree(node.left, edgeList);
    }

    if (node.right) {
      edgeList.push(edgeKey(node.value, node.right.value));
      collectEdgesFromTree(node.right, edgeList);
    }
  }

  function buildSplayAnswer(valuesList) {
    const states = [];
    const steps = [];
    const insertionOrder = valuesList.slice();
    const rootRef = { root: null };

    function splay(node) {
      while (node && node.parent) {
        const parent = node.parent;
        const grand = parent.parent;

        if (!grand) {
          if (node === parent.left) {
            rotateRight(rootRef, parent);
          } else {
            rotateLeft(rootRef, parent);
          }
        } else if (node === parent.left && parent === grand.left) {
          rotateRight(rootRef, grand);
          rotateRight(rootRef, parent);
        } else if (node === parent.right && parent === grand.right) {
          rotateLeft(rootRef, grand);
          rotateLeft(rootRef, parent);
        } else if (node === parent.right && parent === grand.left) {
          rotateLeft(rootRef, parent);
          rotateRight(rootRef, grand);
        } else {
          rotateRight(rootRef, parent);
          rotateLeft(rootRef, grand);
        }
      }
    }

    function insertAndSplay(value) {
      if (!rootRef.root) {
        rootRef.root = createNode(value);
        steps.push(`1. Start with ${value} as the root.`);
        return;
      }

      const path = [];
      let current = rootRef.root;
      while (true) {
        if (value < current.value) {
          path.push(`${current.value} go left`);
          if (!current.left) {
            current.left = createNode(value);
            current.left.parent = current;
            steps.push(`Insert ${value} by following: ${path.join(" -> ")}. Then splay it to the root.`);
            splay(current.left);
            return;
          }
          current = current.left;
        } else if (value > current.value) {
          path.push(`${current.value} go right`);
          if (!current.right) {
            current.right = createNode(value);
            current.right.parent = current;
            steps.push(`Insert ${value} by following: ${path.join(" -> ")}. Then splay it to the root.`);
            splay(current.right);
            return;
          }
          current = current.right;
        } else {
          steps.push(`${value} already exists, so the tree stays the same and that node is splayed.`);
          splay(current);
          return;
        }
      }
    }

    valuesList.forEach((value, index) => {
      insertAndSplay(value);
      const snapshotEdges = [];
      collectEdgesFromTree(rootRef.root, snapshotEdges);
      states.push({
        root: cloneTree(rootRef.root),
        edges: new Set(snapshotEdges),
        presentValues: valuesList.slice(0, index + 1),
        stepText: steps[steps.length - 1] || ""
      });
    });

    return {
      states,
      steps,
      insertionOrder,
      finalEdges: states.length ? states[states.length - 1].edges : new Set(),
      root: rootRef.root ? cloneTree(rootRef.root) : null
    };
  }

  function buildRedBlackAnswer(valuesList) {
    const states = [];
    const steps = [];
    const insertionOrder = valuesList.slice();
    const rootRef = { root: null };

    function snapshotColors(node, colorMap) {
      if (!node) {
        return;
      }
      colorMap.set(node.value, node.color || "black");
      snapshotColors(node.left, colorMap);
      snapshotColors(node.right, colorMap);
    }

    function fixInsert(node) {
      while (node && node.parent && node.parent.color === "red") {
        const parent = node.parent;
        const grand = parent.parent;
        if (!grand) {
          break;
        }

        if (parent === grand.left) {
          const uncle = grand.right;
          if (uncle && uncle.color === "red") {
            parent.color = "black";
            uncle.color = "black";
            grand.color = "red";
            node = grand;
          } else {
            if (node === parent.right) {
              node = parent;
              rotateLeft(rootRef, node);
            }

            if (node.parent) {
              node.parent.color = "black";
              const nextGrand = node.parent.parent;
              if (nextGrand) {
                nextGrand.color = "red";
                rotateRight(rootRef, nextGrand);
              }
            }
          }
        } else {
          const uncle = grand.left;
          if (uncle && uncle.color === "red") {
            parent.color = "black";
            uncle.color = "black";
            grand.color = "red";
            node = grand;
          } else {
            if (node === parent.left) {
              node = parent;
              rotateRight(rootRef, node);
            }

            if (node.parent) {
              node.parent.color = "black";
              const nextGrand = node.parent.parent;
              if (nextGrand) {
                nextGrand.color = "red";
                rotateLeft(rootRef, nextGrand);
              }
            }
          }
        }
      }

      if (rootRef.root) {
        rootRef.root.color = "black";
      }
    }

    function insertAndFix(value, index) {
      if (!rootRef.root) {
        rootRef.root = createNode(value);
        rootRef.root.color = "black";
        steps.push(`${index + 1}. Insert ${value} as root and color it black.`);
        return;
      }

      let current = rootRef.root;
      let parent = null;
      const path = [];

      while (current) {
        parent = current;
        if (value < current.value) {
          path.push(`${current.value} go left`);
          current = current.left;
        } else if (value > current.value) {
          path.push(`${current.value} go right`);
          current = current.right;
        } else {
          steps.push(`${index + 1}. ${value} already exists, so no structural change.`);
          return;
        }
      }

      const node = createNode(value);
      node.parent = parent;
      if (value < parent.value) {
        parent.left = node;
      } else {
        parent.right = node;
      }

      fixInsert(node);
      steps.push(`${index + 1}. Insert ${value} by ${path.join(" -> ")} and fix with recoloring/rotations.`);
    }

    valuesList.forEach((value, index) => {
      insertAndFix(value, index);
      const snapshotEdges = [];
      collectEdgesFromTree(rootRef.root, snapshotEdges);
      const colorMap = new Map();
      snapshotColors(rootRef.root, colorMap);
      states.push({
        root: cloneTree(rootRef.root),
        edges: new Set(snapshotEdges),
        colors: colorMap,
        presentValues: valuesList.slice(0, index + 1),
        stepText: steps[steps.length - 1] || ""
      });
    });

    return {
      states,
      steps,
      insertionOrder,
      finalEdges: states.length ? states[states.length - 1].edges : new Set(),
      root: rootRef.root ? cloneTree(rootRef.root) : null
    };
  }

  function computeLayoutFromTree(root, stageWidth) {
    const layout = new Map();
    if (!root) {
      return layout;
    }

    const minX = 180;
    const maxX = Math.max(minX + 220, stageWidth - 30);

    function place(node, depth, leftBoundary, rightBoundary) {
      if (!node) {
        return;
      }

      const centerX = (leftBoundary + rightBoundary) / 2;
      const nodeX = Math.max(
        NODE_MARGIN,
        Math.min(centerX - NODE_SIZE / 2, stageWidth - NODE_SIZE - NODE_MARGIN)
      );
      const nodeY = 120 + depth * 95;

      layout.set(node.value, { x: nodeX, y: nodeY });
      place(node.left, depth + 1, leftBoundary, centerX - 16);
      place(node.right, depth + 1, centerX + 16, rightBoundary);
    }

    place(root, 0, minX, maxX);
    return layout;
  }

  function getLeftStackPosition(index) {
    return {
      x: 70,
      y: 220 + index * 76
    };
  }

  function stopAnswerPlayback() {
    if (answerTimerId !== null) {
      clearTimeout(answerTimerId);
      answerTimerId = null;
    }
    isPlaybackBusy = false;
    isAutoPlaying = false;
    playbackState = null;
    autoPlayButton.hidden = true;
    autoPlayButton.classList.remove("is-on");
    autoPlayButton.textContent = "Auto Play";
    isShowingAnswer = false;
  }

  function setResult(message, success = false) {
    result.textContent = message;
    result.classList.toggle("success", success);
  }

  function getNodePosition(value, index) {
    if (nodePositions.has(value)) {
      return nodePositions.get(value);
    }

    const position = getLeftStackPosition(index);
    nodePositions.set(value, position);
    return position;
  }

  function clampPosition(x, y) {
    const stageWidth = stage.clientWidth || 900;
    const stageHeight = stage.clientHeight || 620;
    return {
      x: Math.max(NODE_MARGIN, Math.min(x, stageWidth - NODE_SIZE - NODE_MARGIN)),
      y: Math.max(NODE_MARGIN, Math.min(y, stageHeight - NODE_SIZE - NODE_MARGIN))
    };
  }

  function syncStageHeight() {
    stage.style.minHeight = `${Math.max(620, 220 + values.length * 78)}px`;
  }

  function syncPositionsWithValues() {
    const nextPositions = new Map();
    values.forEach((value, index) => {
      nextPositions.set(value, getNodePosition(value, index));
    });
    nodePositions = nextPositions;
  }

  function syncNodeColorsWithValues() {
    if (boardType !== "red-black") {
      return;
    }

    const nextColors = new Map();
    values.forEach((value) => {
      nextColors.set(value, nodeColors.get(value) || "red");
    });

    const answer = buildAnswer();
    if (answer.root && !nodeColors.has(answer.root.value)) {
      nextColors.set(answer.root.value, "black");
    }

    nodeColors = nextColors;
  }

  function setPaintColor(color) {
    selectedPaintColor = color === "black" ? "black" : "red";
    colorButtons.forEach((button) => {
      button.classList.toggle("is-active", button.dataset.rbColor === selectedPaintColor);
    });
  }

  function autoColorRootBlack() {
    if (boardType !== "red-black" || !values.length) {
      return;
    }

    values.forEach((value) => {
      if (!nodeColors.has(value)) {
        nodeColors.set(value, "red");
      }
    });

    const answer = buildAnswer();
    if (answer.root) {
      nodeColors.set(answer.root.value, "black");
    }

    setResult("Applied helper colors: root is black.");
    renderBoard();
  }

  function validateRedBlackColoring(root) {
    if (!root) {
      return { ok: true, message: "" };
    }

    const colorOf = (value) => nodeColors.get(value) || "red";

    if (colorOf(root.value) !== "black") {
      return {
        ok: false,
        message: "Root must be black. Use Paint mode and color the root black."
      };
    }

    let redViolation = null;
    const stack = [root];
    while (stack.length) {
      const node = stack.pop();
      if (!node) {
        continue;
      }

      if (colorOf(node.value) === "red") {
        const leftRed = node.left && colorOf(node.left.value) === "red";
        const rightRed = node.right && colorOf(node.right.value) === "red";
        if (leftRed || rightRed) {
          redViolation = node.value;
          break;
        }
      }

      if (node.left) {
        stack.push(node.left);
      }
      if (node.right) {
        stack.push(node.right);
      }
    }

    if (redViolation !== null) {
      return {
        ok: false,
        message: `Node ${redViolation} is red and has a red child. Fix this red-red conflict.`
      };
    }

    let blackHeightMismatch = false;
    function checkBlackHeight(node) {
      if (!node) {
        return 1;
      }

      const left = checkBlackHeight(node.left);
      const right = checkBlackHeight(node.right);
      if (left === -1 || right === -1 || left !== right) {
        blackHeightMismatch = true;
        return -1;
      }

      return left + (colorOf(node.value) === "black" ? 1 : 0);
    }

    checkBlackHeight(root);
    if (blackHeightMismatch) {
      return {
        ok: false,
        message: "Black-height mismatch detected. All root-to-null paths must have equal black nodes."
      };
    }

    return { ok: true, message: "" };
  }

  function validateSplayLayout(root) {
    if (!root) {
      return { ok: true, message: "" };
    }

    const directedEdges = [];
    function collectDirectedEdges(node) {
      if (!node) {
        return;
      }
      if (node.left) {
        directedEdges.push({ parent: node.value, child: node.left.value, side: "left" });
        collectDirectedEdges(node.left);
      }
      if (node.right) {
        directedEdges.push({ parent: node.value, child: node.right.value, side: "right" });
        collectDirectedEdges(node.right);
      }
    }

    collectDirectedEdges(root);

    const expectedRoot = root.value;
    const expectedRootPos = nodePositions.get(expectedRoot);
    if (!expectedRootPos) {
      return { ok: false, message: "Could not read root position from the board." };
    }

    const yTolerance = 8;
    const xTolerance = 6;

    for (const value of values) {
      if (value === expectedRoot) {
        continue;
      }
      const pos = nodePositions.get(value);
      if (!pos) {
        continue;
      }
      if (pos.y <= expectedRootPos.y - yTolerance) {
        return {
          ok: false,
          message: `Splay root should be ${expectedRoot}, and it should be the highest node.`
        };
      }
    }

    for (const edge of directedEdges) {
      const parentPos = nodePositions.get(edge.parent);
      const childPos = nodePositions.get(edge.child);
      if (!parentPos || !childPos) {
        continue;
      }

      if (childPos.y <= parentPos.y + yTolerance) {
        return {
          ok: false,
          message: `Node ${edge.child} should be below its parent ${edge.parent}.`
        };
      }

      if (edge.side === "left" && childPos.x >= parentPos.x - xTolerance) {
        return {
          ok: false,
          message: `Node ${edge.child} should be on the left side of parent ${edge.parent}.`
        };
      }

      if (edge.side === "right" && childPos.x <= parentPos.x + xTolerance) {
        return {
          ok: false,
          message: `Node ${edge.child} should be on the right side of parent ${edge.parent}.`
        };
      }
    }

    return { ok: true, message: "" };
  }

  function computeTargetPositions(root) {
    const layout = new Map();
    if (!root) {
      return layout;
    }

    const stageWidth = stage.clientWidth || 900;
    const minX = 180;
    const maxX = Math.max(minX + 220, stageWidth - 30);

    function place(node, depth, leftBoundary, rightBoundary) {
      if (!node) {
        return;
      }

      const centerX = (leftBoundary + rightBoundary) / 2;
      const nodeX = Math.max(
        NODE_MARGIN,
        Math.min(centerX - NODE_SIZE / 2, stageWidth - NODE_SIZE - NODE_MARGIN)
      );
      const nodeY = 120 + depth * 95;

      layout.set(node.value, {
        x: nodeX,
        y: nodeY
      });

      place(node.left, depth + 1, leftBoundary, centerX - 16);
      place(node.right, depth + 1, centerX + 16, rightBoundary);
    }

    place(root, 0, minX, maxX);
    return layout;
  }

  function clearBoardState(preserveValues = true) {
    stopAnswerPlayback();
    connections = [];
    selectedNodeValue = null;
    selectedLineKey = null;
    stage.classList.remove("is-blurred");
    overlay.hidden = true;
    overlayTitle.textContent = "";
    overlayCopy.textContent = "";
    overlayContent.innerHTML = "";
    setResult("");

    if (!preserveValues) {
      values = [];
      nodePositions = new Map();
      nodeColors = new Map();
    }

    mode = "connect";
    connectButton.classList.add("is-active");
    eraseButton.classList.remove("is-active");
    clearButton.classList.remove("is-active");
    if (paintButton) {
      paintButton.classList.remove("is-active");
    }

    renderBoard();
  }

  function getBoardLabel() {
    if (boardType === "splay") {
      return "Splay Tree";
    }
    if (boardType === "red-black") {
      return "Red-Black Tree";
    }
    return "BST";
  }

  function renderBoard() {
    syncStageHeight();
    syncPositionsWithValues();
    syncNodeColorsWithValues();

    linesLayer.innerHTML = "";

    const activeValues = new Set(values.map((value) => String(value)));
    nodeLayer.querySelectorAll(".bst-node").forEach((node) => {
      if (!activeValues.has(node.dataset.value)) {
        node.remove();
      }
    });

    if (!values.length) {
      focusMessage.textContent = `Add values above to place ${getBoardLabel()} nodes here.`;
      return;
    }

    if (!isShowingAnswer) {
      focusMessage.textContent =
        boardType === "red-black" && mode === "paint"
          ? `Paint mode: click a node to color it ${selectedPaintColor}. Root must be black.`
          :
        mode === "erase"
          ? `Erase mode: click two connected nodes to remove that line.`
          : `Connect mode: click two nodes to create a line. Drag nodes to reposition them.`;
    }

    values.forEach((value, index) => {
      const position = getNodePosition(value, index);
      let node = nodeLayer.querySelector(`[data-value="${value}"]`);
      if (!node) {
        node = document.createElement("button");
        node.type = "button";
        node.className = "bst-node";
        node.dataset.value = String(value);
        node.textContent = value;
        node.setAttribute("aria-label", `Node ${value}`);

        node.addEventListener("pointerdown", (event) => {
        if (isShowingAnswer) {
          return;
        }

        if (event.button !== 0) {
          return;
        }

        event.preventDefault();
        const currentPosition = nodePositions.get(value) || position;
        dragState = {
          value,
          pointerId: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          originX: currentPosition.x,
          originY: currentPosition.y,
          moved: false,
          node
        };

        node.classList.add("dragging");

        node.setPointerCapture(event.pointerId);

        const moveHandler = (moveEvent) => {
          if (!dragState || moveEvent.pointerId !== dragState.pointerId) {
            return;
          }

          const dx = moveEvent.clientX - dragState.startX;
          const dy = moveEvent.clientY - dragState.startY;
          if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
            dragState.moved = true;
          }

          const updated = clampPosition(dragState.originX + dx, dragState.originY + dy);
          nodePositions.set(value, updated);
          node.style.left = `${updated.x}px`;
          node.style.top = `${updated.y}px`;
          renderLines();
        };

        const upHandler = (upEvent) => {
          if (!dragState || upEvent.pointerId !== dragState.pointerId) {
            return;
          }

          try {
            node.releasePointerCapture(upEvent.pointerId);
          } catch (error) {
            // ignore release issues
          }

          const didDrag = dragState.moved;
          if (didDrag) {
            suppressClickValue = value;
            setTimeout(() => {
              if (suppressClickValue === value) {
                suppressClickValue = null;
              }
            }, 0);
          }

          dragState = null;
          node.classList.remove("dragging");
          document.removeEventListener("pointermove", moveHandler);
          document.removeEventListener("pointerup", upHandler);
        };

        document.addEventListener("pointermove", moveHandler);
        document.addEventListener("pointerup", upHandler);
        });

        node.addEventListener("click", () => {
        if (isShowingAnswer) {
          return;
        }

        if (suppressClickValue === value) {
          suppressClickValue = null;
          return;
        }

        if (boardType === "red-black" && mode === "paint") {
          nodeColors.set(value, selectedPaintColor);
          setResult(`Node ${value} painted ${selectedPaintColor}.`);
          renderBoard();
          return;
        }

        if (mode !== "connect" && mode !== "erase") {
          return;
        }

        if (selectedNodeValue === null) {
          selectedNodeValue = value;
          renderBoard();
          return;
        }

        if (selectedNodeValue === value) {
          selectedNodeValue = null;
          renderBoard();
          return;
        }

        const key = edgeKey(selectedNodeValue, value);
        if (mode === "connect") {
          if (!connections.includes(key)) {
            connections.push(key);
            setResult("Connection added.");
          }
        } else {
          if (connections.includes(key)) {
            connections = connections.filter((edge) => edge !== key);
            setResult("Connection erased.");
          } else {
            setResult("No line exists between those two nodes.");
          }
        }

        selectedNodeValue = null;
        selectedLineKey = null;
        renderBoard();
        });

        nodeLayer.appendChild(node);
      }

      node.style.left = `${position.x}px`;
      node.style.top = `${position.y}px`;
      node.textContent = value;
      if (boardType === "red-black") {
        const nodeColor = nodeColors.get(value) || "red";
        node.classList.toggle("rb-red", nodeColor === "red");
        node.classList.toggle("rb-black", nodeColor === "black");
      } else {
        node.classList.remove("rb-red", "rb-black");
      }
    });

    renderLines();
    highlightSelectedLine();
    highlightSelectedNode();
  }

  function renderLines() {
    const stageRect = stage.getBoundingClientRect();
    const lines = [];
    linesLayer.innerHTML = "";

    connections.forEach((key) => {
      const [firstValue, secondValue] = key.split("|").map(Number);
      const firstNode = nodeLayer.querySelector(`[data-value="${firstValue}"]`);
      const secondNode = nodeLayer.querySelector(`[data-value="${secondValue}"]`);

      if (!firstNode || !secondNode) {
        return;
      }

      const firstRect = firstNode.getBoundingClientRect();
      const secondRect = secondNode.getBoundingClientRect();
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", String(firstRect.left - stageRect.left + firstRect.width / 2));
      line.setAttribute("y1", String(firstRect.top - stageRect.top + firstRect.height / 2));
      line.setAttribute("x2", String(secondRect.left - stageRect.left + secondRect.width / 2));
      line.setAttribute("y2", String(secondRect.top - stageRect.top + secondRect.height / 2));
      line.setAttribute("class", `bst-line${selectedLineKey === key ? " selected" : ""}`);
      line.dataset.key = key;

      line.addEventListener("click", (event) => {
        if (isShowingAnswer) {
          return;
        }

        event.stopPropagation();

        if (mode === "erase") {
          connections = connections.filter((edge) => edge !== key);
          selectedLineKey = null;
          selectedNodeValue = null;
          setResult("Connection erased.");
          renderBoard();
          return;
        }

        selectedLineKey = key;
        selectedNodeValue = null;
        renderBoard();
      });

      lines.push(line);
    });

    lines.forEach((line) => linesLayer.appendChild(line));
  }

  function highlightSelectedNode() {
    nodeLayer.querySelectorAll(".bst-node").forEach((node) => {
      node.classList.toggle("selected", Number(node.dataset.value) === selectedNodeValue);
    });
  }

  function highlightSelectedLine() {
    linesLayer.querySelectorAll(".bst-line").forEach((line) => {
      line.classList.toggle("selected", line.dataset.key === selectedLineKey);
    });
  }

  function removeSelectedLine() {
    if (!selectedLineKey) {
      setResult("Select a line first.");
      return;
    }

    connections = connections.filter((key) => key !== selectedLineKey);
    selectedLineKey = null;
    setResult("Selected line erased.");
    renderBoard();
  }

  function finishAnswerPlayback() {
    stopAnswerPlayback();
    setResult("Answer shown.", true);
    focusMessage.textContent = "Answer playback complete. You can now try building again.";
    renderBoard();
  }

  function scheduleNextStep(delayMs) {
    if (!isShowingAnswer || !isAutoPlaying) {
      return;
    }
    if (answerTimerId !== null) {
      clearTimeout(answerTimerId);
    }
    answerTimerId = setTimeout(() => {
      answerTimerId = null;
      playAnswerStep();
    }, delayMs);
  }

  function playAnswerStep() {
    if (!isShowingAnswer || !playbackState || isPlaybackBusy) {
      return;
    }

    const sequenceLength = playbackState.sequence.length;
    if (playbackState.stepIndex >= sequenceLength) {
      finishAnswerPlayback();
      return;
    }

    const moveDurationMs = 920;
    const gapAfterStepMs = 380;

    const stepIndex = playbackState.stepIndex;
    const state = playbackState.answer.states[stepIndex];
    const layout = computeLayoutFromTree(state.root, stage.clientWidth || 900);

    state.presentValues.forEach((value) => {
      const target = layout.get(value);
      if (target) {
        nodePositions.set(value, { x: target.x, y: target.y });
      }
    });

    focusMessage.textContent = state.stepText || playbackState.answer.steps[stepIndex] || "";
    isPlaybackBusy = true;
    renderBoard();

    answerTimerId = setTimeout(() => {
      answerTimerId = null;
      connections = Array.from(state.edges);
      if (boardType === "red-black" && state.colors) {
        nodeColors = new Map(state.colors);
      }
      renderBoard();

      playbackState.stepIndex += 1;
      isPlaybackBusy = false;

      if (playbackState.stepIndex >= sequenceLength) {
        scheduleNextStep(450);
      } else if (isAutoPlaying) {
        scheduleNextStep(gapAfterStepMs);
      }
    }, moveDurationMs);
  }

  function startAnswerPlayback() {
    if (!values.length) {
      setResult("Add values first.");
      return;
    }

    const answer = buildAnswer();
    stopAnswerPlayback();

    connections = [];
    selectedNodeValue = null;
    selectedLineKey = null;
    stage.classList.remove("is-blurred");
    overlay.hidden = true;
    overlayMode = "";
    isShowingAnswer = true;
    isAutoPlaying = false;
    setResult("Showing answer...");

    const sequence = answer.insertionOrder || values.slice();

    sequence.forEach((value, index) => {
      nodePositions.set(value, getLeftStackPosition(index));
    });

    let stepIndex = 0;
    playbackState = {
      answer,
      sequence,
      stepIndex
    };

    autoPlayButton.hidden = false;
    autoPlayButton.classList.remove("is-on");
    autoPlayButton.textContent = "Auto Play";

    focusMessage.textContent = "Tap board for next step, or tap Auto Play.";
    renderBoard();
  }

  function buildAnswer() {
    if (boardType === "red-black") {
      return buildRedBlackAnswer(values);
    }
    if (boardType === "splay") {
      return buildSplayAnswer(values);
    }
    return buildBstAnswer(values);
  }

  function showWrongOverlay(reason) {
    stage.classList.add("is-blurred");
    overlay.hidden = false;
    overlayMode = "wrong";
    overlayTryAgain.textContent = "Try Again";
    overlayShowAnswer.hidden = false;
    overlayTitle.textContent = "Incorrect Answer";
    overlayCopy.textContent = reason || `The tree you drew does not match the correct ${getBoardLabel()}.`;
    overlayContent.innerHTML = "";
  }

  function showSuccessOverlay() {
    stage.classList.add("is-blurred");
    overlay.hidden = false;
    overlayMode = "success";
    overlayTryAgain.textContent = "Build Another";
    overlayShowAnswer.hidden = true;
    overlayTitle.textContent = "Correct Answer";
    overlayCopy.textContent = `Great job. Your tree matches the correct ${getBoardLabel()}.`;
    overlayContent.innerHTML = "";
  }

  function showAnswerOverlay() {
    const answer = buildAnswer();
    stage.classList.add("is-blurred");
    overlay.hidden = false;
    overlayTitle.textContent = "Step-by-Step Answer";
    overlayCopy.textContent = `Follow these steps to build the correct ${getBoardLabel()} in order.`;
    overlayContent.innerHTML = `<ol class="bst-answer-list">${answer.steps
      .map((step) => `<li>${step}</li>`)
      .join("")}</ol>`;
  }

  function validateBoard() {
    runSubmitAnimation("animate-submit");

    if (!values.length) {
      setResult("Add values first.");
      focusMessage.textContent = `Add at least one value in Try For Yourself before submitting.`;
      runSubmitAnimation("animate-error");
      return;
    }

    const answer = buildAnswer();
    const userConnections = new Set(connections);
    const finalEdges = answer.states.length ? answer.states[answer.states.length - 1].edges : new Set();

    if (userConnections.size !== finalEdges.size) {
      setResult("Incorrect Answer");
      showWrongOverlay();
      runSubmitAnimation("animate-error");
      return;
    }

    for (const edge of finalEdges) {
      if (!userConnections.has(edge)) {
        setResult("Incorrect Answer");
        showWrongOverlay();
        runSubmitAnimation("animate-error");
        return;
      }
    }

    if (boardType === "splay") {
      const splayValidation = validateSplayLayout(answer.root);
      if (!splayValidation.ok) {
        setResult("Splay tree not valid yet.");
        focusMessage.textContent = splayValidation.message;
        showWrongOverlay(splayValidation.message);
        runSubmitAnimation("animate-error");
        return;
      }
    }

    if (boardType === "red-black") {
      const colorValidation = validateRedBlackColoring(answer.root);
      if (!colorValidation.ok) {
        setResult("Coloring not valid yet.");
        focusMessage.textContent = colorValidation.message;
        showWrongOverlay(colorValidation.message);
        runSubmitAnimation("animate-error");
        return;
      }
    }

    stage.classList.remove("is-blurred");
    overlay.hidden = true;
    overlayTitle.textContent = "";
    overlayCopy.textContent = "";
    overlayContent.innerHTML = "";
    setResult("Correct Answer", true);
    runSubmitAnimation("animate-success");
    showSuccessOverlay();
  }

  section.addEventListener("click", (event) => {
    const toolButton = event.target.closest("[data-bst-tool]");
    if (!toolButton) {
      return;
    }

    const tool = toolButton.dataset.bstTool;
    mode = tool;

    connectButton.classList.toggle("is-active", tool === "connect");
    eraseButton.classList.toggle("is-active", tool === "erase");
    clearButton.classList.toggle("is-active", tool === "clear");
    if (paintButton) {
      paintButton.classList.toggle("is-active", tool === "paint");
    }

    if (tool === "erase") {
      setResult("Erase mode is active. Click two connected nodes or click a line to erase it.");
    } else if (tool === "paint" && boardType === "red-black") {
      setResult(`Paint mode active. Selected color: ${selectedPaintColor}.`);
    } else if (tool === "clear") {
      document.dispatchEvent(
        new CustomEvent("tree:request-reset", {
          detail: { treeType: boardType }
        })
      );
      connectButton.classList.add("is-active");
      eraseButton.classList.remove("is-active");
      clearButton.classList.remove("is-active");
      if (paintButton) {
        paintButton.classList.remove("is-active");
      }
      mode = "connect";
      stopAnswerPlayback();
    }
  });

  autoPlayButton.addEventListener("click", (event) => {
    event.stopPropagation();
    if (!isShowingAnswer) {
      return;
    }

    isAutoPlaying = !isAutoPlaying;
    autoPlayButton.classList.toggle("is-on", isAutoPlaying);
    autoPlayButton.textContent = isAutoPlaying ? "Auto Play: On" : "Auto Play";

    if (isAutoPlaying) {
      if (!isPlaybackBusy) {
        playAnswerStep();
      }
    } else if (!isPlaybackBusy && answerTimerId !== null) {
      clearTimeout(answerTimerId);
      answerTimerId = null;
    }
  });

  function tryManualPlaybackStep(event) {
    if (!isShowingAnswer || isAutoPlaying || isPlaybackBusy) {
      return;
    }

    if (event.target.closest(".bst-tool-panel, .bst-submit-row, .bst-board-overlay, .bst-autoplay-btn")) {
      return;
    }

    const now = Date.now();
    if (now - lastManualStepAt < 220) {
      return;
    }

    lastManualStepAt = now;
    playAnswerStep();
  }

  stage.addEventListener(
    "pointerup",
    (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) {
        return;
      }
      tryManualPlaybackStep(event);
    },
    true
  );

  stage.addEventListener("click", tryManualPlaybackStep);

  colorButtons.forEach((button) => {
    button.addEventListener("click", () => {
      setPaintColor(button.dataset.rbColor);

      if (boardType === "red-black") {
        mode = "paint";
        connectButton.classList.remove("is-active");
        eraseButton.classList.remove("is-active");
        clearButton.classList.remove("is-active");
        if (paintButton) {
          paintButton.classList.add("is-active");
        }
      }

      setResult(`Selected paint color: ${selectedPaintColor}. Click a node to apply it.`);
      renderBoard();
    });
  });

  if (autoColorButton) {
    autoColorButton.addEventListener("click", autoColorRootBlack);
  }

  submitButton.addEventListener("click", validateBoard);
  overlayTryAgain.addEventListener("click", () => {
    if (overlayMode === "wrong") {
      connections = [];
      selectedNodeValue = null;
      selectedLineKey = null;
      mode = "connect";
      connectButton.classList.add("is-active");
      eraseButton.classList.remove("is-active");
      clearButton.classList.remove("is-active");
      if (paintButton) {
        paintButton.classList.remove("is-active");
      }
      setResult("");
      renderBoard();
    } else {
      document.dispatchEvent(
        new CustomEvent("tree:request-reset", {
          detail: { treeType: boardType }
        })
      );
    }

    stage.classList.remove("is-blurred");
    overlay.hidden = true;
    overlayShowAnswer.hidden = false;
    overlayTryAgain.textContent = "Try Again";
    overlayContent.innerHTML = "";
    overlayMode = "";
    setResult("");
  });
  overlayShowAnswer.addEventListener("click", startAnswerPlayback);

  document.addEventListener("tree:values-updated", (event) => {
    if (!event.detail || event.detail.treeType !== boardType) {
      return;
    }

    values = event.detail.values.slice();
    if (!values.length) {
      clearBoardState(false);
      return;
    }

    stopAnswerPlayback();
    mode = "connect";
    connectButton.classList.add("is-active");
    eraseButton.classList.remove("is-active");
    clearButton.classList.remove("is-active");
    if (paintButton) {
      paintButton.classList.remove("is-active");
    }
    connections = [];
    selectedNodeValue = null;
    selectedLineKey = null;
    stage.classList.remove("is-blurred");
    overlay.hidden = true;
    overlayContent.innerHTML = "";
    overlayTitle.textContent = "";
    overlayCopy.textContent = "";
    syncNodeColorsWithValues();
    setResult("");
    renderBoard();
  });

  setPaintColor("red");
  window.addEventListener("resize", renderBoard);
  renderBoard();
}

function setupTreeDeletionBoard(section) {
  if (!section) {
    return;
  }

  const deleteType = section.dataset.treeDeleteBoard || "bst";

  const nodeLayer = section.querySelector(".bst-node-layer");
  const linesLayer = section.querySelector(".bst-line-layer");
  const stage = section.querySelector(".bst-stage");
  const result = section.querySelector(".bst-board-result");
  const focusMessage = section.querySelector(".bst-focus-message");
  const overlay = section.querySelector(".bst-board-overlay");
  const overlayTitle = section.querySelector(".bst-overlay-title");
  const overlayCopy = section.querySelector(".bst-overlay-copy");
  const overlayContent = section.querySelector(".bst-overlay-content");
  const targetInput = section.querySelector(".bst-delete-input");
  const targetBadge = section.querySelector(".bst-delete-target");
  const connectButton = section.querySelector('[data-delete-tool="connect"]');
  const eraseButton = section.querySelector('[data-delete-tool="erase"]');
  const deleteToolButton = section.querySelector('[data-delete-tool="delete-node"]');
  const clearButton = section.querySelector('[data-delete-tool="clear"]');
  const submitButton = section.querySelector(".bst-submit-button");
  const setTargetButton = section.querySelector('[data-delete-action="set-target"]');
  const randomTargetButton = section.querySelector('[data-delete-action="random-target"]');
  const tryAgainButton = section.querySelector('[data-delete-action="try-again"]');
  const showAnswerButton = section.querySelector('[data-delete-action="show-answer"]');

  const NODE_SIZE = 56;
  const NODE_MARGIN = 16;

  let insertedValues = [];
  let displayValues = [];
  let deleteTarget = null;
  let answerModel = null;
  let nodePositions = new Map();
  let connections = [];
  let selectedNodeValue = null;
  let selectedLineKey = null;
  let mode = "connect";
  let dragState = null;
  let suppressClickValue = null;
  let overlayMode = "";

  let isShowingAnswer = false;
  let answerTimerId = null;
  let playbackState = null;
  let isAutoPlaying = false;
  let isPlaybackBusy = false;
  let lastManualStepAt = 0;

  const autoPlayButton = document.createElement("button");
  autoPlayButton.type = "button";
  autoPlayButton.className = "bst-autoplay-btn";
  autoPlayButton.hidden = true;
  autoPlayButton.textContent = "Auto Play";
  stage.appendChild(autoPlayButton);

  function getDeleteTreeLabel() {
    if (deleteType === "splay") {
      return "Splay Tree";
    }
    if (deleteType === "red-black") {
      return "Red-Black Tree";
    }
    return "BST";
  }

  function edgeKey(left, right) {
    return [left, right].sort((a, b) => a - b).join("|");
  }

  function edgeTouches(edge, value) {
    const [left, right] = edge.split("|").map(Number);
    return left === value || right === value;
  }

  function cloneTree(node) {
    if (!node) {
      return null;
    }
    return {
      value: node.value,
      left: cloneTree(node.left),
      right: cloneTree(node.right)
    };
  }

  function collectEdges(node, edgeList) {
    if (!node) {
      return;
    }
    if (node.left) {
      edgeList.push(edgeKey(node.value, node.left.value));
      collectEdges(node.left, edgeList);
    }
    if (node.right) {
      edgeList.push(edgeKey(node.value, node.right.value));
      collectEdges(node.right, edgeList);
    }
  }

  function collectValues(node, values) {
    if (!node) {
      return;
    }
    values.push(node.value);
    collectValues(node.left, values);
    collectValues(node.right, values);
  }

  function buildBstTree(valuesList) {
    let root = null;

    valuesList.forEach((value) => {
      if (!root) {
        root = { value, left: null, right: null };
        return;
      }

      let current = root;
      while (true) {
        if (value < current.value) {
          if (!current.left) {
            current.left = { value, left: null, right: null };
            break;
          }
          current = current.left;
        } else if (value > current.value) {
          if (!current.right) {
            current.right = { value, left: null, right: null };
            break;
          }
          current = current.right;
        } else {
          break;
        }
      }
    });

    return root;
  }

  function createLinkedNode(value, color = "red") {
    return {
      value,
      color,
      left: null,
      right: null,
      parent: null
    };
  }

  function toSimpleTree(linkedRoot) {
    if (!linkedRoot) {
      return null;
    }
    return {
      value: linkedRoot.value,
      left: toSimpleTree(linkedRoot.left),
      right: toSimpleTree(linkedRoot.right)
    };
  }

  function rotateLeftLinked(rootRef, pivot) {
    const child = pivot.right;
    if (!child) {
      return;
    }

    pivot.right = child.left;
    if (child.left) {
      child.left.parent = pivot;
    }

    child.parent = pivot.parent;
    if (!pivot.parent) {
      rootRef.root = child;
    } else if (pivot === pivot.parent.left) {
      pivot.parent.left = child;
    } else {
      pivot.parent.right = child;
    }

    child.left = pivot;
    pivot.parent = child;
  }

  function rotateRightLinked(rootRef, pivot) {
    const child = pivot.left;
    if (!child) {
      return;
    }

    pivot.left = child.right;
    if (child.right) {
      child.right.parent = pivot;
    }

    child.parent = pivot.parent;
    if (!pivot.parent) {
      rootRef.root = child;
    } else if (pivot === pivot.parent.left) {
      pivot.parent.left = child;
    } else {
      pivot.parent.right = child;
    }

    child.right = pivot;
    pivot.parent = child;
  }

  function buildSplayLinkedTree(valuesList) {
    const rootRef = { root: null };

    function splay(node) {
      while (node && node.parent) {
        const parent = node.parent;
        const grand = parent.parent;

        if (!grand) {
          if (node === parent.left) {
            rotateRightLinked(rootRef, parent);
          } else {
            rotateLeftLinked(rootRef, parent);
          }
        } else if (node === parent.left && parent === grand.left) {
          rotateRightLinked(rootRef, grand);
          rotateRightLinked(rootRef, parent);
        } else if (node === parent.right && parent === grand.right) {
          rotateLeftLinked(rootRef, grand);
          rotateLeftLinked(rootRef, parent);
        } else if (node === parent.right && parent === grand.left) {
          rotateLeftLinked(rootRef, parent);
          rotateRightLinked(rootRef, grand);
        } else {
          rotateRightLinked(rootRef, parent);
          rotateLeftLinked(rootRef, grand);
        }
      }
    }

    valuesList.forEach((value) => {
      if (!rootRef.root) {
        rootRef.root = createLinkedNode(value, "black");
        return;
      }

      let current = rootRef.root;
      while (true) {
        if (value < current.value) {
          if (!current.left) {
            current.left = createLinkedNode(value, "black");
            current.left.parent = current;
            splay(current.left);
            break;
          }
          current = current.left;
        } else if (value > current.value) {
          if (!current.right) {
            current.right = createLinkedNode(value, "black");
            current.right.parent = current;
            splay(current.right);
            break;
          }
          current = current.right;
        } else {
          splay(current);
          break;
        }
      }
    });

    return rootRef.root;
  }

  function deleteFromSplayLinkedTree(root, target) {
    if (!root) {
      return { root: null, found: false };
    }

    const rootRef = { root };

    function splay(node) {
      while (node && node.parent) {
        const parent = node.parent;
        const grand = parent.parent;

        if (!grand) {
          if (node === parent.left) {
            rotateRightLinked(rootRef, parent);
          } else {
            rotateLeftLinked(rootRef, parent);
          }
        } else if (node === parent.left && parent === grand.left) {
          rotateRightLinked(rootRef, grand);
          rotateRightLinked(rootRef, parent);
        } else if (node === parent.right && parent === grand.right) {
          rotateLeftLinked(rootRef, grand);
          rotateLeftLinked(rootRef, parent);
        } else if (node === parent.right && parent === grand.left) {
          rotateLeftLinked(rootRef, parent);
          rotateRightLinked(rootRef, grand);
        } else {
          rotateRightLinked(rootRef, parent);
          rotateLeftLinked(rootRef, grand);
        }
      }
    }

    let current = rootRef.root;
    while (current) {
      if (target < current.value) {
        current = current.left;
      } else if (target > current.value) {
        current = current.right;
      } else {
        break;
      }
    }

    if (!current) {
      return { root: rootRef.root, found: false };
    }

    splay(current);
    const leftSub = rootRef.root.left;
    const rightSub = rootRef.root.right;

    if (leftSub) {
      leftSub.parent = null;
    }
    if (rightSub) {
      rightSub.parent = null;
    }

    if (!leftSub) {
      rootRef.root = rightSub;
      return { root: rootRef.root, found: true };
    }

    rootRef.root = leftSub;
    let max = leftSub;
    while (max.right) {
      max = max.right;
    }
    splay(max);
    rootRef.root.right = rightSub;
    if (rightSub) {
      rightSub.parent = rootRef.root;
    }

    return { root: rootRef.root, found: true };
  }

  function buildRedBlackLinkedTree(valuesList) {
    const rootRef = { root: null };

    function fixInsert(node) {
      while (node && node.parent && node.parent.color === "red") {
        const parent = node.parent;
        const grand = parent.parent;
        if (!grand) {
          break;
        }

        if (parent === grand.left) {
          const uncle = grand.right;
          if (uncle && uncle.color === "red") {
            parent.color = "black";
            uncle.color = "black";
            grand.color = "red";
            node = grand;
          } else {
            if (node === parent.right) {
              node = parent;
              rotateLeftLinked(rootRef, node);
            }
            if (node.parent) {
              node.parent.color = "black";
              const nextGrand = node.parent.parent;
              if (nextGrand) {
                nextGrand.color = "red";
                rotateRightLinked(rootRef, nextGrand);
              }
            }
          }
        } else {
          const uncle = grand.left;
          if (uncle && uncle.color === "red") {
            parent.color = "black";
            uncle.color = "black";
            grand.color = "red";
            node = grand;
          } else {
            if (node === parent.left) {
              node = parent;
              rotateRightLinked(rootRef, node);
            }
            if (node.parent) {
              node.parent.color = "black";
              const nextGrand = node.parent.parent;
              if (nextGrand) {
                nextGrand.color = "red";
                rotateLeftLinked(rootRef, nextGrand);
              }
            }
          }
        }
      }

      if (rootRef.root) {
        rootRef.root.color = "black";
      }
    }

    valuesList.forEach((value) => {
      if (!rootRef.root) {
        rootRef.root = createLinkedNode(value, "black");
        return;
      }

      let current = rootRef.root;
      let parent = null;
      while (current) {
        parent = current;
        if (value < current.value) {
          current = current.left;
        } else if (value > current.value) {
          current = current.right;
        } else {
          return;
        }
      }

      const node = createLinkedNode(value, "red");
      node.parent = parent;
      if (value < parent.value) {
        parent.left = node;
      } else {
        parent.right = node;
      }
      fixInsert(node);
    });

    return rootRef.root;
  }

  function deleteFromRedBlackLinkedTree(root, target) {
    const rootRef = { root };

    function colorOf(node) {
      return node ? node.color : "black";
    }

    function setColor(node, color) {
      if (node) {
        node.color = color;
      }
    }

    function minimum(node) {
      let current = node;
      while (current && current.left) {
        current = current.left;
      }
      return current;
    }

    function transplant(u, v) {
      if (!u.parent) {
        rootRef.root = v;
      } else if (u === u.parent.left) {
        u.parent.left = v;
      } else {
        u.parent.right = v;
      }
      if (v) {
        v.parent = u.parent;
      }
    }

    function fixDelete(x, parent) {
      while (x !== rootRef.root && colorOf(x) === "black") {
        if (x === (parent ? parent.left : null)) {
          let sibling = parent ? parent.right : null;

          if (colorOf(sibling) === "red") {
            setColor(sibling, "black");
            setColor(parent, "red");
            rotateLeftLinked(rootRef, parent);
            sibling = parent ? parent.right : null;
          }

          if (colorOf(sibling ? sibling.left : null) === "black" && colorOf(sibling ? sibling.right : null) === "black") {
            setColor(sibling, "red");
            x = parent;
            parent = x ? x.parent : null;
          } else {
            if (colorOf(sibling ? sibling.right : null) === "black") {
              setColor(sibling ? sibling.left : null, "black");
              setColor(sibling, "red");
              if (sibling) {
                rotateRightLinked(rootRef, sibling);
              }
              sibling = parent ? parent.right : null;
            }

            setColor(sibling, colorOf(parent));
            setColor(parent, "black");
            setColor(sibling ? sibling.right : null, "black");
            if (parent) {
              rotateLeftLinked(rootRef, parent);
            }
            x = rootRef.root;
            parent = null;
          }
        } else {
          let sibling = parent ? parent.left : null;

          if (colorOf(sibling) === "red") {
            setColor(sibling, "black");
            setColor(parent, "red");
            rotateRightLinked(rootRef, parent);
            sibling = parent ? parent.left : null;
          }

          if (colorOf(sibling ? sibling.left : null) === "black" && colorOf(sibling ? sibling.right : null) === "black") {
            setColor(sibling, "red");
            x = parent;
            parent = x ? x.parent : null;
          } else {
            if (colorOf(sibling ? sibling.left : null) === "black") {
              setColor(sibling ? sibling.right : null, "black");
              setColor(sibling, "red");
              if (sibling) {
                rotateLeftLinked(rootRef, sibling);
              }
              sibling = parent ? parent.left : null;
            }

            setColor(sibling, colorOf(parent));
            setColor(parent, "black");
            setColor(sibling ? sibling.left : null, "black");
            if (parent) {
              rotateRightLinked(rootRef, parent);
            }
            x = rootRef.root;
            parent = null;
          }
        }
      }

      setColor(x, "black");
    }

    let z = rootRef.root;
    while (z) {
      if (target < z.value) {
        z = z.left;
      } else if (target > z.value) {
        z = z.right;
      } else {
        break;
      }
    }

    if (!z) {
      return { root: rootRef.root, found: false };
    }

    let y = z;
    let yOriginalColor = y.color;
    let x = null;
    let xParent = null;

    if (!z.left) {
      x = z.right;
      xParent = z.parent;
      transplant(z, z.right);
    } else if (!z.right) {
      x = z.left;
      xParent = z.parent;
      transplant(z, z.left);
    } else {
      y = minimum(z.right);
      yOriginalColor = y.color;
      x = y.right;
      if (y.parent === z) {
        xParent = y;
        if (x) {
          x.parent = y;
        }
      } else {
        xParent = y.parent;
        transplant(y, y.right);
        y.right = z.right;
        if (y.right) {
          y.right.parent = y;
        }
      }

      transplant(z, y);
      y.left = z.left;
      if (y.left) {
        y.left.parent = y;
      }
      y.color = z.color;
    }

    if (yOriginalColor === "black") {
      fixDelete(x, xParent);
    }

    if (rootRef.root) {
      rootRef.root.color = "black";
    }

    return { root: rootRef.root, found: true };
  }

  function buildInitialRootByType(valuesList) {
    if (deleteType === "splay") {
      return toSimpleTree(buildSplayLinkedTree(valuesList));
    }
    if (deleteType === "red-black") {
      return toSimpleTree(buildRedBlackLinkedTree(valuesList));
    }
    return buildBstTree(valuesList);
  }

  function deleteRootByType(valuesList, target, originalRoot) {
    if (deleteType === "splay") {
      const linked = buildSplayLinkedTree(valuesList);
      const deleted = deleteFromSplayLinkedTree(linked, target);
      return deleted.found ? toSimpleTree(deleted.root) : null;
    }
    if (deleteType === "red-black") {
      const linked = buildRedBlackLinkedTree(valuesList);
      const deleted = deleteFromRedBlackLinkedTree(linked, target);
      return deleted.found ? toSimpleTree(deleted.root) : null;
    }
    return deleteFromBst(cloneTree(originalRoot), target);
  }

  function findWithPath(root, target) {
    const path = [];
    let current = root;
    while (current) {
      path.push(current.value);
      if (target < current.value) {
        current = current.left;
      } else if (target > current.value) {
        current = current.right;
      } else {
        return { found: current, path };
      }
    }
    return { found: null, path };
  }

  function deleteFromBst(root, target) {
    function minNode(node) {
      let current = node;
      while (current && current.left) {
        current = current.left;
      }
      return current;
    }

    function remove(node, value) {
      if (!node) {
        return null;
      }

      if (value < node.value) {
        node.left = remove(node.left, value);
        return node;
      }

      if (value > node.value) {
        node.right = remove(node.right, value);
        return node;
      }

      if (!node.left && !node.right) {
        return null;
      }

      if (!node.left) {
        return node.right;
      }

      if (!node.right) {
        return node.left;
      }

      const successor = minNode(node.right);
      node.value = successor.value;
      node.right = remove(node.right, successor.value);
      return node;
    }

    return remove(root, target);
  }

  function computeLayout(root, stageWidth) {
    const layout = new Map();
    if (!root) {
      return layout;
    }

    const minX = 180;
    const maxX = Math.max(minX + 220, stageWidth - 30);

    function place(node, depth, leftBoundary, rightBoundary) {
      if (!node) {
        return;
      }

      const centerX = (leftBoundary + rightBoundary) / 2;
      const nodeX = Math.max(
        NODE_MARGIN,
        Math.min(centerX - NODE_SIZE / 2, stageWidth - NODE_SIZE - NODE_MARGIN)
      );
      const nodeY = 120 + depth * 95;
      layout.set(node.value, { x: nodeX, y: nodeY });

      place(node.left, depth + 1, leftBoundary, centerX - 16);
      place(node.right, depth + 1, centerX + 16, rightBoundary);
    }

    place(root, 0, minX, maxX);
    return layout;
  }

  function getLeftStackPosition(index) {
    return {
      x: 70,
      y: 220 + index * 76
    };
  }

  function setResult(message, success = false) {
    result.textContent = message;
    result.classList.toggle("success", success);
  }

  function syncStageHeight() {
    stage.style.minHeight = `${Math.max(620, 220 + displayValues.length * 78)}px`;
  }

  function syncPositionsWithDisplayValues() {
    const nextPositions = new Map();
    displayValues.forEach((value, index) => {
      if (nodePositions.has(value)) {
        nextPositions.set(value, nodePositions.get(value));
      } else {
        nextPositions.set(value, getLeftStackPosition(index));
      }
    });
    nodePositions = nextPositions;
  }

  function clampPosition(x, y) {
    const stageWidth = stage.clientWidth || 900;
    const stageHeight = stage.clientHeight || 620;
    return {
      x: Math.max(NODE_MARGIN, Math.min(x, stageWidth - NODE_SIZE - NODE_MARGIN)),
      y: Math.max(NODE_MARGIN, Math.min(y, stageHeight - NODE_SIZE - NODE_MARGIN))
    };
  }

  function stopPlayback() {
    if (answerTimerId !== null) {
      clearTimeout(answerTimerId);
      answerTimerId = null;
    }
    isPlaybackBusy = false;
    isAutoPlaying = false;
    playbackState = null;
    isShowingAnswer = false;
    autoPlayButton.hidden = true;
    autoPlayButton.classList.remove("is-on");
    autoPlayButton.textContent = "Auto Play";
  }

  function buildDeletionAnswer(valuesList, target) {
    const originalRoot = buildInitialRootByType(valuesList);
    const originalEdges = [];
    collectEdges(originalRoot, originalEdges);

    const { found, path } = findWithPath(originalRoot, target);
    if (!found) {
      return null;
    }

    const findStep =
      path.length > 1
        ? `1. Find ${target} by following: ${path.join(" -> ")}.`
        : `1. ${target} is the root.`;

    let caseStep = "";
    if (!found.left && !found.right) {
      caseStep = `2. ${target} is a leaf node, so remove it directly.`;
    } else if (!found.left || !found.right) {
      caseStep = `2. ${target} has one child, so connect its parent directly to that child.`;
    } else {
      let successor = found.right;
      while (successor.left) {
        successor = successor.left;
      }
      caseStep = `2. ${target} has two children, so replace it with inorder successor ${successor.value}, then delete successor from its old position.`;
    }

    if (deleteType === "splay") {
      caseStep += " Then splay-join adjusts the tree around recent access.";
    } else if (deleteType === "red-black") {
      caseStep += " Then Red-Black fix-up uses recoloring and rotations.";
    }

    const finalRoot = deleteRootByType(valuesList, target, originalRoot);

    const finalEdgesArray = [];
    collectEdges(finalRoot, finalEdgesArray);

    const finalValues = [];
    collectValues(finalRoot, finalValues);

    return {
      steps: [findStep, caseStep, "3. Reconnect remaining links to complete the deleted BST."],
      states: [
        {
          root: cloneTree(originalRoot),
          presentValues: valuesList.slice(),
          edges: new Set(originalEdges),
          stepText: findStep
        },
        {
          root: cloneTree(finalRoot),
          presentValues: finalValues,
          edges: new Set(finalEdgesArray),
          stepText: caseStep
        }
      ],
      finalEdges: new Set(finalEdgesArray),
      finalValues,
      originalRoot: cloneTree(originalRoot)
    };
  }

  function renderLines() {
    const stageRect = stage.getBoundingClientRect();
    linesLayer.innerHTML = "";

    connections.forEach((key) => {
      const [firstValue, secondValue] = key.split("|").map(Number);
      const firstNode = nodeLayer.querySelector(`[data-value="${firstValue}"]`);
      const secondNode = nodeLayer.querySelector(`[data-value="${secondValue}"]`);

      if (!firstNode || !secondNode) {
        return;
      }

      const firstRect = firstNode.getBoundingClientRect();
      const secondRect = secondNode.getBoundingClientRect();
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", String(firstRect.left - stageRect.left + firstRect.width / 2));
      line.setAttribute("y1", String(firstRect.top - stageRect.top + firstRect.height / 2));
      line.setAttribute("x2", String(secondRect.left - stageRect.left + secondRect.width / 2));
      line.setAttribute("y2", String(secondRect.top - stageRect.top + secondRect.height / 2));
      line.setAttribute("class", `bst-line${selectedLineKey === key ? " selected" : ""}`);
      line.dataset.key = key;

      line.addEventListener("click", (event) => {
        if (isShowingAnswer) {
          return;
        }

        event.stopPropagation();
        if (mode === "erase") {
          connections = connections.filter((edge) => edge !== key);
          selectedLineKey = null;
          selectedNodeValue = null;
          setResult("Connection erased.");
          renderBoard();
          return;
        }

        selectedLineKey = key;
        selectedNodeValue = null;
        renderBoard();
      });

      linesLayer.appendChild(line);
    });
  }

  function highlightSelection() {
    nodeLayer.querySelectorAll(".bst-node").forEach((node) => {
      node.classList.toggle("selected", Number(node.dataset.value) === selectedNodeValue);
    });
  }

  function renderBoard() {
    syncStageHeight();
    syncPositionsWithDisplayValues();

    const activeValues = new Set(displayValues.map((value) => String(value)));
    nodeLayer.querySelectorAll(".bst-node").forEach((node) => {
      if (!activeValues.has(node.dataset.value)) {
        node.remove();
      }
    });

    if (!displayValues.length) {
      linesLayer.innerHTML = "";
      focusMessage.textContent = `Insert values in the ${getDeleteTreeLabel()} section first to start deletion practice.`;
      return;
    }

    if (!isShowingAnswer) {
      if (deleteTarget === null) {
        focusMessage.textContent = `Choose a delete target, then build the resulting ${getDeleteTreeLabel()}.`;
      } else {
        focusMessage.textContent =
          mode === "erase"
            ? "Erase mode: click two connected nodes or a line to remove it."
            : `Target ${deleteTarget} selected. Connect nodes to form the ${getDeleteTreeLabel()} after deletion.`;
      }
    }

    displayValues.forEach((value, index) => {
      const position = nodePositions.get(value) || getLeftStackPosition(index);
      let node = nodeLayer.querySelector(`[data-value="${value}"]`);
      if (!node) {
        node = document.createElement("button");
        node.type = "button";
        node.className = "bst-node";
        node.dataset.value = String(value);
        node.textContent = String(value);

        node.addEventListener("pointerdown", (event) => {
          if (isShowingAnswer || event.button !== 0) {
            return;
          }

          event.preventDefault();
          const currentPosition = nodePositions.get(value) || position;
          dragState = {
            value,
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            originX: currentPosition.x,
            originY: currentPosition.y,
            moved: false,
            node
          };

          node.classList.add("dragging");
          node.setPointerCapture(event.pointerId);

          const moveHandler = (moveEvent) => {
            if (!dragState || moveEvent.pointerId !== dragState.pointerId) {
              return;
            }

            const dx = moveEvent.clientX - dragState.startX;
            const dy = moveEvent.clientY - dragState.startY;
            if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
              dragState.moved = true;
            }

            const updated = clampPosition(dragState.originX + dx, dragState.originY + dy);
            nodePositions.set(value, updated);
            node.style.left = `${updated.x}px`;
            node.style.top = `${updated.y}px`;
            renderLines();
          };

          const upHandler = (upEvent) => {
            if (!dragState || upEvent.pointerId !== dragState.pointerId) {
              return;
            }

            try {
              node.releasePointerCapture(upEvent.pointerId);
            } catch (error) {
              // ignore
            }

            if (dragState.moved) {
              suppressClickValue = value;
              setTimeout(() => {
                if (suppressClickValue === value) {
                  suppressClickValue = null;
                }
              }, 0);
            }

            dragState = null;
            node.classList.remove("dragging");
            document.removeEventListener("pointermove", moveHandler);
            document.removeEventListener("pointerup", upHandler);
          };

          document.addEventListener("pointermove", moveHandler);
          document.addEventListener("pointerup", upHandler);
        });

        node.addEventListener("click", () => {
          if (isShowingAnswer) {
            return;
          }

          if (suppressClickValue === value) {
            suppressClickValue = null;
            return;
          }

          if (mode !== "connect" && mode !== "erase") {
            return;
          }

          if (selectedNodeValue === null) {
            selectedNodeValue = value;
            renderBoard();
            return;
          }

          if (selectedNodeValue === value) {
            selectedNodeValue = null;
            renderBoard();
            return;
          }

          const key = edgeKey(selectedNodeValue, value);
          if (mode === "connect") {
            if (!connections.includes(key)) {
              connections.push(key);
            }
            setResult("Connection added.");
          } else {
            if (connections.includes(key)) {
              connections = connections.filter((edge) => edge !== key);
              setResult("Connection erased.");
            } else {
              setResult("No line exists between those two nodes.");
            }
          }

          selectedNodeValue = null;
          selectedLineKey = null;
          renderBoard();
        });

        nodeLayer.appendChild(node);
      }

      node.style.left = `${position.x}px`;
      node.style.top = `${position.y}px`;
      node.textContent = String(value);
    });

    renderLines();
    highlightSelection();
  }

  function resetForTarget(target, silent = false) {
    const model = buildDeletionAnswer(insertedValues, target);
    if (!model) {
      setResult("Target not found in inserted values.");
      return;
    }

    stopPlayback();
    deleteTarget = target;
    answerModel = model;
    targetBadge.textContent = `Target: ${target}`;
    applyOriginalTreeState(true);
    if (!silent) {
      setResult(`Delete target set to ${target}. Now perform deletion on the board and submit.`);
    }
  }

  function deleteTargetFromBoard() {
    if (deleteTarget === null) {
      setResult("Set a delete target first.");
      return;
    }

    if (!displayValues.includes(deleteTarget)) {
      setResult(`Target ${deleteTarget} is already removed. Reconnect and submit.`);
      return;
    }

    displayValues = displayValues.filter((value) => value !== deleteTarget);
    nodePositions.delete(deleteTarget);
    connections = connections.filter((edge) => !edgeTouches(edge, deleteTarget));
    selectedNodeValue = null;
    selectedLineKey = null;
    focusMessage.textContent = `Target ${deleteTarget} removed. Now reconnect remaining nodes and submit.`;
    setResult(`Deleted ${deleteTarget}. Complete reconnection for the final ${getDeleteTreeLabel()}.`);
    renderBoard();
  }

  function showWrongOverlay(reason) {
    stage.classList.add("is-blurred");
    overlay.hidden = false;
    overlayMode = "wrong";
    overlayTitle.textContent = "Incorrect Answer";
    overlayCopy.textContent = reason || `The resulting deletion tree does not match the expected ${getDeleteTreeLabel()}.`;
    overlayContent.innerHTML = "";
    showAnswerButton.hidden = false;
    tryAgainButton.textContent = "Try Again";
  }

  function showSuccessOverlay() {
    stage.classList.add("is-blurred");
    overlay.hidden = false;
    overlayMode = "success";
    overlayTitle.textContent = "Correct Answer";
    overlayCopy.textContent = "Great job. Your deletion result is correct.";
    overlayContent.innerHTML = "";
    showAnswerButton.hidden = true;
    tryAgainButton.textContent = "Try Another";
  }

  function validateBstDeletionLayout(root) {
    if (!root) {
      return { ok: true, message: "" };
    }

    const expectedRootPos = nodePositions.get(root.value);
    if (!expectedRootPos) {
      return { ok: false, message: "Could not read the root position on the board." };
    }

    const yTolerance = 8;
    const xTolerance = 6;

    for (const value of displayValues) {
      if (value === root.value) {
        continue;
      }
      const pos = nodePositions.get(value);
      if (!pos) {
        continue;
      }
      if (pos.y <= expectedRootPos.y - yTolerance) {
        return {
          ok: false,
          message: `Root should be ${root.value}, and it should be the highest node.`
        };
      }
    }

    const stack = [root];
    while (stack.length) {
      const node = stack.pop();
      const parentPos = nodePositions.get(node.value);
      if (!parentPos) {
        continue;
      }

      if (node.left) {
        const leftPos = nodePositions.get(node.left.value);
        if (leftPos) {
          if (leftPos.y <= parentPos.y + yTolerance) {
            return {
              ok: false,
              message: `Node ${node.left.value} should be below parent ${node.value}.`
            };
          }
          if (leftPos.x >= parentPos.x - xTolerance) {
            return {
              ok: false,
              message: `Node ${node.left.value} should be on the left side of ${node.value}.`
            };
          }
        }
        stack.push(node.left);
      }

      if (node.right) {
        const rightPos = nodePositions.get(node.right.value);
        if (rightPos) {
          if (rightPos.y <= parentPos.y + yTolerance) {
            return {
              ok: false,
              message: `Node ${node.right.value} should be below parent ${node.value}.`
            };
          }
          if (rightPos.x <= parentPos.x + xTolerance) {
            return {
              ok: false,
              message: `Node ${node.right.value} should be on the right side of ${node.value}.`
            };
          }
        }
        stack.push(node.right);
      }
    }

    return { ok: true, message: "" };
  }

  function validateBoard() {
    if (deleteTarget === null || !answerModel) {
      setResult("Set a delete target first.");
      return;
    }

    const userEdges = new Set(connections);
    const expectedEdges = answerModel.finalEdges;

    if (userEdges.size !== expectedEdges.size) {
      setResult("Incorrect Answer");
      showWrongOverlay();
      return;
    }

    for (const edge of expectedEdges) {
      if (!userEdges.has(edge)) {
        setResult("Incorrect Answer");
        showWrongOverlay();
        return;
      }
    }

    if (deleteType === "bst") {
      const layoutValidation = validateBstDeletionLayout(answerModel.states[1].root);
      if (!layoutValidation.ok) {
        setResult("Deletion tree layout not valid yet.");
        focusMessage.textContent = layoutValidation.message;
        showWrongOverlay(layoutValidation.message);
        return;
      }
    }

    stage.classList.remove("is-blurred");
    overlay.hidden = true;
    setResult("Correct Answer", true);
    showSuccessOverlay();
  }

  function finishPlayback() {
    stopPlayback();
    setResult("Answer shown.", true);
    focusMessage.textContent = `Deletion playback complete for ${getDeleteTreeLabel()}. You can try again.`;
    renderBoard();
  }

  function scheduleNextStep(delayMs) {
    if (!isShowingAnswer || !isAutoPlaying) {
      return;
    }
    if (answerTimerId !== null) {
      clearTimeout(answerTimerId);
    }
    answerTimerId = setTimeout(() => {
      answerTimerId = null;
      playAnswerStep();
    }, delayMs);
  }

  function playAnswerStep() {
    if (!isShowingAnswer || !playbackState || isPlaybackBusy) {
      return;
    }

    const stepCount = answerModel.states.length;
    if (playbackState.stepIndex >= stepCount) {
      finishPlayback();
      return;
    }

    const moveDurationMs = 920;
    const gapAfterStepMs = 380;

    const state = answerModel.states[playbackState.stepIndex];
    const layout = computeLayout(state.root, stage.clientWidth || 900);
    displayValues = state.presentValues.slice();
    state.presentValues.forEach((value, index) => {
      const targetPos = layout.get(value) || getLeftStackPosition(index);
      nodePositions.set(value, { x: targetPos.x, y: targetPos.y });
    });

    focusMessage.textContent = state.stepText || "";
    isPlaybackBusy = true;
    renderBoard();

    answerTimerId = setTimeout(() => {
      answerTimerId = null;
      connections = Array.from(state.edges);
      renderBoard();
      playbackState.stepIndex += 1;
      isPlaybackBusy = false;

      if (playbackState.stepIndex >= stepCount) {
        scheduleNextStep(450);
      } else if (isAutoPlaying) {
        scheduleNextStep(gapAfterStepMs);
      }
    }, moveDurationMs);
  }

  function startAnswerPlayback() {
    if (!answerModel || deleteTarget === null) {
      setResult("Set a delete target first.");
      return;
    }

    stopPlayback();
    isShowingAnswer = true;
    isAutoPlaying = false;
    displayValues = insertedValues.slice();
    connections = [];
    selectedNodeValue = null;
    selectedLineKey = null;
    overlay.hidden = true;
    stage.classList.remove("is-blurred");
    playbackState = { stepIndex: 0 };

    displayValues.forEach((value, index) => {
      nodePositions.set(value, getLeftStackPosition(index));
    });

    autoPlayButton.hidden = false;
    autoPlayButton.classList.remove("is-on");
    autoPlayButton.textContent = "Auto Play";
    focusMessage.textContent = "Tap board for next step, or tap Auto Play.";
    setResult("Showing deletion answer...");
    renderBoard();
  }

  function tryManualPlaybackStep(event) {
    if (!isShowingAnswer || isAutoPlaying || isPlaybackBusy) {
      return;
    }
    if (event.target.closest(".bst-tool-panel, .bst-submit-row, .bst-board-overlay, .bst-autoplay-btn, .bst-delete-controls")) {
      return;
    }

    const now = Date.now();
    if (now - lastManualStepAt < 220) {
      return;
    }
    lastManualStepAt = now;
    playAnswerStep();
  }

  function applyOriginalTreeState(keepTarget = true) {
    stopPlayback();
    overlay.hidden = true;
    stage.classList.remove("is-blurred");
    overlayMode = "";

    if (!keepTarget) {
      deleteTarget = null;
      answerModel = null;
      targetBadge.textContent = "Target: None";
    } else if (deleteTarget !== null) {
      targetBadge.textContent = `Target: ${deleteTarget}`;
    }

    displayValues = insertedValues.slice();
    selectedNodeValue = null;
    selectedLineKey = null;
    mode = "connect";
    connectButton.classList.add("is-active");
    eraseButton.classList.remove("is-active");
    clearButton.classList.remove("is-active");

    const originalRoot = buildInitialRootByType(insertedValues);
    if (originalRoot) {
      const originalEdges = [];
      collectEdges(originalRoot, originalEdges);
      connections = originalEdges;

      const layout = computeLayout(originalRoot, stage.clientWidth || 900);
      nodePositions = new Map();
      insertedValues.forEach((value, index) => {
        nodePositions.set(value, layout.get(value) || getLeftStackPosition(index));
      });

      if (deleteTarget === null) {
        focusMessage.textContent = `Choose a delete target, then build the resulting ${getDeleteTreeLabel()}.`;
      } else {
        focusMessage.textContent = `Target ${deleteTarget} selected. Perform deletion on this tree, then submit.`;
      }
    } else {
      nodePositions = new Map();
      connections = [];
      focusMessage.textContent = `Insert values in the ${getDeleteTreeLabel()} section first to start deletion practice.`;
    }

    renderBoard();
  }

  function resetBoardFromInsertedValues() {
    applyOriginalTreeState(false);
    setResult("");
  }

  connectButton.addEventListener("click", () => {
    mode = "connect";
    connectButton.classList.add("is-active");
    eraseButton.classList.remove("is-active");
    clearButton.classList.remove("is-active");
  });

  eraseButton.addEventListener("click", () => {
    mode = "erase";
    connectButton.classList.remove("is-active");
    eraseButton.classList.add("is-active");
    clearButton.classList.remove("is-active");
  });

  clearButton.addEventListener("click", () => {
    if (isShowingAnswer) {
      return;
    }
    applyOriginalTreeState(true);
    setResult("Reset to original insertion BST with all connections.");
  });

  if (deleteToolButton) {
    deleteToolButton.addEventListener("click", () => {
      if (isShowingAnswer) {
        return;
      }
      deleteTargetFromBoard();
      mode = "connect";
      connectButton.classList.add("is-active");
      eraseButton.classList.remove("is-active");
      clearButton.classList.remove("is-active");
    });
  }

  setTargetButton.addEventListener("click", () => {
    const parsed = Number(String(targetInput.value || "").trim());
    if (!Number.isInteger(parsed)) {
      setResult("Enter a valid integer delete target.");
      return;
    }
    if (!insertedValues.includes(parsed)) {
      setResult("Target must be one of your inserted BST values.");
      return;
    }
    resetForTarget(parsed);
  });

  randomTargetButton.addEventListener("click", () => {
    if (!insertedValues.length) {
      setResult("Insert BST values first.");
      return;
    }
    const target = insertedValues[Math.floor(Math.random() * insertedValues.length)];
    targetInput.value = String(target);
    resetForTarget(target);
  });

  submitButton.addEventListener("click", validateBoard);

  tryAgainButton.addEventListener("click", () => {
    applyOriginalTreeState(true);
    setResult("Try again: original insertion BST restored with full connections.");

    stage.classList.remove("is-blurred");
    overlay.hidden = true;
    showAnswerButton.hidden = false;
    tryAgainButton.textContent = "Try Again";
    overlayMode = "";
  });

  showAnswerButton.addEventListener("click", startAnswerPlayback);

  autoPlayButton.addEventListener("click", (event) => {
    event.stopPropagation();
    if (!isShowingAnswer) {
      return;
    }

    isAutoPlaying = !isAutoPlaying;
    autoPlayButton.classList.toggle("is-on", isAutoPlaying);
    autoPlayButton.textContent = isAutoPlaying ? "Auto Play: On" : "Auto Play";

    if (isAutoPlaying) {
      if (!isPlaybackBusy) {
        playAnswerStep();
      }
    } else if (!isPlaybackBusy && answerTimerId !== null) {
      clearTimeout(answerTimerId);
      answerTimerId = null;
    }
  });

  stage.addEventListener(
    "pointerup",
    (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) {
        return;
      }
      tryManualPlaybackStep(event);
    },
    true
  );
  stage.addEventListener("click", tryManualPlaybackStep);

  document.addEventListener("tree:values-updated", (event) => {
    if (!event.detail || event.detail.treeType !== deleteType) {
      return;
    }
    insertedValues = event.detail.values.slice();
    resetBoardFromInsertedValues();
  });

  window.addEventListener("resize", renderBoard);
  resetBoardFromInsertedValues();
}

document.querySelectorAll("[data-tree-board]").forEach(setupTreeBoard);
document.querySelectorAll("[data-tree-delete-board]").forEach(setupTreeDeletionBoard);
