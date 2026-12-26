<script lang="ts">
  // What a boss drops, at the top of the side panel once its skull is clicked on the map of a dungeon (M10-F18, preview in
  // design/loot): its own items, the rarest first, each with its popup and its chance where one is known; at the foot, folded,
  // what many others drop too. The logic is in shared/loot.ts.
  import { num, t } from '../../shared/i18n'
  import { QUALITY_COLORS, type ItemFacts } from '../../shared/items'
  import { lootOf, lootRows, type Boss, type BossDrops, type LootRow } from '../../shared/loot'
  import Glyph from './Glyph.svelte'
  import { itemTip } from './item-tip.svelte'
  import { TILES } from './web'

  // listed: the items on the shopping list of the character picked; onlist puts one on it, or takes it off (M10-F20).
  let { boss, listed, onlist, onclose }: { boss: Boss; listed?: Set<number>; onlist?: (item: number) => void; onclose: () => void } = $props()

  const known = $derived(lootOf(boss.map, boss.name))
  let facts = $state.raw<ItemFacts | null>(null)
  let told = $state.raw<BossDrops | null>(null)
  $effect(() => {
    void fetch(`${TILES}/items.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((v: ItemFacts | null) => v && (facts = v))
      .catch(() => {})
    if (known) void window.twinmap.bossDrops(known.npc, [...known.items.keys()]).then((d) => (told = d))
  })
  const rows = $derived(known && facts && told ? lootRows(known.items, told, facts) : null)
  let open = $state(false)
</script>

{#snippet line(r: LootRow)}
  <li class="row" use:itemTip={{ item: r.id }}>
    <span class="ico"><img src="{TILES}/items/{r.id}.png" alt="" onerror={(e) => e.currentTarget.remove()} /></span>
    <span class="name" style:color={QUALITY_COLORS[r.quality]}>{r.name}</span>
    {#if r.chance}<span class="chance">{num(r.chance / 100, { style: 'percent', maximumFractionDigits: 2 })}</span>{/if}
    {#if onlist}
      {@const on = !!listed?.has(r.id)}
      {@const say = t(on ? 'items.shopping.remove' : 'items.shopping.add', { item: r.name })}
      <button class="plus" class:on aria-pressed={on} aria-label={say} title={say} onclick={() => onlist(r.id)}>{#if on}<Glyph name="check" size={12} />{:else}+{/if}</button>
    {/if}
  </li>
{/snippet}

<section class="loot" aria-label={boss.shown}>
  <h2 class="band">{boss.shown}<button class="x" aria-label={t('common.close')} onclick={onclose}><Glyph name="close" size={14} /></button></h2>
  <p class="place">{rows?.own.length ? t('items.loot.place', { place: boss.place, count: rows.own.length }) : boss.place}</p>
  {#if !known || (rows && !rows.own.length && !rows.shared.length)}
    <p class="foot">{t('items.loot.none')}</p>
  {:else if rows}
    <div class="list">
      <ul>{#each rows.own as r (r.id)}{@render line(r)}{/each}</ul>
      {#if open}<ul class="shared">{#each rows.shared as r (r.id)}{@render line(r)}{/each}</ul>{/if}
    </div>
    {#if rows.shared.length}
      <button class="fold" aria-expanded={open} onclick={() => (open = !open)}><span>{t('items.loot.shared', { count: rows.shared.length })}</span><b>{open ? t('items.npc.hide') : t('items.npc.show')}</b></button>
    {/if}
    <p class="foot">{t('items.loot.chance')}</p>
  {/if}
</section>

<style>
  .loot {
    display: flex;
    flex-direction: column;
    max-height: min(70vh, 640px);
    margin-bottom: 8px;
    font-variant-numeric: tabular-nums;
  }
  .band {
    flex: none;
  }
  .x {
    margin-left: auto;
    padding: 4px;
    border: 0;
    background: none;
    color: var(--text-dim);
    cursor: pointer;
  }
  .x:hover {
    color: var(--text);
  }
  .place {
    margin: 0;
    padding: 8px 16px 6px;
    color: var(--text-dim);
  }
  .list {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .shared {
    border-top: 1px solid var(--glint-14);
  }
  .row {
    display: grid;
    grid-template-columns: 26px minmax(0, 1fr) auto;
    gap: 8px;
    align-items: center;
    height: 31px;
    padding: 0 16px;
  }
  .row:hover {
    background: var(--glint-0f);
  }
  .name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .chance {
    color: var(--text-dim);
  }
  /* The + of a row, after its chance: shown on the row under the pointer, or reached with the keyboard; the check of an item listed stays. */
  .row:has(.plus) {
    grid-template-columns: 26px minmax(0, 1fr) auto 20px;
  }
  .plus {
    grid-column: 4;
    opacity: 0;
  }
  .plus.on {
    color: var(--done);
  }
  .row:hover .plus,
  .plus.on,
  .plus:focus-visible {
    opacity: 1;
  }
  @media (hover: none) {
    .plus {
      opacity: 1;
    }
  }
  .ico {
    width: 26px;
    height: 26px;
    border-radius: 3px;
    box-shadow:
      0 0 0 1px var(--ink),
      0 0 0 2px var(--bronze-700);
  }
  .ico img {
    display: block;
    width: 100%;
    height: 100%;
    border-radius: 3px;
  }
  .fold {
    display: flex;
    justify-content: space-between;
    flex: none;
    width: 100%;
    padding: 9px 16px;
    border: 0;
    background: none;
    font: var(--t-body);
    color: var(--text-dim);
    box-shadow: 0 -1px 0 var(--glint-14);
    cursor: pointer;
  }
  .fold b {
    font-weight: 400;
    color: var(--gold);
  }
  .foot {
    flex: none;
    margin: 0;
    padding: 8px 16px 10px;
    font: var(--t-small);
    color: var(--text-dim);
    box-shadow:
      0 -1px 0 var(--bronze-600),
      0 -2px 0 var(--ink);
  }
</style>
