export const TN_DISTRICTS = [
  'Ariyalur', 'Chengalpattu', 'Chennai', 'Coimbatore', 'Cuddalore',
  'Dharmapuri', 'Dindigul', 'Erode', 'Kallakurichi', 'Kancheepuram',
  'Kanniyakumari', 'Karur', 'Krishnagiri', 'Madurai', 'Mayiladuthurai',
  'Nagapattinam', 'Namakkal', 'Nilgiris', 'Perambalur', 'Pudukkottai',
  'Ramanathapuram', 'Ranipet', 'Salem', 'Sivaganga', 'Tenkasi',
  'Thanjavur', 'Theni', 'Thoothukudi', 'Tiruchirappalli', 'Tirunelveli',
  'Tirupathur', 'Tiruppur', 'Tiruvallur', 'Tiruvannamalai', 'Tiruvarur',
  'Vellore', 'Viluppuram', 'Virudhunagar',
];

const DEMO_VARIETY_BASE = {
  'Ponni': { riceWholesale: 46, riceRetail: 62, paddyWholesale: 24, paddyRetail: 30 },
  'Boiled Ponni': { riceWholesale: 48, riceRetail: 64, paddyWholesale: 25, paddyRetail: 31 },
  'Raw Ponni': { riceWholesale: 45, riceRetail: 60, paddyWholesale: 23.5, paddyRetail: 29.5 },
  'Seeraga Samba': { riceWholesale: 112, riceRetail: 145, paddyWholesale: 54, paddyRetail: 66 },
  'Sona Masoori': { riceWholesale: 50, riceRetail: 68, paddyWholesale: 26, paddyRetail: 32 },
  'Basmati': { riceWholesale: 98, riceRetail: 135, paddyWholesale: 46, paddyRetail: 58 },
  'Idli Rice': { riceWholesale: 42, riceRetail: 58, paddyWholesale: 22, paddyRetail: 28 },
  'IR64': { riceWholesale: 36, riceRetail: 48, paddyWholesale: 20.5, paddyRetail: 26 },
  'Matta Rice': { riceWholesale: 58, riceRetail: 78, paddyWholesale: 29, paddyRetail: 36 },
  'HMT Rice': { riceWholesale: 54, riceRetail: 72, paddyWholesale: 27.5, paddyRetail: 34 },
};

export const DEMO_VARIETIES = Object.keys(DEMO_VARIETY_BASE);

const DISTRICT_MARKETS = {
  Chennai: 'Koyambedu Regulated Market',
  Coimbatore: 'Pollachi Uzhavar Sandhai',
  Madurai: 'Mattuthavani Mandi',
  Thanjavur: 'Thanjavur Delta Regulated Market',
  Tiruchirappalli: 'Gandhi Market',
  Salem: 'Salem Leigh Bazaar',
  Erode: 'Erode Regulated Market',
  Tirunelveli: 'Nellai Town Mandi',
  Vellore: 'Vellore Regulated Market',
  Dindigul: 'Dindigul Oddanchatram Market',
};

function getDistrictDelta(district) {
  const idx = TN_DISTRICTS.indexOf(district);
  if (idx === -1) return 0;
  return Math.round((((idx % 7) - 2) * 0.85) * 100) / 100;
}

function buildDemoRecord({ district, variety, commodityType, priceType, baseKg, daysAgo = 0 }) {
  const delta = getDistrictDelta(district);
  const trendOffset = Math.round(Math.sin(daysAgo * 0.9) * 1.2 * 100) / 100;
  const modalKg = Math.max(15, Math.round((baseKg + delta + trendOffset) * 100) / 100);
  const minKg = Math.round((modalKg * 0.94) * 100) / 100;
  const maxKg = Math.round((modalKg * 1.07) * 100) / 100;
  const reportedDate = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

  return {
    state: 'Tamil Nadu',
    district,
    market: DISTRICT_MARKETS[district] || `${district} Regulated Market`,
    commodity: commodityType === 'paddy' ? 'Paddy (Dhan)' : 'Milled Rice',
    variety,
    commodityType,
    priceType,
    minPricePerKg: minKg,
    maxPricePerKg: maxKg,
    modalPricePerKg: modalKg,
    minPricePerQuintal: Math.round(minKg * 100 * 100) / 100,
    maxPricePerQuintal: Math.round(maxKg * 100 * 100) / 100,
    modalPricePerQuintal: Math.round(modalKg * 100 * 100) / 100,
    reportedDate,
    fetchedAt: new Date().toISOString(),
    source: 'Demo Sample Data (Not Live Government Prices)',
    isDemo: true,
  };
}

export function getDemoMarketPrices({ district = 'Chennai', variety = 'All' } = {}) {
  const resolvedDistrict = district && district !== 'All' ? district : 'Chennai';
  const resolvedVariety = variety && variety !== 'All' ? variety : 'Ponni';
  const base = DEMO_VARIETY_BASE[resolvedVariety] || DEMO_VARIETY_BASE['Ponni'];

  const buildGroup = (commodityType, wholesaleBase, retailBase) => {
    const wholesaleLatest = buildDemoRecord({
      district: resolvedDistrict,
      variety: resolvedVariety,
      commodityType,
      priceType: 'wholesale',
      baseKg: wholesaleBase,
      daysAgo: 0,
    });
    const retailLatest = buildDemoRecord({
      district: resolvedDistrict,
      variety: resolvedVariety,
      commodityType,
      priceType: 'retail',
      baseKg: retailBase,
      daysAgo: 0,
    });

    const wholesaleHistory = [];
    const retailHistory = [];
    for (let d = 6; d >= 0; d -= 1) {
      const wRec = buildDemoRecord({
        district: resolvedDistrict,
        variety: resolvedVariety,
        commodityType,
        priceType: 'wholesale',
        baseKg: wholesaleBase,
        daysAgo: d,
      });
      wholesaleHistory.push({
        date: wRec.reportedDate,
        market: wRec.market,
        district: wRec.district,
        variety: wRec.variety,
        minKg: wRec.minPricePerKg,
        maxKg: wRec.maxPricePerKg,
        modalKg: wRec.modalPricePerKg,
        modalQuintal: wRec.modalPricePerQuintal,
      });

      const rRec = buildDemoRecord({
        district: resolvedDistrict,
        variety: resolvedVariety,
        commodityType,
        priceType: 'retail',
        baseKg: retailBase,
        daysAgo: d,
      });
      retailHistory.push({
        date: rRec.reportedDate,
        market: rRec.market,
        district: rRec.district,
        variety: rRec.variety,
        modalKg: rRec.modalPricePerKg,
        modalQuintal: rRec.modalPricePerQuintal,
      });
    }

    return {
      wholesale: wholesaleLatest,
      retail: retailLatest,
      history: {
        wholesale: wholesaleHistory,
        retail: retailHistory,
      },
    };
  };

  return {
    isDemo: true,
    demoNotice: 'Demo Data – Not Live Government Prices',
    districts: TN_DISTRICTS,
    selectedDistrict: district || 'Chennai',
    varieties: DEMO_VARIETIES,
    selectedVariety: variety || 'All',
    sources: [
      {
        id: 'agmarknet',
        name: 'AGMARKNET (data.gov.in)',
        priceType: 'Wholesale (Milled Rice & Paddy)',
        available: false,
        reason: 'DATA_GOV_API_KEY not configured — showing sample Tamil Nadu wholesale prices.',
      },
      {
        id: 'consumer_affairs',
        name: 'Department of Consumer Affairs (fcainfoweb.nic.in)',
        priceType: 'Retail',
        available: false,
        reason: 'Live retail feed not configured — showing sample Tamil Nadu retail prices.',
      },
      {
        id: 'tn_agrimark',
        name: 'TN Agricultural Marketing Dept. (agrimark.tn.gov.in)',
        priceType: 'Wholesale (Regulated Markets)',
        available: false,
        reason: 'No open public REST API; state mandi prices are represented via sample data.',
      },
    ],
    milledRice: buildGroup('milled_rice', base.riceWholesale, base.riceRetail),
    paddy: buildGroup('paddy', base.paddyWholesale, base.paddyRetail),
    lastSyncedAt: new Date().toISOString(),
  };
}
