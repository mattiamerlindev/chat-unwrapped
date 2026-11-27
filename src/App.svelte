<script lang="ts">
  let dragging = $state(false);

  // Parsing is not wired up yet; preventDefault stops the browser from opening the file.
  function onDrop(event: DragEvent) {
    event.preventDefault();
    dragging = false;
  }
</script>

<main>
  <label
    class="dropzone"
    class:dragging
    ondragover={(e) => {
      e.preventDefault();
      dragging = true;
    }}
    ondragleave={() => (dragging = false)}
    ondrop={onDrop}
  >
    <input type="file" accept=".txt,.zip,text/plain,application/zip" />
    <span>Drop your WhatsApp chat export here</span>
    <small>.txt or .zip, processed entirely in your browser</small>
  </label>
</main>

<style>
  main {
    display: grid;
    place-items: center;
    min-height: 100dvh;
    padding: 1.5rem;
  }

  .dropzone {
    display: grid;
    gap: 0.5rem;
    place-items: center;
    width: min(100%, 28rem);
    aspect-ratio: 9 / 16;
    max-height: 80dvh;
    padding: 2rem;
    border: 2px dashed var(--muted);
    border-radius: 1.5rem;
    text-align: center;
    cursor: pointer;
  }

  .dropzone.dragging,
  .dropzone:focus-within {
    border-color: var(--accent);
  }

  input {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
  }

  small {
    color: var(--muted);
  }
</style>
