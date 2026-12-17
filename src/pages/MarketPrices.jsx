import { useState, useEffect, useCallback } from 'react';
import { MarketPriceAPI } from '../services/api';
import './MarketPrices.css';

function formatINR(val) {
  if (val === null || val === undefined || Number.isNaN(Number(val))) return 'Data Not Available';
  return `₹${Number(val).toFixed(2)}`;
}

function formatDate(dateVal) {
  if (!dateVal) return 'N/A';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return 'N/A';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function PriceCard({ title, typeLabel, record, unavailableReason }) {
  return (
    <div className="mp-price-card">
      <div className="mp-card-header">
        <h3>{title}</h3>
        <span className="mp-type-tag">{typeLabel}</span>
      </div>

      {record ? (
        <>
          <div className="mp-main-prices">
            <div className="mp-price-box">
              <span className="mp-price-label">Modal Price / kg</span>
              <span className="mp-price-value">{formatINR(record.modalPricePerKg)}</span>
            </div>
            <div className="mp-price-box">
              <span className="mp-price-label">Modal Price / Quintal</span>
              <span className="mp-price-value">{formatINR(record.modalPricePerQuintal)}</span>
            </div>
          </div>

          <div className="mp-minmax-row">
            <div>
              <span>Min (Kg / Qtl)</span>
              <strong>
                {record.minPricePerKg !== null
                  ? `${formatINR(record.minPricePerKg)} / ${formatINR(record.minPricePerQuintal)}`
                  : 'N/A'}
              </strong>
            </div>
            <div>
              <span>Max (Kg / Qtl)</span>
              <strong>
                {record.maxPricePerKg !== null
                  ? `${formatINR(record.maxPricePerKg)} / ${formatINR(record.maxPricePerQuintal)}`
                  : 'N/A'}
              </strong>
            </div>
            <div>
              <span>Variety</span>
              <strong>{record.variety || 'Common'}</strong>
            </div>
          </div>

          <div className="mp-meta-footer">
            <span><strong>Market:</strong> {record.market || record.district}, {record.district}</span>
            <span><strong>Source:</strong> {record.source}</span>
            <span><strong>Reported Date:</strong> {formatDate(record.reportedDate)}</span>
            <span><strong>Last Updated:</strong> {formatDate(record.fetchedAt)}</span>
          </div>
        </>
      ) : (
        <div className="mp-unavailable-box">
          <strong>Data Not Available</strong>
          <span>{unavailableReason}</span>
        </div>
      )}
    </div>
  );
}

function TrendChart({ title, series }) {
  if (!series || series.length === 0) {
    return (
      <div className="mp-chart-card">
        <h3>{title}</h3>
        <div className="mp-unavailable-box">
          <strong>Data Not Available</strong>
          <span>No historical verified price records stored in MongoDB for this selection yet.</span>
        </div>
      </div>
    );
  }

  const width = 720;
  const height = 220;
  const padX = 48;
  const padY = 24;
  const values = series.map((pt) => Number(pt.modalKg)).filter((v) => Number.isFinite(v));
  const minV = Math.min(...values);
  const maxV = Math.max(...values);
  const range = maxV - minV || 1;

  const points = series.map((pt, idx) => {
    const x =
      series.length === 1
        ? width / 2
        : padX + (idx / (series.length - 1)) * (width - padX * 2);
    const y = height - padY - ((Number(pt.modalKg) - minV) / range) * (height - padY * 2);
    return { x, y, ...pt };
  });

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <div className="mp-chart-card">
      <h3>{title}</h3>
      <div className="mp-svg-wrapper">
        <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="220">
          <line x1={padX} y1={padY} x2={padX} y2={height - padY} stroke="#ccc" />
          <line x1={padX} y1={height - padY} x2={width - padX} y2={height - padY} stroke="#ccc" />

          <text x={8} y={padY + 5} fontSize="11" fill="#666">₹{maxV.toFixed(1)}</text>
          <text x={8} y={height - padY} fontSize="11" fill="#666">₹{minV.toFixed(1)}</text>

          {points.length > 1 && (
            <polyline
              fill="none"
              stroke="#2e7d32"
              strokeWidth="3"
              points={polylinePoints}
            />
          )}

          {points.map((pt, i) => (
            <g key={i}>
              <circle cx={pt.x} cy={pt.y} r="4.5" fill="#2e7d32" />
              <title>{`${formatDate(pt.date)} • ${pt.market || pt.district}: ₹${Number(pt.modalKg).toFixed(2)}/kg`}</title>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}

export default function MarketPrices() {
  const [districts, setDistricts] = useState([]);
  const [varieties, setVarieties] = useState([]);
  const [selectedDistrict, setSelectedDistrict] = useState('Chennai');
  const [selectedVariety, setSelectedVariety] = useState('All');
  const [sources, setSources] = useState([]);
  const [milledRice, setMilledRice] = useState({ wholesale: null, retail: null, history: { wholesale: [], retail: [] } });
  const [paddy, setPaddy] = useState({ wholesale: null, retail: null, history: { wholesale: [], retail: [] } });
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [isDemo, setIsDemo] = useState(false);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncNotice, setSyncNotice] = useState('');

  const loadPrices = useCallback(async (district, variety) => {
    setLoading(true);
    const { data } = await MarketPriceAPI.getPrices({ district, variety });
    setLoading(false);

    if (!data) {
      return;
    }

    setDistricts(data.districts || []);
    setVarieties(data.varieties || []);
    setSources(data.sources || []);
    setMilledRice(data.milledRice || { wholesale: null, retail: null, history: { wholesale: [], retail: [] } });
    setPaddy(data.paddy || { wholesale: null, retail: null, history: { wholesale: [], retail: [] } });
    setLastSyncedAt(data.lastSyncedAt || null);
    setIsDemo(Boolean(data.isDemo));
  }, []);

  useEffect(() => {
    loadPrices(selectedDistrict, selectedVariety);
    const timer = setInterval(() => {
      loadPrices(selectedDistrict, selectedVariety);
    }, 5 * 60 * 1000);
    return () => clearInterval(timer);
  }, [selectedDistrict, selectedVariety, loadPrices]);

  const handleManualSync = async () => {
    setSyncing(true);
    setSyncNotice('');
    const { data, error } = await MarketPriceAPI.syncPrices();
    setSyncing(false);

    if (error) {
      setSyncNotice(error);
    } else if (data?.message) {
      setSyncNotice(data.message);
    } else {
      setSyncNotice(`Synced ${data?.insertedOrUpdated || 0} verified records.`);
    }
    await loadPrices(selectedDistrict, selectedVariety);
  };

  return (
    <div className="market-prices-container">
      <div className="mp-header">
        <div>
          <h1>🌾 Tamil Nadu Rice Market Prices</h1>
          <p>
            {isDemo
              ? 'Sample rice & paddy wholesale and retail prices across all 38 Tamil Nadu districts.'
              : 'Verified government mandi & retail prices across all 38 Tamil Nadu districts.'}
            {lastSyncedAt && ` Last updated: ${formatDate(lastSyncedAt)}`}
          </p>
        </div>
        <button
          type="button"
          className="mp-sync-btn"
          onClick={handleManualSync}
          disabled={syncing}
        >
          {syncing ? 'Refreshing...' : isDemo ? '↻ Refresh Sample Data' : '↻ Refresh Verified Data'}
        </button>
      </div>

      {isDemo && (
        <div className="mp-demo-banner" role="status">
          <span className="mp-demo-badge">DEMO DATA</span>
          <div>
            <strong>Demo Data – Not Live Government Prices</strong>
            <p>
              Showing clearly labelled sample wholesale and retail prices for Tamil Nadu districts because a live{' '}
              <code>data.gov.in</code> API key is not configured.
            </p>
          </div>
        </div>
      )}

      {syncNotice && <div className="mp-info-banner" style={{ marginBottom: '1rem' }}>{syncNotice}</div>}

      {/* District & Variety Filters */}
      <div className="mp-filters-bar">
        <div className="mp-filter-item">
          <label htmlFor="tn-district-select">Tamil Nadu District</label>
          <select
            id="tn-district-select"
            value={selectedDistrict}
            onChange={(e) => setSelectedDistrict(e.target.value)}
          >
            <option value="All">All Districts</option>
            {districts.map((dist) => (
              <option key={dist} value={dist}>{dist}</option>
            ))}
          </select>
        </div>

        <div className="mp-filter-item">
          <label htmlFor="tn-variety-select">Rice / Paddy Variety</label>
          <select
            id="tn-variety-select"
            value={selectedVariety}
            onChange={(e) => setSelectedVariety(e.target.value)}
          >
            <option value="All">All Varieties</option>
            {varieties.map((v) => (
              <option key={v} value={v}>{v}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Official Source Status */}
      <div className="mp-sources-panel">
        <h3>Official Government Data Sources</h3>
        <div className="mp-sources-grid">
          {sources.map((src) => (
            <div className="mp-source-chip" key={src.id}>
              <div className="mp-source-top">
                <span className="mp-source-name">{src.name}</span>
                <span className={`mp-badge ${src.available ? 'active' : 'unavailable'}`}>
                  {src.available ? 'Active' : 'Unavailable'}
                </span>
              </div>
              <p className="mp-source-meta">
                <strong>{src.priceType}:</strong> {src.reason}
              </p>
            </div>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="mp-unavailable-box">Loading verified market prices...</div>
      ) : (
        <>
          {/* Milled Rice Section */}
          <section className="mp-section">
            <h2 className="mp-section-title">🍚 Milled Rice Prices ({selectedDistrict})</h2>
            <div className="mp-cards-grid">
              <PriceCard
                title="Milled Rice — Wholesale"
                typeLabel="Wholesale (Mandi)"
                record={milledRice.wholesale}
                unavailableReason="No verified AGMARKNET wholesale milled rice record for this district/variety."
              />
              <PriceCard
                title="Milled Rice — Retail"
                typeLabel="Retail (Consumer)"
                record={milledRice.retail}
                unavailableReason="No verified Department of Consumer Affairs retail feed available for this district/variety."
              />
            </div>
          </section>

          {/* Paddy Section */}
          <section className="mp-section">
            <h2 className="mp-section-title">🌾 Paddy (Dhan) Prices ({selectedDistrict})</h2>
            <div className="mp-cards-grid">
              <PriceCard
                title="Paddy — Wholesale"
                typeLabel="Wholesale (Mandi)"
                record={paddy.wholesale}
                unavailableReason="No verified AGMARKNET wholesale paddy record for this district/variety."
              />
              <PriceCard
                title="Paddy — Retail"
                typeLabel="Retail"
                record={paddy.retail}
                unavailableReason="Retail pricing is not published for raw paddy by Consumer Affairs."
              />
            </div>
          </section>

          {/* Historical Price Trends */}
          <section className="mp-section">
            <h2 className="mp-section-title">📈 Historical Price Trends (₹/kg)</h2>
            <div className="mp-cards-grid">
              <TrendChart
                title="Milled Rice Wholesale Trend"
                series={milledRice.history?.wholesale}
              />
              <TrendChart
                title="Paddy Wholesale Trend"
                series={paddy.history?.wholesale}
              />
            </div>
          </section>
        </>
      )}
    </div>
  );
}
