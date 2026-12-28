# STYLE

## Mood and feel

Relaxed and friendly, like handwritten notes on cream paper. Suits explaining concepts without feeling stiff.

## Colors

| Role | Hex | Usage |
| --- | --- | --- |
| paper | `#FAF8F2` | Background |
| surface | `#FFFFFF` | Card fill |
| ink | `#17181C` | Text and lines |
| muted | `#8D9097` | Secondary text, waiting packets |
| highlight | `#BDF3CC` | Mint fill behind highlighted items, background blobs |
| good | `#1E9E63` | Success |
| bad | `#E2493B` | Failure |
| warn | `#D07A0C` | Warning |
| info | `#3B7DDD` | Sent requests |

Fill color per component kind (export `tints`): client `#CFE2FC`, service `#DDD8FA`, cache `#FFE9A8`, database `#C9F0D6`, lock `#FFDDBB`, queue `#FAD3E2`.

## Font

Patrick Hand (`fonts/PatrickHand-Regular.ttf`, OFL license), used for all text.

## Background

Cream paper `#FAF8F2` with two translucent mint blobs: one in the top-left corner, one in the bottom-right corner.

## Shapes and lines

Thick lines (`strokeWidth` 6), rounded ends and corners, white cards with rounded corners. This style's packet is an envelope (export `Packet`).

## Illustration style

Simple line icons on soft-colored circles, like doodles in a notebook. No shadows and no 3D effects.

## Motion style

Fluid with a slight bounce: elements appear with `pop`, lines are drawn progressively, movement uses smooth easing.

## On-screen text

Short keywords or labels. A mint highlight marks the part being discussed.

## Things to avoid

Glossy gradients, glow, neon colors, dark backgrounds, and screens full of text.
