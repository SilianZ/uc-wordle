"use client"

import { useMemo, useState } from "react"
import { useTheme } from "next-themes"
import { ArrowRight, Moon, RotateCcw, Search, Sun, Undo2 } from "lucide-react"
import { WordleHistory, type HistoryRow } from "@/components/wordle-history"
import { WordleFeedback } from "@/components/wordle-feedback"
import { WordleWord } from "@/components/wordle-word"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Field, FieldError, FieldGroup } from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/accordion"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from "@/components/ui/tooltip"
import { TreeCanvas, type Scope } from "@/components/tree-canvas"
import { type TreeData } from "@/lib/tree"

export function WordleExplorer({ data }: { data: TreeData }) {
  const [feedback, setFeedback] = useState("00000")
  const [feedbackError, setFeedbackError] = useState("")
  const [finished, setFinished] = useState(false)
  const model = data.models.find((item) => item.mode === "standard")!
  const graph = data.graphs[model.graph]
  const [selected, setSelected] = useState(graph.root)
  const [expanded, setExpanded] = useState(
    () => new Set(graph.nodes.map((_, i) => i))
  )
  const [scope, setScope] = useState<Scope>("path")
  const [answer, setAnswer] = useState("")
  const [pathAnswer, setPathAnswer] = useState<string | null>(null)
  const [error, setError] = useState("")
  const [candidatePage, setCandidatePage] = useState(0)
  const { resolvedTheme, setTheme } = useTheme()
  const node = graph.nodes[selected]
  const path = useMemo(() => {
    if (pathAnswer) return graph.paths[pathAnswer] ?? []
    const route: number[] = []
    let current: number | null = selected
    while (current !== null) {
      route.unshift(current)
      current = graph.nodes[current].parent
    }
    return route
  }, [graph, pathAnswer, selected])
  const history = useMemo<HistoryRow[]>(
    () =>
      path.map((id, i) => ({
        id,
        round: i + 1,
        word: graph.nodes[id].guess,
        feedback:
          i === path.length - 1
            ? pathAnswer || finished
              ? "22222"
              : undefined
            : graph.nodes[path[i + 1]].incoming,
      })),
    [graph, path, pathAnswer, finished]
  )
  const selectedPathIndex = path.indexOf(selected)
  const selectedFeedback = !pathAnswer
    ? finished
      ? "22222"
      : undefined
    : selectedPathIndex < 0
      ? undefined
      : selectedPathIndex === path.length - 1
        ? "22222"
        : graph.nodes[path[selectedPathIndex + 1]].incoming
  const branches = node.branches
    .filter((branch) => branch.child !== null)
    .sort(
      (a, b) =>
        graph.nodes[b.child!].answers.length -
        graph.nodes[a.child!].answers.length
    )
  const maximumDistribution = Math.max(...Object.values(model.distribution))
  const candidateWords = node.answers.slice(
    candidatePage * 30,
    (candidatePage + 1) * 30
  )

  function choose(id: number) {
    setSelected(id)
    setCandidatePage(0)
    setFeedback("00000")
    setFeedbackError("")
    setFinished(false)
  }
  function findAnswer(word: string) {
    const normalized = word.trim().toLowerCase()
    const route = graph.paths[normalized]
    if (!route) {
      setError("请输入词库中的五字母答案，例如 trial、foyer 或 cigar。")
      return
    }
    setError("")
    setAnswer(normalized)
    setPathAnswer(normalized)
    choose(route[route.length - 1])
    setExpanded(new Set(route))
    setScope("path")
  }
  function submitFeedback(pattern = feedback) {
    const branch = node.branches.find((item) => item.pattern === pattern)
    if (!branch) {
      setFeedbackError("没有匹配的答案，请检查颜色。")
      return
    }
    setPathAnswer(null)
    setAnswer("")
    setFeedbackError("")
    setScope("path")
    if (branch.child === null) {
      setFinished(true)
    } else {
      choose(branch.child)
      setExpanded(new Set(graph.nodes.map((_, i) => i)))
    }
  }
  function undo() {
    if (finished) {
      setFinished(false)
      return
    }
    if (node.parent === null) return
    const previousFeedback = node.incoming
    choose(node.parent)
    setPathAnswer(null)
    setFeedback(previousFeedback)
    setScope("path")
  }
  function toggle(id: number) {
    setExpanded((previous) => {
      const next = new Set(previous)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }
  function reset() {
    choose(graph.root)
    setExpanded(new Set(graph.nodes.map((_, i) => i)))
    setPathAnswer(null)
    setAnswer("")
    setError("")
    setScope("path")
  }

  return (
    <TooltipProvider>
      <main className="mx-auto flex min-h-svh max-w-7xl flex-col gap-4 bg-background p-4 text-foreground lg:p-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-base font-medium">Wordle</h1>
          <div className="flex items-center gap-2">
            <a
              href="https://github.com/SilianZ/uc-wordle"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              GitHub
            </a>
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="切换明暗主题"
                    onClick={() =>
                      setTheme(resolvedTheme === "dark" ? "light" : "dark")
                    }
                  />
                }
              >
                <Sun className="hidden dark:block" data-icon="inline-start" />
                <Moon className="dark:hidden" data-icon="inline-start" />
              </TooltipTrigger>
              <TooltipContent>切换明暗主题</TooltipContent>
            </Tooltip>
          </div>
        </header>
        <div className="flex flex-col items-start gap-4 sm:flex-row">
          <aside className="flex w-full min-w-0 flex-col gap-4 sm:w-80 sm:shrink-0">
            <Card>
              <CardHeader>
                <CardTitle role="heading" aria-level={2} aria-live="polite">
                  {finished ? "已猜中" : pathAnswer ? "路径预览" : "推荐猜词"}
                </CardTitle>
                <CardDescription>
                  第 {7 - node.remaining} / 6 轮
                </CardDescription>
                <CardAction>
                  <Badge variant="outline">{node.answers.length} 个候选</Badge>
                </CardAction>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col gap-4">
                  <span
                    className="sr-only"
                    aria-live="polite"
                    aria-atomic="true"
                  >
                    {node.guess.toUpperCase()}
                  </span>
                  {(pathAnswer || finished) && (
                    <WordleWord
                      word={node.guess}
                      feedback={selectedFeedback}
                      size="lg"
                    />
                  )}
                  {!pathAnswer && !finished && (
                    <form
                      onSubmit={(event) => {
                        event.preventDefault()
                        submitFeedback()
                      }}
                    >
                      <FieldGroup>
                        <Field data-invalid={Boolean(feedbackError)}>
                          <WordleFeedback
                            key={selected}
                            word={node.guess}
                            value={feedback}
                            onChange={(value) => {
                              setFeedback(value)
                              setFeedbackError("")
                            }}
                          />
                          {feedbackError && (
                            <FieldError role="alert">
                              {feedbackError}
                            </FieldError>
                          )}
                        </Field>
                        <Field>
                          <div className="flex">
                            <Button type="submit">
                              {feedback === "22222" ? "确认猜中" : "推荐下一词"}
                              <ArrowRight data-icon="inline-end" />
                            </Button>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              aria-label="撤回一轮"
                              disabled={node.parent === null}
                              onClick={undo}
                            >
                              <Undo2 data-icon="inline-start" />
                              撤回一轮
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              aria-label="重新开始"
                              onClick={reset}
                            >
                              <RotateCcw data-icon="inline-start" />
                              重新开始
                            </Button>
                          </div>
                        </Field>
                      </FieldGroup>
                    </form>
                  )}
                  {(pathAnswer || finished) && (
                    <div className="flex">
                      <Button variant="secondary" size="sm" onClick={reset}>
                        <RotateCcw data-icon="inline-start" />
                        重新开始
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
            {path.length > 1 && (
              <Card>
                <CardHeader>
                  <CardTitle role="heading" aria-level={2}>
                    猜词记录
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <WordleHistory
                    data={history}
                    selected={selected}
                    onEdit={(row) => {
                      choose(row.id)
                      setPathAnswer(null)
                      setFeedback(row.feedback ?? "00000")
                      setScope("path")
                    }}
                  />
                </CardContent>
              </Card>
            )}
            <Card>
              <Accordion>
                <AccordionItem value="candidates">
                  <CardHeader>
                    <AccordionTrigger>
                      候选答案（{node.answers.length}）
                    </AccordionTrigger>
                  </CardHeader>
                  <AccordionContent>
                    <CardContent>
                      <div className="flex flex-col gap-3">
                        <ScrollArea className="h-48">
                          <div className="flex min-h-20 flex-wrap content-start gap-2">
                            {candidateWords.map((word) => (
                              <Button
                                key={word}
                                aria-label={
                                  "查看 " + word.toUpperCase() + " 的答案路径"
                                }
                                variant="outline"
                                size="xs"
                                onClick={() => findAnswer(word)}
                              >
                                <WordleWord word={word} size="sm" />
                              </Button>
                            ))}
                          </div>
                        </ScrollArea>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs text-muted-foreground">
                            {candidatePage * 30 + 1}–
                            {Math.min(
                              (candidatePage + 1) * 30,
                              node.answers.length
                            )}{" "}
                            / {node.answers.length}
                          </span>
                          <div className="flex gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={candidatePage === 0}
                              onClick={() =>
                                setCandidatePage(candidatePage - 1)
                              }
                            >
                              上一页
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={
                                (candidatePage + 1) * 30 >= node.answers.length
                              }
                              onClick={() =>
                                setCandidatePage(candidatePage + 1)
                              }
                            >
                              下一页
                            </Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="statistics">
                  <CardHeader>
                    <AccordionTrigger>词库统计</AccordionTrigger>
                  </CardHeader>
                  <AccordionContent>
                    <CardContent>
                      <div className="flex flex-col gap-6">
                        <section
                          className="grid grid-cols-2 gap-4"
                          aria-label="统计"
                        >
                          {[
                            ["答案", model.answers.toLocaleString()],
                            ["平均猜测", model.mean.toFixed(3)],
                            ["成功率", "100%"],
                            ["最多猜测", model.maximum + " 次"],
                          ].map(([label, value]) => (
                            <div
                              key={label}
                              className="flex items-baseline gap-2 text-sm"
                            >
                              <span className="text-muted-foreground">
                                {label}
                              </span>
                              <span className="tabular-nums">{value}</span>
                            </div>
                          ))}
                        </section>{" "}
                        <div className="flex flex-col gap-3">
                          {Array.from({ length: 6 }, (_, i) => {
                            const count = model.distribution[String(i + 1)]
                            return (
                              <div key={i} className="flex items-center gap-3">
                                <span className="w-8 shrink-0">{i + 1} 次</span>
                                <svg
                                  className="h-4 flex-1"
                                  viewBox="0 0 300 12"
                                  preserveAspectRatio="none"
                                  role="img"
                                  aria-label={
                                    i + 1 + " 次猜中：" + count + " 个答案"
                                  }
                                >
                                  <rect
                                    width="300"
                                    height="12"
                                    rx="3"
                                    fill="var(--muted)"
                                  />
                                  <rect
                                    width={Math.max(
                                      1,
                                      (count / maximumDistribution) * 300
                                    )}
                                    height="12"
                                    rx="3"
                                    fill="var(--primary)"
                                  />
                                </svg>
                                <span className="w-10 text-right tabular-nums">
                                  {count}
                                </span>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    </CardContent>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </Card>
          </aside>
          <Card className="w-full min-w-0 flex-1">
            <Tabs
              value={scope}
              onValueChange={(value) => {
                const next = value as Scope
                if (next !== "path")
                  setExpanded(new Set(graph.nodes.map((_, i) => i)))
                setScope(next)
              }}
            >
              <div className="flex flex-col gap-(--card-spacing)">
                <CardHeader>
                  <CardTitle role="heading" aria-level={2}>
                    决策树
                  </CardTitle>
                  <TabsList aria-label="决策树视图">
                    <TabsTrigger value="path">当前路径</TabsTrigger>
                    <TabsTrigger value="branch">当前分支</TabsTrigger>
                    <TabsTrigger value="full">完整树</TabsTrigger>
                  </TabsList>
                </CardHeader>
                <TabsContent value={scope}>
                  <TreeCanvas
                    graph={graph}
                    selected={selected}
                    expanded={expanded}
                    path={path}
                    scope={scope}
                    terminalFeedback={
                      pathAnswer || finished ? "22222" : undefined
                    }
                    onSelect={choose}
                    onToggle={toggle}
                  />
                </TabsContent>
              </div>
            </Tabs>
            <CardContent>
              <Accordion>
                <AccordionItem value="branches">
                  <AccordionTrigger>
                    反馈分支（{branches.length}）
                  </AccordionTrigger>
                  <AccordionContent>
                    <ScrollArea className="h-48">
                      <div className="flex flex-col gap-2 pr-3">
                        {[{ pattern: "22222", child: null }, ...branches].map(
                          (branch) => (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="w-full justify-between"
                              key={branch.pattern}
                              aria-label={
                                branch.child === null
                                  ? "确认 " + node.guess.toUpperCase() + " 猜中"
                                  : "根据反馈推荐 " +
                                    graph.nodes[
                                      branch.child
                                    ].guess.toUpperCase()
                              }
                              onClick={() => {
                                if (branch.child === null) {
                                  setFeedback("22222")
                                  submitFeedback("22222")
                                } else {
                                  choose(branch.child)
                                  setScope("branch")
                                  setExpanded(
                                    new Set(graph.nodes.map((_, i) => i))
                                  )
                                }
                              }}
                            >
                              <span className="flex shrink-0 items-center gap-1">
                                <WordleWord
                                  word={node.guess}
                                  feedback={branch.pattern}
                                  size="sm"
                                />
                                <ArrowRight data-icon="inline-end" />
                                <WordleWord
                                  word={
                                    branch.child === null
                                      ? node.guess
                                      : graph.nodes[branch.child].guess
                                  }
                                  feedback={
                                    branch.child === null ? "22222" : undefined
                                  }
                                  size="sm"
                                />
                              </span>
                              <span className="ml-auto w-8 shrink-0 text-right">
                                {branch.child === null
                                  ? "猜中"
                                  : graph.nodes[branch.child].answers.length}
                              </span>
                            </Button>
                          )
                        )}
                      </div>
                    </ScrollArea>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="lookup">
                  <AccordionTrigger>查询答案路径</AccordionTrigger>
                  <AccordionContent>
                    <div className="flex flex-wrap items-end gap-4">
                      <form
                        className="w-full max-w-sm"
                        onSubmit={(event) => {
                          event.preventDefault()
                          findAnswer(answer)
                        }}
                      >
                        <FieldGroup>
                          <Field data-invalid={Boolean(error)}>
                            <div className="flex items-center gap-2">
                              <InputGroup>
                                <InputGroupAddon>
                                  <Search />
                                </InputGroupAddon>
                                <InputGroupInput
                                  id="answer-search"
                                  aria-label="查询答案路径"
                                  placeholder="输入答案，例如 trial"
                                  value={answer}
                                  onChange={(event) => {
                                    setAnswer(event.target.value)
                                    setError("")
                                  }}
                                  aria-invalid={Boolean(error)}
                                  autoComplete="off"
                                />
                              </InputGroup>
                              <Button type="submit" variant="secondary">
                                查看路径
                                <ArrowRight data-icon="inline-end" />
                              </Button>
                            </div>
                            {error && <FieldError>{error}</FieldError>}
                          </Field>
                        </FieldGroup>
                      </form>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </CardContent>
          </Card>
        </div>
      </main>
    </TooltipProvider>
  )
}
