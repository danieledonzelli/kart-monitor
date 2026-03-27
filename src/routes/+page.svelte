<script>
  import { onMount } from "svelte";
  import { supabase } from "$lib/supabaseClient";
  import { goto } from "$app/navigation";
  import {
    Plus,
    Fuel,
    Calendar,
    History,
    LogOut,
    StickyNote,
    Trash2,
    Edit3,
    Filter,
  } from "lucide-svelte";

  import SessionModal from "$lib/components/SessionModal.svelte";
  import NoteModal from "$lib/components/NoteModal.svelte";
  import ConfirmModal from "$lib/components/ConfirmModal.svelte";

  // --- CONFIGURAZIONE HEADER (STILE FLUTTER) ---
  let scrollY = $state(0);
  const EXPANDED_HEIGHT = 220;
  const COLLAPSED_HEIGHT = 64;
  const scrollDistance = EXPANDED_HEIGHT - COLLAPSED_HEIGHT;

  // Fattore di progresso (0 = aperto, 1 = chiuso)
  let factor = $derived(Math.min(Math.max(scrollY / scrollDistance, 0), 1));

  // Calcoli fluidi per il titolo
  let titleScale = $derived(1 - factor * 0.25); // Riduce leggermente la dimensione
  let titleOpacity = $derived(1); // Sempre visibile

  // --- STATO DATI ---
  let activeTab = $state("sessions");
  let sessions = $state([]);
  let logs = $state([]);
  let filterDate = $state("");

  let isSessionModalOpen = $state(false);
  let selectedSession = $state(null);
  let isNoteModalOpen = $state(false);
  let selectedNote = $state(null);
  let isConfirmOpen = $state(false);
  let itemToDelete = $state({ table: "", id: null });

  let filteredSessions = $derived(
    filterDate ? sessions.filter((s) => s.date >= filterDate) : sessions,
  );

  let totalLiters = $derived(
    filteredSessions.reduce(
      (acc, s) =>
        acc +
        (Number(s.start_liters) +
          Number(s.added_liters) -
          Number(s.remaining_liters)),
      0,
    ),
  );

  onMount(async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) return goto("/login");
    loadData();
  });

  async function loadData() {
    const { data: sData } = await supabase
      .from("sessions")
      .select("*")
      .order("date", { ascending: false });
    const { data: lData } = await supabase
      .from("logs")
      .select("*")
      .order("created_at", { ascending: false });
    sessions = sData || [];
    logs = lData || [];
  }

  function requestDelete(table, id) {
    itemToDelete = { table, id };
    isConfirmOpen = true;
  }

  async function confirmDelete() {
    const { table, id } = itemToDelete;
    const { error } = await supabase.from(table).delete().eq("id", id);
    if (!error) {
      isConfirmOpen = false;
      loadData();
    }
  }
</script>

<svelte:window bind:scrollY />

<!-- ... (resto dello script invariato) ... -->

<main class="max-w-md mx-auto min-h-screen pb-32 px-4">
  <!-- HEADER FISSO (Contenitore di base) -->
  <div class="sticky top-0 z-50 -mx-4 h-16 pointer-events-none">
    
    <!-- SFONDO BARRA (Appare gradualmente) -->
    <div 
      class="absolute inset-0 bg-zinc-950 border-zinc-800 transition-opacity duration-200"
      style="opacity: {factor > 0.8 ? 1 : 0}; border-bottom-width: {factor > 0.8 ? '1px' : '0px'};"
    ></div>

    <!-- AREA IMMAGINE -->
    <div 
      class="absolute top-0 left-0 w-full overflow-hidden pointer-events-none"
      style="height: {EXPANDED_HEIGHT}px; transform: translateY({-scrollY * 0.6}px); opacity: {1 - factor};"
    >
      <img 
        src="/monitor_kart_banner.png" 
        alt="Kart Monitor" 
        class="w-full h-full object-cover" 
      />
      <div class="absolute inset-0 bg-gradient-to-t from-zinc-950 via-transparent to-transparent"></div>
    </div>

   <!-- TITOLO (CORRETTO PER IL TAGLIO DELLA R) -->
    <div 
      class="absolute w-full px-5 flex items-center transition-all duration-150"
      style="
        height: {COLLAPSED_HEIGHT}px;
        top: 0;
        justify-content: {factor > 0.8 ? 'center' : 'flex-start'};
        transform: translateY({factor > 0.8 ? 0 : (EXPANDED_HEIGHT - COLLAPSED_HEIGHT - 25) * (1 - factor)}px);
      "
    >
      <h1 
        class="font-racing text-racing uppercase italic tracking-tighter will-change-transform leading-none whitespace-nowrap pr-4" 
        style="
          font-size: clamp(2.2rem, 10vw, 3.5rem); 
          transform: scale({1 - (factor * 0.25)}); 
          transform-origin: {factor > 0.8 ? 'center' : 'left'} center;
          filter: drop-shadow(0 4px 6px rgba(0,0,0,{1 - factor}));
        "
      >
        Kart Monitor
      </h1>
    </div>

    <!-- TASTO LOGOUT -->
    <button 
      onclick={() => supabase.auth.signOut().then(() => goto('/login'))} 
      class="absolute top-3 right-4 p-2 bg-black/40 backdrop-blur-md rounded-full text-white border border-white/10 z-50 pointer-events-auto active:scale-90 transition-transform"
    >
      <LogOut size={18} />
    </button>
  </div>

  <!-- SPAZIATORE DINAMICO (Aumentato per compensare il titolo più grande) -->
  <div style="height: {EXPANDED_HEIGHT - COLLAPSED_HEIGHT + 30}px;"></div>

  <!-- ... (resto del contenuto invariato) ... -->

  <!-- CONTENUTO PRINCIPALE -->
  <div class="relative z-10">
    {#if activeTab === "sessions"}
      <!-- BOX CONSUMO TOTALE -->
      <div
        class="bg-zinc-900 border-l-4 border-racing p-5 rounded-r-xl shadow-lg mb-4 animate-in flex justify-between items-center"
      >
        <div>
          <p
            class="text-[10px] uppercase font-bold text-zinc-500 tracking-widest leading-none mb-1"
          >
            Consumo Totale {filterDate ? "Filtrato" : ""}
          </p>
          <p class="text-5xl font-racing text-white leading-none">
            {totalLiters.toFixed(2)}
            <span class="text-xl text-racing italic">L</span>
          </p>
        </div>
        <!-- Icona distributore grigia come in Flutter -->
        <Fuel size={48} class="text-zinc-800" />
      </div>

      <div
        class="flex items-center gap-3 bg-zinc-900/50 p-3 rounded-xl border border-zinc-800 mb-6 animate-in"
      >
        <div class="bg-zinc-800 p-2 rounded-lg text-zinc-500">
          <Filter size={16} />
        </div>
        <div class="flex-1">
          <label
            for="filter-date"
            class="text-[9px] uppercase font-bold text-zinc-500 block"
            >Mostra dal:</label
          >
          <input
            id="filter-date"
            type="date"
            bind:value={filterDate}
            class="bg-transparent border-none text-white p-0 focus:ring-0 w-full text-sm"
          />
        </div>
        {#if filterDate}<button
            onclick={() => (filterDate = "")}
            class="text-zinc-500 text-xs font-bold uppercase mr-2">Reset</button
          >{/if}
      </div>
    {/if}

    <section class="space-y-4">
      <h2
        class="text-xs uppercase font-bold text-zinc-500 tracking-widest flex items-center gap-2 mb-2"
      >
        {#if activeTab === "sessions"}<History size={14} /> Sessioni{:else}<StickyNote
            size={14}
          /> Note Tecniche{/if}
      </h2>

      {#if activeTab === "sessions"}
        {#each filteredSessions as session}
          <div
            class="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl shadow-sm animate-in"
          >
            <div class="flex justify-between items-start">
              <span class="text-racing font-racing text-lg italic"
                >{new Date(session.date).toLocaleDateString("it-IT")}</span
              >
              <div class="flex gap-1">
                <!-- Tasto Modifica -->
                <button
                  onclick={() => {
                    selectedSession = session;
                    isSessionModalOpen = true;
                  }}
                  class="p-2 text-zinc-500 hover:text-racing hover:bg-racing/10 rounded-full transition-all"
                >
                  <Edit3 size={18} />
                </button>

                <!-- Tasto Elimina -->
                <button
                  onclick={() => requestDelete("sessions", session.id)}
                  class="p-2 text-red-500 hover:bg-red-500/10 rounded-full transition-all"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
            <div class="flex justify-between items-end mt-3">
              <p class="text-xs text-zinc-400 italic max-w-[60%] line-clamp-2">
                {session.notes || "Nessuna nota"}
              </p>
              <div class="text-right">
                <p
                  class="text-[9px] uppercase font-bold text-zinc-600 leading-none mb-1 tracking-tighter"
                >
                  Consumo
                </p>
                <span
                  class="text-2xl font-racing text-white italic leading-none"
                  >{(
                    Number(session.start_liters) +
                    Number(session.added_liters) -
                    Number(session.remaining_liters)
                  ).toFixed(2)} L</span
                >
              </div>
            </div>
          </div>
        {/each}
      {:else}
        {#each logs as log}
          <div
            class="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl shadow-sm animate-in"
          >
            <div class="flex justify-between items-start mb-2">
              <h3
                class="text-racing font-racing text-lg uppercase italic tracking-tight"
              >
                {log.title || "Senza Titolo"}
              </h3>
<div class="flex gap-1">
  <!-- Tasto Modifica Nota -->
  <button 
    onclick={() => { selectedNote = log; isNoteModalOpen = true; }} 
    class="p-2 text-zinc-500 hover:text-racing hover:bg-racing/10 rounded-full transition-all"
  >
    <Edit3 size={18} />
  </button>
  
  <!-- Tasto Elimina Nota -->
  <button 
    onclick={() => requestDelete('logs', log.id)} 
    class="p-2 text-red-500 hover:bg-red-500/10 rounded-full transition-all"
  >
    <Trash2 size={18} />
  </button>
</div>
            </div>
            <p
              class="text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap font-light"
            >
              {log.content}
            </p>
            <p
              class="text-[9px] text-zinc-600 mt-4 uppercase font-bold tracking-widest border-t border-zinc-800/50 pt-2"
            >
              Inserita il {new Date(log.created_at).toLocaleDateString()}
            </p>
          </div>
        {/each}
      {/if}
    </section>
  </div>

  <!-- NAVIGAZIONE BOTTOM -->
  <nav
    class="fixed bottom-0 left-0 right-0 bg-zinc-950/90 backdrop-blur-xl border-t border-zinc-800 px-8 py-4 flex justify-around items-center z-40"
  >
    <button
      onclick={() => (activeTab = "sessions")}
      class="flex flex-col items-center gap-1 transition-colors {activeTab ===
      'sessions'
        ? 'text-racing'
        : 'text-zinc-500'}"
    >
      <Fuel size={24} /><span
        class="text-[10px] uppercase font-bold tracking-tighter">Sessioni</span
      >
    </button>
    <button
      onclick={() => {
        if (activeTab === "sessions") {
          selectedSession = null;
          isSessionModalOpen = true;
        } else {
          selectedNote = null;
          isNoteModalOpen = true;
        }
      }}
      class="bg-racing text-black p-4 rounded-2xl shadow-xl shadow-racing/20 -translate-y-8 border-4 border-zinc-950 active:scale-90 transition-transform"
    >
      <Plus size={32} strokeWidth={3} />
    </button>
    <button
      onclick={() => (activeTab = "notes")}
      class="flex flex-col items-center gap-1 transition-colors {activeTab ===
      'notes'
        ? 'text-racing'
        : 'text-zinc-500'}"
    >
      <StickyNote size={24} /><span
        class="text-[10px] uppercase font-bold tracking-tighter">Note</span
      >
    </button>
  </nav>

  <!-- MODALS -->
  <SessionModal
    isOpen={isSessionModalOpen}
    sessionData={selectedSession}
    onClose={() => (isSessionModalOpen = false)}
    onSave={loadData}
  />
  <NoteModal
    isOpen={isNoteModalOpen}
    noteData={selectedNote}
    onClose={() => (isNoteModalOpen = false)}
    onSave={loadData}
  />
  <ConfirmModal
    isOpen={isConfirmOpen}
    title="Attenzione!"
    message="Sei sicuro di voler eliminare questo elemento? L'azione è irreversibile."
    onConfirm={confirmDelete}
    onCancel={() => (isConfirmOpen = false)}
  />
</main>

<style>
  .animate-in {
    animation: fadeIn 0.4s ease-out forwards;
  }
  @keyframes fadeIn {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  :global(body) {
    background-color: #09090b;
    overscroll-behavior-y: none;
  }
</style>
