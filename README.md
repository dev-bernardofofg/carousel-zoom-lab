# carousel-zoom-lab

Playground for validating `CarouselZoom` — pinch, pan and double tap inside
shadcn/ui's carousel — before proposing it upstream.

```bash
npm install
npm run dev
```

The dev server binds to all interfaces. Open the `Network` address on a phone:
pinch and double tap cannot be reproduced on desktop, and phones are exactly
where implementations like this diverge between browsers.

## What the lab isolates

The component lives in `src/components/ui/carousel.tsx`, a faithful copy of the
version under development. The playground does not instrument it: the state
panel reads `transform` and `data-zoomed` straight from the DOM
(`src/hooks/use-zoom-inspector.ts`), so it observes what the component actually
produced instead of state exposed only for the test.

The "accepted drags" counter comes from a `watchDrag` passed through `opts` by
the playground itself. It serves two purposes: showing when embla accepted a
drag, and proving that `Carousel` still honours a user-supplied `watchDrag`
after the change — the internal composition only consults it when zoom has not
vetoed the gesture.

## Checklist

The numbered list on the page covers seven cases. The three that usually break:

1. **A drag while zoomed must not change slides.** With `scale > 1` the accepted
   drags counter has to stay put — that is `lockDrag` doing its job.
2. **Changing slides while zoomed.** Zooming in and pressing Next must reset the
   zoom, otherwise dragging stays vetoed and the carousel locks up.
3. **Page scrolling.** At 100% `touch-action` is not `none`, so a vertical drag
   over the carousel should still scroll the page.

## Native browser zoom

`index.html` uses the default viewport **on purpose** — with `user-scalable`
left enabled, which is the generic scenario for anyone installing shadcn. That
is the case where the component's pinch can compete with the browser's own,
since `touch-action: none` only kicks in after zooming.

The app this component came from never hit that: it is a PWA with
`user-scalable: false`. Testing here with native zoom on is the harshest case.

## Upstream

See [UPSTREAM.md](./UPSTREAM.md) for the contribution plan: exact paths in the
shadcn-ui/ui monorepo, what still has to be done before opening the PR, and the
two design decisions reviewers are most likely to question.

## License

MIT. `src/components/ui/carousel.tsx` and `src/components/ui/button.tsx` derive
from [shadcn/ui](https://github.com/shadcn-ui/ui), also MIT. See [LICENSE](./LICENSE).
