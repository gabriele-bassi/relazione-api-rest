/* ============================================
   SCRIPT.JS — Relazione Tecnica API REST
   ============================================ */

(function() {
  'use strict';

  // Evidenzia link attivo nella navigazione
  const currentPath = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('nav a').forEach(a => {
    const href = a.getAttribute('href');
    if (href === currentPath) a.classList.add('active');
  });

  // ==========================================
  // POKEAPI — Dashboard
  // ==========================================
  const pokemonInput = document.getElementById('pokemonInput');
  const searchBtn = document.getElementById('searchBtn');
  const errorMsg = document.getElementById('errorMsg');
  const jsonPanel = document.getElementById('jsonPanel');
  const jsonContent = document.getElementById('jsonContent');
  const tablePanel = document.getElementById('tablePanel');
  const tableBody = document.getElementById('tableBody');

  if (!searchBtn) return; // Non siamo nella pagina di progettazione

  async function searchPokemon() {
    const query = pokemonInput.value.trim().toLowerCase();
    if (!query) {
      mostraErrore('Inserisci un nome o un numero di Pokémon.');
      return;
    }

    // Reset
    errorMsg.classList.remove('show');
    jsonPanel.classList.add('loading');
    jsonContent.textContent = '';
    tableBody.innerHTML = '';

    searchBtn.textContent = 'Caricamento...';
    searchBtn.disabled = true;

    try {
      const response = await fetch('https://pokeapi.co/api/v2/pokemon/' + query);

      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('Errore 404 — Pokémon non trovato. Controlla il nome o il numero.');
        } else if (response.status === 500) {
          throw new Error('Errore 500 — Il server non risponde. Riprova più tardi.');
        } else {
          throw new Error('Errore ' + response.status + ' — ' + response.statusText);
        }
      }

      const data = await response.json();

      // Mostra JSON compresso con syntax highlighting
      const compressedJson = compressJsonView(data);
      jsonContent.innerHTML = syntaxHighlight(compressedJson);
      jsonPanel.classList.remove('loading');

      // Popola tabella
      popolaTabella(data);

    } catch (err) {
      jsonPanel.classList.remove('loading');
      jsonContent.textContent = err.message;
      mostraErrore(err.message);
    } finally {
      searchBtn.textContent = 'Cerca Pokémon';
      searchBtn.disabled = false;
    }
  }

  function popolaTabella(data) {
    const types = data.types.map(t => t.type.name).join(', ');
    const stats = {};
    data.stats.forEach(s => { stats[s.stat.name] = s.base_stat; });

    const sprite = data.sprites.other['official-artwork']?.front_default
      || data.sprites.front_default
      || '';

    const righe = [
      { label: 'Nome', value: '<span class="poke-name">' + data.name + '</span>' },
      { label: 'ID', value: '#' + String(data.id).padStart(3, '0') },
      {
        label: 'Sprite',
        value: sprite ? '<img class="poke-sprite" src="' + sprite + '" alt="' + data.name + '">' : '—'
      },
      {
        label: 'Tipo',
        value: data.types.map(t =>
          '<span class="poke-type type-' + t.type.name + '">' + t.type.name + '</span>'
        ).join(' ')
      },
      { label: 'Altezza', value: (data.height / 10) + ' m' },
      { label: 'Peso', value: (data.weight / 10) + ' kg' },
      { label: 'HP', value: stats.hp || '—' },
      { label: 'Attacco', value: stats.attack || '—' },
      { label: 'Difesa', value: stats.defense || '—' },
      { label: 'Velocità', value: stats.speed || '—' },
    ];

    righe.forEach(r => {
      const tr = document.createElement('tr');
      tr.innerHTML = '<td style="color:var(--text-muted);font-weight:500;">' + r.label + '</td><td>' + r.value + '</td>';
      tableBody.appendChild(tr);
    });
  }

  function mostraErrore(msg) {
    errorMsg.innerHTML = msg;
    errorMsg.classList.add('show');
  }

  function compressJsonView(data) {
    if (data === null) return 'null';

    if (Array.isArray(data)) {
      if (data.length === 0) return '[]';
      const label = data.length === 1 ? 'elemento' : 'elementi';
      return '[ ' + data.length + ' ' + label + ' ]';
    }

    if (typeof data === 'object') {
      const keys = Object.keys(data);
      if (keys.length === 0) return '{}';

      const entries = keys.map(function(key) {
        var val = data[key];
        var compressed;

        if (val === null) {
          compressed = 'null';
        } else if (Array.isArray(val)) {
          if (val.length === 0) {
            compressed = '[]';
          } else {
            var label = val.length === 1 ? 'elemento' : 'elementi';
            compressed = '[ ' + val.length + ' ' + label + ' ]';
          }
        } else if (typeof val === 'object') {
          var subKeys = Object.keys(val);
          if (subKeys.length === 0) {
            compressed = '{}';
          } else {
            var propLabel = 'propriet\u00e0';
            compressed = '{ ' + subKeys.length + ' ' + propLabel + ' }';
          }
        } else {
          compressed = JSON.stringify(val);
        }

        return JSON.stringify(key) + ': ' + compressed;
      });

      return '{\n  ' + entries.join(',\n  ') + '\n}';
    }

    return JSON.stringify(data);
  }

  function syntaxHighlight(json) {
    // Escape HTML entities first
    json = json.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    // Single-pass regex replacement for all JSON token types
    return json.replace(
      /("(?:[^"\\]|\\.)*")(\s*:)|("(?:[^"\\]|\\.)*")|(\b(?:true|false)\b)|(\bnull\b)|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g,
      function(match, key, colon, str, bool, nul, num) {
        if (key) return '<span class="json-key">' + key + '</span>' + (colon || '');
        if (str) return '<span class="json-string">' + str + '</span>';
        if (bool) return '<span class="json-boolean">' + bool + '</span>';
        if (nul) return '<span class="json-null">' + nul + '</span>';
        if (num !== undefined) return '<span class="json-number">' + num + '</span>';
        return match;
      }
    );
  }

  searchBtn.addEventListener('click', searchPokemon);
  pokemonInput.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') searchPokemon();
  });

})();
