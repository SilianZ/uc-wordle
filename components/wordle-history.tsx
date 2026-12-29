"use client"

import { useMemo } from "react"
import {
  columnVisibilityFeature,
  createColumnHelper,
  tableFeatures,
  useTable,
} from "@tanstack/react-table"
import { Pencil } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { WordleWord } from "@/components/wordle-word"

export type HistoryRow = {
  id: number
  round: number
  word: string
  feedback?: string
}

const features = tableFeatures({ columnVisibilityFeature })
const columnHelper = createColumnHelper<typeof features, HistoryRow>()

export function WordleHistory({
  data,
  selected,
  onEdit,
}: {
  data: HistoryRow[]
  selected: number
  onEdit: (row: HistoryRow) => void
}) {
  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor("round", { header: "轮次" }),
        columnHelper.accessor("word", {
          header: "猜词",
          cell: ({ row }) => (
            <WordleWord
              word={row.original.word}
              feedback={row.original.feedback}
              size="sm"
            />
          ),
        }),
        columnHelper.display({
          id: "actions",
          header: () => <div className="flex justify-end">操作</div>,
          cell: ({ row }) => (
            <div className="flex justify-end">
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-sm"
                      aria-label={"修改第 " + row.original.round + " 轮反馈"}
                      onClick={() => onEdit(row.original)}
                    />
                  }
                >
                  <Pencil data-icon="inline-start" />
                </TooltipTrigger>
                <TooltipContent>修改反馈</TooltipContent>
              </Tooltip>
            </div>
          ),
        }),
      ]),
    [onEdit]
  )
  const table = useTable({
    features,
    data,
    columns,
    getRowId: (row) => String(row.id),
  })

  return (
    <Table aria-label="猜词记录">
      <TableHeader>
        {table.getHeaderGroups().map((group) => (
          <TableRow key={group.id}>
            {group.headers.map((header) => (
              <TableHead key={header.id} scope="col">
                {header.isPlaceholder ? null : (
                  <table.FlexRender header={header} />
                )}
              </TableHead>
            ))}
          </TableRow>
        ))}
      </TableHeader>
      <TableBody>
        {table.getRowModel().rows.map((row) => (
          <TableRow
            key={row.id}
            data-state={row.original.id === selected ? "selected" : undefined}
          >
            {row.getVisibleCells().map((cell) => (
              <TableCell key={cell.id}>
                <table.FlexRender cell={cell} />
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
