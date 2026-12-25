import { Link } from 'react-router'

/**
 * A sentence with links inside, so that a translation can place them anywhere.
 * Square brackets in `text` mark the links. `links` holds the props of each one, in order.
 */
export default function LinkedText({ text, links }) {
  return text.split(/\[(.+?)\]/).map((part, index) =>
    index % 2 === 0 ? (
      part
    ) : (
      <Link key={index} {...links[(index - 1) / 2]} className="text-link">
        {part}
      </Link>
    ),
  )
}
