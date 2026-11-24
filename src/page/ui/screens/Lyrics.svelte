<script lang="ts">
  import { fullscreen } from '../../state/fullscreen.svelte'
  import { fullScreenKey } from '../../state/fullscreenKeys'
  import { lyrics } from '../../state/lyrics.svelte'
  import { nav } from '../../state/nav.svelte'
  import { player } from '../../state/player.svelte'
  import Artwork from '../components/Artwork.svelte'
  import BackLink from '../components/BackLink.svelte'
  import LyricsView from '../components/LyricsView.svelte'
  import ProgressBar from '../components/ProgressBar.svelte'
  import Status from '../components/Status.svelte'
  import Transport from '../components/Transport.svelte'

  /** px: the small cover next to the title */
  const ART_SIZE = 44
  /** px: image resolution for the fullscreen cover (its column is at most 600px wide) */
  const FULL_ART_SIZE = 600

  /** `f` toggles fullscreen, `Esc` leaves it (captured before Apple's page shortcuts see them) */
  function onKey(e: KeyboardEvent): void {
    if (!fullscreen.available || e.repeat) return
    const target = e.composedPath()[0]
    const inField =
      (target instanceof HTMLInputElement && target.type !== 'range') ||
      target instanceof HTMLTextAreaElement ||
      (target instanceof HTMLElement && target.isContentEditable)
    const action = fullScreenKey({ ...pick(e), inField }, fullscreen.on)
    if (!action) return
    e.preventDefault()
    e.stopPropagation()
    if (action === 'exit') fullscreen.set(false)
    else fullscreen.toggle()
  }

  const pick = ({ key, ctrlKey, metaKey, altKey }: KeyboardEvent) => ({ key, ctrlKey, metaKey, altKey })
</script>

<svelte:window onkeydowncapture={onKey} />

{#snippet controls(song: NonNullable<typeof player.current>)}
  <ProgressBar
    time={player.time}
    duration={player.duration || song.durationMs / 1000}
    disabled={player.duration <= 0}
    onseek={(t) => player.seek(t)}
  />
  <Transport
    playing={player.playing}
    onprevious={() => player.previous()}
    ontoggle={() => player.toggle()}
    onnext={() => player.next()}
  />
  {#if player.error}<p class="error">{player.error}</p>{/if}
{/snippet}

<!-- one section for both layouts, so the lyrics view (scroll, user mode) survives the toggle -->
<section class:full={fullscreen.on} class:small={!fullscreen.on}>
  {#if fullscreen.on}
    <!-- apple's expanded lyrics view: cover + controls on the left, lyrics on the right -->
    <button class="exit" aria-label="Exit full screen" title="Exit full screen (Esc)" onclick={() => fullscreen.set(false)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6" /></svg>
    </button>
    {#if player.current}
      {@const song = player.current}
      <div class="side">
        <div class="cover">
          <!-- apple's "radiosity": a blurred, saturated copy glowing under the cover -->
          <div class="glow" aria-hidden="true"><Artwork src={song.artwork} size={FULL_ART_SIZE} radius="0" fluid /></div>
          <Artwork src={song.artwork} size={FULL_ART_SIZE} radius="var(--radius-full-art)" fluid />
        </div>
        <div class="info">
          <h1 title={song.title}>{song.title}</h1>
          <p title={song.artist}>{song.artist}</p>
        </div>
        <div class="controls">{@render controls(song)}</div>
      </div>
    {/if}
  {:else}
    <div class="top">
      <div class="row">
        <BackLink label="Now Playing" onclick={() => nav.back()} />
        {#if fullscreen.available}
          <button class="expand" aria-label="Full screen" title="Full screen (F)" onclick={() => fullscreen.set(true)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9V3h6M21 9V3h-6M3 15v6h6M21 15v6h-6" /></svg>
          </button>
        {/if}
      </div>
      {#if player.current}
        {@const song = player.current}
        <div class="song">
          <Artwork src={song.artwork} size={ART_SIZE} />
          <div class="info">
            <h1 title={song.title}>{song.title}</h1>
            <p title={song.artist}>{song.artist}</p>
          </div>
        </div>
      {/if}
    </div>
  {/if}

  <div class="body">
    {#if !player.current}
      <Status message="Nothing playing" />
    {:else if lyrics.status === 'ready' && lyrics.lyrics}
      {#key lyrics.lyrics}<LyricsView lyrics={lyrics.lyrics} />{/key}
    {:else if lyrics.status === 'error'}
      <Status message="Couldn't load lyrics." retry={() => lyrics.retry()} />
    {:else if lyrics.status === 'none'}
      <Status message="No lyrics for this song" />
    {:else}
      <Status loading />
    {/if}
  </div>

  {#if !fullscreen.on && player.current}
    <div class="bottom">{@render controls(player.current)}</div>
  {/if}
</section>

<style>
  .small {
    height: 100%;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  .top {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-2);
  }
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
  }
  .expand,
  .exit {
    display: grid;
    place-items: center;
    padding: var(--space-1);
    border: 0;
    background: none;
    color: var(--text-secondary);
    cursor: pointer;
  }
  .expand:hover,
  .exit:hover {
    color: var(--text);
  }
  .expand svg,
  .exit svg {
    width: 14px;
    height: 14px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .song {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    width: 100%;
    min-width: 0;
  }
  .info {
    min-width: 0;
  }
  h1,
  .info p {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  h1 {
    font-size: var(--text-button);
    font-weight: var(--weight-bold);
    line-height: 1.3;
  }
  .info p {
    color: var(--text-secondary);
  }
  .small .body {
    flex: 1;
    min-height: 0;
    /* the view spans the screen so blur and glow aren't clipped; it pads its lines back in */
    margin: 0 calc(-1 * var(--space-4));
  }
  .bottom {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  .error {
    text-align: center;
    color: var(--accent);
  }

  /* fullscreen: apple's values (docs/lyrics.md, "fullscreen"), stepping up with the screen width */
  .full {
    --text-lyric: 28px;
    --lyric-line-height: 1.2142857;
    --text-lyric-background: calc(var(--text-lyric) * 0.64);
    --tracking-lyric: -0.018em;
    --space-lyric: 34px;
    --lyric-current-scale: 1.05;
    --lyric-overbleed: 5%;
    --lyric-dim: var(--lyric-dim-fullscreen);
    --lyric-hover: var(--text-secondary-fullscreen);
    --lyric-mask: 80px;
    --lyric-mask-user: 80px;
    --lyric-current-top: 80px;
    --lyric-start: 80px;
    --size-lyric-dot: calc(var(--text-lyric) * 0.3);
    --radius-full-art: 8px;
    --text-small: 12px;
    --progress-height: 4px;
    --progress-thumb: 12px;
    --size-skip-icon: 44px;
    --size-play-icon: 52px;
    position: relative;
    height: 100%;
    display: grid;
    grid-template-columns: 32vw 40vw;
    justify-content: space-between;
    padding: 0 10vw;
  }
  @media (min-width: 1320px) {
    .full {
      --text-lyric: 38px;
      --lyric-line-height: 1.2105263;
      --text-lyric-background: calc(var(--text-lyric) * 0.5);
      --space-lyric: 42px;
      --radius-full-art: 10px;
    }
  }
  @media (min-width: 1680px) {
    .full {
      --text-lyric: 50px;
      --lyric-line-height: 1.2;
      --space-lyric: 54px;
      --radius-full-art: 12px;
      grid-template-columns: 31vw 38vw;
      padding: 0 12vw;
    }
  }
  @media (min-width: 2000px) {
    .full {
      --text-lyric: 72px;
      --lyric-line-height: 1.1947644;
      --space-lyric: 82px;
      --radius-full-art: 18px;
      grid-template-columns: 30vw 38vw;
      padding: 0 13vw;
    }
  }
  .exit {
    position: absolute;
    top: 0;
    left: 0;
    z-index: 1;
    margin: 16px 20px 10px;
  }
  .exit svg {
    width: 18px;
    height: 18px;
  }
  .side {
    grid-column: 1;
    place-self: center;
    width: 100%;
    max-width: 600px;
    margin-top: 20px;
    display: flex;
    flex-direction: column;
  }
  .cover {
    position: relative;
  }
  .cover :global(.art) {
    position: relative;
  }
  .glow {
    position: absolute;
    inset: 0;
    transform: scale(0.92);
    transform-origin: bottom center;
    box-shadow: var(--shadow-radiosity);
    filter: blur(20px) saturate(2);
    opacity: 0.4;
  }
  .full .info {
    padding-top: 22px;
    min-height: 55px;
  }
  .full h1,
  .full .info p {
    font-size: 17px;
    font-weight: 700;
    line-height: 1.2941176;
  }
  .full .info p {
    color: var(--text-secondary-fullscreen);
  }
  .controls {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    padding-top: var(--space-4);
  }
  .full .body {
    grid-column: 2;
    align-self: center;
    height: 80%;
    min-height: 0;
    min-width: 0;
  }
</style>
