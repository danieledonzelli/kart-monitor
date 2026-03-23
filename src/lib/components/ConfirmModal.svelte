<script>
  import { AlertTriangle, Trash2, X } from 'lucide-svelte';
  
  // Props in Svelte 5
  let { isOpen = false, title = "Conferma", message = "", onConfirm, onCancel } = $props();
</script>

{#if isOpen}
<div class="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-md p-6">
  <div class="bg-zinc-900 w-full max-w-xs rounded-2xl border border-red-900/30 p-6 shadow-2xl shadow-red-900/20 animate-in zoom-in duration-200">
    
    <div class="flex flex-col items-center text-center">
      <div class="bg-red-500/10 p-4 rounded-full text-red-500 mb-4">
        <AlertTriangle size={32} />
      </div>
      
      <h2 class="text-xl font-racing text-white uppercase italic mb-2">{title}</h2>
      <p class="text-sm text-zinc-400 leading-relaxed mb-8">
        {message}
      </p>
      
      <div class="flex flex-col w-full gap-3">
        <button 
          onclick={onConfirm}
          class="w-full bg-red-600 hover:bg-red-500 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 uppercase tracking-widest transition-colors"
        >
          <Trash2 size={18} /> Elimina
        </button>
        
        <button 
          onclick={onCancel}
          class="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold py-3 rounded-xl uppercase tracking-widest transition-colors"
        >
          Annulla
        </button>
      </div>
    </div>
  </div>
</div>
{/if}