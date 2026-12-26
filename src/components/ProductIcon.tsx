// Renderiza la ilustración (dibujada o foto real) de un producto, buscando
// su clave en las tablas definidas en lib/productIcons.tsx.
import { ICONS, PHOTOS } from '../lib/productIcons'
import { DRAWINGS, DRAWING_INK, drawingHalo, type Shape } from '../lib/productDrawings'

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

function DrawnIcon({ iconKey, size, className }: { iconKey: string; size: number; className?: string }) {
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

export function ProductIcon({ iconKey, size = 20, className }: ProductIconProps) {
  const photo = PHOTOS[iconKey]
  if (photo) {
    return (
      <img
        src={photo}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        decoding="async"
        className={className}
        style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover' }}
      />
    )
  }

  if (DRAWINGS[iconKey]) return <DrawnIcon iconKey={iconKey} size={size} className={className} />

  const icon = ICONS[iconKey]
  if (!icon) return null
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
      {/* Contorno parejo tipo emoji: las formas sin stroke propio heredan este
          borde oscuro; las que ya definen su propio stroke (detalles internos)
          lo conservan sin cambios. */}
      <g stroke="rgba(30, 20, 10, 0.35)" strokeWidth="0.9" strokeLinejoin="round" strokeLinecap="round">
        {icon}
      </g>
    </svg>
  )
}
