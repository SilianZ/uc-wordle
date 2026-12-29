"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldSet,
} from "@/components/ui/field"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { WordleWord } from "@/components/wordle-word"
import { feedbackNames } from "@/lib/tree"

type WordleFeedbackProps = {
  word: string
  value: string
  onChange: (value: string) => void
}

export function WordleFeedback({ word, value, onChange }: WordleFeedbackProps) {
  const [activeLetter, setActiveLetter] = useState<number | null>(null)

  return (
    <FieldSet aria-label="游戏给出的颜色" aria-describedby="feedback-hint">
      <FieldGroup>
        <div className="grid w-fit grid-cols-5 gap-2">
          {[...word.toUpperCase()].map((letter, i) => (
            <Field key={i}>
              <Popover
                open={activeLetter === i}
                onOpenChange={(open) => setActiveLetter(open ? i : null)}
              >
                <PopoverTrigger
                  render={
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-lg"
                      className="size-10"
                    />
                  }
                  aria-label={
                    "第 " +
                    (i + 1) +
                    " 个字母 " +
                    letter +
                    "：" +
                    feedbackNames[Number(value[i])] +
                    "，选择颜色"
                  }
                >
                  <WordleWord
                    word={letter}
                    feedback={value[i]}
                    size="lg"
                    aria-hidden
                  />
                </PopoverTrigger>
                <PopoverContent
                  className="w-fit"
                  aria-label={letter + " 的颜色"}
                >
                  <ToggleGroup
                    variant="outline"
                    size="lg"
                    spacing={1}
                    value={[value[i]]}
                    aria-label={letter + " 的颜色"}
                    onValueChange={(colors) => {
                      if (colors.length)
                        onChange(
                          value.slice(0, i) + colors[0] + value.slice(i + 1)
                        )
                    }}
                  >
                    {feedbackNames.map((name, color) => (
                      <ToggleGroupItem
                        key={color}
                        value={String(color)}
                        aria-label={name}
                        onClick={() => setActiveLetter(null)}
                      >
                        <WordleWord
                          word={letter}
                          feedback={String(color)}
                          aria-hidden
                        />
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                </PopoverContent>
              </Popover>
            </Field>
          ))}
        </div>
      </FieldGroup>
      <FieldDescription id="feedback-hint">
        在游戏中猜这个词，再点击字母选择游戏给出的颜色。
      </FieldDescription>
    </FieldSet>
  )
}
