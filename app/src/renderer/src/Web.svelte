<script lang="ts">
  // The Web panel (M28): a page the player keeps at hand while playing, an address on the web or a page or PDF of the PC,
  // with the bar chosen on the preview of M28-F1: Pages (the saved ones, a file, save this one), back, forward, reload,
  // the address, the star, the browser. Its page lives in a webview that never moves, because a webview moved in the
  // page loads its page again and the frame moves every panel's node (M28-F1): it waits in a layer over the window, laid
  // each time on the rectangle of its spot in the panel and hidden while the panel is not on show. Settings, the popups
  // and the menus of the app go over it; while a tab is dragged in Edit layout a picture of the page stands in its spot,
  // so the drop zones of the frame show (the rest of Edit layout the page stays alive: it is browsed and resized). On a phone the saved pages on the web are links, each opening in a tab of its own.
  import { onMount, untrack } from 'svelte'
  import { t } from '../../shared/i18n'
  import { kindOf, nameFor, onTheWeb, typedUrl, WEB_PARTITION, webUrl, type WebKept, type WebPage } from '../../shared/web-pages'
  import { frame } from './frame.svelte'
  import { webAsked } from './wowhead.svelte'
  import Glyph from './Glyph.svelte'
  import { inApp } from './web'

  let { kept }: { kept?: WebKept } = $props()

  type Guest = HTMLElement & {
    src: string
    canGoBack(): boolean
    canGoForward(): boolean
    goBack(): void
    goForward(): void
    reload(): void
    getTitle(): string
    capturePage(): Promise<{ toDataURL(): string }>
  }

  // The pages saved: as the computer keeps them, until changed here (the computer tells it back a moment later).
  let changed = $state<WebPage[] | null>(null)
  const pages = $derived(changed ?? kept?.pages ?? [])
  // The page open, its title, the way back and forward, still loading, failed.
  let at = $state<string | null>(null)
  let title = $state('')
  let back = $state(false)
  let forward = $state(false)
  let failed = $state(false)
  const saved = $derived(!!at && pages.some((p) => p.url === at))
  // The address field: written in, what is written, and whether it is no address.
  let writing = $state(false)
  let typed = $state('')
  let wrong = $state(false)
  let menu = $state(false)
  let pagesButton: HTMLButtonElement | undefined = $state()
  let spot: HTMLDivElement | undefined = $state()
  // The page as a picture, in its spot while a tab or a block is dragged in Edit layout (M28-F4: a picture for the whole of
  // Edit layout stayed as it was while the page went on to another address, and did not follow a new size).
  let picture = $state<string | null>(null)
  let dragging = $state(false)

  let layer: HTMLDivElement | undefined
  let guest: Guest | undefined

  const shown = (url: string): string => {
    const kind = kindOf(url)
    return kind.kind === 'web' ? kind.host : decodeURIComponent(new URL(url).pathname.split('/').pop() ?? '')
  }
  const kindText = (url: string): string => {
    const kind = kindOf(url)
    return kind.kind === 'web' ? kind.host : kind.kind === 'pdf' ? t('app.webPanel.kindPdf') : t('app.webPanel.kindPage')
  }

  // Kept half a second after the last change: a page that goes from address to address is written once.
  let keeping = 0
  function keep(): void {
    clearTimeout(keeping)
    keeping = window.setTimeout(() => void window.twinmap.setWeb({ pages: $state.snapshot(pages), ...(at ? { last: at } : {}) }), 500)
  }

  // The webview, made with the first page and never moved after.
  function made(url: string): Guest {
    if (guest) return guest
    layer = document.createElement('div')
    layer.className = 'web-layer'
    const view = document.createElement('webview') as Guest
    view.setAttribute('partition', WEB_PARTITION)
    view.setAttribute('plugins', '') // the PDF viewer of Chromium
    view.setAttribute('allowpopups', '') // a link that opens a window opens in the panel (main/index.ts, guardWeb)
    view.setAttribute('src', url)
    const moved = (): void => {
      back = view.canGoBack()
      forward = view.canGoForward()
    }
    view.addEventListener('did-navigate', (e) => {
      at = (e as unknown as { url: string }).url
      failed = false
      moved()
      keep()
    })
    view.addEventListener('did-navigate-in-page', (e) => {
      const { url, isMainFrame } = e as unknown as { url: string; isMainFrame: boolean }
      if (!isMainFrame) return
      at = url
      moved()
      keep()
    })
    view.addEventListener('page-title-updated', (e) => (title = (e as unknown as { title: string }).title))
    view.addEventListener('did-stop-loading', moved)
    view.addEventListener('did-fail-load', (e) => {
      const { errorCode, isMainFrame } = e as unknown as { errorCode: number; isMainFrame: boolean }
      if (isMainFrame && errorCode !== -3) failed = true // -3: left for another page
    })
    layer.append(view)
    document.body.append(layer)
    guest = view
    return view
  }

  function open(url: string | null): void {
    menu = false
    if (!url) return void (wrong = true)
    writing = wrong = failed = false
    title = ''
    at = url
    const view = guest
    if (view) view.src = url
    else made(url)
    keep()
  }

  function write(): void {
    typed = at ?? ''
    wrong = false
    writing = true
  }
  // The field written in at once, its address chosen, when the player clicked the page's name to write another.
  const focusIf = (node: HTMLInputElement, on: boolean): void => {
    if (on) (node.focus(), node.select())
  }

  async function file(): Promise<void> {
    menu = false
    const url = await window.twinmap.pickWebFile()
    if (url) open(url)
  }

  function star(): void {
    if (!at) return
    changed = saved ? pages.filter((p) => p.url !== at) : [...pages, { name: nameFor(at, title || guest?.getTitle()), url: at }]
    keep()
  }

  // The layer on the spot, or hidden: the spot in a tab behind, in the stash, in a workspace not open, or no page yet.
  function place(): void {
    if (!layer) return
    const seen = !!spot?.isConnected && !spot.closest('[inert]') && !picture
    const r = seen ? spot!.getBoundingClientRect() : null
    if (!r || r.width < 2 || r.height < 2) return void (layer.style.display = 'none')
    Object.assign(layer.style, { display: 'block', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` })
  }
  // Looked at again after the frame lays the panels out or shows another tab, after a page is opened, and as the edit of
  // the layout starts and ends; and whenever the spot changes size or the window does.
  $effect(() => {
    void frame.laid
    void frame.open
    void at
    void picture
    void spot
    const next = requestAnimationFrame(place)
    return () => cancelAnimationFrame(next)
  })
  $effect(() => {
    if (!spot) return
    const seen = new ResizeObserver(() => requestAnimationFrame(place))
    seen.observe(spot)
    return () => seen.disconnect()
  })
  // A drag in Edit layout: the page as a picture, so the drop zones of the frame show over it.
  $effect(() => {
    if (!frame.editing || !dragging || !at) return void (picture = null)
    const view = untrack(() => guest)
    void view?.capturePage().then((image) => {
      if (frame.editing && dragging) picture = image.toDataURL()
    })
  })

  // A page asked of the panel from elsewhere: Open on Wowhead (M28-F3).
  let answered = 0
  $effect(() => {
    const { n, url } = webAsked
    if (n === answered || !inApp) return
    answered = n
    untrack(() => open(webUrl(url)))
  })

  // The page open last, once the computer tells what was kept.
  let begun = false
  $effect(() => {
    if (begun || !kept || !inApp) return
    begun = true
    const last = webUrl(kept.last)
    if (last) untrack(() => open(last))
  })

  onMount(() => {
    const again = (): void => place()
    const drag = (on: boolean) => (): void => void (dragging = on)
    const start = drag(true), end = drag(false)
    addEventListener('resize', again)
    // HTML5 drags of the page: the tabs of the frame and the handles of Now's blocks (a drag in the webview's own page stays there).
    addEventListener('dragstart', start, true)
    addEventListener('dragend', end, true)
    addEventListener('drop', end, true)
    return () => {
      removeEventListener('resize', again)
      removeEventListener('dragstart', start, true)
      removeEventListener('dragend', end, true)
      removeEventListener('drop', end, true)
      clearTimeout(keeping)
      layer?.remove()
    }
  })

  // The menu of Pages goes to the body, over the page's layer (the panel is a stacking context of its own, under it).
  function portal(node: HTMLElement): { destroy(): void } {
    document.body.append(node)
    const r = pagesButton?.getBoundingClientRect()
    if (r) Object.assign(node.style, { left: `${r.left}px`, top: `${r.bottom + 4}px` })
    const shut = (e: PointerEvent): void => {
      if (!node.contains(e.target as Node) && !pagesButton?.contains(e.target as Node)) menu = false
    }
    const esc = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') menu = false
    }
    addEventListener('pointerdown', shut, true)
    addEventListener('keydown', esc)
    return {
      destroy: () => {
        removeEventListener('pointerdown', shut, true)
        removeEventListener('keydown', esc)
        node.remove()
      },
    }
  }
</script>

<div class="webpanel">
  {#if inApp}
    <div class="bar">
      <button class="pages" bind:this={pagesButton} aria-haspopup="menu" aria-expanded={menu} class:on={menu} onclick={() => (menu = !menu)}>
        <Glyph name="lines" />{t('app.webPanel.pages')}<Glyph name="menu" />
      </button>
      <button class="icon" title={t('app.webPanel.back')} aria-label={t('app.webPanel.back')} disabled={!back} onclick={() => guest?.goBack()}><Glyph name="back" /></button>
      <button class="icon" title={t('app.webPanel.forward')} aria-label={t('app.webPanel.forward')} disabled={!forward} onclick={() => guest?.goForward()}><Glyph name="forward" /></button>
      <button class="icon" title={t('app.webPanel.reload')} aria-label={t('app.webPanel.reload')} disabled={!at} onclick={() => (failed = false, guest?.reload())}><Glyph name="reload" /></button>
      {#if writing || !at}
        <input
          class="field"
          use:focusIf={writing}
          aria-label={t('app.webPanel.address')}
          placeholder={t('app.webPanel.addressHint')}
          spellcheck="false"
          autocomplete="off"
          bind:value={typed}
          onfocus={() => (writing = true)}
          onblur={() => ((writing = false), (wrong = false))}
          onkeydown={(e) => {
            if (e.key === 'Enter') open(typedUrl(typed))
            if (e.key === 'Escape') e.currentTarget.blur()
          }}
        />
      {:else}
        <button class="field shown" aria-label={t('app.webPanel.address')} title={at} onclick={write}>
          <span class="name">{title || shown(at)}</span>{#if title && title !== shown(at)}<span class="host">· {shown(at)}</span>{/if}
        </button>
      {/if}
      <button class="icon" class:on={saved} title={saved ? t('app.webPanel.unsave') : t('app.webPanel.save')} aria-label={saved ? t('app.webPanel.unsave') : t('app.webPanel.save')} aria-pressed={saved} disabled={!at} onclick={star}><Glyph name="star" /></button>
      <button class="icon" title={t('app.webPanel.outside')} aria-label={t('app.webPanel.outside')} disabled={!at} onclick={() => at && window.twinmap.openWebOutside(at)}><Glyph name="outside" /></button>
    </div>
    {#if wrong}<p class="notice" role="status">{t('app.webPanel.notAddress')}</p>{/if}
    {#if failed}<p class="notice" role="status">{t('app.webPanel.failed')}</p>{/if}
    {#if at}
      <div class="spot" bind:this={spot}>{#if picture}<img src={picture} alt="" />{/if}</div>
    {:else}
      <div class="empty">
        <h3>{t('app.top.web')}</h3>
        <p>{t('app.webPanel.intro')}</p>
        <button class="btn" onclick={file}>{t('app.webPanel.openFile')}</button>
        <h4>{t('app.webPanel.saved')}</h4>
        {#if pages.length}
          <ul>
            {#each pages as page (page.url)}
              <li><button onclick={() => open(page.url)}><Glyph name={kindOf(page.url).kind === 'web' ? 'outside' : 'file'} /><span class="name">{page.name}</span><span class="kind">{kindText(page.url)}</span></button></li>
            {/each}
          </ul>
        {:else}
          <p>{t('app.webPanel.noneSaved')}</p>
        {/if}
      </div>
    {/if}
    {#if menu}
      <div class="menu" role="menu" aria-label={t('app.webPanel.saved')} use:portal>
        {#each pages as page (page.url)}
          <button role="menuitem" class:on={page.url === at} onclick={() => open(page.url)}><Glyph name={kindOf(page.url).kind === 'web' ? 'outside' : 'file'} /><span class="name">{page.name}</span><span class="kind">{kindText(page.url)}</span></button>
        {/each}
        {#if pages.length}<hr />{/if}
        <button role="menuitem" onclick={file}><Glyph name="file" />{t('app.webPanel.openFile')}</button>
        {#if at && !saved}<button role="menuitem" onclick={() => ((menu = false), star())}><Glyph name="star" />{t('app.webPanel.save')}</button>{/if}
      </div>
    {/if}
  {:else}
    {@const web = onTheWeb(pages)}
    <div class="empty">
      <h3>{t('app.top.web')}</h3>
      <p>{web.length ? t('app.webPanel.phoneIntro') : t('app.webPanel.phoneNone')}</p>
      {#if web.length}
        <ul>
          {#each web as page (page.url)}
            <li><a href={page.url} target="_blank" rel="noopener noreferrer"><Glyph name="outside" /><span class="name">{page.name}</span><span class="kind">{kindText(page.url)}</span></a></li>
          {/each}
        </ul>
      {/if}
    </div>
  {/if}
</div>

<style>
  .webpanel {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    background: var(--stone-900);
  }
  .bar {
    display: flex;
    flex: none;
    align-items: center;
    gap: 2px;
    height: 38px;
    padding: 0 6px;
    background: var(--stone-950);
    border-bottom: 1px solid var(--bronze-600);
  }
  .bar button {
    border: 0;
    border-radius: 4px;
    background: none;
    color: var(--nav-rest);
    cursor: pointer;
  }
  .bar button:hover:not(:disabled),
  .bar button.on {
    color: var(--gold);
    background: #ffffff10;
  }
  .bar button:disabled {
    opacity: 0.4;
    cursor: default;
  }
  .icon {
    display: grid;
    flex: none;
    place-content: center;
    width: 30px;
    height: 30px;
  }
  .pages {
    display: flex;
    flex: none;
    align-items: center;
    gap: 5px;
    height: 30px;
    padding: 0 8px;
    font: var(--t-label);
  }
  .field {
    flex: 1;
    min-width: 60px;
    height: 26px;
    margin: 0 4px;
    padding: 0 9px;
    border: 1px solid var(--bronze-700) !important;
    border-radius: 4px;
    background: #0009 !important;
    color: var(--text) !important;
    font: 400 14px/18px var(--font);
  }
  .field:focus {
    border-color: var(--gold-pale) !important;
    outline: none;
  }
  .field::placeholder {
    color: var(--text-dim);
  }
  .shown {
    display: flex;
    align-items: center;
    gap: 6px;
    overflow: hidden;
    white-space: nowrap;
    text-align: left;
    cursor: text !important;
  }
  .shown .name {
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .shown .host {
    flex: none;
    color: var(--text-dim);
  }
  .notice {
    flex: none;
    margin: 0;
    padding: 6px 12px;
    background: var(--stone-800);
    border-bottom: 1px solid var(--bronze-700);
    color: var(--text);
    font: 400 14px/18px var(--font);
  }
  .spot {
    flex: 1;
    min-height: 0;
    overflow: hidden;
    background: #fff;
  }
  .spot img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: none;
    object-position: 0 0;
  }
  .empty {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
    padding: 24px 22px;
    overflow: auto;
    background: var(--grain), var(--stone-900);
    color: var(--text);
    font: 400 15px/20px var(--font);
  }
  .empty h3 {
    margin: 0;
    font: 400 22px/26px var(--display);
    color: var(--gold);
    text-shadow: 0 1px 0 #000;
  }
  .empty h4 {
    margin: 6px 0 0;
    font: var(--t-label);
    color: var(--nav-rest);
  }
  .empty p {
    max-width: 440px;
    margin: 0;
    color: var(--text-dim);
  }
  .empty ul {
    align-self: stretch;
    max-width: 460px;
    margin: 0;
    padding: 0;
    list-style: none;
    border-top: 1px solid var(--bronze-700);
  }
  .empty li {
    border-bottom: 1px solid var(--bronze-700);
  }
  .empty li > button,
  .empty li > a,
  .menu button {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 8px 4px;
    border: 0;
    background: none;
    color: var(--text);
    font: 400 15px/19px var(--font);
    text-align: left;
    text-decoration: none;
    cursor: pointer;
  }
  .empty li > button:hover,
  .empty li > a:hover {
    color: var(--gold);
  }
  .name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .kind {
    flex: none;
    margin-left: auto;
    color: var(--text-dim);
    font-size: 13px;
  }
  .menu {
    position: fixed;
    z-index: 3500;
    min-width: 250px;
    max-width: 380px;
    padding: 6px;
    border: 2px solid var(--float-edge);
    border-radius: 7px;
    background: var(--grain), var(--float);
    box-shadow:
      0 0 0 1px #000,
      0 6px 16px #000000b3;
  }
  .menu button {
    padding: 6px 8px;
    border-radius: 4px;
  }
  .menu button:hover,
  .menu button.on {
    background: #ffffff14;
    color: var(--gold);
  }
  .menu hr {
    margin: 5px 2px;
    border: 0;
    border-top: 1px solid var(--bronze-700);
  }
  /* The page's layer, in the body: over the panels (stacking contexts of their own), under the popups, menus and windows
   * of the app. Laid on the spot by place(). */
  :global(.web-layer) {
    position: fixed;
    z-index: 5;
    display: none;
    background: #fff;
  }
  :global(.web-layer > webview) {
    display: flex;
    width: 100%;
    height: 100%;
  }
</style>
