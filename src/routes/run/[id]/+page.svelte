<script>
  import { page } from '$app/stores';
  import { onMount } from 'svelte';
  import { supabase } from '$lib/supabaseClient';
  import { 
    ChevronLeft, Gauge, Thermometer, Zap, Trophy, Timer, Activity 
  } from 'lucide-svelte';

  let run = $state(null);
  let laps = $state([]);
  let isLoading = $state(true);
  const runId = $page.params.id;

  onMount(async () => {
    try {
      // Carica i dati della corsa (summary)
      const { data: rData, error: rError } = await supabase
        .from('telemetry_runs')
        .select('*')
        .eq('id', runId)
        .single();
      
      if (rError) throw rError;
      run = rData;

      // Carica tutti i giri collegati a questa corsa
      const { data: lData, error: lError } = await supabase
        .from('laps')
        .select('*')
        .eq('run_id', runId)
        .order('lap_number', { ascending: true });
      
      if (lError) throw lError;
      laps = lData || [];
    } catch (e) {
      console.error("Errore caricamento telemetria:", e);
    } finally {
      isLoading = false;
    }
  });
</script>

<main class="max-w-md mx-auto min-h-screen pb-10 px-4 bg-zinc-950">
  <!-- HEADER -->
  <header class="py-8 flex items-center gap-4">
    <button onclick={() => history.back()} class="p-2 bg-zinc-900 rounded-full text-zinc-400 hover:text-racing transition-colors">
      <ChevronLeft size={24} />
    </button>
    <div>
      <h1 class="text-2xl font-racing text-racing uppercase italic leading-none">Analisi Giri</h1>
      {#if run}
        <p class="text-[10px] text-zinc-500 font-bold uppercase mt-1">{run.track_name || 'Pista'} - {run.session_time || ''}</p>
      {/if}
    </div>
  </header>

  {#if isLoading}
    <div class="flex flex-col items-center justify-center py-20 text-zinc-700">
      <Activity size={40} class="animate-spin mb-4" />
      <p class="text-xs uppercase font-bold tracking-widest">Caricamento dati...</p>
    </div>
  {:else if run}
    <!-- RIEPILOGO CORSA -->
    <div class="bg-racing p-6 rounded-3xl shadow-xl shadow-racing/20 mb-8 flex justify-between items-center animate-in">
      <div>
        <p class="text-[10px] text-black font-black uppercase tracking-widest mb-1">Miglior Tempo</p>
        <p class="text-4xl font-racing text-black italic leading-none">{run.best_lap || '--:--.---'}</p>
      </div>
      <div class="text-right">
        <p class="text-[10px] text-black font-black uppercase tracking-widest mb-1">Giri Totali</p>
        <p class="text-4xl font-racing text-black italic leading-none">{run.total_laps || 0}</p>
      </div>
    </div>

    <!-- LISTA SCHEDE GIRI -->
    <div class="space-y-4">
      <h2 class="text-xs font-bold text-zinc-500 uppercase tracking-[0.2em] ml-1 mb-2">Dettaglio Telemetria</h2>
      
      {#each laps as lap}
        <div 
          class="bg-zinc-900 border {lap.lap_time === run.best_lap ? 'border-racing shadow-lg shadow-racing/5' : 'border-zinc-800'} p-5 rounded-2xl relative overflow-hidden animate-in"
        >
          <!-- Badge Best Lap -->
          {#if lap.lap_time === run.best_lap}
            <div class="absolute top-0 right-0 bg-racing text-black px-3 py-1 rounded-bl-xl flex items-center gap-1">
              <Trophy size={12} />
              <span class="text-[10px] font-black uppercase">Best</span>
            </div>
          {/if}

          <!-- Intestazione Giro -->
          <div class="flex justify-between items-center mb-5">
            <div class="flex items-center gap-2">
              <span class="text-zinc-500 font-bold text-xs uppercase tracking-tighter">Giro</span>
              <span class="text-2xl font-racing text-white italic">{lap.lap_number}</span>
            </div>
            <div class="flex items-center gap-2">
              <Timer size={16} class="text-zinc-600" />
              <span class="text-2xl font-racing text-white italic">{lap.lap_time}</span>
            </div>
          </div>
          
          <!-- Griglia Dati -->
          <div class="grid grid-cols-2 gap-3">
            <!-- RPM -->
            <div class="bg-black/30 p-3 rounded-xl flex items-center gap-3 border border-zinc-800/50">
              <Gauge size={18} class="text-racing" />
              <div class="flex flex-col">
                <span class="text-[8px] text-zinc-500 uppercase font-bold leading-none mb-1">Max RPM</span>
                <span class="text-sm font-racing text-zinc-100">{lap.max_rpm?.toLocaleString() || '0'}</span>
              </div>
            </div>

            <!-- Velocità -->
            <div class="bg-black/30 p-3 rounded-xl flex items-center gap-3 border border-zinc-800/50">
              <Zap size={18} class="text-racing" />
              <div class="flex flex-col">
                <span class="text-[8px] text-zinc-500 uppercase font-bold leading-none mb-1">Max Vel</span>
                <span class="text-sm font-racing text-zinc-100">{lap.max_speed || '0'} <small class="text-[8px]">km/h</small></span>
              </div>
            </div>

            <!-- Acqua -->
            <div class="bg-black/30 p-3 rounded-xl flex items-center gap-3 border border-zinc-800/50">
              <Thermometer size={18} class="text-blue-400" />
              <div class="flex flex-col">
                <span class="text-[8px] text-zinc-500 uppercase font-bold leading-none mb-1">H2O Max</span>
                <span class="text-sm font-racing text-zinc-100">{lap.max_water_temp || '0'}°C</span>
              </div>
            </div>

            <!-- Scarico -->
            <div class="bg-black/30 p-3 rounded-xl flex items-center gap-3 border border-zinc-800/50">
              <Thermometer size={18} class="text-red-500" />
              <div class="flex flex-col">
                <span class="text-[8px] text-zinc-500 uppercase font-bold leading-none mb-1">Exh Max</span>
                <span class="text-sm font-racing text-zinc-100">{lap.max_exhaust_temp || '0'}°C</span>
              </div>
            </div>
          </div>
        </div>
      {:else}
        <div class="text-center py-10 border-2 border-dashed border-zinc-900 rounded-3xl">
          <p class="text-zinc-600 italic text-sm">Nessun dato telemetrico per i giri.</p>
        </div>
      {/each}
    </div>
  {:else}
    <div class="text-center py-20">
      <p class="text-red-500">Corsa non trovata.</p>
      <a href="/" class="text-racing uppercase font-bold text-xs mt-4 block">Torna alla Home</a>
    </div>
  {/if}
</main>

<style>
  .animate-in {
    animation: fadeIn 0.5s ease-out forwards;
  }
  @keyframes fadeIn {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
  }
</style>