/** Preact twin of WikiIcon.astro for interactive portal & unified search cards. */
import type { WikiIconSpec } from "../lib/encyclopedia";
import { PIXEL_SYMBOL_PATHS } from "../lib/wikiIcons";
import { inkOnHex, wiki } from "../lib/wikiData";

interface Props {
  icon: WikiIconSpec;
  size?: "sm" | "md" | "lg";
}

export default function WikiIconView({ icon, size = "sm" }: Props) {
  const px = size === "sm" ? 20 : size === "lg" ? 44 : 28;

  if (icon.kind === "trait") {
    const def = wiki.traits.traits[icon.trait];
    const bg = def ? `#${def.color}` : "#f4f1ff";
    const ink = inkOnHex(bg);
    const hasSprite = icon.trait !== "plain";
    return (
      <span class={`wiki-icon wiki-icon--${size}`} aria-hidden="true">
        <span class="wiki-icon__trait" style={{ background: bg, color: ink }}>
          {hasSprite ? (
            <span
              class="wiki-icon__trait-glyph"
              style={{
                backgroundColor: ink,
                maskImage: `url('/assets/made/traits/${icon.trait}.png')`,
                WebkitMaskImage: `url('/assets/made/traits/${icon.trait}.png')`,
              }}
            />
          ) : (
            <span class="wiki-icon__trait-dot" style={{ background: ink }} />
          )}
        </span>
      </span>
    );
  }

  if (icon.kind === "image") {
    return (
      <span class={`wiki-icon wiki-icon--${size}`} aria-hidden="true">
        <img class="wiki-icon__img" src={icon.src} alt="" loading="lazy" />
      </span>
    );
  }

  if (icon.kind === "strip") {
    const [fw, fh] = icon.frame;
    const scale = Math.max(1, Math.min(3, Math.floor((px * 0.95) / Math.max(fw, fh)) || 1));
    const first = icon.first ?? 0;
    return (
      <span class={`wiki-icon wiki-icon--${size}`} aria-hidden="true">
        <span
          class="wiki-icon__strip"
          style={{
            width: `${fw * scale}px`,
            height: `${fh * scale}px`,
            backgroundImage: `url('${icon.src}')`,
            backgroundSize: `${icon.sheetWidth * scale}px ${icon.sheetHeight * scale}px`,
            backgroundPosition: `${-(first * fw * scale)}px 0`,
          }}
        />
      </span>
    );
  }

  return (
    <span class={`wiki-icon wiki-icon--${size}`} aria-hidden="true">
      <svg
        class="wiki-icon__svg"
        viewBox="0 0 16 16"
        width={px}
        height={px}
        fill={icon.color ?? "currentColor"}
      >
        <path d={PIXEL_SYMBOL_PATHS[icon.symbol]} />
      </svg>
    </span>
  );
}
