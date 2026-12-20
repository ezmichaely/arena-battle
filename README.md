<p align="center">
  <img src="public/logo.svg" alt="Arena Battle logo" width="120" />
</p>

# Arena Battle

A text-based arena game I wrote in my first year of college while learning C++ (2018), now rebuilt for the web.

**Play it:** https://arena-battle-mu.vercel.app

Two ways to play, same game engine:

- **Retro** (`/retro`): CRT terminal skin, faithful to the original console game.
- **Modern** (`/modern`): clean card-based arena UI.

Both work on phones.

## Run locally

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # production build
```

Built with Next.js (App Router), React and TypeScript. The game engine lives in `lib/` and is shared by both skins. Pushes to `main` deploy to Vercel automatically.

## Original C++ version

`ARENA BATTLE (YUCOR).cpp` is the untouched original source. Game flow:

![flowchart](ARENA%20BATTLE%20(sequence).png)
