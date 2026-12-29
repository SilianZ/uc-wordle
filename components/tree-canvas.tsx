"use client"

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import { useTheme } from "next-themes"
import { Download, Focus, Minus, Plus } from "lucide-react"
import { cn } from "@/lib/utils"
import { drawWordleWord } from "@/components/wordle-word"
import feedbackStyles from "./feedback.module.css"
import { CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip"
import type { Graph, Position } from "@/lib/tree"
import { branchLayout, radialLayout } from "@/lib/tree"

export type Scope = "full" | "branch" | "path"
type Camera = { x: number; y: number; scale: number }
type Props = {
  graph: Graph
  selected: number
  expanded: Set<number>
  path: number[]
  scope: Scope
  terminalFeedback?: string
  onSelect: (id: number) => void
  onToggle: (id: number) => void
}

export function TreeCanvas({
  graph,
  selected,
  expanded,
  path,
  scope,
  terminalFeedback,
  onSelect,
  onToggle,
}: Props) {
  const wrapper = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const drag = useRef<{
    x: number
    y: number
    camera: Camera
    moved: boolean
  } | null>(null)
  const cameraRef = useRef<Camera>({ x: 0, y: 0, scale: 1 })
  const [manualView, setManualView] = useState<{
    camera: Camera
    positions: Position[]
    size: { width: number; height: number }
  } | null>(null)
  const [size, setSize] = useState({ width: 900, height: 580 })
  const [hover, setHover] = useState<number | null>(null)
  const { resolvedTheme } = useTheme()
  const layoutRoot = scope === "branch" ? selected : graph.root
  const positions = useMemo(() => {
    if (scope === "path" && path.length)
      return path.map((id, i) => ({
        id,
        x: size.width >= 640 ? i * 190 : 0,
        y: size.width >= 640 ? 0 : i * 90,
      }))
    const branch = { ...graph, root: layoutRoot }
    const radial = radialLayout(branch, expanded)
    return scope === "branch" && radial.length <= 80
      ? branchLayout(branch, expanded)
      : radial
  }, [graph, layoutRoot, expanded, path, scope, size.width])
  const index = useMemo(
    () => new Map(positions.map((point) => [point.id, point])),
    [positions]
  )
  const highlighted = useMemo(() => new Set(path), [path])

  const fittedCamera = useMemo(() => {
    const xs = positions.map((point) => point.x),
      ys = positions.map((point) => point.y)
    const minX = Math.min(...xs) - 105,
      maxX = Math.max(...xs) + 105
    const minY = Math.min(...ys) - 75,
      maxY = Math.max(...ys) + 75
    const scale = Math.min(
      1.25,
      (size.width - 64) / (maxX - minX),
      (size.height - 96) / (maxY - minY)
    )
    return {
      scale,
      x: size.width / 2 - ((minX + maxX) / 2) * scale,
      y: size.height / 2 - ((minY + maxY) / 2) * scale,
    }
  }, [positions, size])

  const camera =
    manualView?.positions === positions && manualView.size === size
      ? manualView.camera
      : fittedCamera
  const setCamera = useCallback(
    (next: Camera | ((previous: Camera) => Camera)) => {
      setManualView((previous) => {
        const current =
          previous?.positions === positions && previous.size === size
            ? previous.camera
            : fittedCamera
        return {
          positions,
          size,
          camera: typeof next === "function" ? next(current) : next,
        }
      })
    },
    [positions, size, fittedCamera]
  )
  const fit = useCallback(
    () => setCamera(fittedCamera),
    [setCamera, fittedCamera]
  )
  useLayoutEffect(() => {
    cameraRef.current = camera
  }, [camera])
  useEffect(() => {
    const element = wrapper.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) =>
      setSize({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      })
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const zoom = useCallback(
    (factor: number, x = size.width / 2, y = size.height / 2) => {
      setCamera((previous) => {
        const scale = Math.max(0.04, Math.min(5, previous.scale * factor))
        const ratio = scale / previous.scale
        return {
          scale,
          x: x - (x - previous.x) * ratio,
          y: y - (y - previous.y) * ratio,
        }
      })
    },
    [size, setCamera]
  )
  useEffect(() => {
    const element = canvas.current
    if (!element) return
    const wheel = (event: WheelEvent) => {
      event.preventDefault()
      const rect = element.getBoundingClientRect()
      zoom(
        Math.exp(-event.deltaY * 0.0015),
        event.clientX - rect.left,
        event.clientY - rect.top
      )
    }
    element.addEventListener("wheel", wheel, { passive: false })
    return () => element.removeEventListener("wheel", wheel)
  }, [zoom])

  useLayoutEffect(() => {
    const element = canvas.current
    if (!element || !wrapper.current) return
    const context = element.getContext("2d")
    if (!context) return
    const pixelRatio = window.devicePixelRatio || 1
    const width = Math.round(size.width * pixelRatio)
    const height = Math.round(size.height * pixelRatio)
    if (element.width !== width) element.width = width
    if (element.height !== height) element.height = height
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
    const style = getComputedStyle(wrapper.current)
    const token = (name: string) => style.getPropertyValue(name).trim()
    const colors = {
      background: token("--background"),
      foreground: token("--foreground"),
      border: token("--border"),
      muted: token("--muted-foreground"),
      primary: token("--primary"),
      card: token("--card"),
      charts: [1, 2, 3, 4, 5].map((n) => token("--chart-" + n)),
    }
    context.fillStyle = colors.background
    context.fillRect(0, 0, size.width, size.height)
    context.fillStyle = colors.border
    for (let x = 16; x < size.width; x += 24) {
      for (let y = 16; y < size.height; y += 24) {
        context.beginPath()
        context.arc(x, y, 0.6, 0, Math.PI * 2)
        context.fill()
      }
    }
    const screen = (point: Position) => ({
      x: point.x * camera.scale + camera.x,
      y: point.y * camera.scale + camera.y,
    })
    for (const point of positions) {
      const parentId = graph.nodes[point.id].parent
      const parent = parentId === null ? undefined : index.get(parentId)
      if (!parent) continue
      const a = screen(parent),
        b = screen(point)
      context.strokeStyle =
        highlighted.has(parent.id) && highlighted.has(point.id)
          ? colors.primary
          : colors.border
      context.lineWidth =
        highlighted.has(parent.id) && highlighted.has(point.id) ? 2 : 0.7
      context.beginPath()
      context.moveTo(a.x, a.y)
      context.lineTo(b.x, b.y)
      context.stroke()
    }
    const cards =
      scope === "path" || (scope === "branch" && positions.length <= 80)
    const labels: { text: string; x: number; y: number }[] = []
    for (const point of positions) {
      const node = graph.nodes[point.id],
        p = screen(point)
      if (
        p.x < -180 ||
        p.y < -90 ||
        p.x > size.width + 180 ||
        p.y > size.height + 90
      )
        continue
      const active = point.id === selected,
        hovered = point.id === hover
      const color = colors.charts[Math.min(4, 6 - node.remaining)]
      if (cards && camera.scale > 0.3) {
        const width = 166 * camera.scale,
          height = 66 * camera.scale
        context.fillStyle = colors.card
        context.strokeStyle = active || hovered ? colors.primary : colors.border
        context.lineWidth = active || hovered ? 2 : 1
        context.beginPath()
        context.roundRect(
          p.x - width / 2,
          p.y - height / 2,
          width,
          height,
          8 * camera.scale
        )
        context.fill()
        context.stroke()
        context.textAlign = "center"
        context.fillStyle = colors.foreground
        context.font = "600 " + 17 * camera.scale + "px sans-serif"
        const pathIndex = path.indexOf(point.id)
        const feedback =
          scope === "path" && pathIndex >= 0
            ? pathIndex === path.length - 1
              ? terminalFeedback
              : graph.nodes[path[pathIndex + 1]].incoming
            : undefined
        drawWordleWord(
          context,
          node.guess,
          feedback,
          p.x - 68 * camera.scale,
          p.y - 23 * camera.scale,
          24 * camera.scale,
          4 * camera.scale,
          {
            border: colors.border,
            foreground: colors.foreground,
            tileText: token("--feedback-text"),
            states: ["absent", "present", "correct"].map((state) =>
              token("--feedback-" + state)
            ),
          }
        )
        context.fillStyle = colors.muted
        context.font = 10 * camera.scale + "px sans-serif"
        context.fillText(
          node.answers.length + " 个候选，第 " + (7 - node.remaining) + " 次",
          p.x,
          p.y + 17 * camera.scale
        )
      } else {
        const radius = Math.max(
          1.4,
          Math.min(11, (3 + Math.log2(node.answers.length + 1)) * camera.scale)
        )
        context.fillStyle =
          active || hovered || highlighted.has(point.id)
            ? colors.primary
            : color
        context.beginPath()
        context.arc(p.x, p.y, radius, 0, Math.PI * 2)
        context.fill()
        if (active || hovered || point.id === graph.root) {
          context.strokeStyle = colors.primary
          context.lineWidth = 1
          context.beginPath()
          context.arc(p.x, p.y, radius + 4, 0, Math.PI * 2)
          context.stroke()
          labels.push({
            text: node.guess.toUpperCase(),
            x: p.x,
            y: p.y - radius - 12,
          })
        }
      }
    }
    context.font = "600 12px sans-serif"
    context.textAlign = "center"
    context.lineJoin = "round"
    context.lineWidth = 4
    context.strokeStyle = colors.background
    context.fillStyle = colors.foreground
    for (const label of labels) {
      context.strokeText(label.text, label.x, label.y)
      context.fillText(label.text, label.x, label.y)
    }
  }, [
    positions,
    index,
    graph,
    camera,
    size,
    hover,
    selected,
    highlighted,
    path,
    scope,
    terminalFeedback,
    resolvedTheme,
  ])

  function hit(x: number, y: number) {
    let closest: number | null = null,
      distance = Infinity
    const cards =
      scope === "path" || (scope === "branch" && positions.length <= 80)
    for (const point of positions) {
      const dx = point.x * camera.scale + camera.x - x,
        dy = point.y * camera.scale + camera.y - y
      const current = Math.hypot(dx, dy)
      if (
        cards &&
        Math.abs(dx) <= 83 * camera.scale &&
        Math.abs(dy) <= 33 * camera.scale
      )
        return point.id
      if (current < Math.max(7, 12 * camera.scale) && current < distance) {
        closest = point.id
        distance = current
      }
    }
    return closest
  }

  function download() {
    canvas.current?.toBlob((blob) => {
      if (!blob) return
      const url = URL.createObjectURL(blob),
        link = document.createElement("a")
      link.href = url
      link.download = "wordle-decision-tree.png"
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    })
  }

  return (
    <div className="flex flex-col gap-(--card-spacing)">
      <div
        className={cn(
          "relative h-112 shrink-0 overflow-hidden bg-background sm:h-128",
          feedbackStyles.palette
        )}
        ref={wrapper}
      >
        <canvas
          ref={canvas}
          className="size-full touch-none outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="决策树画布。拖动平移，滚轮缩放，点击选择节点，双击展开或收起。加减键缩放，Home 键适应画布。"
          role="img"
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === "+" || event.key === "=") zoom(1.25)
            if (event.key === "-") zoom(0.8)
            if (event.key === "Home") {
              event.preventDefault()
              fit()
            }
          }}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId)
            drag.current = {
              x: event.clientX,
              y: event.clientY,
              camera: cameraRef.current,
              moved: false,
            }
          }}
          onPointerMove={(event) => {
            const rect = event.currentTarget.getBoundingClientRect()
            if (drag.current) {
              const dx = event.clientX - drag.current.x,
                dy = event.clientY - drag.current.y
              if (Math.hypot(dx, dy) > 4) drag.current.moved = true
              setCamera({
                ...drag.current.camera,
                x: drag.current.camera.x + dx,
                y: drag.current.camera.y + dy,
              })
            } else
              setHover(hit(event.clientX - rect.left, event.clientY - rect.top))
          }}
          onPointerUp={(event) => {
            if (drag.current && !drag.current.moved) {
              const rect = event.currentTarget.getBoundingClientRect(),
                id = hit(event.clientX - rect.left, event.clientY - rect.top)
              if (id !== null) onSelect(id)
            }
            drag.current = null
            if (event.currentTarget.hasPointerCapture(event.pointerId))
              event.currentTarget.releasePointerCapture(event.pointerId)
          }}
          onPointerCancel={() => {
            drag.current = null
          }}
          onPointerLeave={() => setHover(null)}
          onDoubleClick={(event) => {
            const rect = event.currentTarget.getBoundingClientRect(),
              id = hit(event.clientX - rect.left, event.clientY - rect.top)
            if (id !== null) onToggle(id)
          }}
        />
      </div>
      <CardContent>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">
            {positions.length.toLocaleString()} /{" "}
            {graph.nodes.length.toLocaleString()} 个节点
          </span>
          <div className="flex flex-wrap items-center gap-1">
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="缩小"
                    onClick={() => zoom(0.8)}
                  />
                }
              >
                <Minus data-icon="inline-start" />
              </TooltipTrigger>
              <TooltipContent>缩小</TooltipContent>
            </Tooltip>
            <span className="w-12 text-center text-xs text-muted-foreground tabular-nums">
              {Math.round(camera.scale * 100)}%
            </span>
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="放大"
                    onClick={() => zoom(1.25)}
                  />
                }
              >
                <Plus data-icon="inline-start" />
              </TooltipTrigger>
              <TooltipContent>放大</TooltipContent>
            </Tooltip>
            <Button variant="ghost" size="sm" onClick={fit}>
              <Focus data-icon="inline-start" />
              适应画布
            </Button>
            <Button
              variant="ghost"
              size="sm"
              aria-label="导出当前视图为 PNG"
              onClick={download}
            >
              <Download data-icon="inline-start" />
              PNG
            </Button>
          </div>
        </div>
      </CardContent>
    </div>
  )
}
