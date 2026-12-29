export type Mode = "standard" | "hard" | "trial"
export type Branch = { pattern: string; child: number | null }
export type TreeNode = {
  guess: string
  answers: string[]
  remaining: number
  branches: Branch[]
  parent: number | null
  incoming: string
  mean: number
  maximum: number
}
export type Graph = {
  root: number
  nodes: TreeNode[]
  paths: Record<string, number[]>
}
export type Model = {
  mode: Mode
  graph: number
  modelHash: string
  vocabularyHash: string
  seed: number
  trainingStates: number
  mean: number
  maximum: number
  answers: number
  success: number
  distribution: Record<string, number>
}
export type TreeData = { graphs: Graph[]; models: Model[] }
export type Position = { id: number; x: number; y: number }

export const modeNames: Record<Mode, string> = {
  standard: "普通模式",
  hard: "困难模式",
  trial: "挑战模式",
}
export const feedbackNames = ["灰", "黄", "绿"]
export function feedbackLabel(pattern: string) {
  return [...pattern].map((state) => feedbackNames[Number(state)]).join("／")
}
export function radialLayout(graph: Graph, expanded: Set<number>): Position[] {
  const positions: Position[] = []
  const weights = new Map<number, number>()
  function weight(id: number): number {
    const children = expanded.has(id)
      ? graph.nodes[id].branches.flatMap((branch) =>
          branch.child === null ? [] : [branch.child]
        )
      : []
    const total = children.length
      ? children.reduce((sum, child) => sum + weight(child), 0)
      : 1
    weights.set(id, total)
    return total
  }
  weight(graph.root)
  function place(id: number, start: number, end: number, depth: number) {
    const angle = (start + end) / 2
    const radius = depth * 290
    positions.push({
      id,
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
    })
    if (!expanded.has(id)) return
    let cursor = start
    for (const branch of graph.nodes[id].branches) {
      if (branch.child === null) continue
      const size =
        ((end - start) * weights.get(branch.child)!) / weights.get(id)!
      place(branch.child, cursor, cursor + size, depth + 1)
      cursor += size
    }
  }
  place(graph.root, -Math.PI, Math.PI, 0)
  return positions
}

export function branchLayout(graph: Graph, expanded: Set<number>): Position[] {
  const positions: Position[] = []
  let leaf = 0
  function place(id: number, depth: number): number {
    const point = { id, x: 0, y: depth * 100 }
    positions.push(point)
    const children = expanded.has(id)
      ? graph.nodes[id].branches.flatMap((branch) =>
          branch.child === null ? [] : [branch.child]
        )
      : []
    if (children.length) {
      const centers = children.map((child) => place(child, depth + 1))
      point.x = (centers[0] + centers[centers.length - 1]) / 2
    } else {
      point.x = leaf++ * 190
    }
    return point.x
  }
  place(graph.root, 0)
  return positions
}
