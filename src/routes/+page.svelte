<script>
  import { onMount } from 'svelte';
  import { supabase } from '$lib/supabaseClient';
  import { goto } from '$app/navigation';
  import { persistedFilterDate } from '$lib/filterStore';
  import { 
    Plus, Fuel, LogOut, StickyNote, Trash2, Edit3, 
    ChevronRight, Activity, Filter, History, Timer, X 
  } from 'lucide-svelte';
  
  import SessionModal from '$lib/components/SessionModal.svelte';
  import NoteModal from '$lib/components/NoteModal.svelte';
  import ConfirmModal from '$lib/components/ConfirmModal.svelte';

  let scrollY = $state(0);
  const EXPANDED_HEIGHT = 220; 
  const COLLAPSED_HEIGHT = 64;  
  const scrollDistance = EXPANDED_HEIGHT - COLLAPSED_HEIGHT;
  let factor = $derived(Math.min(Math.max(scrollY / scrollDistance, 0), 1));

  let activeTab = $state('sessions'); 
  let sessions = $state([]);
  let logs = $state([]);
  
  let filterDate = $state('');
  persistedFilterDate.subscribe(v => filterDate = v);

  let isSessionModalOpen = $state(false);
  let selectedSession = $state(null);
  let isNoteModalOpen = $state(false);
  let selectedNote = $state(null);
  let isConfirmOpen = $state(false);
  let itemToDelete = $state({ table: '', id: null });

  let filteredSessions = $derived(filterDate ? sessions.filter(s => s.date >= filterDate) : sessions);
  let totalLiters = $derived(filteredSessions.reduce((acc, s) => acc + ((Number(s.start_liters) + Number(s.added_liters)) - Number(s.remaining_liters)), 0));

  onMount(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return goto('/login');
    loadData();
  });

  async function loadData() {
    const { data: sData } = await supabase
      .from('sessions')
      .select('*, telemetry_runs(best_lap)')
      .order('date', { ascending: false });
    
    const { data: lData } = await supabase.from('logs').select('*').order('created_at', { ascending: false });
    
    sessions = sData || [];
    logs = lData || [];
  }

  function getBestLap(telemetryRuns) {
    if (!telemetryRuns || telemetryRuns.length === 0) return null;
    const validLaps = telemetryRuns.map(r => r.best_lap).filter(l => l && l !== '--');
    if (validLaps.length === 0) return null;
    return validLaps.sort()[0];
  }

  function updateFilter(e) {
    persistedFilterDate.set(e.target.value);
  }

  function requestDelete(table, id) {
    itemToDelete = { table, id };
    isConfirmOpen = true;
  }

  async function confirmDelete() {
    await supabase.from(itemToDelete.table).delete().eq('id', itemToDelete.id);
    isConfirmOpen = false;
    loadData();
  }
</script>

<svelte:window bind:scrollY={scrollY} />

<main class="max-w-md mx-auto min-h-screen pb-32 px-4">
  <!-- HEADER -->
  <div class="sticky top-0 z-50 -mx-4 h-16 pointer-events-none">
    <div class="absolute inset-0 bg-zinc-950 border-zinc-800 transition-opacity" style="opacity: {factor > 0.8 ? 1 : 0}; border-bottom-width: {factor > 0.8 ? '1px' : '0px'};"></div>
    <div class="absolute top-0 left-0 w-full overflow-hidden" style="height: {EXPANDED_HEIGHT}px; transform: translateY({-scrollY * 0.6}px); opacity: {1 - factor};">
      <img src="/monitor_kart_banner.png" alt="Kart" class="w-full h-full object-cover" />
      <div class="absolute inset-0 bg-gradient-to-t from-zinc-950 via-transparent to-transparent"></div>
    </div>
    <div class="absolute w-full px-5 flex items-center" style="height: {COLLAPSED_HEIGHT}px; top: 0; justify-content: {factor > 0.8 ? 'center' : 'flex-start'}; transform: translateY({factor > 0.8 ? 0 : (EXPANDED_HEIGHT - COLLAPSED_HEIGHT - 25) * (1 - factor)}px);">
      <h1 class="font-racing text-racing uppercase italic tracking-tighter leading-none pr-4" style="font-size: clamp(2.2rem, 10vw, 3.5rem); transform: scale({1 - (factor * 0.25)}); transform-origin: {factor > 0.8 ? 'center' : 'left'} center;">Kart Monitor</h1>
    </div>
    <button onclick={() => supabase.auth.signOut().then(() => goto('/login'))} class="absolute top-3 right-4 p-2 bg-black/40 backdrop-blur-md rounded-full text-white border border-white/10 z-50 pointer-events-auto"><LogOut size={18} /></button>
  </div>

  <div style="height: {EXPANDED_HEIGHT - COLLAPSED_HEIGHT + 20}px;"></div>

  {#if activeTab === 'sessions'}
    <div class="bg-zinc-900 border-l-4 border-racing p-5 rounded-r-xl shadow-lg mb-4 flex justify-between items-center animate-in">
      <div>
        <p class="text-[10px] uppercase font-bold text-zinc-500 tracking-widest mb-1">Consumo Totale {filterDate ? 'Filtrato' : ''}</p>
        <p class="text-5xl font-racing text-white leading-none">{totalLiters.toFixed(2)} <span class="text-xl text-racing italic">L</span></p>
      </div>
      <Fuel size={48} class="text-zinc-800" />
    </div>

    <!-- FILTRO CON TASTO RESET -->
    <div class="flex items-center gap-3 bg-zinc-900/50 p-3 rounded-xl border border-zinc-800 mb-6">
      <div class="bg-zinc-800 p-2 rounded-lg text-zinc-500"><Filter size={16} /></div>
      <div class="flex-1">
        <label for="filter-date" class="text-[9px] uppercase font-bold text-zinc-500 block">Mostra dal:</label>
        <input id="filter-date" type="date" value={filterDate} oninput={updateFilter} class="bg-transparent border-none text-white p-0 focus:ring-0 w-full text-sm" />
      </div>
      {#if filterDate}
        <button 
          onclick={() => persistedFilterDate.set('')}
          class="text-zinc-500 hover:text-racing transition-colors p-1"
          title="Reset Filtro"
        >
          <X size={18} />
        </button>
      {/if}
    </div>
  {/if}

  <section class="space-y-4">
    {#if activeTab === 'sessions'}
      <h2 class="text-xs uppercase font-bold text-zinc-500 tracking-widest flex items-center gap-2 mb-2"><History size={14} /> Sessioni</h2>
      {#each filteredSessions as session}
        <div class="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl shadow-sm animate-in">
          <div class="flex justify-between items-start mb-2">
            <div class="flex flex-col">
              <span class="text-racing font-racing text-xl italic">{new Date(session.date).toLocaleDateString('it-IT')}</span>
              <div class="flex gap-3 mt-1">
                <div class="flex items-center gap-1 text-[9px] font-bold uppercase text-zinc-500">
                  <Timer size={10} class="text-racing" /> 
                  Best: <span class="text-zinc-200">{getBestLap(session.telemetry_runs) || '--'}</span>
                </div>
                <div class="flex items-center gap-1 text-[9px] font-bold uppercase text-zinc-500">
                  <Activity size={10} class="text-racing" /> 
                  Telemetrie: <span class="text-zinc-200">{session.telemetry_runs?.length || 0}</span>
                </div>
              </div>
            </div>
            <div class="flex gap-1">
              <button onclick={() => { selectedSession = session; isSessionModalOpen = true; }} class="p-2 text-zinc-500 hover:bg-zinc-800 rounded-full transition-all"><Edit3 size={18} /></button>
              <button onclick={() => requestDelete('sessions', session.id)} class="p-2 text-red-500 hover:bg-red-500/10 rounded-full transition-all"><Trash2 size={18} /></button>
            </div>
          </div>
          
          <!-- FIX BUG NOTE: flex-1 e min-w-0 permettono il wrapping del testo -->
          <div class="flex justify-between items-end mt-4 gap-4">
            <div class="flex-1 min-w-0">
              <p class="text-[10px] text-zinc-500 font-bold uppercase mb-1">Note</p>
              <p class="text-sm text-zinc-300 italic whitespace-pre-wrap break-words leading-relaxed">
                {session.notes || 'Nessuna nota'}
              </p>
            </div>
            <div class="text-right shrink-0">
              <p class="text-[9px] text-zinc-500 font-bold uppercase">Consumo</p>
              <p class="text-2xl font-racing text-white italic">{((Number(session.start_liters) + Number(session.added_liters)) - Number(session.remaining_liters)).toFixed(2)} L</p>
            </div>
          </div>

          <a href="/session/{session.id}" class="mt-5 flex items-center justify-center gap-2 w-full py-3 bg-zinc-800 rounded-xl text-racing text-xs font-bold uppercase tracking-widest hover:bg-racing hover:text-black transition-all">
            Dettaglio Telemetria <ChevronRight size={14} />
          </a>
        </div>
      {/each}
    {:else}
      <h2 class="text-xs uppercase font-bold text-zinc-500 tracking-widest flex items-center gap-2 mb-2"><StickyNote size={14} /> Note Tecniche</h2>
      {#each logs as log}
        <div class="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl shadow-sm animate-in">
          <div class="flex justify-between items-start mb-2">
            <h3 class="text-racing font-racing text-lg uppercase italic tracking-tight">{log.title || 'Senza Titolo'}</h3>
            <div class="flex gap-1">
              <button onclick={() => { selectedNote = log; isNoteModalOpen = true; }} class="p-2 text-zinc-500 hover:bg-zinc-800 rounded-full transition-all"><Edit3 size={18} /></button>
              <button onclick={() => requestDelete('logs', log.id)} class="p-2 text-red-500 hover:bg-red-500/10 rounded-full transition-all"><Trash2 size={18} /></button>
            </div>
          </div>
          <p class="text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap break-words">{log.content}</p>
        </div>
      {/each}
    {/if}
  </section>

  <nav class="fixed bottom-0 left-0 right-0 bg-zinc-950/90 backdrop-blur-xl border-t border-zinc-800 px-8 py-4 flex justify-around items-center z-40">
    <button onclick={() => activeTab = 'sessions'} class="flex flex-col items-center gap-1 {activeTab === 'sessions' ? 'text-racing' : 'text-zinc-500'}">
      <Fuel size={24} /><span class="text-[10px] uppercase font-bold">Sessioni</span>
    </button>
    <button onclick={() => activeTab === 'sessions' ? (selectedSession = null, isSessionModalOpen = true) : (selectedNote = null, isNoteModalOpen = true)} class="bg-racing text-black p-4 rounded-2xl shadow-xl -translate-y-8 border-4 border-zinc-950 active:scale-95 transition-transform"><Plus size={32} /></button>
    <button onclick={() => activeTab = 'notes'} class="flex flex-col items-center gap-1 {activeTab === 'notes' ? 'text-racing' : 'text-zinc-500'}">
      <StickyNote size={24} /><span class="text-[10px] uppercase font-bold">Note</span>
    </button>
  </nav>

  <SessionModal isOpen={isSessionModalOpen} sessionData={selectedSession} onClose={() => isSessionModalOpen = false} onSave={loadData} />
  <NoteModal isOpen={isNoteModalOpen} noteData={selectedNote} onClose={() => isNoteModalOpen = false} onSave={loadData} />
  <ConfirmModal isOpen={isConfirmOpen} title="Attenzione!" message="Eliminare definitivamente?" onConfirm={confirmDelete} onCancel={() => isConfirmOpen = false} />
</main>