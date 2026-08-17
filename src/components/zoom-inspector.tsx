import type { ZoomState } from "@/hooks/use-zoom-inspector";
import { cn } from "@/lib/utils";

type ZoomInspectorProps = {
  state: ZoomState;
  slideIndex: number;
  slideCount: number;
  dragAttempts: number;
};

function Row({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "ok" | "locked";
}) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span
        className={cn(
          "font-mono tabular-nums",
          tone === "locked" && "text-orange-600",
          tone === "ok" && "text-emerald-600",
        )}
      >
        {value}
      </span>
    </div>
  );
}

export function ZoomInspector({
  state,
  slideIndex,
  slideCount,
  dragAttempts,
}: ZoomInspectorProps) {
  return (
    <div className="rounded-lg border bg-background/95 p-3 text-xs shadow-sm backdrop-blur">
      <p className="mb-2 font-semibold">Estado</p>

      <div className="space-y-1">
        <Row label="scale" value={state.scale.toFixed(3)} />
        <Row label="offset x" value={`${Math.round(state.x)}px`} />
        <Row label="offset y" value={`${Math.round(state.y)}px`} />
        <Row
          label="data-zoomed"
          value={state.zoomed ? "true" : "—"}
          tone={state.zoomed ? "locked" : undefined}
        />
        <Row
          label="drag do embla"
          value={state.zoomed ? "travado" : "liberado"}
          tone={state.zoomed ? "locked" : "ok"}
        />
        <Row label="slide" value={`${slideIndex + 1} / ${slideCount}`} />
        <Row label="drags aceitos" value={String(dragAttempts)} />
      </div>

      <p className="mt-3 leading-relaxed text-muted-foreground">
        Ampliado, arrastar não pode mudar o slide nem aumentar o contador de
        drags aceitos.
      </p>
    </div>
  );
}
