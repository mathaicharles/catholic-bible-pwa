import type { VerseAnnotation } from "./data/annotations";
import "./saved-verses.css";

interface SavedVersesProps {
  annotations: VerseAnnotation[] | null;
  error: string | null;
  onRemove: (id: string) => void;
}

export function SavedVerses({
  annotations,
  error,
  onRemove
}: SavedVersesProps) {
  return (
    <section className="reader-card saved-card" aria-labelledby="saved-title">
      <div className="section-heading">
        <p className="eyebrow">YOUR LIBRARY</p>
        <h2 id="saved-title">Saved verses</h2>
      </div>
      {error && (
        <p role="alert" className="saved-empty">
          {error}
        </p>
      )}
      {annotations === null ? (
        !error && (
          <p className="saved-empty" role="status">
            Loading saved verses…
          </p>
        )
      ) : annotations.length === 0 ? (
        <p className="saved-empty">
          Bookmarks, highlights, and notes you save will appear here.
        </p>
      ) : (
        <ul className="saved-list">
          {annotations
            .slice()
            .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
            .map((item) => {
              const reference = `${item.bookName} ${item.chapterNumber}:${item.verseNumber}`;
              return (
                <li key={item.id}>
                  <div className="saved-reference-row">
                    <strong>{reference}</strong>
                    <button
                      type="button"
                      className="remove-saved"
                      aria-label={`Remove saved verse ${reference}`}
                      onClick={() => onRemove(item.id)}
                    >
                      Remove
                    </button>
                  </div>
                  <p className="saved-translation">{item.translationName}</p>
                  <p className="saved-text">{item.text}</p>
                  <div className="saved-tags">
                    {item.bookmarked && <span>Bookmark</span>}
                    {item.highlighted && <span>Highlight</span>}
                    {item.note && <span>Note</span>}
                  </div>
                  {item.note && <p className="saved-note-text">{item.note}</p>}
                </li>
              );
            })}
        </ul>
      )}
      <p className="saved-privacy">Stored only in this browser on this device.</p>
    </section>
  );
}
