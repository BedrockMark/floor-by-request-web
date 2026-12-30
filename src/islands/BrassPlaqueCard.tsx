import { formatCredit } from "../lib/wikiData";

interface Props {
  id?: string;
  name: string;
  summary: string;
  credit: string;
  slot?: string;
  compact?: boolean;
}

export default function BrassPlaqueCard({
  id = "",
  name,
  summary,
  credit,
  slot,
  compact = false,
}: Props) {
  const byLine = formatCredit(credit);
  return (
    <div class="brass-plaque" style={compact ? { padding: "4px" } : undefined}>
      <div
        class="brass-plaque__inner"
        style={compact ? { padding: "9px 12px", gap: "5px" } : undefined}
      >
        <span class="brass-plaque__rivet brass-plaque__rivet--tl" aria-hidden="true" />
        <span class="brass-plaque__rivet brass-plaque__rivet--tr" aria-hidden="true" />
        <span class="brass-plaque__rivet brass-plaque__rivet--bl" aria-hidden="true" />
        <span class="brass-plaque__rivet brass-plaque__rivet--br" aria-hidden="true" />
        <div class="brass-plaque__head">
          <div>
            {id && <span class="brass-plaque__no">No. {id}</span>}
            <span>{name}</span>
          </div>
          {slot && (
            <span
              class="brass-plaque__no"
              style={{ fontSize: "12px", marginRight: 0, textTransform: "uppercase" }}
            >
              {slot}
            </span>
          )}
        </div>
        <p class="brass-plaque__summary">{summary}</p>
        <p class="brass-plaque__by">{byLine}</p>
      </div>
    </div>
  );
}
