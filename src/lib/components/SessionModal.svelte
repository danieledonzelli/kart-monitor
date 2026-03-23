<script>
  import { supabase } from '$lib/supabaseClient';
  import { X, Save } from 'lucide-svelte';

  let { isOpen = false, sessionData = null, onClose, onSave } = $props();

  let id = $state(null);
  let date = $state(new Date().toISOString().split('T')[0]);
  let start_liters = $state(0);
  let added_liters = $state(0);
  let remaining_liters = $state(0);
  let notes = $state('');

  let consumed = $derived((Number(start_liters) + Number(added_liters)) - Number(remaining_liters));

  $effect(() => {
    if (sessionData) {
      id = sessionData.id;
      date = sessionData.date;
      start_liters = sessionData.start_liters;
      added_liters = sessionData.added_liters;
      remaining_liters = sessionData.remaining_liters;
      notes = sessionData.notes;
    } else {
      id = null;
      date = new Date().toISOString().split('T')[0];
      start_liters = 0; added_liters = 0; remaining_liters = 0; notes = '';
    }
  });

  async function save() {
    const { data: { user } } = await supabase.auth.getUser();
    const payload = { user_id: user.id, date, start_liters, added_liters, remaining_liters, notes };

    let error;
    if (id) {
      ({ error } = await supabase.from('sessions').update(payload).eq('id', id));
    } else {
      ({ error } = await supabase.from('sessions').insert([payload]));
    }

    if (!error) {
      onSave();
      onClose();
    }
  }
</script>

{#if isOpen}
<div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/90 backdrop-blur-sm p-0 sm:p-4">
  <div class="bg-zinc-900 w-full max-w-md rounded-t-3xl sm:rounded-2xl border-t border-zinc-800 p-6 shadow-2xl animate-in slide-in-from-bottom duration-300">
    <div class="flex justify-between items-center mb-6">
      <h2 class="text-2xl font-racing text-racing uppercase italic">{id ? 'Modifica' : 'Nuova'} Sessione</h2>
      <button onclick={onClose} class="p-2 bg-zinc-800 rounded-full text-zinc-400"><X size={20} /></button>
    </div>

    <div class="space-y-5">
      <div>
        <label for="session-date" class="text-[10px] uppercase font-bold text-zinc-500 ml-1 mb-1 block tracking-widest">Data Sessione</label>
        <input id="session-date" type="date" bind:value={date} class="w-full bg-zinc-800 border-none rounded-xl text-white p-3 focus:ring-2 focus:ring-racing" />
      </div>
      
      <div class="grid grid-cols-3 gap-3">
        <div>
          <label for="start-liters" class="text-[10px] uppercase font-bold text-zinc-500 ml-1 mb-1 block tracking-widest">Partenza</label>
          <input id="start-liters" type="number" step="0.1" bind:value={start_liters} class="w-full bg-zinc-800 border-none rounded-xl text-white p-3 focus:ring-2 focus:ring-racing" />
        </div>
        <div>
          <label for="added-liters" class="text-[10px] uppercase font-bold text-zinc-500 ml-1 mb-1 block tracking-widest">Aggiunti</label>
          <input id="added-liters" type="number" step="0.1" bind:value={added_liters} class="w-full bg-zinc-800 border-none rounded-xl text-white p-3 focus:ring-2 focus:ring-racing" />
        </div>
        <div>
          <label for="rem-liters" class="text-[10px] uppercase font-bold text-zinc-500 ml-1 mb-1 block tracking-widest">Avanzati</label>
          <input id="rem-liters" type="number" step="0.1" bind:value={remaining_liters} class="w-full bg-zinc-800 border-none rounded-xl text-white p-3 focus:ring-2 focus:ring-racing" />
        </div>
      </div>

      <div class="bg-racing/10 border border-racing/20 p-4 rounded-xl flex justify-between items-center">
        <span class="text-xs font-bold text-racing uppercase tracking-tighter">Consumo Calcolato:</span>
        <span class="text-2xl font-racing text-white italic">{consumed.toFixed(2)} L</span>
      </div>

      <div>
        <label for="session-notes" class="text-[10px] uppercase font-bold text-zinc-500 ml-1 mb-1 block tracking-widest">Note Sessione</label>
        <textarea id="session-notes" bind:value={notes} rows="2" class="w-full bg-zinc-800 border-none rounded-xl text-white p-3 focus:ring-2 focus:ring-racing" placeholder="Es. Pista calda, setup pioggia..."></textarea>
      </div>

      <button onclick={save} class="w-full bg-racing text-black font-bold py-4 rounded-xl uppercase tracking-widest hover:bg-yellow-500 transition-colors shadow-lg shadow-racing/10">
        <Save size={20} class="inline mr-2" /> Salva Sessione
      </button>
    </div>
  </div>
</div>
{/if}