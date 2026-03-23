<script>
  import "../app.css";
  import { onMount } from 'svelte';
  import { supabase } from '$lib/supabaseClient';

  // In Svelte 5 le "props" si ricevono così
  let { children } = $props();
  
  // Stato reattivo per l'utente
  let user = $state(null);

  onMount(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      user = session?.user ?? null;
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      user = session?.user ?? null;
    });

    return () => subscription.unsubscribe();
  });
</script>

<div class="min-h-screen bg-zinc-950 font-sans">
  {@render children()}
</div>