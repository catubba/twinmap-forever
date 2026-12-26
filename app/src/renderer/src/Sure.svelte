<script lang="ts">
  // A question before something is lost: a window over the app, drawn as the question of the language is (LangAsk.svelte), so
  // that it shows whole however narrow the app is. The button that changes nothing has the focus; the cross and Escape do as it does.
  import { onMount } from 'svelte'
  import Glyph from './Glyph.svelte'
  import { t } from '../../shared/i18n'

  let { title, text, no, yes, onclose }: { title: string; text: string; no: string; yes: string; onclose: (sure: boolean) => void } = $props()
  let dialog: HTMLDialogElement, keep: HTMLButtonElement
  let sure = false
  onMount(() => (dialog.showModal(), keep.focus()))
</script>

<dialog bind:this={dialog} class="surface" aria-labelledby="sure-title" aria-describedby="sure-text" onclose={() => onclose(sure)}>
  <button class="x" aria-label={t('common.close')} onclick={() => dialog.close()}><Glyph name="close" size={14} /></button>
  <h1 id="sure-title">{title}</h1>
  <p id="sure-text">{text}</p>
  <div class="foot">
    <button class="btn" bind:this={keep} onclick={() => dialog.close()}>{no}</button>
    <button class="btn" onclick={() => ((sure = true), dialog.close())}>{yes}</button>
  </div>
</dialog>

<style>
  dialog {
    position: relative;
    width: min(440px, calc(100vw - 32px));
    padding: 24px;
    border: 1px solid var(--bronze-600);
    box-shadow: 0 0 0 1px var(--ink), 0 12px 40px var(--shade-cc);
    color: var(--text);
  }
  dialog::backdrop {
    background: var(--shade-aa);
  }
  h1 {
    overflow-wrap: anywhere; /* the name of a workspace may be one long word */
    margin: 0 24px 12px 0;
    font: var(--t-title, inherit);
    color: var(--gold);
  }
  p {
    margin: 0;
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
  .foot {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 16px;
  }
</style>
