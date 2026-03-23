<script>
  import { supabase } from '$lib/supabaseClient';
  import { X, Save, List } from 'lucide-svelte';

  let { isOpen = false, noteData = null, onClose, onSave } = $props();

  let id = $state(null);
  let title = $state('');
  let content = $state('');
  let textareaRef = $state(null);

  $effect(() => {
    if (noteData) {
      id = noteData.id;
      title = noteData.title || '';
      content = noteData.content || '';
    } else {
      id = null; title = ''; content = '';
    }
  });

  function insertBullet() {
    const bullet = "• ";
    const start = textareaRef.selectionStart;
    const end = textareaRef.selectionEnd;
    content = content.substring(0, start) + bullet + content.substring(end);
    setTimeout(() => {
      textareaRef.focus();
      textareaRef.setSelectionRange(start + bullet.length, start + bullet.length);
    }, 10);
  }

  async function save() {
    const { data: { user } } = await supabase.auth.getUser();
    const payload = { user_id: user.id, title, content };
    let error;
    if (id) {
      ({ error } = await supabase.from('logs').update(payload).eq('id', id));
    } else {
      ({ error } = await supabase.from('logs').insert([payload]));
    }
    if (!error) { onSave(); onClose(); }
  }
</script>

{#if isOpen}
<div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/90 backdrop-blur-sm p-0 sm:p-4">
  <div class="bg-zinc-900 w-full max-w-md rounded-t-3xl sm:rounded-2xl border-t border-zinc-800 p-6 shadow-2xl animate-in slide-in-from-bottom duration-300">
    <div class="flex justify-between items-center mb-6">
      <h2 class="text-2xl font-racing text-racing uppercase italic">{id ? 'Modifica' : 'Nuova'} Nota</h2>
      <button onclick={onClose} class="p-2 bg-zinc-800 rounded-full text-zinc-400"><X size={20} /></button>
    </div>

    <div class="space-y-5">
      <div>
        <label for="note-title" class="text-[10px] uppercase font-bold text-zinc-500 ml-1 mb-1 block tracking-widest">Titolo Nota</label>
        <input id="note-title" type="text" bind:value={title} placeholder="Es. Setup Carburazione" class="w-full bg-zinc-800 border-none rounded-xl text-white p-3 focus:ring-2 focus:ring-racing" />
      </div>

      <div>
        <div class="flex justify-between items-end mb-1 ml-1">
          <label for="note-content" class="text-[10px] uppercase font-bold text-zinc-500 block tracking-widest">Contenuto</label>
          <button onclick={insertBullet} class="flex items-center gap-1 text-[10px] bg-zinc-800 text-racing px-2 py-1 rounded-md border border-zinc-700 active:scale-95 transition-transform">
            <List size={12} /> + PUNTO ELENCO
          </button>
        </div>
        <textarea id="note-content" bind:this={textareaRef} bind:value={content} rows="6" class="w-full bg-zinc-800 border-none rounded-xl text-white p-3 focus:ring-2 focus:ring-racing leading-relaxed" placeholder="Usa il tasto sopra per creare un elenco..."></textarea>
      </div>

      <button onclick={save} class="w-full bg-racing text-black font-bold py-4 rounded-xl uppercase tracking-widest hover:bg-yellow-500 transition-colors shadow-lg shadow-racing/20">
        <Save size={20} class="inline mr-2" /> Salva Nota
      </button>
    </div>
  </div>
</div>
{/if}