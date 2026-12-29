import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"
import { feedbackLabel } from "@/lib/tree"
import styles from "./feedback.module.css"

type WordleWordProps = Omit<ComponentProps<"span">, "children"> & {
  word: string
  feedback?: string
  size?: "sm" | "md" | "lg"
}

export function WordleWord({
  word,
  feedback,
  size = "md",
  className,
  ...props
}: WordleWordProps) {
  const letters = [...word.toUpperCase()]
  return (
    <span
      {...props}
      role="img"
      aria-label={
        feedback
          ? word.toUpperCase() + "：" + feedbackLabel(feedback)
          : word.toUpperCase()
      }
      className={cn(styles.word, styles[size], className)}
    >
      {letters.map((letter, i) => (
        <span
          key={i}
          aria-hidden
          className={cn(
            styles.tile,
            feedback &&
              styles[["absent", "present", "correct"][Number(feedback[i])]]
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
