<script>
  import { supabase } from '$lib/supabaseClient';
  import { goto } from '$app/navigation';

  let email = '';
  let password = '';
  let loading = false;
  let errorMessage = '';

  async function handleLogin() {
    loading = true;
    errorMessage = '';
    
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      errorMessage = "Errore: " + error.message;
    } else {
      goto('/'); // Vai alla home dopo il login
    }
    loading = false;
  }
</script>

<div class="flex flex-col items-center justify-center min-h-screen p-4 bg-zinc-950">
  <div class="w-full max-w-md p-8 bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl">
    <h1 class="text-4xl font-racing text-racing text-center mb-8 uppercase tracking-widest">Acesso Kart Monitor</h1>
    
    <div class="space-y-4">
      <div>
        <label class="block text-xs uppercase text-zinc-500 font-bold mb-1 ml-1" for="email">Email</label>
        <input 
          id="email"
          type="email" 
          bind:value={email}
          placeholder="tua@email.com"
          class="w-full p-3 bg-zinc-800 border-none rounded-xl text-white focus:ring-2 focus:ring-racing transition-all"
        />
      </div>
      
      <div>
        <label class="block text-xs uppercase text-zinc-500 font-bold mb-1 ml-1" for="password">Password</label>
        <input 
          id="password"
          type="password" 
          bind:value={password}
          placeholder="••••••••"
          class="w-full p-3 bg-zinc-800 border-none rounded-xl text-white focus:ring-2 focus:ring-racing transition-all"
        />
      </div>

      {#if errorMessage}
        <p class="text-red-500 text-sm text-center">{errorMessage}</p>
      {/if}

      <button 
        on:click={handleLogin}
        disabled={loading}
        class="w-full py-4 bg-racing text-black font-bold rounded-xl hover:bg-yellow-500 transition-colors uppercase tracking-wider"
      >
        {loading ? 'Entrando...' : 'Accedi'}
      </button>
    </div>
  </div>
</div>