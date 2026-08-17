import useEmblaCarousel, {
  type UseEmblaCarouselType,
} from "embla-carousel-react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type CarouselApi = UseEmblaCarouselType[1];
type UseCarouselParameters = Parameters<typeof useEmblaCarousel>;
type CarouselOptions = UseCarouselParameters[0];
type CarouselPlugin = UseCarouselParameters[1];

type CarouselProps = {
  opts?: CarouselOptions;
  plugins?: CarouselPlugin;
  orientation?: "horizontal" | "vertical";
  setApi?: (api: CarouselApi) => void;
};

type CarouselContextProps = {
  carouselRef: ReturnType<typeof useEmblaCarousel>[0];
  api: ReturnType<typeof useEmblaCarousel>[1];
  scrollPrev: () => void;
  scrollNext: () => void;
  canScrollPrev: boolean;
  canScrollNext: boolean;
  lockDrag: (locked: boolean) => void;
} & CarouselProps;

const CarouselContext = React.createContext<CarouselContextProps | null>(null);

function useCarousel() {
  const context = React.useContext(CarouselContext);

  if (!context) {
    throw new Error("useCarousel must be used within a <Carousel />");
  }

  return context;
}

function Carousel({
  orientation = "horizontal",
  opts,
  setApi,
  plugins,
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & CarouselProps) {
  const dragLockedRef = React.useRef(false);

  const [carouselRef, api] = useEmblaCarousel(
    {
      ...opts,
      axis: orientation === "horizontal" ? "x" : "y",
      watchDrag: (emblaApi, event) => {
        if (dragLockedRef.current) return false;

        const watchDrag = opts?.watchDrag ?? true;
        return typeof watchDrag === "function"
          ? watchDrag(emblaApi, event)
          : watchDrag;
      },
    },
    plugins,
  );
  const subscribe = React.useCallback(
    (callback: () => void) => {
      if (!api) return () => {};

      api.on("reInit", callback);
      api.on("select", callback);

      return () => {
        api.off("reInit", callback);
        api.off("select", callback);
      };
    },
    [api],
  );

  const canScrollPrev = React.useSyncExternalStore(
    subscribe,
    () => api?.canScrollPrev() ?? false,
    () => false,
  );
  const canScrollNext = React.useSyncExternalStore(
    subscribe,
    () => api?.canScrollNext() ?? false,
    () => false,
  );

  const scrollPrev = React.useCallback(() => {
    api?.scrollPrev();
  }, [api]);

  const scrollNext = React.useCallback(() => {
    api?.scrollNext();
  }, [api]);

  const lockDrag = React.useCallback((locked: boolean) => {
    dragLockedRef.current = locked;
  }, []);

  const handleKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        scrollPrev();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        scrollNext();
      }
    },
    [scrollPrev, scrollNext],
  );

  React.useEffect(() => {
    if (!api || !setApi) return;
    setApi(api);
  }, [api, setApi]);

  return (
    <CarouselContext.Provider
      value={{
        carouselRef,
        api: api,
        opts,
        orientation:
          orientation || (opts?.axis === "y" ? "vertical" : "horizontal"),
        scrollPrev,
        scrollNext,
        canScrollPrev,
        canScrollNext,
        lockDrag,
      }}
    >
      <div
        onKeyDownCapture={handleKeyDown}
        className={cn("relative", className)}
        role="region"
        aria-roledescription="carousel"
        data-slot="carousel"
        {...props}
      >
        {children}
      </div>
    </CarouselContext.Provider>
  );
}

function CarouselContent({ className, ...props }: React.ComponentProps<"div">) {
  const { carouselRef, orientation } = useCarousel();

  return (
    <div
      ref={carouselRef}
      className="overflow-hidden size-full"
      data-slot="carousel-content"
    >
      <div
        className={cn(
          "flex",
          orientation === "horizontal" ? "-ml-4" : "-mt-4 flex-col",
          className,
        )}
        {...props}
      />
    </div>
  );
}

function CarouselItem({ className, ...props }: React.ComponentProps<"div">) {
  const { orientation } = useCarousel();

  return (
    <div
      role="group"
      aria-roledescription="slide"
      data-slot="carousel-item"
      className={cn(
        "min-w-0 shrink-0 grow-0 basis-full",
        orientation === "horizontal" ? "pl-4" : "pt-4",
        className,
      )}
      {...props}
    />
  );
}

const DOUBLE_TAP_DELAY = 300;
const DOUBLE_TAP_RADIUS = 30;

type CarouselZoomProps = {
  minZoom?: number;
  maxZoom?: number;
  doubleTapZoom?: number;
};

type ZoomTransform = {
  scale: number;
  x: number;
  y: number;
};

type PinchOrigin = {
  distance: number;
  transform: ZoomTransform;
};

type PanOrigin = {
  pointerX: number;
  pointerY: number;
  x: number;
  y: number;
};

type TapRecord = {
  time: number;
  x: number;
  y: number;
};

const getCenter = (points: { x: number; y: number }[]) => ({
  x: (points[0].x + points[1].x) / 2,
  y: (points[0].y + points[1].y) / 2,
});

const getDistance = (points: { x: number; y: number }[]) =>
  Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);

function CarouselZoom({
  className,
  children,
  minZoom = 1,
  maxZoom = 4,
  doubleTapZoom = 2,
  ...props
}: React.ComponentProps<"div"> & CarouselZoomProps) {
  const { api, lockDrag } = useCarousel();

  const containerRef = React.useRef<HTMLDivElement>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);
  const pointersRef = React.useRef(new Map<number, { x: number; y: number }>());
  const pinchOriginRef = React.useRef<PinchOrigin | null>(null);
  const panOriginRef = React.useRef<PanOrigin | null>(null);
  const lastTapRef = React.useRef<TapRecord | null>(null);
  // The pointer is released before React processes the last setTransform, so the
  // end of the gesture must read from the ref — state would be a frame behind.
  const transformRef = React.useRef<ZoomTransform>({ scale: 1, x: 0, y: 0 });

  const [transform, setTransform] = React.useState<ZoomTransform>({
    scale: 1,
    x: 0,
    y: 0,
  });
  // While the gesture runs the content follows the fingers with no transition;
  // the animation only kicks in on release, to absorb the edge clamping.
  const [isGesturing, setIsGesturing] = React.useState(false);

  const isZoomed = transform.scale > minZoom;

  // Keeps the content from being dragged past its own edges.
  const applyTransform = React.useCallback((next: ZoomTransform) => {
    const container = containerRef.current;
    const content = contentRef.current;

    let { x, y } = next;

    if (container && content) {
      // offsetWidth/Height ignore the transform, so they measure the content at
      // scale 1 — the right basis for how much overflows once zoomed.
      const overflowX =
        content.offsetWidth * next.scale - container.clientWidth;
      const overflowY =
        content.offsetHeight * next.scale - container.clientHeight;
      const maxX = Math.max(0, overflowX / 2);
      const maxY = Math.max(0, overflowY / 2);

      x = Math.min(maxX, Math.max(-maxX, x));
      y = Math.min(maxY, Math.max(-maxY, y));
    }

    const clamped = { scale: next.scale, x, y };
    transformRef.current = clamped;
    setTransform(clamped);
  }, []);

  // Zooms while keeping the same content point under the finger. `focal` is
  // relative to the container centre, which is the transform origin.
  const zoomToPoint = React.useCallback(
    (scale: number, focalX: number, focalY: number) => {
      const current = transformRef.current;
      const target = Math.min(maxZoom, Math.max(minZoom, scale));
      const ratio = target / current.scale;

      applyTransform({
        scale: target,
        x: focalX * (1 - ratio) + current.x * ratio,
        y: focalY * (1 - ratio) + current.y * ratio,
      });
    },
    [applyTransform, maxZoom, minZoom],
  );

  const resetZoom = React.useCallback(() => {
    transformRef.current = { scale: minZoom, x: 0, y: 0 };
    setTransform({ scale: minZoom, x: 0, y: 0 });
    lockDrag(false);
  }, [lockDrag, minZoom]);

  // Changing slides while the previous one is zoomed would leave the carousel
  // stuck, since dragging stays vetoed for as long as zoom is active.
  React.useEffect(() => {
    if (!api) return;

    api.on("select", resetZoom);
    return () => {
      api.off("select", resetZoom);
    };
  }, [api, resetZoom]);

  const toPoint = (event: React.PointerEvent<HTMLDivElement>) => {
    const container = containerRef.current;
    if (!container) return { x: 0, y: 0 };

    const rect = container.getBoundingClientRect();
    return {
      x: event.clientX - rect.left - rect.width / 2,
      y: event.clientY - rect.top - rect.height / 2,
    };
  };

  const registerTap = (event: React.PointerEvent<HTMLDivElement>) => {
    const now = performance.now();
    const last = lastTapRef.current;
    const isDoubleTap =
      last !== null &&
      now - last.time < DOUBLE_TAP_DELAY &&
      Math.hypot(event.clientX - last.x, event.clientY - last.y) <
        DOUBLE_TAP_RADIUS;

    if (!isDoubleTap) {
      lastTapRef.current = { time: now, x: event.clientX, y: event.clientY };
      return;
    }

    lastTapRef.current = null;

    if (transformRef.current.scale > minZoom) {
      resetZoom();
      return;
    }

    const point = toPoint(event);
    lockDrag(true);
    zoomToPoint(doubleTapZoom, point.x, point.y);
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });

    const points = [...pointersRef.current.values()];

    if (points.length === 2) {
      // Two fingers always mean pinch, even starting from scale 1.
      panOriginRef.current = null;
      lockDrag(true);
      setIsGesturing(true);
      pinchOriginRef.current = {
        distance: getDistance(points),
        transform: transformRef.current,
      };
      return;
    }

    // At scale 1 a single-pointer gesture belongs to embla: capturing it here
    // would kill dragging between slides.
    if (points.length === 1 && transformRef.current.scale > minZoom) {
      event.currentTarget.setPointerCapture(event.pointerId);
      setIsGesturing(true);
      panOriginRef.current = {
        pointerX: event.clientX,
        pointerY: event.clientY,
        x: transformRef.current.x,
        y: transformRef.current.y,
      };
    }
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(event.pointerId)) return;

    pointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });

    const pinch = pinchOriginRef.current;

    if (pinch) {
      const points = [...pointersRef.current.values()];
      if (points.length < 2) return;

      const container = containerRef.current;
      if (!container) return;

      const rect = container.getBoundingClientRect();
      const center = getCenter(points);
      const ratio = getDistance(points) / pinch.distance;

      zoomToPoint(
        pinch.transform.scale * ratio,
        center.x - rect.left - rect.width / 2,
        center.y - rect.top - rect.height / 2,
      );
      return;
    }

    const pan = panOriginRef.current;
    if (!pan) return;

    applyTransform({
      scale: transformRef.current.scale,
      x: pan.x + (event.clientX - pan.pointerX),
      y: pan.y + (event.clientY - pan.pointerY),
    });
  };

  const handlePointerEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    const pan = panOriginRef.current;
    const hadPinch = pinchOriginRef.current !== null;

    pointersRef.current.delete(event.pointerId);

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    if (hadPinch && pointersRef.current.size < 2) {
      pinchOriginRef.current = null;

      // Returning to the original size hands dragging back to the carousel.
      if (transformRef.current.scale <= minZoom) resetZoom();
    }

    if (pointersRef.current.size > 0) return;

    const travelled = pan
      ? Math.hypot(event.clientX - pan.pointerX, event.clientY - pan.pointerY)
      : 0;

    // Only a still tap counts: drags and pinches never become a double tap.
    if (!hadPinch && travelled < DOUBLE_TAP_RADIUS / 2) registerTap(event);

    panOriginRef.current = null;
    setIsGesturing(false);
  };

  return (
    <div
      ref={containerRef}
      data-slot="carousel-zoom"
      data-zoomed={isZoomed || undefined}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      className={cn(
        "relative size-full overflow-hidden",
        isZoomed && "cursor-grab touch-none active:cursor-grabbing",
        className,
      )}
      {...props}
    >
      <div
        ref={contentRef}
        className={cn(
          "size-full",
          !isGesturing && "transition-transform duration-200",
        )}
        style={{
          transform: `translate3d(${transform.x}px, ${transform.y}px, 0) scale(${transform.scale})`,
        }}
      >
        {children}
      </div>
    </div>
  );
}

function CarouselPrevious({
  className,
  variant = "outline",
  size = "icon",
  ...props
}: React.ComponentProps<typeof Button>) {
  const { orientation, scrollPrev, canScrollPrev } = useCarousel();

  return (
    <Button
      data-slot="carousel-previous"
      variant={variant}
      size={size}
      className={cn(
        "absolute size-8 rounded-full",
        orientation === "horizontal"
          ? "top-1/2 -left-12 -translate-y-1/2"
          : "-top-12 left-1/2 -translate-x-1/2 rotate-90",
        className,
      )}
      disabled={!canScrollPrev}
      onClick={scrollPrev}
      {...props}
    >
      <ArrowLeft />
      <span className="sr-only">Previous slide</span>
    </Button>
  );
}

function CarouselNext({
  className,
  variant = "outline",
  size = "icon",
  ...props
}: React.ComponentProps<typeof Button>) {
  const { orientation, scrollNext, canScrollNext } = useCarousel();

  return (
    <Button
      data-slot="carousel-next"
      variant={variant}
      size={size}
      className={cn(
        "absolute size-8 rounded-full",
        orientation === "horizontal"
          ? "top-1/2 -right-12 -translate-y-1/2"
          : "-bottom-12 left-1/2 -translate-x-1/2 rotate-90",
        className,
      )}
      disabled={!canScrollNext}
      onClick={scrollNext}
      {...props}
    >
      <ArrowRight />
      <span className="sr-only">Next slide</span>
    </Button>
  );
}

export {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  CarouselZoom,
  type CarouselApi,
};
