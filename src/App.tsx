import * as React from "react";

import { Button } from "@/components/ui/button";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  CarouselZoom,
  type CarouselApi,
} from "@/components/ui/carousel";
import { ZoomInspector } from "@/components/zoom-inspector";
import { useZoomInspector } from "@/hooks/use-zoom-inspector";

// Content drawn in SVG rather than a remote image: the grid and the corner
// markers make edge clamping and zoom sharpness visible to the naked eye.
function GridBoard({ label, tone }: { label: string; tone: string }) {
  return (
    <svg
      viewBox="0 0 400 300"
      className="size-full"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={label}
    >
      <defs>
        <pattern
          id={`grid-${label}`}
          width="20"
          height="20"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M 20 0 L 0 0 0 20"
            fill="none"
            stroke={tone}
            strokeWidth="0.5"
          />
        </pattern>
      </defs>

      <rect width="400" height="300" fill="#fff" />
      <rect width="400" height="300" fill={`url(#grid-${label})`} />

      {/* Corner markers: if one disappears while panning, clamping failed. */}
      <circle cx="12" cy="12" r="7" fill={tone} />
      <circle cx="388" cy="12" r="7" fill={tone} />
      <circle cx="12" cy="288" r="7" fill={tone} />
      <circle cx="388" cy="288" r="7" fill={tone} />

      <text
        x="200"
        y="150"
        textAnchor="middle"
        fontSize="28"
        fontWeight="700"
        fill={tone}
      >
        {label}
      </text>
      <text x="200" y="180" textAnchor="middle" fontSize="9" fill="#666">
        small text to check sharpness when zoomed
      </text>
    </svg>
  );
}

function DenseText() {
  return (
    <div className="size-full overflow-hidden bg-white p-4">
      <p className="text-[7px] leading-tight text-neutral-800">
        {Array.from({ length: 40 }, (_, index) => (
          <span key={index}>
            Line {index + 1}: transform-based zoom scales already rasterised
            text, so it loses sharpness as it grows — unlike a canvas redrawn at
            the new resolution.{" "}
          </span>
        ))}
      </p>
    </div>
  );
}

const SLIDES = [
  {
    id: "grid",
    label: "Grid",
    render: () => <GridBoard label="Grid" tone="#0ea5e9" />,
  },
  { id: "text", label: "Dense text", render: () => <DenseText /> },
  {
    id: "portrait",
    label: "Portrait",
    render: () => <GridBoard label="Portrait" tone="#e11d48" />,
  },
  {
    id: "board",
    label: "Board",
    render: () => <GridBoard label="Board" tone="#16a34a" />,
  },
];

function App() {
  const [api, setApi] = React.useState<CarouselApi>();
  const [current, setCurrent] = React.useState(0);
  const [dragAttempts, setDragAttempts] = React.useState(0);
  const dragCountRef = React.useRef(0);

  // Passing `watchDrag` through the options proves the composition: Carousel
  // must keep honouring the user's callback whenever zoom has vetoed nothing.
  const opts = React.useMemo(
    () => ({
      watchDrag: () => {
        dragCountRef.current += 1;
        queueMicrotask(() => setDragAttempts(dragCountRef.current));
        return true;
      },
    }),
    [],
  );

  React.useEffect(() => {
    if (!api) return;

    const onSelect = () => setCurrent(api.selectedScrollSnap());
    onSelect();
    api.on("select", onSelect);

    return () => {
      api.off("select", onSelect);
    };
  }, [api]);

  const zoomState = useZoomInspector(`slide-${current}`);

  const resetCounter = () => {
    dragCountRef.current = 0;
    setDragAttempts(0);
  };

  return (
    <main className="mx-auto max-w-md px-4 py-8">
      <header className="mb-6">
        <h1 className="text-xl font-bold">CarouselZoom</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Pinch, pan and double tap inside an embla carousel.
        </p>
      </header>

      <div className="relative">
        <Carousel setApi={setApi} opts={opts} className="w-full">
          <CarouselContent className="ml-0">
            {SLIDES.map((slide, index) => (
              <CarouselItem key={slide.id} className="pl-0">
                <CarouselZoom
                  data-lab={`slide-${index}`}
                  maxZoom={4}
                  doubleTapZoom={2}
                  className="aspect-4/3 rounded-xl border bg-muted"
                >
                  {slide.render()}
                </CarouselZoom>
              </CarouselItem>
            ))}
          </CarouselContent>
        </Carousel>

        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => api?.scrollPrev()}
              disabled={current === 0}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => api?.scrollNext()}
              disabled={current === SLIDES.length - 1}
            >
              Next
            </Button>
          </div>

          <Button variant="ghost" size="sm" onClick={resetCounter}>
            Reset counter
          </Button>
        </div>
      </div>

      <section className="mt-4">
        <ZoomInspector
          state={zoomState}
          slideIndex={current}
          slideCount={SLIDES.length}
          dragAttempts={dragAttempts}
        />
      </section>

      <section className="mt-8 space-y-3 text-sm">
        <h2 className="font-semibold">What to check</h2>

        <ol className="list-decimal space-y-2 pl-5 text-muted-foreground">
          <li>
            <strong className="text-foreground">Pinch from 100%.</strong> Two
            fingers zoom in and the content grows under the fingers, not from the
            centre.
          </li>
          <li>
            <strong className="text-foreground">Panning while zoomed.</strong>{" "}
            With <code>scale &gt; 1</code>, dragging moves the image and the
            slide must not change — the accepted drags counter has to stay put.
          </li>
          <li>
            <strong className="text-foreground">Edge clamping.</strong> None of
            the four corner circles may leave the viewport when panning to the
            limit.
          </li>
          <li>
            <strong className="text-foreground">Dragging at 100%.</strong>{" "}
            Without zoom, dragging changes slides normally and the counter goes
            up.
          </li>
          <li>
            <strong className="text-foreground">Double tap.</strong> Zooms to 2×
            at the tapped point; again, back to 100%.
          </li>
          <li>
            <strong className="text-foreground">
              Changing slides while zoomed.
            </strong>{" "}
            Zoom in, press Next: the zoom must reset on its own, otherwise the
            carousel would stay locked.
          </li>
          <li>
            <strong className="text-foreground">Page scrolling.</strong> At 100%,
            a vertical drag over the carousel should scroll the page.
          </li>
        </ol>
      </section>

      <section className="mt-8 space-y-3 text-sm">
        <h2 className="font-semibold">Reset-only variant</h2>
        <p className="text-muted-foreground">
          <code>doubleTapZoom={"{1}"}</code> and <code>maxZoom={"{2}"}</code>:
          double tap only resets, never zooms in.
        </p>

        <Carousel className="w-full">
          <CarouselContent className="ml-0">
            {SLIDES.slice(0, 2).map((slide) => (
              <CarouselItem key={slide.id} className="pl-0">
                <CarouselZoom
                  maxZoom={2}
                  doubleTapZoom={1}
                  className="aspect-video rounded-xl border bg-muted"
                >
                  {slide.render()}
                </CarouselZoom>
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious className="-left-3" />
          <CarouselNext className="-right-3" />
        </Carousel>
      </section>

      {/* Room to verify that page scrolling survives the component's
          touch-action handling. */}
      <section className="mt-8 space-y-2 text-sm text-muted-foreground">
        <h2 className="font-semibold text-foreground">Scroll area</h2>
        {Array.from({ length: 12 }, (_, index) => (
          <p key={index}>
            Paragraph {index + 1} — scroll the page with your finger over the
            carousel above to confirm the vertical gesture was not captured.
          </p>
        ))}
      </section>
    </main>
  );
}

export default App;
