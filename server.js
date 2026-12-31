const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Header per simulare un normale browser ed evitare il blocco 403
const BROWSER_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'application/json, text/plain, */*',
  'Accept-Language': 'it-IT,it;q=0.9,en-US;q=0.8,en;q=0.7',
  'Referer': 'https://swgoh.gg/'
};

app.get('/api/player/:allyCode', async (req, res) => {
  const allyCode = req.params.allyCode.replace(/-/g, '').trim();

  if (!/^\d{9}$/.test(allyCode)) {
    return res.status(400).json({ error: 'Ally Code non valido (servono 9 cifre)' });
  }

  try {
    const playerRes = await fetch(`https://swgoh.gg/api/player/${allyCode}/`, {
      headers: BROWSER_HEADERS
    });
    if (!playerRes.ok) {
      throw new Error(`swgoh.gg ha risposto con stato ${playerRes.status}`);
    }
    const playerData = await playerRes.json();

    const unitsRes = await fetch('https://swgoh.gg/api/characters/', {
      headers: BROWSER_HEADERS
    });
    const unitsData = await unitsRes.json();
    const imageMap = {};
    for (const unit of unitsData) {
      imageMap[unit.base_id] = unit.image;
    }

    const formattedRoster = playerData.units.map((u) => ({
      id: u.data.base_id,
      name: u.data.name,
      gear: u.data.gear_level,
      relic: u.data.relic_tier ? Math.max(0, u.data.relic_tier - 2) : 0,
      power: u.data.power,
      speed: u.data.stats?.['5'] || 0,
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

app.get('/api/mods/:allyCode', async (req, res) => {
  const allyCode = req.params.allyCode.replace(/-/g, '').trim();

  try {
    const modsRes = await fetch(`https://swgoh.gg/api/player/${allyCode}/mods/`, {
      headers: BROWSER_HEADERS
    });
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
