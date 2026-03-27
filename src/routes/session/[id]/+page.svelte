<script>
  import { page } from '$app/stores';
  import { onMount } from 'svelte';
  import { supabase } from '$lib/supabaseClient';
  import { ChevronLeft, Plus, Activity, Trash2, Timer, FileUp, ChevronRight } from 'lucide-svelte';
  import ImportModal from '$lib/components/ImportModal.svelte';

  let runs = $state([]);
  let sessionInfo = $state(null);
  let isImportOpen = $state(false);
  const sessionId = $page.params.id;

  onMount(loadRuns);

  // Funzione per convertire "3:46 PM" o "10:15 AM" in minuti totali per l'ordinamento
  function timeToMinutes(timeStr) {
    if (!timeStr) return 0;
    try {
      const [time, modifier] = timeStr.split(' ');
      let [hours, minutes] = time.split(':');
      if (hours === '12') hours = '00';
      let totalMinutes = parseInt(hours, 10) * 60 + parseInt(minutes, 10);
      if (modifier === 'PM') totalMinutes += 720; // Aggiunge 12 ore
      return totalMinutes;
    } catch (e) {
      return 0;
    }
  }

  async function loadRuns() {
    const { data: sData } = await supabase.from('sessions').select('*').eq('id', sessionId).single();
    const { data: rData } = await supabase.from('telemetry_runs').select('*').eq('session_id', sessionId);
    
    sessionInfo = sData;
    
    if (rData) {
      // Ordiniamo le corse in base all'orario della sessione
      runs = rData.sort((a, b) => timeToMinutes(a.session_time) - timeToMinutes(b.session_time));
    } else {
      runs = [];
    }
  }

  async function deleteRun(id) {
    if (confirm("Eliminare questa corsa e tutti i suoi giri?")) {
      await supabase.from('telemetry_runs').delete().eq('id', id);
      loadRuns();
    }
  }
</script>

<main class="max-w-md mx-auto min-h-screen pb-20 px-4 bg-zinc-950">
  <header class="py-8 flex items-center gap-4">
    <a href="/" class="p-2 bg-zinc-900 rounded-full text-zinc-400 hover:text-racing transition-colors">
      <ChevronLeft size={24} />
    </a>
    <div>
      <h1 class="text-2xl font-racing text-racing uppercase italic leading-none">Corse Telemetria</h1>
      <p class="text-xs text-zinc-500 font-bold">
        {sessionInfo ? new Date(sessionInfo.date).toLocaleDateString('it-IT') : 'Caricamento...'}
      </p>
    </div>
  </header>

  <div class="space-y-4">
    {#each runs as run, i}
      <a href="/run/{run.id}" class="block bg-zinc-900 border border-zinc-800 p-5 rounded-2xl shadow-sm hover:border-zinc-700 transition-all group">
        <div class="flex justify-between items-start mb-4">
          <div>
            <!-- Il numero della corsa ora segue l'ordine cronologico -->
            <h3 class="text-white font-racing text-xl italic uppercase">Corsa {i + 1}</h3>
            <p class="text-[10px] text-zinc-500 font-bold uppercase flex items-center gap-1 mt-1">
              <Timer size={10} class="text-racing" /> {run.session_time || '--:--'}
            </p>
          </div>
          <button 
            onclick={(e) => { e.preventDefault(); deleteRun(run.id); }} 
            class="text-red-500/30 hover:text-red-500 hover:bg-red-500/10 p-2 rounded-full transition-all"
          >
            <Trash2 size={18}/>
          </button>
        </div>

        <div class="grid grid-cols-2 gap-4 border-t border-zinc-800/50 pt-4">
          <div>
            <p class="text-[8px] text-zinc-500 uppercase font-bold mb-1">Miglior Giro</p>
            <p class="text-lg font-racing text-white italic">{run.best_lap || '--:--.---'}</p>
          </div>
          <div class="text-right">
            <p class="text-[8px] text-zinc-500 uppercase font-bold mb-1">Giri Validi</p>
            <p class="text-lg font-racing text-white italic">{run.total_laps || 0}</p>
          </div>
        </div>
        
        <div class="mt-4 flex justify-center">
          <span class="text-[9px] font-bold text-racing uppercase tracking-[0.2em] opacity-0 group-hover:opacity-100 transition-opacity">
            Vedi Analisi Giri
          </span>
        </div>
      </a>
    {:else}
      <div class="text-center py-20 border-2 border-dashed border-zinc-900 rounded-3xl">
        <Activity size={48} class="mx-auto text-zinc-900 mb-4" />
        <p class="text-zinc-600 italic text-sm">Nessuna telemetria caricata per oggi.<br>Usa il tasto + per importare un CSV.</p>
      </div>
    {/each}
  </div>

  <!-- TASTO AGGIUNGI CORSA -->
  <button 
    onclick={() => isImportOpen = true}
    class="fixed bottom-8 left-1/2 -translate-x-1/2 bg-racing text-black p-5 rounded-2xl shadow-xl shadow-racing/20 active:scale-95 transition-transform z-50"
  >
    <Plus size={32} strokeWidth={3} />
  </button>

  <ImportModal isOpen={isImportOpen} {sessionId} onClose={() => isImportOpen = false} onSave={loadRuns} />
</main>