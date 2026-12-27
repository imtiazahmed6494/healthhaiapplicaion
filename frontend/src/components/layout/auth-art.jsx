import { useId } from 'react'

/*
 * The artwork of the login pages, sewn like a nakshi kantha quilt. Decoration only.
 * The movements are in index.css. They stop while a form field has focus.
 */

const HEART = 'M0 9C-13 0-14-9-7.500-11.500-4-13-1-11 0-8 1-11 4-13 7.500-11.500 14-9 13 0 0 9Z'
const BEAT = /* 320 wide */ 'h90l14-16 14 16h22l12 14 24-76 26 104 18-42h26l16-22 18 22h40'
const PETAL = 'M0-58C24-84 24-112 0-140-24-112-24-84 0-58Z'
const SMALL_PETAL = 'M0-34C13-46 13-62 0-76-13-62-13-46 0-34Z'

const turns = (count) => Array.from({ length: count }, (_, index) => (360 / count) * index)

/** Small stitched hearts, capsules, crosses and leaves that fill the parent. */
export function HealthPattern({ className = '' }) {
  const id = useId()
  return (
    <svg
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 size-full ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeDasharray="4 3.500"
    >
      <pattern id={id} width="144" height="144" patternUnits="userSpaceOnUse">
        <path d={HEART} transform="translate(36 38)" />
        <path d="M-4-12h8v8h8v8h-8v8h-8v-8h-8v-8h8z" transform="translate(108 36)" />
        <g transform="translate(36 108) rotate(-40)">
          <rect x="-14" y="-7" width="28" height="14" rx="7" />
          <path d="M0-7V7" />
        </g>
        <path d="M-12 12C-14-4-4-13 12-12 13 4 4 14-12 12ZM-12 12 5-5" transform="translate(108 108)" />
        <path d="M72 66v12M66 72h12M0-6V6M144-6V6M0 138v12M144 138v12" />
      </pattern>
      <rect width="100%" height="100%" fill={`url(#${id})`} stroke="none" />
    </svg>
  )
}

/** A stitched heartbeat across the parent's width, with a light that travels along it. */
export function Heartbeat({ className = '' }) {
  const line = (extra) => (
    <svg
      viewBox="0 0 1920 120"
      preserveAspectRatio="xMinYMid slice"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray="11 8"
      className={`absolute inset-0 size-full ${extra}`}
    >
      <path d={`M0 70${BEAT.repeat(6)}`} />
    </svg>
  )
  return (
    <div aria-hidden="true" className={`relative ${className}`}>
      {line('opacity-35')}
      {line('heartbeat-light')}
    </div>
  )
}

/** The lotus at the center of a kantha quilt, turning slowly around a beating heart. */
export function LotusHeart({ className = '' }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="-150 -150 300 300"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeDasharray="7 5"
      className={className}
    >
      <g className="lotus-turn">
        {turns(12).map((angle) => (
          <path key={angle} d={PETAL} transform={`rotate(${angle})`} opacity="0.55" />
        ))}
        {turns(8).map((angle) => (
          <path key={angle} d={SMALL_PETAL} transform={`rotate(${angle})`} opacity="0.85" />
        ))}
        <circle r="146" opacity="0.4" />
      </g>
      <g className="heart-beat">
        <path d={HEART} transform="scale(1.9) translate(0 1.500)" fill="currentColor" stroke="none" />
      </g>
    </svg>
  )
}
