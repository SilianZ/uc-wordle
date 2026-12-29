import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"
import { feedbackLabel } from "@/lib/tree"

type WordleWordProps = Omit<ComponentProps<"span">, "children"> & {
  word: string
  feedback?: string
  size?: "sm" | "md" | "lg"
}

const wordSizes = {
  sm: { word: "gap-0.75 text-[0.6875rem]", tile: "size-4.5" },
  md: { word: "gap-1 text-sm", tile: "size-7" },
  lg: { word: "gap-1.25 text-xl", tile: "size-10" },
} as const

export const feedbackPalette = {
  states: ["#787c7e", "#c9b458", "#6aaa64"],
  text: "#fff",
} as const

const feedbackClasses = [
  "border-transparent bg-[#787c7e] text-[#fff]",
  "border-transparent bg-[#c9b458] text-[#fff]",
  "border-transparent bg-[#6aaa64] text-[#fff]",
] as const

export function WordleWord({
  word,
  feedback,
  size = "md",
  className,
  ...props
}: WordleWordProps) {
  const letters = [...word.toUpperCase()]
  const { word: wordClass, tile: tileClass } = wordSizes[size]
  return (
    <span
      {...props}
      role="img"
      aria-label={
        feedback
          ? word.toUpperCase() + "：" + feedbackLabel(feedback)
          : word.toUpperCase()
      }
      className={cn("inline-flex shrink-0", wordClass, className)}
    >
      {letters.map((letter, i) => (
        <span
          key={i}
          aria-hidden
          className={cn(
            "inline-flex items-center justify-center rounded-sm border leading-none font-bold",
            tileClass,
            feedback
              ? feedbackClasses[Number(feedback[i])]
              : "border-border text-foreground"
          )}
        >
          {letter}
        </span>
      ))}
    </span>
  )
}

export function drawWordleWord(
  context: CanvasRenderingContext2D,
  word: string,
  feedback: string | undefined,
  x: number,
  y: number,
  tile: number,
  gap: number,
  palette: {
    border: string
    foreground: string
    tileText: string
    states: string[]
  }
) {
  context.textAlign = "center"
  context.textBaseline = "middle"
  context.font = "700 " + tile * 0.6 + "px sans-serif"
  ;[...word.toUpperCase()].forEach((letter, i) => {
    const left = x + i * (tile + gap)
    context.beginPath()
    context.roundRect(left, y, tile, tile, tile / 5)
    if (feedback) {
      context.fillStyle = palette.states[Number(feedback[i])]
      context.fill()
    } else {
      context.strokeStyle = palette.border
      context.lineWidth = 1
      context.stroke()
    }
    context.fillStyle = feedback ? palette.tileText : palette.foreground
    context.fillText(letter, left + tile / 2, y + tile / 2)
  })
  context.textBaseline = "alphabetic"
}
