<script lang="ts">
  import { onMount, tick } from 'svelte'
  import type { Screen } from '../state/navStack'
  import { auth } from '../state/auth.svelte'
  import { fullscreen } from '../state/fullscreen.svelte'
  import { library } from '../state/library.svelte'
  import { lyrics } from '../state/lyrics.svelte'
  import { nav } from '../state/nav.svelte'
  import { player } from '../state/player.svelte'
  import { search } from '../state/search.svelte'
  import TabBar from './components/TabBar.svelte'
  import Discover from './screens/Discover.svelte'
  import Library from './screens/Library.svelte'
  import Lyrics from './screens/Lyrics.svelte'
  import Playing from './screens/Playing.svelte'
  import Playlist from './screens/Playlist.svelte'
  import SignIn from './screens/SignIn.svelte'
  import ArtworkScene from './components/ArtworkScene.svelte'

  onMount(() => auth.start())

  // fullscreen follows main (OS / WM exits too); a torn-down UI (dev re-inject) leaves it
  onMount(() => {
    const stop = fullscreen.start()
    return () => {
      stop()
      fullscreen.set(false)
    }
  })

  $effect(() => {
    if (auth.status === 'signed-in') return player.start()
  })

  // the current song's lyrics load as soon as it comes up (the lyrics button knows if there are any)
  $effect(() => {
    if (auth.status === 'signed-in') lyrics.load(player.current)
  })

  // signing out (or in as someone else) starts fresh
  $effect(() => {
    if (auth.status === 'signed-out') {
      library.reset()
      lyrics.reset()
      nav.reset()
      search.clear()
      player.error = undefined
    }
  })

  const screen = $derived(nav.screen)

  // only the lyrics screen is fullscreen: leaving it (back, sign-out) leaves fullscreen too
  $effect(() => {
    if (fullscreen.on && (screen.name !== 'lyrics' || auth.status !== 'signed-in')) fullscreen.set(false)
  })
  /** the playing and lyrics screens sit on the artwork (behind the tabs too) */
  const playing = $derived(screen.name === 'playing' || screen.name === 'lyrics')
  /** lyrics take the whole screen: no tab bar */
  const tabs = $derived(screen.name !== 'lyrics')
  /** the cover's background colour: wash under the artwork scene, cover glow */
  const tint = $derived(playing ? player.colors?.bg : undefined)
  let scroller = $state<HTMLElement>()
  /** scroll position per stack entry: back/tab switch restores it, a new screen starts at the top */
  const scrollTops = new WeakMap<Screen, number>()

  $effect(() => {
    const shown = screen
    player.error = undefined // a playback error belongs to the screen it happened on
    void tick().then(() => {
      if (scroller && shown === nav.screen) scroller.scrollTop = scrollTops.get(shown) ?? 0
    })
  })
</script>

<!-- device frame: graphite bezel (drag handle) around the screen -->
<div class="device" class:fullscreen={fullscreen.on}>
  <div class="screen" class:playing class:ambient={tint !== undefined} style:--ambient-0={tint}>
    {#if playing && player.current?.artwork}<ArtworkScene artwork={player.current.artwork} />{/if}
    {#if auth.status === 'signed-in'}
      <div class="shell">
        {#if tabs}<header><TabBar /></header>{/if}
        <main class:full={!tabs} bind:this={scroller} onscroll={() => scroller && scrollTops.set(screen, scroller.scrollTop)}>
          {#if screen.name === 'playing'}
            <Playing />
          {:else if screen.name === 'lyrics'}
            <Lyrics />
          {:else if screen.name === 'library'}
            <Library />
          {:else if screen.name === 'playlist'}
            {#key screen.playlist.id}
              <Playlist playlist={screen.playlist} />
            {/key}
          {:else}
            <Discover />
          {/if}
        </main>
      </div>
    {:else}
      <SignIn />
    {/if}
  </div>
</div>

<style>
  .device {
    height: 100%;
    padding: var(--size-bezel);
    border-radius: var(--radius-device);
    background: var(--frame-bg);
    box-shadow:
      inset 0 0 0 1px var(--frame-edge),
      inset 0 2px 1px var(--frame-highlight);
    -webkit-app-region: drag;
  }
  .screen {
    position: relative;
    height: 100%;
    overflow: hidden;
    border-radius: calc(var(--radius-device) - var(--size-bezel));
    /* the screen paints the base colour itself: a tinted child would leave a seam of this
       background along the rounded corners */
    background-color: var(--bg);
    box-shadow: 0 0 0 1px var(--frame-screen-edge);
    -webkit-app-region: no-drag;
  }
  /* fullscreen: no bezel or rounded screen, the artwork scene covers the whole display */
  .device.fullscreen {
    padding: 0;
    border-radius: 0;
    background: none;
    box-shadow: none;
    -webkit-app-region: no-drag;
  }
  .device.fullscreen .screen {
    border-radius: 0;
    box-shadow: none;
  }
  .device.fullscreen main {
    padding: 0;
  }
  /* playing: translucent surfaces so the artwork colour shows through */
  .screen.playing {
    --text-secondary: color-mix(in srgb, var(--text) 58%, transparent);
    --bg-grouped: color-mix(in srgb, var(--text) 7%, transparent);
    --bg-selected: color-mix(in srgb, var(--text) 24%, transparent);
    --shadow-selected: none;
    --track: color-mix(in srgb, var(--text) 16%, transparent);
    --progress: var(--text);
  }
  /* the artwork's background as a wash, darkened enough for white text */
  .screen.ambient {
    background-color: color-mix(in oklab, oklch(from var(--ambient-0) min(l, 0.4) c h) var(--ambient-base-mix), var(--bg));
  }
  .shell {
    position: relative;
    height: 100%;
    display: flex;
    flex-direction: column;
  }
  header {
    flex: none;
    padding: var(--space-3) var(--space-4) 0;
    -webkit-app-region: drag;
  }
  main {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: var(--space-1) var(--space-4) var(--space-3);
    scrollbar-width: none;
  }
  /* no tab bar above: room at the top instead */
  main.full {
    padding-top: var(--space-3);
  }
</style>
