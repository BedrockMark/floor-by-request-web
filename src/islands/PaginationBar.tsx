import { audio } from "../lib/audio";

interface Props {
  page: number;
  totalPages: number;
  totalItems: number;
  startIndex: number;
  endIndex: number;
  showAll: boolean;
  itemLabel?: string;
  onPageChange: (nextPage: number) => void;
  onToggleShowAll?: () => void;
}

export default function PaginationBar({
  page,
  totalPages,
  totalItems,
  startIndex,
  endIndex,
  showAll,
  itemLabel = "items",
  onPageChange,
  onToggleShowAll,
}: Props) {
  if (totalItems === 0) return null;
  if (totalPages <= 1 && !showAll) return null;

  const pages = Array.from({ length: totalPages }, (_, idx) => idx + 1);

  const selectPage = (next: number) => {
    audio.play("choose");
    onPageChange(next);
  };

  return (
    <nav class="px-pager" aria-label="List pagination">
      <div class="px-pager__status">
        {showAll ? (
          <span>
            SHOWING ALL <strong style={{ color: "var(--paper)" }}>{totalItems}</strong> {itemLabel.toUpperCase()}
          </span>
        ) : (
          <span>
            PAGE <strong style={{ color: "var(--brass)" }}>{page}/{totalPages}</strong> · {startIndex}–{endIndex} OF{" "}
            {totalItems} {itemLabel.toUpperCase()}
          </span>
        )}
      </div>

      <div class="px-pager__controls">
        {!showAll && (
          <>
            <button
              type="button"
              class="px-btn px-btn--sm"
              disabled={page <= 1}
              onClick={() => selectPage(page - 1)}
            >
              ← PREV
            </button>
            {pages.map((p) => (
              <button
                key={p}
                type="button"
                class={`px-btn px-btn--sm ${p === page ? "px-btn--brass" : ""}`}
                aria-current={p === page ? "page" : undefined}
                onClick={() => selectPage(p)}
              >
                {p}
              </button>
            ))}
            <button
              type="button"
              class="px-btn px-btn--sm"
              disabled={page >= totalPages}
              onClick={() => selectPage(page + 1)}
            >
              NEXT →
            </button>
          </>
        )}

        {onToggleShowAll && (
          <button
            type="button"
            class={`px-btn px-btn--sm ${showAll ? "px-btn--brass" : ""}`}
            onClick={() => {
              audio.play("choose");
              onToggleShowAll();
            }}
          >
            {showAll ? "PAGINATE" : `ALL (${totalItems})`}
          </button>
        )}
      </div>
    </nav>
  );
}
