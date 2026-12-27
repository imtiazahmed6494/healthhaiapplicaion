/** A heartbeat drawn as a running stitch. Decoration only. Set its height, color and place with `className`. */
export default function StitchedPulse({ className = '' }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 480 120"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray="11 8"
      className={className}
    >
      <path d="M0 70H120l14-16 14 16h22l12 14 24-76 26 104 18-42h26l16-22 18 22H480" />
    </svg>
  )
}
