import { createClient } from '@supabase/supabase-js'
// Importiamo le variabili usando il sistema ufficiale di SvelteKit
import { PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY } from '$env/static/public';

// Se queste variabili sono vuote, SvelteKit ti darà un errore chiaro in fase di compilazione
export const supabase = createClient(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY)