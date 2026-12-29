<script lang="ts">
  // The dungeon log (M38-F6): the run under way at the top, then those that are over, by day, two lines each; a click on one
  // shows its bosses with their hours. From the character's sheet (shared/runs.ts): it stays on this PC.
  import { coins } from '../../shared/items'
  import { clock, day, langTag, t } from '../../shared/i18n'
  import { span } from '../../shared/journey'
  import { byDay, elapsed, runsFrom, type Run } from '../../shared/runs'
  import type { Known } from '../../shared/characters'
  import type { Sheets } from '../../shared/sheet'

  let { sheets, shown, now }: { sheets: Sheets; shown: Known | null; now: number } = $props()

  const log = $derived(runsFrom(shown ? sheets[shown.key]?.pieces : undefined))
  const days = $derived(byDay(log?.over ?? [], now))
  let open = $state<number | null>(null) // when the run whose bosses show began

  // The clock of the run under way, by the second; of a character not in game now, up to when it was last heard of.
  let tick = $state(Date.now())
  const going = $derived(!!log?.now && log.now.left === null && !!shown?.live)
  $effect(() => {
    if (!going) return
    tick = Date.now()
    const timer = setInterval(() => (tick = Date.now()), 1000)
    return () => clearInterval(timer)
  })
  const lasted = (run: Run): number => (run.left ?? (going ? tick : Math.max(run.at, shown?.seen ?? run.at))) - run.at

  const near = $derived(new Intl.RelativeTimeFormat(langTag(), { numeric: 'auto' }))
  // "Today", "Yesterday", then the date, with its year when it is not this one.
  function dayName(ago: number, at: number): string {
    if (ago >= 0 && ago < 2) {
      const said = near.format(-ago, 'day')
      return said.charAt(0).toLocaleUpperCase(langTag()) + said.slice(1)
    }
    return day(at, { day: 'numeric', month: 'long', ...(new Date(at).getFullYear() !== new Date(now).getFullYear() && { year: 'numeric' }) })
  }
</script>

{#snippet money(copper: number)}{#each coins(copper) as [n, coin] (coin)}{n}<i class="coin {coin}"></i>{:else}0<i class="coin c"></i>{/each}{/snippet}

<main class="surface">
  <h2 class="band">{t('app.runs.title')}{#if log?.over.length}<span class="count">{log.over.length}</span>{/if}</h2>
  {#if log?.now}
    {@const run = log.now}
    <section class="now" aria-label={run.name}>
      <header><b>{run.name}</b><span>{run.left === null ? t('app.runs.since', { time: clock(run.at) }) : t('app.runs.out', { time: clock(run.left) })}</span></header>
      <dl>
        <div><dt>{t('app.runs.time')}</dt><dd>{elapsed(lasted(run))}</dd></div>
        <div><dt>{t('app.runs.bosses')}</dt><dd>{run.bosses.length}</dd></div>
        <div><dt>{t('app.runs.deaths')}</dt><dd>{run.deaths}</dd></div>
        <div><dt>{t('app.runs.looted')}</dt><dd>{@render money(run.looted)}</dd></div>
      </dl>
    </section>
  {/if}
  {#each days as { ago, runs } (ago)}
    <h3>{dayName(ago, runs[0]!.at)}</h3>
    {#each runs as run (run.at)}
      <button class="run" aria-expanded={open === run.at} onclick={() => (open = open === run.at ? null : run.at)}>
        <span class="name">{run.name}</span><span class="dim">{span(Math.max(60, lasted(run) / 1000))}</span>
        <span class="small">{clock(run.at)} · {t('app.runs.bossCount', { count: run.bosses.length })} · {t('app.runs.deathCount', { count: run.deaths })}</span><span class="gold">{@render money(run.looted)}</span>
      </button>
      {#if open === run.at && run.bosses.length}
        <ul>{#each run.bosses as boss (boss.name)}<li><span>{clock(boss.at)}</span>{boss.name}</li>{/each}</ul>
      {/if}
    {/each}
  {:else}
    {#if !log?.now}<p class="empty"><b>{t('app.runs.none')}</b>{t('app.runs.noneLine')}</p>{/if}
  {/each}
</main>

<style>
  main {
    position: absolute;
    inset: 0;
    overflow-y: auto;
    padding-bottom: 8px;
    font-variant-numeric: tabular-nums;
  }
  .now {
    padding: 10px 16px 12px;
    background: var(--stone-800);
    box-shadow: 0 1px 0 var(--stone-700);
  }
  header {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 0 12px;
    font: var(--t-small);
    color: var(--text-dim);
  }
  header b {
    font: var(--t-name);
    color: var(--gold);
  }
  dl {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 24px;
    margin: 8px 0 0;
  }
  dt {
    font: var(--t-small);
    color: var(--text-dim);
  }
  dd {
    margin: 0;
    font: 600 18px/22px var(--font);
    white-space: nowrap;
  }
  h3 {
    margin: 0;
    padding: 10px 16px 2px;
    font: var(--t-small);
    color: var(--text-dim);
  }
  .run {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 0 12px;
    width: 100%;
    padding: calc(5px - var(--dense) * 3px) 16px;
    border: 0;
    background: none;
    font: var(--t-body);
    color: var(--text);
    text-align: left;
    cursor: pointer;
    transition: background-color var(--quick);
  }
  .run:hover {
    background-color: var(--glint-0d);
  }
  .run[aria-expanded='true'] {
    background-color: var(--glint-14);
  }
  .run:focus-visible {
    outline-offset: -2px;
  }
  .name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .dim,
  .small {
    color: var(--text-dim);
  }
  .small,
  .gold {
    font: var(--t-small);
  }
  .gold,
  .dim {
    text-align: right;
    white-space: nowrap;
  }
  .gold .coin:last-child,
  dd .coin:last-child {
    margin-right: 0;
  }
  ul {
    margin: 0;
    padding: 2px 16px 8px 28px;
    list-style: none;
    font: var(--t-small);
    background: var(--glint-08);
  }
  li span {
    margin-right: 8px;
    color: var(--text-dim);
  }
  .empty {
    max-width: 520px;
    margin: 48px auto;
    padding: 0 20px;
    color: var(--text-dim);
    text-align: center;
    text-wrap: pretty;
  }
  .empty b {
    display: block;
    margin-bottom: 6px;
    font: var(--t-title);
    color: var(--gold);
  }
</style>
