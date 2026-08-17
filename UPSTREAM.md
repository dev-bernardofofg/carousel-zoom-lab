# Contributing `CarouselZoom` to shadcn/ui

Plan for proposing this upstream. Paths below were verified against the
`shadcn-ui/ui` GitHub API, not copied from the contributing guide — which is
outdated on one point that changes the scope (see "Known guide drift").

## What the change is

Two things, and only the first touches existing behaviour:

1. **`Carousel` composes embla's `watchDrag`.** The context gains
   `lockDrag(locked: boolean)`, which writes to a ref. The internal `watchDrag`
   returns `false` while locked, and otherwise defers to whatever the user
   passed in `opts` (boolean or function). Backwards compatible.
2. **New `CarouselZoom` slot.** Pinch to zoom, drag to pan, double tap to
   toggle. Locks the carousel drag while zoomed, and resets on slide change.

## Scope: the carousel is four files, not one

| Path                                           | Size    |
| ---------------------------------------------- | ------- |
| `apps/v4/registry/new-york-v4/ui/carousel.tsx` | 5,566 b |
| `apps/v4/registry/bases/radix/ui/carousel.tsx` | 6,090 b |
| `apps/v4/registry/bases/base/ui/carousel.tsx`  | 6,088 b |
| `apps/v4/registry/bases/aria/ui/carousel.tsx`  | 6,092 b |

Docs live in three variants:

- `apps/v4/content/docs/components/radix/carousel.mdx`
- `apps/v4/content/docs/components/base/carousel.mdx`
- `apps/v4/content/docs/components/aria/carousel.mdx`

Examples: `apps/v4/registry/new-york-v4/examples/` — `carousel-demo.tsx`,
`carousel-api.tsx`, `carousel-orientation.tsx`, `carousel-plugin.tsx`,
`carousel-size.tsx`, `carousel-spacing.tsx`. A new `carousel-zoom.tsx` belongs
here.

The four copies have different SHAs but near-identical sizes, so the variants
differ only slightly. Embla is agnostic to Radix / Base UI / React Aria, so the
change should apply the same way to all four — but diff each one rather than
pasting over it. This is what "make the changes for every style" in the guide
means.

### Known guide drift

`CONTRIBUTING.md` says examples live in `apps/v4/registry/new-york-v4/example/`
(singular). The actual directory is `examples/`. It also does not mention the
`bases/{radix,base,aria}` registries at all.

## Setup

```bash
gh repo fork shadcn-ui/ui --clone
cd ui
pnpm install
pnpm registry:build --style all   # required on a fresh clone
pnpm --filter=v4 dev
```

Commit format is `category(scope): message`, e.g.
`feat(carousel): add CarouselZoom with pinch, pan and double tap`.
Tests run with `pnpm test` (Vitest).

## Before opening the PR

- [ ] **Test on real devices.** Android and iOS. `setPointerCapture` with
      multiple pointers is precisely where these implementations diverge between
      browsers, and none of it reproduces on desktop.
- [x] **Translate the code comments to English.** Done — `carousel.tsx` here is
      PR-ready. It now deliberately diverges from the copy in the app it came
      from, where Portuguese comments are the right call.
- [ ] **Apply to all four registries** and diff each one.
- [ ] **Add `carousel-zoom.tsx`** to the examples directory.
- [ ] **Update the three `carousel.mdx` files** documenting the new slot and its
      props (`minZoom`, `maxZoom`, `doubleTapZoom`).
- [ ] **Record a screen capture of the gesture.** A GIF carries this proposal
      far better than a description does.
- [ ] **Search existing issues and PRs** for pinch/zoom carousel requests. An
      open issue asking for this is the strongest possible opening.

## Strategy

Open an issue or discussion before the PR. The change is not purely additive: it
alters `CarouselContextProps` and changes how `Carousel` builds embla's options,
multiplied across four registries. A large PR with no prior context tends to
stall; "I think this is missing, I have a working implementation, do you want
it?" — with a link to this lab and a GIF — gets answered.

## Two questions reviewers will ask

**Why not `stopPropagation` instead of `lockDrag`?**
Embla listens for `touchstart` / `mousedown` on the root node without capture
(`DragHandler` in `embla-carousel.esm.js`). The zoom handlers are pointer
events. They are separate event flows, so stopping propagation on one does
nothing to the other.

**Why not `reInit({ watchDrag })`?**
That reinitialises the carousel mid-gesture. `watchDrag` accepts
`(emblaApi, evt) => boolean` and is consulted on every gesture, so a function
reading a ref keeps the decision current with no reinitialisation at all.
