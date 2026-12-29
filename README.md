# uc-wordle

A Wordle solver that recommends the next guess based on the green, yellow, and gray feedback you enter from your game.

[Website](https://brand-new-wordle.silia.dev) · [GitHub repository](https://github.com/SilianZ/uc-wordle) · [Brand New Series index](https://github.com/SilianZ/uc-index)

## Run locally

With Node.js 20.9+ and pnpm, run these commands from this project's root:

```bash
pnpm install
pnpm dev
```

Open <http://localhost:3000>. Run `pnpm build` for a production build.

# Next.js template

This project was created with Next.js and shadcn/ui.

## Adding components

To add a component to your app, run the following command (using Button as an example):

```bash
pnpm dlx shadcn@latest add button
```

This places UI components in `components/ui`.

## Using components

Import installed components as follows:

```tsx
import { Button } from "@/components/ui/button";
```
