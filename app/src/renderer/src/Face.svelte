<script lang="ts">
  // The face of the player's character, a row of Settings under the arrow: a button that asks Blizzard for it, through our
  // server, once the player has said yes to what leaves the computer; then when it came, with a button to ask again after a
  // change at the barber, and one to throw it away. Nothing is asked but by a press here.
  import { onMount } from 'svelte'
  import Glyph from './Glyph.svelte'
  import { ago } from '../../shared/characters'
  import { day, t } from '../../shared/i18n'
  import { LOOK_KEPT, LOOK_REGIONS, type KeptLook, type LookFailure } from '../../shared/player-look'

  let { who, region, kept }: { who: string; region: string | null; kept?: KeptLook } = $props()

  let dialog: HTMLDialogElement
  let asking = $state(false), failed = $state<LookFailure | null>(null), now = $state(Date.now())
  onMount(() => {
    const clock = setInterval(() => (now = Date.now()), 30_000)
    return () => clearInterval(clock)
  })

  async function ask(): Promise<void> {
    if (asking || !region) return
    asking = true
    failed = null
    failed = await window.twinmap.askLook(who, region)
    asking = false
    now = Date.now()
  }
  let yes = false
  const say = (answer: boolean): void => ((yes = answer), dialog.close())
</script>

<div class="setting">
  <h3 class="sub">{t('settings.face.title')}</h3>
  {#if kept}
    <div class="line">
      <span>{t('settings.face.got', { ago: ago(kept.at, now) })}</span>
      {#if region}<button class="btn" disabled={asking} onclick={ask}>{asking ? t('settings.face.asking') : t('settings.face.again')}</button>{/if}
      <button class="btn" disabled={asking} onclick={() => ((failed = null), window.twinmap.forgetLook(who))}>{t('settings.face.remove')}</button>
    </div>
  {:else if region && LOOK_REGIONS.includes(region)}
    <div class="line"><button class="btn" disabled={asking} onclick={() => ((yes = false), dialog.showModal())}>{asking ? t('settings.face.asking') : t('settings.face.get')}</button></div>
  {/if}
  <p class="wrong" role="status">{failed ? t(`settings.face.fails.${failed}`) : ''}</p>
  <p class="hint">{kept ? t('settings.face.kept', { date: day(kept.at + LOOK_KEPT, { month: 'long', day: 'numeric' }) }) : !region ? t('settings.face.region') : LOOK_REGIONS.includes(region) ? t('settings.face.start', { name: who }) : t('settings.face.elsewhere')}</p>
</div>

<!-- A click outside does not close it, the cross and Escape do, and count as no. -->
<dialog bind:this={dialog} class="surface" aria-labelledby="face-title" onclose={() => yes && void ask()}>
  <button class="x" aria-label={t('common.close')} onclick={() => say(false)}><Glyph name="close" size={14} /></button>
  <h1 id="face-title">{t('settings.face.ask.title', { name: who })}</h1>
  <p>{t('settings.face.ask.sends', { region: region ?? '' })}</p>
  <p>{t('settings.face.ask.gets')}</p>
  <p class="dim">{t('settings.face.ask.later', { again: t('settings.face.again'), remove: t('settings.face.remove') })} <button class="link" onclick={() => void window.twinmap.openFeedback('face', '')}>{t('settings.face.ask.full')}</button></p>
  <div class="foot">
    <button class="btn" onclick={() => say(true)}>{t('settings.face.ask.yes')}</button>
    <button class="btn" onclick={() => say(false)}>{t('settings.face.ask.no')}</button>
  </div>
</dialog>

<style>
  .setting {
    display: grid;
    justify-items: start;
    gap: 4px;
    min-width: 0;
  }
  .sub {
    margin: 0;
    font: inherit;
    line-height: 26px;
    color: var(--text);
  }
  .line {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 12px;
    max-width: 100%;
    min-height: 28px;
  }
  .hint,
  .wrong {
    max-width: 64ch;
    margin: 0;
  }
  .hint {
    font: var(--t-small);
    color: var(--text-dim);
  }
  .wrong {
    color: var(--objective);
  }
  .wrong:empty {
    display: none;
  }
  dialog {
    position: relative;
    width: min(480px, calc(100vw - 32px));
    max-height: calc(100vh - 32px);
    padding: 24px;
    border: 1px solid var(--bronze-600);
    box-shadow: 0 0 0 1px var(--ink), 0 12px 40px var(--shade-cc);
    overflow: auto;
    color: var(--text);
  }
  dialog::backdrop {
    background: var(--shade-aa);
  }
  h1 {
    margin: 0 24px 12px 0;
    font: var(--t-title, inherit);
    color: var(--gold);
  }
  dialog p {
    margin: 0 0 12px;
  }
  .dim {
    color: var(--text-dim);
  }
  .x {
    position: absolute;
    top: 12px;
    right: 12px;
    padding: 4px;
    border: 0;
    background: none;
    color: var(--text-dim);
    cursor: pointer;
  }
  .x:hover {
    color: var(--text);
  }
  .link {
    padding: 0;
    border: 0;
    background: none;
    font: inherit;
    color: var(--gold);
    text-decoration: underline;
    cursor: pointer;
  }
  .foot {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 16px;
  }
</style>
