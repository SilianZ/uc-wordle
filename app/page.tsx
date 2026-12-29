import { WordleExplorer } from "@/components/wordle-explorer"
import snapshot from "@/lib/wordle-data.json"
import type { TreeData } from "@/lib/tree"

export const metadata = { title: "Wordle" }

export default function Page() {
  return <WordleExplorer data={snapshot as TreeData} />
}
