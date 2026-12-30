import { useState } from "preact/hooks";
import { audio } from "../lib/audio";
import type { WikiItem } from "../lib/types";
import { formatChangeEntry, formatMoney, wiki } from "../lib/wikiData";
import JukeboxPlayer from "./JukeboxPlayer";
import SpriteStrip from "./SpriteStrip";

const LOOKS = wiki.items.filter((i) => i.slot === "look");
const PARTS = wiki.items
  .filter((i) => i.slot === "part")
  .sort((a, b) => a.name.localeCompare(b.name));

const FILED_GROUPS: Array<{ title: string; slot: WikiItem["slot"] }> = [
  { title: "Luggage", slot: "luggage" },
  { title: "Events", slot: "event" },
  { title: "House rules", slot: "rule" },
  { title: "Fixes", slot: "fix" },
];

function ItemVisual({ item, large = false }: { item: WikiItem; large?: boolean }) {
  const media = item.media;
  if (media?.kind === "strip") {
    const scale = large
      ? media.frame[1] <= 24 ? 3 : 1.5
      : media.frame[1] <= 20 ? 2.5 : 0.85;
    return (
      <SpriteStrip
        src={media.src}
        frame={media.frame}
        ms={media.ms}
        first={media.first}
        count={media.count}
        sheetWidth={media.sheetWidth}
        sheetHeight={media.sheetHeight}
        scale={scale}
        alt={item.name}
      />
    );
  }
  if (media?.kind === "portrait") {
    return <img src={media.src} alt={item.name} width={96} height={128} />;
  }
  return <span aria-hidden="true">♪</span>;
}

export default function OfficeShowcase() {
  const [lookId, setLookId] = useState<string>("standard");
  const [partId, setPartId] = useState<string>(PARTS[0]?.id ?? "");

  const activeLook = LOOKS.find((i) => i.id === lookId) ?? null;
  const activePart = PARTS.find((i) => i.id === partId) ?? PARTS[0];

  const baseLobby = wiki.items.find((i) => i.id === "F01")?.media;
  const roomSrc =
    activeLook?.media?.kind === "look" && activeLook.media.roomSrc
      ? activeLook.media.roomSrc
      : baseLobby?.kind === "room"
        ? baseLobby.src
        : "/assets/rooms/F01.webp";
  const carSrc =
    activeLook?.media?.kind === "look" && activeLook.media.carSrc
      ? activeLook.media.carSrc
      : "/assets/made/car/wood.png";

  const partEffects = activePart
    ? Object.entries(activePart.change).map(([k, v]) => formatChangeEntry(k, v))
    : [];
  const baseGlide =
    (wiki.tuning.lift.speed * wiki.tuning.lift.speed) / (2 * wiki.tuning.lift.coast);
  const turboSpeed = wiki.tuning.lift.speed * (activePart?.change["lift.speed"] ?? 1);
  const turboCoast = wiki.tuning.lift.coast * (activePart?.change["lift.coast"] ?? 1);
  const turboGlide = (turboSpeed * turboSpeed) / (2 * turboCoast);

  return (
    <div>
      <section class="office-bench" aria-label="Maintenance bench">
        <div class="bench-col">
          <h2>Lift &amp; lobby look</h2>
          <div class="look-preview">
            <img class="look-car" src={carSrc} alt={activeLook ? `${activeLook.name} car` : "Standard wooden car"} />
            <img class="look-room" src={roomSrc} width={768} height={128} alt={activeLook ? `${activeLook.name} lobby` : "Standard lobby"} />
          </div>
          <div class="bench-tabs" role="group" aria-label="Choose hotel look">
            <button
              type="button"
              class="bench-tab"
              aria-pressed={lookId === "standard"}
              onClick={() => {
                audio.play("choose");
                setLookId("standard");
              }}
            >
              Standard
            </button>
            {LOOKS.map((look) => (
              <button
                key={look.id}
                type="button"
                class="bench-tab"
                aria-pressed={lookId === look.id}
                onClick={() => {
                  audio.play("choose");
                  setLookId(look.id);
                }}
              >
                {look.name}
              </button>
            ))}
          </div>
          <p style={{ fontSize: "15px", color: "#dfd8ec", lineHeight: 1.45 }}>
            {activeLook ? activeLook.rule : "The standard wooden cab and bright lobby. Switch looks to preview seasonal skins."}
          </p>
          {activeLook && (
            <div class="bench-links">
              <a href={"/item/" + activeLook.id}>Open {activeLook.name} ({activeLook.id})</a>
              <a href={"/front-desk?code=" + activeLook.id}>Front Desk</a>
            </div>
          )}
        </div>

        <div class="bench-col">
          <h2>Lift parts</h2>
          <div class="bench-tabs" role="group" aria-label="Inspect lift parts">
            {PARTS.map((part) => (
              <button
                key={part.id}
                type="button"
                class="bench-tab"
                aria-pressed={activePart?.id === part.id}
                onClick={() => {
                  audio.play("choose");
                  setPartId(part.id);
                }}
              >
                {part.name}
              </button>
            ))}
          </div>

          {activePart && (
            <div class="bench-part-detail">
              <div class="bench-sprite">
                <ItemVisual item={activePart} large />
              </div>
              <div class="bench-part-body">
                <div class="bench-part-head">
                  <a href={"/item/" + activePart.id}>{activePart.name}</a>
                  {activePart.price !== null && <strong>{formatMoney(activePart.price)}</strong>}
                </div>
                <p>{activePart.rule}</p>
                {partEffects.length > 0 && (
                  <ul class="bench-effects">
                    {partEffects.map((eff) => (
                      <li key={eff.label}>{eff.label}: {eff.detail}</li>
                    ))}
                    {activePart.id === "F22" && (
                      <li>Glide from full speed: {baseGlide.toFixed(2)} → {turboGlide.toFixed(2)} floors</li>
                    )}
                  </ul>
                )}
                <div class="bench-links">
                  <a href={"/item/" + activePart.id}>Wiki ({activePart.id})</a>
                  <a href={"/front-desk?code=" + activePart.id}>Front Desk</a>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      <div class="office-files">
        {FILED_GROUPS.map(({ title, slot }) => {
          const items = wiki.items
            .filter((i) => i.slot === slot)
            .sort((a, b) => a.name.localeCompare(b.name));
          if (items.length === 0) return null;
          return (
            <section class="file-group" key={slot}>
              <h2>{title}</h2>
              <div class="file-list">
                {items.map((item) => (
                  <a key={item.id} href={"/item/" + item.id} class="file-row">
                    <span class="file-icon">
                      <ItemVisual item={item} />
                    </span>
                    <span class="file-main">
                      <strong>{item.name}</strong>
                      <p>{item.rule}</p>
                    </span>
                    <span class="file-meta">
                      {item.price !== null && <span class="file-price">{formatMoney(item.price)}</span>}
                      <span class="file-code">{item.id}</span>
                    </span>
                  </a>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <aside class="office-jukebox-bar needs-js" aria-label="Hotel jukebox">
        <JukeboxPlayer />
        <p class="office-jukebox-note">
          Plays on click only. <a href="/item/F32">Night Tune (F32)</a>
        </p>
      </aside>
    </div>
  );
}
