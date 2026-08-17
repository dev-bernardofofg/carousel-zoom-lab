# carousel-zoom-lab

Playground para validar o `CarouselZoom` — pinça, arrasto e duplo toque dentro
do carrossel do shadcn/ui, antes de abrir o PR upstream.

```bash
npm install
npm run dev
```

O dev server sobe com `host: true`. Abra o endereço `Network` no celular: pinça
e duplo toque não são reproduzíveis no desktop, e é lá que implementações desse
tipo divergem entre browsers.

## O que o lab isola

O componente vive em `src/components/ui/carousel.tsx`, cópia fiel da versão em
desenvolvimento. O playground não o instrumenta: o painel de estado lê o
`transform` e o `data-zoomed` direto do DOM (`src/components/zoom-inspector.tsx`),
então observa o que o componente realmente produziu, sem estado extra criado só
para o teste.

O contador de "drags aceitos" vem de um `watchDrag` passado por `opts` no próprio
playground. Ele serve a dois propósitos: mostrar quando o embla aceitou um
arrasto, e provar que o `Carousel` continua respeitando o `watchDrag` do usuário
depois da mudança — o composto interno só o consulta quando o zoom não vetou nada.

## Roteiro

A lista numerada na página cobre os sete casos. Os três que costumam quebrar:

1. **Arrasto ampliado não pode trocar de slide.** Com `scale > 1`, o contador de
   drags aceitos precisa ficar parado — é o `lockDrag` agindo.
2. **Troca de slide com zoom ativo.** Ampliar e avançar pelo botão precisa
   resetar o zoom, senão o arrasto segue vetado e o carrossel trava.
3. **Rolagem vertical da página.** Em 100% o `touch-action` não é `none`, então o
   gesto vertical sobre o carrossel ainda deve rolar a página.

## Zoom nativo do browser

O `index.html` usa viewport padrão **de propósito** — com `user-scalable`
liberado, que é o cenário genérico de quem instala o shadcn. É o caso em que a
pinça do componente pode competir com a do browser em `scale === 1`, já que
`touch-action: none` só entra depois de ampliar.

No app onde o componente nasceu isso não aparecia: aquele PWA define
`user-scalable: false`. Testar aqui com o zoom nativo ligado é justamente o
cenário mais hostil.
