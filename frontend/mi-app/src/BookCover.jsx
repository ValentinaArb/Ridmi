import { useState } from 'react'

function BookCover({ libro, index = 0, compact = false }) {
  const [imageError, setImageError] = useState(false)
  const hasImage = typeof libro.imagen === 'string' && libro.imagen.trim() && !imageError

  return (
    <div
      className={`mini-cover ${index % 2 === 0 ? 'cover-terracotta' : 'cover-sage'}${compact ? ' owned-book-cover' : ''}`}
    >
      {hasImage
        ? (
          <img
            alt={`Portada de ${libro.nombre}`}
            className="book-cover-image"
            onError={() => setImageError(true)}
            src={libro.imagen}
          />
        )
        : (
          <div aria-hidden="true" className="book-cover-fallback">
            <span className={index % 2 === 0 ? 'cover-sun' : 'cover-moon'} />
            <span className="cover-title">{libro.nombre}</span>
            <span className="cover-author">{libro.autora}</span>
          </div>
        )}
    </div>
  )
}

export default BookCover
