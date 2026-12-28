import { useEffect, useState } from "react";
import type {
  VerseAnnotation,
  VerseAnnotationDraft
} from "./data/annotations";
import "./verse-tools.css";

interface VerseToolsProps {
  translationId: string;
  translationName: string;
  bookId: string;
  bookName: string;
  chapterNumber: number;
  verseNumber: number;
  text: string;
  annotation: VerseAnnotation | undefined;
  disabled?: boolean;
  onChange: (draft: VerseAnnotationDraft) => void;
}

export function VerseTools({
  translationId,
  translationName,
  bookId,
  bookName,
  chapterNumber,
  verseNumber,
  text,
  annotation,
  disabled = false,
  onChange
}: VerseToolsProps) {
  const reference = `${bookName} ${chapterNumber}:${verseNumber}`;
  const [editingNote, setEditingNote] = useState(false);
  const [noteDraft, setNoteDraft] = useState(annotation?.note ?? "");
  const [shareMessage, setShareMessage] = useState("");

  useEffect(() => {
    setNoteDraft(annotation?.note ?? "");
  }, [annotation?.note]);

  function changeAnnotation(values: {
    bookmarked?: boolean;
    highlighted?: boolean;
    note?: string;
  }) {
    onChange({
      translationId,
      translationName,
      bookId,
      bookName,
      chapterNumber,
      verseNumber,
      text,
      bookmarked: values.bookmarked ?? annotation?.bookmarked ?? false,
      highlighted: values.highlighted ?? annotation?.highlighted ?? false,
      note: values.note ?? annotation?.note ?? ""
    });
  }

  async function shareVerse() {
    const shareText = `${reference}\n${text}\n\n${translationName}`;
    setShareMessage("");
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title: reference, text: shareText });
        setShareMessage("Verse shared.");
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareText);
        setShareMessage("Verse copied to the clipboard.");
        return;
      }
      throw new Error("Sharing and clipboard access are unavailable here.");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setShareMessage(
        error instanceof Error ? error.message : "Could not share this verse."
      );
    }
  }

  return (
    <div className="verse-tools">
      <div className="verse-actions">
        <button
          type="button"
          aria-label={`Bookmark ${reference}`}
          aria-pressed={annotation?.bookmarked ?? false}
          disabled={disabled}
          onClick={() =>
            changeAnnotation({ bookmarked: !annotation?.bookmarked })
          }
        >
          {annotation?.bookmarked ? "Bookmarked" : "Bookmark"}
        </button>
        <button
          type="button"
          aria-label={`Highlight ${reference}`}
          aria-pressed={annotation?.highlighted ?? false}
          disabled={disabled}
          onClick={() =>
            changeAnnotation({ highlighted: !annotation?.highlighted })
          }
        >
          {annotation?.highlighted ? "Highlighted" : "Highlight"}
        </button>
        <button
          type="button"
          aria-label={`${annotation?.note ? "Edit" : "Add"} note to ${reference}`}
          disabled={disabled}
          onClick={() => setEditingNote((editing) => !editing)}
        >
          {annotation?.note ? "Edit note" : "Add note"}
        </button>
        <button
          type="button"
          aria-label={`Share ${reference}`}
          disabled={disabled}
          onClick={shareVerse}
        >
          Share
        </button>
      </div>

      {annotation?.highlighted && (
        <p className="annotation-label">Highlighted on this device</p>
      )}

      {editingNote && (
        <div className="note-editor">
          <label htmlFor={`note-${annotationKey(bookId, chapterNumber, verseNumber)}`}>
            Note for {reference}
          </label>
          <textarea
            id={`note-${annotationKey(bookId, chapterNumber, verseNumber)}`}
            value={noteDraft}
            onChange={(event) => setNoteDraft(event.target.value)}
            rows={3}
          />
          <div className="note-actions">
            <button
              type="button"
              onClick={() => {
                changeAnnotation({ note: noteDraft });
                setEditingNote(false);
              }}
            >
              Save note
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                setNoteDraft(annotation?.note ?? "");
                setEditingNote(false);
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {annotation?.note && !editingNote && (
        <p className="saved-note">
          <strong>Note:</strong> {annotation.note}
        </p>
      )}

      {shareMessage && (
        <p role="status" className="share-status">
          {shareMessage}
        </p>
      )}
    </div>
  );
}

function annotationKey(
  bookId: string,
  chapterNumber: number,
  verseNumber: number
): string {
  return `${bookId}-${chapterNumber}-${verseNumber}`;
}
