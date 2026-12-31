const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// Abilita le richieste dalla tua Web App
app.use(cors());
app.use(express.json());

// Endpoint: GET /api/player/:allyCode
// Esempio: http://localhost:3000/api/player/123456789
app.get('/api/player/:allyCode', async (req, res) => {
  const allyCode = req.params.allyCode.replace(/-/g, '').trim();

  if (!/^\d{9}$/.test(allyCode)) {
    return res.status(400).json({ error: 'Ally Code non valido (servono 9 cifre)' });
  }

  try {
    // 1. Recupero roster e statistiche da swgoh.gg
    const playerRes = await fetch(`https://swgoh.gg/api/player/${allyCode}/`);
    if (!playerRes.ok) {
      throw new Error(`swgoh.gg ha risposto con stato ${playerRes.status}`);
    }
    const playerData = await playerRes.json();

    // 2. Recupero delle immagini ufficiali dei personaggi (cache semplificata)
    const unitsRes = await fetch('https://swgoh.gg/api/characters/');
    const unitsData = await unitsRes.json();
    const imageMap = {};
    for (const unit of unitsData) {
      imageMap[unit.base_id] = unit.image;
    }

    // 3. Formattazione pulita dei dati per la nostra Web App
    const formattedRoster = playerData.units.map((u) => ({
      id: u.data.base_id,
      name: u.data.name,
      gear: u.data.gear_level,
      relic: u.data.relic_tier ? Math.max(0, u.data.relic_tier - 2) : 0,
      power: u.data.power,
      speed: u.data.stats?.['5'] || 0, // ID 5 = Velocità
      image: imageMap[u.data.base_id] || ''
    }));

    res.json({
      name: playerData.data.name,
      galacticPower: playerData.data.galactic_power,
      allyCode: playerData.data.ally_code,
      roster: formattedRoster
    });
  } catch (error) {
    console.error('Errore fetch swgoh.gg:', error.message);
    res.status(502).json({
      error: 'Impossibile recuperare i dati da swgoh.gg. Riprova tra poco.',
      details: error.message
    });
  }
});

// Endpoint per recuperare le mod equipaggiate
app.get('/api/mods/:allyCode', async (req, res) => {
  const allyCode = req.params.allyCode.replace(/-/g, '').trim();

  try {
    const modsRes = await fetch(`https://swgoh.gg/api/player/${allyCode}/mods/`);
    if (!modsRes.ok) {
      throw new Error(`swgoh.gg mods ha risposto con stato ${modsRes.status}`);
    }
    const modsData = await modsRes.json();
    res.json(modsData);
  } catch (error) {
    res.status(502).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`✅ SWGOH Proxy attivo su http://localhost:${PORT}`);
});
