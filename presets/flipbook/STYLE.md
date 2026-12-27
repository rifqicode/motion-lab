# STYLE

## Mood and feel

Explanatory notes on cream paper that come alive like a flipbook: tidy like a book, but objects have weight and react to each other. Suits breaking down system flows and backend problems.

## Colors

| Role | Hex | Usage |
| --- | --- | --- |
| paper | `#FBF8F1` | Background |
| surface | `#FFFFFF` | Card and neutral note fill |
| ink | `#24211F` | Text and outlines |
| muted | `#8A8580` | Underlines, connector lines, and dashed outlines |
| highlight | `#FFD95A` | Requests, highlighted items, and the highlighter |
| good | `#86D4A4` | Success (fills and lines, never text) |
| bad | `#EA7B6E` | Failure (fills and lines, never text) |
| warn | `#FFD95A` | Warning (fills only, never text) |
| info | `#8DB5EA` | Healthy components (fills and lines, never text) |

Component face colors (export `faces`): `blue` normal, `green` holds data or succeeded, `red` overloaded or failed, `grey` empty or expired. Use `blend` to transition between faces.

Fill color per component kind (export `tints`): client `#FFD95A`, service `#CFE3FB`, cache `#CDF1D9`, database `#CFE3FB`, lock `#FFD0C8`, queue `#ECE9E2`.

## Font

Tinos (`fonts/Tinos-Regular.ttf`, OFL license), used for all text.

## Background

Plain cream `#FBF8F1`, no texture.

## Shapes and lines

Thick lines (`strokeWidth` 6) and rounded ends. Components are drawn in 2.5D isometric with three faces (top, left, right) and an elliptical shadow underneath: DB and Cache are boxes, and a Cache that holds data has a yellow lightning bolt; App is three stacked slabs (exports `Server`, `Database`, `Cache`; `IsoBox` for any other component). Notes have rounded corners and a slight tilt (export `Note`). A packet is a small note containing one word, such as `GET` or `query` (export `Packet`).

## Illustration style

Simple architecture diagrams: requests enter from the side, App at the top center, Cache bottom left, DB bottom right, connected by dashed `muted` lines.

## Motion style

- Every object has an origin: it grows from a dot, a line, or a previous object (export `Unfold`).
- An object's place appears first as a dashed outline (export `Slot`), then the object drops into it (exports `drop`, `Body`).
- Main movements take 0.2-0.5 seconds with anticipation and a small bounce (exports `snap`, `bump`), then hold still so the screen can be read.
- An effect appears after its cause.
- The camera follows the packet, and inactive objects are dimmed (export `Dim`).
- Components at rest still breathe gently.
- A final status is stamped on top of the object (export `Stamp`).
- Scenes change with a paper sweep (export `Sheet`).
- The tear effect is used at most once per video (export `Torn`).

## On-screen text

A short title at the top (export `Title`, about 26 characters). Captions of 2-5 words at a time, with a yellow highlighter on the keyword as it is spoken (export `Caption`). Important numbers roll to their final value (export `Roll`). When a caption is shown, keep the diagram between y 380 and y 1330.

## Things to avoid

Glow, gradients, dark backgrounds, neon colors, realistic 3D with perspective or lighting, every element appearing with the same `pop`, and many things moving at once.
