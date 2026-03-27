<script>
  import { supabase } from '$lib/supabaseClient';
  import { X, FileUp, Activity, AlertTriangle } from 'lucide-svelte';
  import Papa from 'papaparse';

  let { isOpen = false, sessionId, onClose, onSave } = $props();
  let isParsing = $state(false);
  let errorMessage = $state('');

  // Funzione di utilità per convertire "M:SS.ms" in secondi totali
  function timeToSeconds(t) {
    if (!t || !t.includes(':')) return parseFloat(t) || 0;
    const p = t.split(':');
    return parseFloat(p[0]) * 60 + parseFloat(p[1]);
  }

  function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    isParsing = true;
    errorMessage = '';

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target.result;
      const lines = text.split('\n');
      
      let beaconMarkers = [], segmentTimes = [], track_name = '', session_time = '', dataStartIndex = -1, headers = [];

      lines.forEach((line, index) => {
        const parts = line.split(',').map(p => p.replace(/"/g, '').trim());
        if (parts[0] === 'Session') track_name = parts[1];
        if (parts[0] === 'Time' && index < 10) session_time = parts[1];
        if (parts[0] === 'Beacon Markers') beaconMarkers = parts.slice(1).map(Number).filter(n => n > 0);
        if (parts[0] === 'Segment Times') segmentTimes = parts.slice(1).filter(t => t !== "");
        if (parts[0] === 'Time' && parts[1] === 'GPS Speed') { dataStartIndex = index; headers = parts; }
      });

      if (dataStartIndex === -1) {
        errorMessage = "Formato CSV non riconosciuto.";
        isParsing = false; return;
      }

      const dataLines = lines.slice(dataStartIndex + 2).join('\n');
      Papa.parse(dataLines, {
        header: false, dynamicTyping: true, skipEmptyLines: true,
        complete: async function(results) {
          const rows = results.data;
          const allLapsRaw = [];
          const idxTime = headers.indexOf('Time'), idxRPM = headers.indexOf('RPM'), idxWater = headers.indexOf('Water Temp'), idxExhaust = headers.indexOf('Exhaust Temp'), idxSpeed = headers.indexOf('GPS Speed');

          let currentLap = 0, lapRows = [];
          rows.forEach(row => {
            if (currentLap < beaconMarkers.length && row[idxTime] > beaconMarkers[currentLap]) {
              if (lapRows.length > 0) {
                allLapsRaw.push({
                  lap_number: currentLap + 1,
                  lap_time: segmentTimes[currentLap] || '0:00.000',
                  max_rpm: Math.round(Math.max(...lapRows.map(r => Number(r[idxRPM]) || 0))),
                  max_water_temp: parseFloat(Math.max(...lapRows.map(r => Number(r[idxWater]) || 0)).toFixed(2)),
                  max_exhaust_temp: parseFloat(Math.max(...lapRows.map(r => Number(r[idxExhaust]) || 0)).toFixed(2)),
                  max_speed: parseFloat(Math.max(...lapRows.map(r => Number(r[idxSpeed]) || 0)).toFixed(2))
                });
              }
              lapRows = []; currentLap++;
            }
            lapRows.push(row);
          });

          // --- FILTRO 50 SECONDI ---
          const lapResults = allLapsRaw.filter(l => timeToSeconds(l.lap_time) >= 50);

          if (lapResults.length === 0) {
            errorMessage = "Nessun giro valido trovato (tutti sotto i 50s).";
            isParsing = false; return;
          }

          // Ricalcola il Best Lap solo sui giri validi
          const validTimes = lapResults.map(l => l.lap_time);
          const timesInSeconds = validTimes.map(t => timeToSeconds(t));
          const best_lap = validTimes[timesInSeconds.indexOf(Math.min(...timesInSeconds))];

          const { data: runData, error: runErr } = await supabase.from('telemetry_runs').insert([{
            session_id: sessionId, track_name, session_time, best_lap, total_laps: lapResults.length
          }]).select();

          if (runErr) { errorMessage = runErr.message; isParsing = false; return; }

          await supabase.from('laps').insert(
            lapResults.map((l, index) => ({ ...l, lap_number: index + 1, run_id: runData[0].id }))
          );
          
          isParsing = false; onSave(); onClose();
        }
      });
    };
    reader.readAsText(file);
  }
</script>

{#if isOpen}
<div class="fixed inset-0 z-[110] flex items-center justify-center bg-black/90 backdrop-blur-sm p-4">
  <div class="bg-zinc-900 w-full max-w-xs rounded-3xl p-6 border border-zinc-800 shadow-2xl text-center">
    <div class="flex justify-end mb-2">
      <button onclick={onClose} class="text-zinc-500 hover:text-white"><X size={20}/></button>
    </div>
    <h2 class="text-xl font-racing text-white uppercase italic mb-6">Importa Corsa</h2>
    
    <input type="file" accept=".csv" onchange={handleFileUpload} class="hidden" id="csv-run" />
    <label for="csv-run" class="flex flex-col items-center gap-3 w-full py-8 bg-zinc-800 border-2 border-dashed {errorMessage ? 'border-red-500' : 'border-zinc-700'} rounded-2xl text-zinc-400 cursor-pointer hover:border-racing transition-all">
      {#if isParsing}
        <Activity size={24} class="animate-spin text-racing" />
        <span class="text-xs font-bold uppercase">Analisi...</span>
      {:else}
        <FileUp size={24} />
        <span class="text-xs font-bold uppercase">Seleziona CSV</span>
      {/if}
    </label>

    {#if errorMessage}
      <div class="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-2 text-red-500 text-[10px] text-left">
        <AlertTriangle size={14} class="shrink-0" /> {errorMessage}
      </div>
    {/if}
  </div>
</div>
{/if}