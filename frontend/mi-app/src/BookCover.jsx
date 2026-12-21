import { useState } from 'react'
import { getBookAuthorLabel, getBookTitle } from './bookUtils.js'

function BookCover({ libro, index = 0, compact = false }) {
  const [imageError, setImageError] = useState(false)
  const imageUrl = typeof libro.imagen === 'string' ? libro.imagen.trim() : ''
  const isPlaceholderImage = /\/defecto\d*\.jpg(?:[?#].*)?$/i.test(imageUrl)
  const hasImage = Boolean(imageUrl) && !/^nan$/i.test(imageUrl) && !isPlaceholderImage && !imageError
  const title = getBookTitle(libro) || 'Título no disponible'

  return (
    <div
      className={`mini-cover ${index % 2 === 0 ? 'cover-terracotta' : 'cover-sage'}${compact ? ' owned-book-cover' : ''}`}
    >
      {hasImage
        ? (
          <img
            alt={`Portada de ${title}`}
            className="book-cover-image"
            onError={() => setImageError(true)}
            src={imageUrl}
          />
        )
        : (
          <div aria-hidden="true" className="book-cover-fallback">
            <span className={index % 2 === 0 ? 'cover-sun' : 'cover-moon'} />
            <span className="cover-title">{title}</span>
            {getBookAuthorLabel(libro) && (
              <span className="cover-author">{getBookAuthorLabel(libro)}</span>
            )}
          </div>
        )}
    </div>
  )
}

export default BookCover
