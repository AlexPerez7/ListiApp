import { ambiguousPrice, formatPrice, priceToInput } from '../lib/format'

// Avisa cuando un importe como «1.490» podría ser mil cuatrocientos noventa o 1,49.
export function PriceHint({ text, currency }: { text: string; currency: string }) {
  const ambiguity = ambiguousPrice(text, currency)
  if (!ambiguity) return null
  return (
    <small role="status">
      «{text.trim()}» se guardará como {formatPrice(ambiguity.interpreted, currency)}. Si querías {formatPrice(ambiguity.alternative, currency)}, escribe «{priceToInput(ambiguity.alternative, currency)}».
    </small>
  )
}
