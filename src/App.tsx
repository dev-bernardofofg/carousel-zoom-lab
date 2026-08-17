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

// Conteúdo desenhado em SVG em vez de imagem remota: a grade e os marcadores de
// canto tornam o clamp de borda e a nitidez do zoom visíveis a olho nu.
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
        <pattern id={`grid-${label}`} width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke={tone} strokeWidth="0.5" />
        </pattern>
      </defs>

      <rect width="400" height="300" fill="#fff" />
      <rect width="400" height="300" fill={`url(#grid-${label})`} />

      {/* Marcadores de canto: se algum sumir ao arrastar, o clamp falhou. */}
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
        texto pequeno para conferir nitidez ao ampliar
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
            Linha {index + 1}: o zoom por transform escala o texto já rasterizado,
            então ele perde nitidez ao ampliar — diferente de um canvas
            redesenhado na resolução nova.{" "}
          </span>
        ))}
      </p>
    </div>
  );
}

const SLIDES = [
  { id: "grade", label: "Grade", render: () => <GridBoard label="Grade" tone="#0ea5e9" /> },
  { id: "texto", label: "Texto denso", render: () => <DenseText /> },
  { id: "retrato", label: "Retrato", render: () => <GridBoard label="Retrato" tone="#e11d48" /> },
  { id: "quadro", label: "Quadro", render: () => <GridBoard label="Quadro" tone="#16a34a" /> },
];

function App() {
  const [api, setApi] = React.useState<CarouselApi>();
  const [current, setCurrent] = React.useState(0);
  const [dragAttempts, setDragAttempts] = React.useState(0);
  const dragCountRef = React.useRef(0);

  // Passar `watchDrag` pelas opções prova a composição: o Carousel precisa
  // continuar respeitando o callback do usuário quando o zoom não travou nada.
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
          Pinça, arrasto e duplo toque dentro de um carrossel embla.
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
              Anterior
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => api?.scrollNext()}
              disabled={current === SLIDES.length - 1}
            >
              Próximo
            </Button>
          </div>

          <Button variant="ghost" size="sm" onClick={resetCounter}>
            Zerar contador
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
        <h2 className="font-semibold">O que verificar</h2>

        <ol className="list-decimal space-y-2 pl-5 text-muted-foreground">
          <li>
            <strong className="text-foreground">Pinça a partir de 100%.</strong>{" "}
            Dois dedos ampliam e o conteúdo cresce sob os dedos, não a partir do
            centro.
          </li>
          <li>
            <strong className="text-foreground">Arrasto ampliado.</strong> Com{" "}
            <code>scale &gt; 1</code>, arrastar move a imagem e o slide não muda —
            o contador de drags aceitos precisa ficar parado.
          </li>
          <li>
            <strong className="text-foreground">Clamp de borda.</strong> Nenhum
            dos quatro círculos de canto pode sair de vista ao arrastar até o
            limite.
          </li>
          <li>
            <strong className="text-foreground">Arrasto em 100%.</strong> Sem
            zoom, arrastar troca de slide normalmente e o contador sobe.
          </li>
          <li>
            <strong className="text-foreground">Duplo toque.</strong> Amplia para
            2× no ponto tocado; de novo, volta para 100%.
          </li>
          <li>
            <strong className="text-foreground">Troca de slide ampliado.</strong>{" "}
            Amplie, use o botão Próximo: o zoom precisa voltar a 100% sozinho,
            senão o carrossel ficaria travado.
          </li>
          <li>
            <strong className="text-foreground">Rolagem da página.</strong> Em
            100%, arrastar na vertical sobre o carrossel deve rolar a página.
          </li>
        </ol>
      </section>

      <section className="mt-8 space-y-3 text-sm">
        <h2 className="font-semibold">Variante de reset puro</h2>
        <p className="text-muted-foreground">
          <code>doubleTapZoom={"{1}"}</code> e <code>maxZoom={"{2}"}</code>: o
          duplo toque só reseta, nunca amplia.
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

      {/* Espaço para validar que a rolagem vertical da página sobrevive ao
          touch-action do componente. */}
      <section className="mt-8 space-y-2 text-sm text-muted-foreground">
        <h2 className="font-semibold text-foreground">Área de rolagem</h2>
        {Array.from({ length: 12 }, (_, index) => (
          <p key={index}>
            Parágrafo {index + 1} — role a página com o dedo sobre o carrossel
            acima para confirmar que o gesto vertical não foi capturado.
          </p>
        ))}
      </section>
    </main>
  );
}

export default App;
