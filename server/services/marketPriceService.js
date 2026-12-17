const MarketPrice = require('../models/MarketPrice');

const TN_DISTRICTS = [
  'Ariyalur',
  'Chengalpattu',
  'Chennai',
  'Coimbatore',
  'Cuddalore',
  'Dharmapuri',
  'Dindigul',
  'Erode',
  'Kallakurichi',
  'Kancheepuram',
  'Kanniyakumari',
  'Karur',
  'Krishnagiri',
  'Madurai',
  'Mayiladuthurai',
  'Nagapattinam',
  'Namakkal',
  'Nilgiris',
  'Perambalur',
  'Pudukkottai',
  'Ramanathapuram',
  'Ranipet',
  'Salem',
  'Sivaganga',
  'Tenkasi',
  'Thanjavur',
  'Theni',
  'Thoothukudi',
  'Tiruchirappalli',
  'Tirunelveli',
  'Tirupathur',
  'Tiruppur',
  'Tiruvallur',
  'Tiruvannamalai',
  'Tiruvarur',
  'Vellore',
  'Viluppuram',
  'Virudhunagar',
];

const AGMARKNET_RESOURCE_ID = '9ef84268-d588-465a-a308-a864a43d0070';

function parseIndianDate(dateStr) {
  if (!dateStr) return null;
  const parts = String(dateStr).trim().split('/');
  if (parts.length === 3) {
    const [dd, mm, yyyy] = parts.map(Number);
    if (dd && mm && yyyy) {
      return new Date(Date.UTC(yyyy, mm - 1, dd));
    }
  }
  const parsed = new Date(dateStr);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function toValidPrice(val) {
  if (val === undefined || val === null || val === '') return null;
  const num = Number(val);
  return Number.isFinite(num) && num > 0 ? Math.round(num * 100) / 100 : null;
}

function quintalToKg(perQuintal) {
  if (perQuintal === null || perQuintal === undefined) return null;
  return Math.round((perQuintal / 100) * 100) / 100;
}

function classifyCommodity(commodityName) {
  const lower = String(commodityName || '').toLowerCase();
  if (lower.includes('paddy') || lower.includes('dhan')) {
    return 'paddy';
  }
  if (lower.includes('rice')) {
    return 'milled_rice';
  }
  return null;
}

function getSourceStatuses() {
  const hasKey = Boolean(process.env.DATA_GOV_API_KEY && process.env.DATA_GOV_API_KEY.trim());
  const hasRetailResource = Boolean(
    process.env.DATA_GOV_RETAIL_RESOURCE_ID && process.env.DATA_GOV_RETAIL_RESOURCE_ID.trim()
  );

  return [
    {
      id: 'agmarknet',
      name: 'AGMARKNET (data.gov.in)',
      priceType: 'Wholesale (Milled Rice & Paddy)',
      available: hasKey,
      reason: hasKey
        ? 'Configured via DATA_GOV_API_KEY'
        : 'DATA_GOV_API_KEY not set — displaying clearly labelled Demo Data.',
    },
    {
      id: 'consumer_affairs',
      name: 'Department of Consumer Affairs (fcainfoweb.nic.in)',
      priceType: 'Retail',
      available: hasKey && hasRetailResource,
      reason:
        hasKey && hasRetailResource
          ? 'Configured via DATA_GOV_RETAIL_RESOURCE_ID'
          : 'Live retail feed not configured — displaying clearly labelled Demo Data.',
    },
    {
      id: 'tn_agrimark',
      name: 'TN Agricultural Marketing Dept. (agrimark.tn.gov.in)',
      priceType: 'Wholesale (Regulated Markets)',
      available: false,
      reason: 'No open public REST API; state mandi prices are represented via sample data.',
    },
  ];
}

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

const DEMO_VARIETIES = Object.keys(DEMO_VARIETY_BASE);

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
  // Deterministic offset between -2.5 and +3.5 Rs/kg
  return Math.round((((idx % 7) - 2) * 0.85) * 100) / 100;
}

function buildDemoRecord({ district, variety, commodityType, priceType, baseKg, daysAgo = 0 }) {
  const delta = getDistrictDelta(district);
  const trendOffset = Math.round(Math.sin(daysAgo * 0.9) * 1.2 * 100) / 100;
  const modalKg = Math.max(15, Math.round((baseKg + delta + trendOffset) * 100) / 100);
  const minKg = Math.round((modalKg * 0.94) * 100) / 100;
  const maxKg = Math.round((modalKg * 1.07) * 100) / 100;
  const reportedDate = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);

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
    fetchedAt: new Date(),
    source: 'Demo Sample Data (Not Live Government Prices)',
    isDemo: true,
  };
}

function getDemoMarketPrices({ district = 'Chennai', variety = 'All' } = {}) {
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
    sources: getSourceStatuses(),
    milledRice: buildGroup('milled_rice', base.riceWholesale, base.riceRetail),
    paddy: buildGroup('paddy', base.paddyWholesale, base.paddyRetail),
    lastSyncedAt: new Date().toISOString(),
  };
}

async function fetchAgmarknetRecords(apiKey, commodityFilter) {
  const url = new URL(`https://api.data.gov.in/resource/${AGMARKNET_RESOURCE_ID}`);
  url.searchParams.set('api-key', apiKey);
  url.searchParams.set('format', 'json');
  url.searchParams.set('limit', '500');
  url.searchParams.set('filters[state]', 'Tamil Nadu');
  if (commodityFilter) {
    url.searchParams.set('filters[commodity]', commodityFilter);
  }

  const response = await fetch(url.toString(), {
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`AGMARKNET API returned ${response.status}: ${errText.slice(0, 120)}`);
  }

  const json = await response.json();
  return Array.isArray(json.records) ? json.records : [];
}

async function syncMarketPrices() {
  const apiKey = (process.env.DATA_GOV_API_KEY || '').trim();
  const retailResourceId = (process.env.DATA_GOV_RETAIL_RESOURCE_ID || '').trim();

  if (!apiKey) {
    return {
      synced: true,
      isDemo: true,
      insertedOrUpdated: DEMO_VARIETIES.length,
      message: 'Demo Data – Not Live Government Prices (DATA_GOV_API_KEY is not configured; showing sample Tamil Nadu market prices).',
    };
  }

  let totalUpserted = 0;
  const errors = [];

  try {
    // Fetch Milled Rice and Paddy separately from AGMARKNET
    const [riceRecords, paddyCommonRecords, paddyBasmatiRecords] = await Promise.all([
      fetchAgmarknetRecords(apiKey, 'Rice').catch((e) => {
        errors.push(e.message);
        return [];
      }),
      fetchAgmarknetRecords(apiKey, 'Paddy(Dhan)(Common)').catch((e) => {
        errors.push(e.message);
        return [];
      }),
      fetchAgmarknetRecords(apiKey, 'Paddy(Dhan)(Basmati)').catch(() => []),
    ]);

    const allWholesale = [...riceRecords, ...paddyCommonRecords, ...paddyBasmatiRecords];

    for (const rec of allWholesale) {
      const commodityType = classifyCommodity(rec.commodity);
      if (!commodityType) continue;

      const reportedDate = parseIndianDate(rec.arrival_date);
      if (!reportedDate || !rec.district) continue;

      const minQ = toValidPrice(rec.min_price);
      const maxQ = toValidPrice(rec.max_price);
      const modalQ = toValidPrice(rec.modal_price);

      if (minQ === null && maxQ === null && modalQ === null) continue;

      const doc = {
        state: rec.state || 'Tamil Nadu',
        district: String(rec.district).trim(),
        market: String(rec.market || '').trim(),
        commodity: String(rec.commodity).trim(),
        commodityType,
        variety: String(rec.variety || 'Common').trim(),
        priceType: 'wholesale',
        minPricePerQuintal: minQ,
        maxPricePerQuintal: maxQ,
        modalPricePerQuintal: modalQ,
        minPricePerKg: quintalToKg(minQ),
        maxPricePerKg: quintalToKg(maxQ),
        modalPricePerKg: quintalToKg(modalQ),
        source: 'AGMARKNET (data.gov.in)',
        reportedDate,
        fetchedAt: new Date(),
      };

      await MarketPrice.findOneAndUpdate(
        {
          district: doc.district,
          market: doc.market,
          commodity: doc.commodity,
          variety: doc.variety,
          commodityType: doc.commodityType,
          priceType: doc.priceType,
          reportedDate: doc.reportedDate,
          source: doc.source,
        },
        { $set: doc },
        { upsert: true, new: true }
      );
      totalUpserted += 1;
    }
  } catch (err) {
    errors.push(err.message);
  }

  // Optional: Retail dataset from data.gov.in if DATA_GOV_RETAIL_RESOURCE_ID is provided
  if (retailResourceId) {
    try {
      const retailUrl = new URL(`https://api.data.gov.in/resource/${retailResourceId}`);
      retailUrl.searchParams.set('api-key', apiKey);
      retailUrl.searchParams.set('format', 'json');
      retailUrl.searchParams.set('limit', '500');
      retailUrl.searchParams.set('filters[state]', 'Tamil Nadu');

      const rRes = await fetch(retailUrl.toString(), { signal: AbortSignal.timeout(10000) });
      if (rRes.ok) {
        const rJson = await rRes.json();
        const rRecords = Array.isArray(rJson.records) ? rJson.records : [];
        for (const rec of rRecords) {
          const commodityType = classifyCommodity(rec.commodity) || 'milled_rice';
          const reportedDate = parseIndianDate(rec.date || rec.arrival_date);
          const district = rec.centre || rec.district;
          const modalKg = toValidPrice(rec.retail_price || rec.price);
          if (!reportedDate || !district || modalKg === null) continue;

          const modalQ = Math.round(modalKg * 100 * 100) / 100;
          await MarketPrice.findOneAndUpdate(
            {
              district: String(district).trim(),
              market: String(rec.centre || '').trim(),
              commodity: String(rec.commodity || 'Rice').trim(),
              variety: String(rec.variety || 'Common').trim(),
              commodityType,
              priceType: 'retail',
              reportedDate,
              source: 'Department of Consumer Affairs (data.gov.in)',
            },
            {
              $set: {
                state: 'Tamil Nadu',
                modalPricePerKg: modalKg,
                modalPricePerQuintal: modalQ,
                fetchedAt: new Date(),
              },
            },
            { upsert: true, new: true }
          );
          totalUpserted += 1;
        }
      }
    } catch (err) {
      errors.push(err.message);
    }
  }

  return {
    synced: errors.length === 0,
    insertedOrUpdated: totalUpserted,
    errors,
  };
}

module.exports = {
  TN_DISTRICTS,
  DEMO_VARIETIES,
  getSourceStatuses,
  getDemoMarketPrices,
  syncMarketPrices,
};
