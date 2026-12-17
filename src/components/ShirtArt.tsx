import { useId, type ReactNode } from 'react';
import { filmLabel, type Product } from '../lib/product';

// Ilustración vectorial de la camiseta generada a partir de `product.art`.
// Sustituir por fotos reales cuando existan (mantener el alt).

const SHIRT_PATH =
  'M128 58 L168 42 Q200 78 232 42 L272 58 L352 112 L318 170 L284 150 L284 362 L116 362 L116 150 L82 170 L48 112 Z';

function wrapTitle(title: string, maxChars = 14): string[] {
  const lines: string[] = [];
  for (const word of title.toUpperCase().split(/\s+/)) {
    const last = lines.at(-1);
    if (last !== undefined && (last + ' ' + word).length <= maxChars) {
      lines[lines.length - 1] = last + ' ' + word;
    } else {
      lines.push(word);
    }
  }
  return lines.slice(0, 3);
}

function Motif({ product, shirt }: { product: Product; shirt: string }) {
  const { ink, accent, motif } = product.art;
  const cx = 200;
  const cy = 178;
  const shapes: Record<Product['art']['motif'], ReactNode> = {
    moon: (
      <g>
        <circle cx={cx} cy={cy} r={40} fill={ink} />
        <circle cx={cx + 16} cy={cy - 8} r={36} fill={shirt} />
        <circle cx={cx - 52} cy={cy - 30} r={2.5} fill={accent} />
        <circle cx={cx + 50} cy={cy + 26} r={2} fill={ink} />
        <circle cx={cx + 36} cy={cy - 40} r={1.6} fill={ink} />
      </g>
    ),
    eye: (
      <g>
        <path
          d={`M${cx - 58} ${cy} Q${cx} ${cy - 46} ${cx + 58} ${cy} Q${cx} ${cy + 46} ${cx - 58} ${cy} Z`}
          fill="none"
          stroke={ink}
          strokeWidth={4}
        />
        <circle cx={cx} cy={cy} r={18} fill={accent} />
        <circle cx={cx} cy={cy} r={7} fill={shirt} />
        {[-40, -20, 0, 20, 40].map((dx) => (
          <line key={dx} x1={cx + dx} y1={cy - 28} x2={cx + dx * 1.3} y2={cy - 44} stroke={ink} strokeWidth={3} />
        ))}
      </g>
    ),
    spiral: (
      <g fill="none" strokeWidth={4}>
        {[44, 34, 24, 14].map((r, i) => (
          <circle key={r} cx={cx} cy={cy} r={r} stroke={i % 2 ? accent : ink} strokeDasharray={i % 2 ? '6 5' : undefined} />
        ))}
        <circle cx={cx} cy={cy} r={4} fill={ink} />
      </g>
    ),
    hand: (
      <g stroke={ink} strokeLinecap="round" fill="none">
        <path d={`M${cx - 6} ${cy + 46} Q${cx - 10} ${cy + 10} ${cx} ${cy - 4}`} strokeWidth={14} />
        {[
          [-30, -44],
          [-10, -54],
          [10, -52],
          [28, -40],
        ].map(([dx, dy]) => (
          <path key={dx} d={`M${cx} ${cy} Q${cx + dx * 0.6} ${cy + dy * 0.5} ${cx + dx} ${cy + dy}`} strokeWidth={5} />
        ))}
        <path d={`M${cx - 8} ${cy + 8} Q${cx - 34} ${cy + 4} ${cx - 46} ${cy - 14}`} strokeWidth={5} />
        <circle cx={cx} cy={cy} r={2} stroke={accent} strokeWidth={6} />
      </g>
    ),
  };
  return shapes[motif];
}

interface Props {
  product: Product;
  /** Miniatura junto al nombre del producto: oculta a lectores de pantalla. */
  decorative?: boolean;
}

export default function ShirtArt({ product, decorative = false }: Props) {
  const gid = 'shade-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const { shirt, ink, accent } = product.art;
  const lines = wrapTitle(product.film || product.name);
  const fontSize = lines.length > 2 ? 17 : 21;
  const textTop = 246;
  const a11y = decorative
    ? { 'aria-hidden': true }
    : {
        role: 'img',
        'aria-label': `Camiseta "${product.name}"${product.film ? ` inspirada en ${filmLabel(product)}` : ''}`,
      };

  return (
    <svg viewBox="0 0 400 400" {...a11y} style={{ display: 'block', width: '100%', height: 'auto' }}>
      {!decorative && <title>{product.name}</title>}
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.07" />
          <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.35" />
        </linearGradient>
      </defs>
      <path d={SHIRT_PATH} fill={shirt} stroke="rgba(255,255,255,0.08)" strokeWidth={2} />
      <path d="M168 42 Q200 78 232 42" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={5} />
      <Motif product={product} shirt={shirt} />
      <g fontFamily="Anton, Impact, sans-serif" fill={ink} textAnchor="middle">
        {lines.map((line, i) => (
          <text
            key={i}
            x={200}
            y={textTop + i * (fontSize + 3)}
            fontSize={fontSize}
            letterSpacing="1"
            textLength={line.length > 12 ? 140 : undefined}
            lengthAdjust="spacingAndGlyphs"
          >
            {line}
          </text>
        ))}
      </g>
      {product.year && (
        <text
          x={200}
          y={textTop + lines.length * (fontSize + 3) + 6}
          fontFamily='"Special Elite", monospace'
          fontSize={12}
          fill={accent}
          textAnchor="middle"
          letterSpacing="4"
        >
          {`— ${product.year} —`}
        </text>
      )}
      <path d={SHIRT_PATH} fill={`url(#${gid})`} />
    </svg>
  );
}
