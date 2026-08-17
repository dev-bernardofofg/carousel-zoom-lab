import * as React from "react";

export type ZoomState = {
  scale: number;
  x: number;
  y: number;
  zoomed: boolean;
};

const INITIAL_STATE: ZoomState = { scale: 1, x: 0, y: 0, zoomed: false };

// Lê o transform direto do DOM em vez de instrumentar o componente. Assim o
// painel observa o que o CarouselZoom realmente produziu, sem que o próprio
// componente precise expor estado só para o teste.
const parseTransform = (element: HTMLElement): Omit<ZoomState, "zoomed"> => {
  const matrix = new DOMMatrixReadOnly(getComputedStyle(element).transform);
  return { scale: matrix.a, x: matrix.e, y: matrix.f };
};

export function useZoomInspector(slot: string) {
  const [state, setState] = React.useState<ZoomState>(INITIAL_STATE);

  React.useEffect(() => {
    const container = document.querySelector<HTMLElement>(
      `[data-slot="carousel-zoom"][data-lab="${slot}"]`,
    );
    const content = container?.firstElementChild as HTMLElement | null;
    if (!container || !content) return;

    let frame = 0;

    const read = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setState({
          ...parseTransform(content),
          zoomed: container.dataset.zoomed === "true",
        });
      });
    };

    read();

    const observer = new MutationObserver(read);
    observer.observe(container, {
      attributes: true,
      attributeFilter: ["data-zoomed"],
    });
    observer.observe(content, {
      attributes: true,
      attributeFilter: ["style"],
    });

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [slot]);

  return state;
}
