// Dibujo de un producto, según su clave en lib/productDrawings.ts.
import { type Shape } from '../lib/drawingKit'
import { DRAWINGS, DRAWING_INK, drawingHalo } from '../lib/productDrawings'

interface ProductIconProps {
  iconKey: string
  size?: number
  className?: string
}

function DrawnShape({ shape: { t, d, c, w = 3 } }: { shape: Shape }) {
  switch (t) {
    case 'b': return <path d={d} fill={c} stroke={DRAWING_INK} strokeWidth="2.2" fillRule="evenodd" />
    case 'd': return <path d={d} fill={c} />
    case 's': return <path d={d} fill="#1b2440" opacity="0.13" />
    case 'h': return <path d={d} fill="none" stroke="#fff" strokeWidth="2.2" opacity="0.75" />
    case 'l': return <path d={d} fill="none" stroke={c ?? DRAWING_INK} strokeWidth="1.9" />
    case 't': return (
      <>
        <path d={d} fill="none" stroke={DRAWING_INK} strokeWidth={w + 4} />
        <path d={d} fill="none" stroke={c} strokeWidth={w} />
      </>
    )
  }
}

export function ProductIcon({ iconKey, size = 20, className }: ProductIconProps) {
  if (!DRAWINGS[iconKey]) return null
  const halo = drawingHalo(iconKey)
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" overflow="visible" className={className} aria-hidden="true" strokeLinecap="round" strokeLinejoin="round">
      {/* Borde claro tipo sticker: solo se ve en modo oscuro (--icon-halo). */}
      <g fill="none" stroke="var(--icon-halo)">
        <path d={halo.shapes} strokeWidth="5.4" />
        {halo.strokes.map((stroke, i) => <path key={i} d={stroke.d} strokeWidth={stroke.w} />)}
      </g>
      {DRAWINGS[iconKey].shapes.map((shape, i) => <DrawnShape key={i} shape={shape} />)}
    </svg>
  )
}
