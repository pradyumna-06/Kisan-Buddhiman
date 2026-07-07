/**
 * KisanBuddhiमान — Maharashtra Crops & Mandis Master Data
 * Shared across all HTML pages via <script src="mh_crops_mandis.js">
 */

// ── All Maharashtra crops (value → display label) ──────────────────────────
const MH_ALL_CROPS = [
  // Major field crops
  { v:'onion',       l:'Onion / कांदा 🧅',          season:['kharif','rabi'] },
  { v:'tomato',      l:'Tomato / टमाटर 🍅',          season:['kharif','rabi'] },
  { v:'soybean',     l:'Soybean / सोयाबीन 🌿',       season:['kharif'] },
  { v:'cotton',      l:'Cotton / कापूस 🌸',           season:['kharif'] },
  { v:'wheat',       l:'Wheat / गहू 🌾',              season:['rabi'] },
  { v:'rice',        l:'Rice / तांदूळ 🍚',            season:['kharif'] },
  { v:'maize',       l:'Maize / मका 🌽',              season:['kharif','rabi'] },
  { v:'jowar',       l:'Jowar / ज्वारी 🌾',           season:['kharif','rabi'] },
  { v:'bajra',       l:'Bajra / बाजरी',               season:['kharif'] },
  { v:'tur_arhar',   l:'Tur/Arhar / तूर 🫘',          season:['kharif'] },
  { v:'urad',        l:'Urad / उडीद',                 season:['kharif','rabi'] },
  { v:'moong',       l:'Moong / मूग',                 season:['kharif','zaid'] },
  { v:'chickpea',    l:'Chickpea / हरभरा',            season:['rabi'] },
  { v:'lentil',      l:'Lentil / मसूर',               season:['rabi'] },
  { v:'groundnut',   l:'Groundnut / भुईमूग 🥜',       season:['kharif','rabi'] },
  { v:'mustard',     l:'Mustard / मोहरी',             season:['rabi'] },
  { v:'sunflower',   l:'Sunflower / सूर्यफूल',        season:['rabi','zaid'] },
  { v:'sugarcane',   l:'Sugarcane / ऊस 🎋',           season:['kharif','rabi'] },
  { v:'potato',      l:'Potato / बटाटा 🥔',           season:['rabi'] },
  // Vegetables
  { v:'garlic',      l:'Garlic / लसूण',               season:['rabi'] },
  { v:'ginger',      l:'Ginger / आले',                season:['kharif'] },
  { v:'turmeric',    l:'Turmeric / हळद',              season:['kharif'] },
  { v:'chilli',      l:'Chilli / मिरची 🌶️',           season:['kharif','rabi'] },
  { v:'brinjal',     l:'Brinjal / वांगे',             season:['kharif','rabi'] },
  { v:'cabbage',     l:'Cabbage / कोबी',              season:['rabi'] },
  { v:'cauliflower', l:'Cauliflower / फुलकोबी',       season:['rabi'] },
  { v:'ladyfinger',  l:'Ladyfinger / भेंडी',          season:['kharif','zaid'] },
  { v:'cucumber',    l:'Cucumber / काकडी',            season:['zaid'] },
  { v:'pumpkin',     l:'Pumpkin / भोपळा',             season:['kharif'] },
  { v:'carrot',      l:'Carrot / गाजर',               season:['rabi'] },
  { v:'peas',        l:'Peas / वाटाणे',               season:['rabi'] },
  { v:'french_beans',l:'French Beans / फरसबी',        season:['rabi'] },
  { v:'bitter_gourd',l:'Bitter Gourd / कारले',        season:['kharif','zaid'] },
  { v:'bottle_gourd',l:'Bottle Gourd / दुधी भोपळा',  season:['kharif','zaid'] },
  { v:'drumstick',   l:'Drumstick / शेवगा',           season:['kharif'] },
  { v:'sweet_corn',  l:'Sweet Corn / गोड मका',        season:['kharif','zaid'] },
  // Oilseeds
  { v:'sesame',      l:'Sesame / तीळ',                season:['kharif'] },
  { v:'castor',      l:'Castor / एरंडी',              season:['kharif'] },
  { v:'safflower',   l:'Safflower / करडई',            season:['rabi'] },
  { v:'linseed',     l:'Linseed / जवस',               season:['rabi'] },
  // Pulses
  { v:'mothbeans',   l:'Moth Beans / मटकी',           season:['kharif'] },
  { v:'blackgram',   l:'Black Gram / काळा उडीद',      season:['kharif'] },
  { v:'pigeonpeas',  l:'Pigeon Peas / तूर',           season:['kharif'] },
  { v:'coriander',   l:'Coriander / धने',             season:['rabi'] },
  { v:'fenugreek',   l:'Fenugreek / मेथी',            season:['rabi'] },
];

// ── All Maharashtra mandis ─────────────────────────────────────────────────
const MH_ALL_MANDIS = [
  // Nashik Division
  { v:'lasalgaon',          l:'Lasalgaon APMC (Nashik)',          d:'Nashik' },
  { v:'pimpalgaon baswant', l:'Pimpalgaon Baswant (Nashik)',      d:'Nashik' },
  { v:'niphad',             l:'Niphad (Nashik)',                  d:'Nashik' },
  { v:'nashik',             l:'Nashik APMC',                      d:'Nashik' },
  { v:'yeola',              l:'Yeola (Nashik)',                   d:'Nashik' },
  { v:'chandwad',           l:'Chandwad (Nashik)',                d:'Nashik' },
  { v:'dindori',            l:'Dindori (Nashik)',                 d:'Nashik' },
  { v:'sinnar',             l:'Sinnar (Nashik)',                  d:'Nashik' },
  { v:'manmad',             l:'Manmad (Nashik)',                  d:'Nashik' },
  // Pune Division
  { v:'pune',               l:'Pune APMC (Market Yard)',          d:'Pune' },
  { v:'market yard pune',   l:'Market Yard Pune',                 d:'Pune' },
  { v:'narayangaon',        l:'Narayangaon (Pune)',               d:'Pune' },
  { v:'junnar',             l:'Junnar (Pune)',                    d:'Pune' },
  { v:'baramati',           l:'Baramati (Pune)',                  d:'Pune' },
  { v:'indapur',            l:'Indapur (Pune)',                   d:'Pune' },
  { v:'solapur',            l:'Solapur APMC',                     d:'Solapur' },
  { v:'satara',             l:'Satara APMC',                      d:'Satara' },
  { v:'karad',              l:'Karad (Satara)',                   d:'Satara' },
  { v:'sangli',             l:'Sangli APMC',                      d:'Sangli' },
  { v:'miraj',              l:'Miraj (Sangli)',                   d:'Sangli' },
  { v:'kolhapur',           l:'Kolhapur APMC',                    d:'Kolhapur' },
  { v:'ichalkaranji',       l:'Ichalkaranji (Kolhapur)',          d:'Kolhapur' },
  // Marathwada
  { v:'aurangabad',         l:'Aurangabad APMC',                  d:'Aurangabad' },
  { v:'latur',              l:'Latur APMC',                       d:'Latur' },
  { v:'nanded',             l:'Nanded APMC',                      d:'Nanded' },
  { v:'osmanabad',          l:'Osmanabad APMC',                   d:'Osmanabad' },
  { v:'parbhani',           l:'Parbhani APMC',                    d:'Parbhani' },
  { v:'hingoli',            l:'Hingoli APMC',                     d:'Hingoli' },
  { v:'jalna',              l:'Jalna APMC',                       d:'Jalna' },
  { v:'beed',               l:'Beed APMC',                        d:'Beed' },
  { v:'ambajogai',          l:'Ambajogai (Beed)',                 d:'Beed' },
  // Vidarbha
  { v:'nagpur',             l:'Nagpur APMC',                      d:'Nagpur' },
  { v:'amravati',           l:'Amravati APMC',                    d:'Amravati' },
  { v:'akola',              l:'Akola APMC',                       d:'Akola' },
  { v:'washim',             l:'Washim APMC',                      d:'Washim' },
  { v:'yavatmal',           l:'Yavatmal APMC',                    d:'Yavatmal' },
  { v:'wardha',             l:'Wardha APMC',                      d:'Wardha' },
  { v:'chandrapur',         l:'Chandrapur APMC',                  d:'Chandrapur' },
  { v:'buldhana',           l:'Buldhana APMC',                    d:'Buldhana' },
  { v:'katol',              l:'Katol (Nagpur)',                   d:'Nagpur' },
  { v:'gadchiroli',         l:'Gadchiroli APMC',                  d:'Gadchiroli' },
  // Jalgaon/Dhule
  { v:'jalgaon',            l:'Jalgaon APMC',                     d:'Jalgaon' },
  { v:'dhule',              l:'Dhule APMC',                       d:'Dhule' },
  { v:'nandurbar',          l:'Nandurbar APMC',                   d:'Nandurbar' },
  { v:'raver',              l:'Raver (Jalgaon)',                  d:'Jalgaon' },
  { v:'chalisgaon',         l:'Chalisgaon (Jalgaon)',             d:'Jalgaon' },
  { v:'muktainagar',        l:'Muktainagar (Jalgaon)',            d:'Jalgaon' },
  { v:'pachora',            l:'Pachora (Jalgaon)',                d:'Jalgaon' },
  // Ahmednagar
  { v:'ahmednagar',         l:'Ahmednagar APMC',                  d:'Ahmednagar' },
  { v:'rahuri',             l:'Rahuri (Ahmednagar)',              d:'Ahmednagar' },
  { v:'kopargaon',          l:'Kopargaon (Ahmednagar)',           d:'Ahmednagar' },
  { v:'shrigonda',          l:'Shrigonda (Ahmednagar)',           d:'Ahmednagar' },
  { v:'newasa',             l:'Newasa (Ahmednagar)',              d:'Ahmednagar' },
  // Konkan
  { v:'ratnagiri',          l:'Ratnagiri APMC',                   d:'Ratnagiri' },
  { v:'alibag',             l:'Alibag (Raigad)',                  d:'Raigad' },
  { v:'panvel',             l:'Panvel (Raigad)',                  d:'Raigad' },
  { v:'thane',              l:'Thane APMC',                       d:'Thane' },
  { v:'kalyan',             l:'Kalyan (Thane)',                   d:'Thane' },
];

/**
 * Build a <select> element's innerHTML from MH_ALL_CROPS
 * @param {string} selectedValue - pre-selected crop value
 * @param {string} [seasonFilter] - 'kharif'|'rabi'|'zaid'|null (null = all)
 */
function buildCropOptions(selectedValue = 'onion', seasonFilter = null) {
  return MH_ALL_CROPS
    .filter(c => !seasonFilter || c.season.includes(seasonFilter))
    .map(c => `<option value="${c.v}"${c.v === selectedValue ? ' selected' : ''}>${c.l}</option>`)
    .join('');
}

/**
 * Build a <select> element's innerHTML from MH_ALL_MANDIS
 * @param {string} selectedValue - pre-selected mandi value
 */
function buildMandiOptions(selectedValue = 'lasalgaon') {
  // Group by district
  const districts = [...new Set(MH_ALL_MANDIS.map(m => m.d))];
  return districts.map(dist => {
    const opts = MH_ALL_MANDIS
      .filter(m => m.d === dist)
      .map(m => `<option value="${m.v}"${m.v === selectedValue ? ' selected' : ''}>${m.l}</option>`)
      .join('');
    return `<optgroup label="📍 ${dist}">${opts}</optgroup>`;
  }).join('');
}

/**
 * Populate all crop selects and mandi selects on the page
 */
function populateAllDropdowns() {
  // Crop selects
  const cropSelects = ['pf-crop','st-crop','sa-crop','pd-crop','af-crop','al-crop',
                       'nm-crop','wi-crop','msp-crop','qc-crop','cr-season-crop'];
  cropSelects.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    const cur = el.value || 'onion';
    el.innerHTML = buildCropOptions(cur);
  });

  // Mandi selects
  const mandiSelects = ['pf-mandi','st-mandi','pd-mandi','al-mandi'];
  mandiSelects.forEach(id => {
    const el = document.getElementById(id);
    if (!el || el.tagName !== 'SELECT') return;
    const cur = el.value || 'lasalgaon';
    el.innerHTML = buildMandiOptions(cur);
  });
}
