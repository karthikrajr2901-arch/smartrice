const express = require('express');
const MarketPrice = require('../models/MarketPrice');
const {
  TN_DISTRICTS,
  getSourceStatuses,
  getDemoMarketPrices,
  syncMarketPrices,
} = require('../services/marketPriceService');

const router = express.Router();

// Helper to get latest record and historical series for a given filter
async function queryCommodityGroup({ district, variety, commodityType }) {
  const baseFilter = { commodityType };

  if (district && district !== 'All') {
    baseFilter.district = new RegExp(`^${district.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
  }
  if (variety && variety !== 'All') {
    baseFilter.variety = new RegExp(`^${variety.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
  }

  const [latestWholesale, latestRetail, wholesaleHistory, retailHistory] = await Promise.all([
    MarketPrice.findOne({ ...baseFilter, priceType: 'wholesale' }).sort({ reportedDate: -1, fetchedAt: -1 }),
    MarketPrice.findOne({ ...baseFilter, priceType: 'retail' }).sort({ reportedDate: -1, fetchedAt: -1 }),
    MarketPrice.find({ ...baseFilter, priceType: 'wholesale' }).sort({ reportedDate: 1 }).limit(30),
    MarketPrice.find({ ...baseFilter, priceType: 'retail' }).sort({ reportedDate: 1 }).limit(30),
  ]);

  return {
    wholesale: latestWholesale || null,
    retail: latestRetail || null,
    history: {
      wholesale: wholesaleHistory.map((d) => ({
        date: d.reportedDate,
        market: d.market,
        district: d.district,
        variety: d.variety,
        minKg: d.minPricePerKg,
        maxKg: d.maxPricePerKg,
        modalKg: d.modalPricePerKg,
        modalQuintal: d.modalPricePerQuintal,
      })),
      retail: retailHistory.map((d) => ({
        date: d.reportedDate,
        market: d.market,
        district: d.district,
        variety: d.variety,
        modalKg: d.modalPricePerKg,
        modalQuintal: d.modalPricePerQuintal,
      })),
    },
  };
}

// GET /api/market-prices
router.get('/', async (req, res) => {
  try {
    const { district = 'Chennai', variety = 'All' } = req.query;

    const hasApiKey = Boolean(process.env.DATA_GOV_API_KEY && process.env.DATA_GOV_API_KEY.trim());

    // If DATA_GOV_API_KEY is not configured, serve clearly labelled Tamil Nadu demo data
    if (!hasApiKey) {
      return res.status(200).json(getDemoMarketPrices({ district, variety }));
    }

    // Auto-sync if DATA_GOV_API_KEY is configured and no records fetched in last 6 hours
    const latestRecord = await MarketPrice.findOne({}).sort({ fetchedAt: -1 });
    const sixHoursAgo = Date.now() - 6 * 60 * 60 * 1000;
    if (!latestRecord || new Date(latestRecord.fetchedAt).getTime() < sixHoursAgo) {
      await syncMarketPrices();
    }

    const [milledRice, paddy, distinctVarieties, lastDoc] = await Promise.all([
      queryCommodityGroup({ district, variety, commodityType: 'milled_rice' }),
      queryCommodityGroup({ district, variety, commodityType: 'paddy' }),
      MarketPrice.distinct('variety'),
      MarketPrice.findOne({}).sort({ fetchedAt: -1 }),
    ]);

    return res.status(200).json({
      isDemo: false,
      districts: TN_DISTRICTS,
      selectedDistrict: district,
      varieties: distinctVarieties.sort(),
      selectedVariety: variety,
      sources: getSourceStatuses(),
      milledRice,
      paddy,
      lastSyncedAt: lastDoc ? lastDoc.fetchedAt : null,
    });
  } catch (error) {
    console.error('Get market prices error:', error);
    return res.status(500).json({ message: 'Failed to load market prices.' });
  }
});

// POST /api/market-prices/sync - Trigger verified government API sync
router.post('/sync', async (req, res) => {
  try {
    const result = await syncMarketPrices();
    return res.status(200).json(result);
  } catch (error) {
    console.error('Sync market prices error:', error);
    return res.status(500).json({ message: 'Failed to sync market prices.' });
  }
});

module.exports = router;
