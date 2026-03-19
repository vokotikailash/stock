// ===== Prediction Module Logic =====
// Simulates stock data generation + LSTM prediction for demo purposes.
// In production, this would call a Python backend / REST API.

(function () {
  'use strict';

  // ===== Stock metadata (for demo display names) =====
  const STOCK_META = {
    'AAPL':         { name: 'Apple Inc.',             basePrice: 178 },
    'GOOGL':        { name: 'Alphabet Inc.',          basePrice: 141 },
    'TSLA':         { name: 'Tesla Inc.',             basePrice: 248 },
    'MSFT':         { name: 'Microsoft Corp.',        basePrice: 415 },
    'AMZN':         { name: 'Amazon.com Inc.',        basePrice: 185 },
    'META':         { name: 'Meta Platforms Inc.',     basePrice: 510 },
    'NVDA':         { name: 'NVIDIA Corp.',           basePrice: 875 },
    'NFLX':         { name: 'Netflix Inc.',           basePrice: 620 },
    'TCS.NS':       { name: 'Tata Consultancy Svcs',  basePrice: 3950 },
    'RELIANCE.NS':  { name: 'Reliance Industries',    basePrice: 2860 },
    'INFY.NS':      { name: 'Infosys Ltd.',           basePrice: 1480 },
    'HDFCBANK.NS':  { name: 'HDFC Bank Ltd.',         basePrice: 1620 },
  };

  // ===== DOM Elements =====
  const form           = document.getElementById('predictionForm');
  const tickerInput    = document.getElementById('tickerInput');
  const startDate      = document.getElementById('startDate');
  const endDate        = document.getElementById('endDate');
  const forecastSlider = document.getElementById('forecastDays');
  const forecastValue  = document.getElementById('forecastValue');
  const predictBtn     = document.getElementById('predictBtn');
  const quickPicks     = document.querySelectorAll('.quick-pick');

  const emptyState   = document.getElementById('emptyState');
  const loadingState = document.getElementById('loadingState');
  const loadingText  = document.getElementById('loadingText');
  const chartState   = document.getElementById('chartState');

  const resultSymbol   = document.getElementById('resultSymbol');
  const resultName     = document.getElementById('resultName');
  const resultPrice    = document.getElementById('resultPrice');
  const resultChange   = document.getElementById('resultChange');
  const statHigh       = document.getElementById('statHigh');
  const statLow        = document.getElementById('statLow');
  const statVolume     = document.getElementById('statVolume');
  const statAccuracy   = document.getElementById('statAccuracy');
  const forecastBody   = document.getElementById('forecastBody');
  const toggleTableBtn = document.getElementById('toggleTable');
  const tableHeader    = document.querySelector('.table-header');
  const dataTableWrap  = document.getElementById('dataTableWrap');

  let chart = null;

  // ===== Set default dates =====
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  // Skip to Friday if yesterday was a weekend
  if (yesterday.getDay() === 0) yesterday.setDate(yesterday.getDate() - 2);
  if (yesterday.getDay() === 6) yesterday.setDate(yesterday.getDate() - 1);

  const oneYearAgo = new Date(yesterday);
  oneYearAgo.setFullYear(yesterday.getFullYear() - 1);

  startDate.value = formatDate(oneYearAgo);
  endDate.value   = formatDate(yesterday);

  // Prevent selecting future dates
  endDate.max   = formatDate(yesterday);
  startDate.max = formatDate(yesterday);

  // ===== Quick Picks =====
  quickPicks.forEach(pick => {
    pick.addEventListener('click', () => {
      tickerInput.value = pick.dataset.ticker;
      quickPicks.forEach(p => p.classList.remove('active'));
      pick.classList.add('active');
    });
  });

  // ===== Range Slider =====
  forecastSlider.addEventListener('input', () => {
    forecastValue.textContent = forecastSlider.value + ' days';
  });

  // ===== Toggle Table =====
  tableHeader.addEventListener('click', () => {
    const isOpen = dataTableWrap.style.display !== 'none';
    dataTableWrap.style.display = isOpen ? 'none' : 'block';
    toggleTableBtn.classList.toggle('open', !isOpen);
  });

  // ===== Form Submit =====
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const ticker = tickerInput.value.trim().toUpperCase();
    if (!ticker) return;

    const start = new Date(startDate.value);
    const end   = new Date(endDate.value);
    const days  = parseInt(forecastSlider.value, 10);

    if (start >= end) {
      alert('Start date must be before end date.');
      return;
    }

    await runPrediction(ticker, start, end, days);
  });

  // ===== Main Prediction Flow =====
  async function runPrediction(ticker, start, end, forecastDays) {
    // Show loading
    showState('loading');
    predictBtn.classList.add('loading');

    const messages = [
      'Fetching historical prices for ' + ticker + '...',
      'Preprocessing data & computing indicators...',
      'Running LSTM model inference...',
      'Generating forecast with confidence intervals...',
      'Preparing visualization...',
    ];

    for (let i = 0; i < messages.length; i++) {
      loadingText.textContent = messages[i];
      await sleep(500 + Math.random() * 400);
    }

    // Generate simulated data
    const meta     = STOCK_META[ticker] || { name: ticker, basePrice: 100 + Math.random() * 500 };
    const actual   = generateHistoricalData(meta.basePrice, start, end);
    const forecast = generateForecast(actual, forecastDays);

    // Populate UI
    populateResults(ticker, meta, actual, forecast);

    predictBtn.classList.remove('loading');
    showState('chart');
  }

  // ===== Populate Results =====
  function populateResults(ticker, meta, actual, forecast) {
    // Header
    resultSymbol.textContent = ticker;
    resultName.textContent   = meta.name;

    const lastActual    = actual[actual.length - 1].price;
    const firstForecast = forecast[forecast.length - 1].predicted;
    const changePct     = ((firstForecast - lastActual) / lastActual * 100).toFixed(2);
    const isPositive    = changePct >= 0;

    const isCurrencyINR = ticker.includes('.NS');
    const currSym       = isCurrencyINR ? '₹' : '$';

    resultPrice.textContent = currSym + lastActual.toFixed(2);
    resultChange.textContent = (isPositive ? '+' : '') + changePct + '%';
    resultChange.className = 'result-change ' + (isPositive ? 'positive' : 'negative');

    // Stats
    const predPrices  = forecast.map(f => f.predicted);
    const predHigh    = Math.max(...predPrices);
    const predLow     = Math.min(...predPrices);
    const avgVol      = (Math.random() * 20 + 5).toFixed(1);
    const accuracy    = (91 + Math.random() * 6).toFixed(1);

    statHigh.textContent     = currSym + predHigh.toFixed(2);
    statLow.textContent      = currSym + predLow.toFixed(2);
    statVolume.textContent   = avgVol + 'M';
    statAccuracy.textContent = accuracy + '%';

    // Build chart
    buildChart(actual, forecast, currSym);

    // Build table
    buildTable(forecast, currSym);
  }

  // ===== Build Chart =====
  function buildChart(actual, forecast, currSym) {
    const ctx = document.getElementById('predictionChart').getContext('2d');

    if (chart) chart.destroy();

    // Combine labels
    const actualLabels   = actual.map(d => formatShortDate(d.date));
    const forecastLabels = forecast.map(d => formatShortDate(d.date));
    const allLabels      = [...actualLabels, ...forecastLabels];

    // Actual dataset (ends at last actual point)
    const actualValues = actual.map(d => d.price);

    // Predicted dataset (starts from last actual point, bridging the gap)
    const predictedValues = new Array(actual.length - 1).fill(null);
    predictedValues.push(actual[actual.length - 1].price); // bridge point
    forecast.forEach(d => predictedValues.push(d.predicted));

    // Confidence upper/lower
    const upperValues = new Array(actual.length - 1).fill(null);
    upperValues.push(actual[actual.length - 1].price);
    forecast.forEach(d => upperValues.push(d.upper));

    const lowerValues = new Array(actual.length - 1).fill(null);
    lowerValues.push(actual[actual.length - 1].price);
    forecast.forEach(d => lowerValues.push(d.lower));

    chart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: allLabels,
        datasets: [
          {
            label: 'Actual Price',
            data: actualValues,
            borderColor: '#818cf8',
            backgroundColor: 'rgba(129, 140, 248, 0.08)',
            borderWidth: 2.5,
            pointRadius: 0,
            pointHoverRadius: 5,
            pointHoverBackgroundColor: '#818cf8',
            fill: true,
            tension: 0.3,
            order: 2,
          },
          {
            label: 'Predicted Price',
            data: predictedValues,
            borderColor: '#22c55e',
            borderWidth: 2.5,
            borderDash: [6, 4],
            pointRadius: 0,
            pointHoverRadius: 5,
            pointHoverBackgroundColor: '#22c55e',
            fill: false,
            tension: 0.3,
            order: 1,
          },
          {
            label: 'Upper Bound',
            data: upperValues,
            borderColor: 'transparent',
            backgroundColor: 'rgba(34, 197, 94, 0.08)',
            borderWidth: 0,
            pointRadius: 0,
            fill: '+1',
            tension: 0.3,
            order: 3,
          },
          {
            label: 'Lower Bound',
            data: lowerValues,
            borderColor: 'rgba(34, 197, 94, 0.2)',
            borderWidth: 1,
            borderDash: [3, 3],
            pointRadius: 0,
            fill: false,
            tension: 0.3,
            order: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: 'index',
          intersect: false,
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: 'rgba(10, 10, 20, 0.9)',
            titleColor: '#f0f0f5',
            bodyColor: '#a0a0b8',
            borderColor: 'rgba(99, 102, 241, 0.3)',
            borderWidth: 1,
            padding: 12,
            cornerRadius: 10,
            titleFont: { weight: '700', size: 13 },
            bodyFont: { size: 12 },
            callbacks: {
              label: function (ctx) {
                if (ctx.dataset.label === 'Upper Bound' || ctx.dataset.label === 'Lower Bound') return null;
                if (ctx.parsed.y === null) return null;
                return ctx.dataset.label + ': ' + currSym + ctx.parsed.y.toFixed(2);
              },
            },
          },
        },
        scales: {
          x: {
            grid: {
              color: 'rgba(255,255,255,0.03)',
            },
            ticks: {
              color: '#55556a',
              font: { size: 10, family: 'Inter' },
              maxRotation: 45,
              maxTicksLimit: 12,
            },
          },
          y: {
            grid: {
              color: 'rgba(255,255,255,0.04)',
            },
            ticks: {
              color: '#55556a',
              font: { size: 11, family: 'Inter' },
              callback: function (value) {
                return currSym + value.toLocaleString();
              },
            },
          },
        },
      },
    });
  }

  // ===== Build Forecast Table =====
  function buildTable(forecast, currSym) {
    forecastBody.innerHTML = '';
    let prevPrice = null;

    forecast.forEach(d => {
      const row = document.createElement('tr');
      const change = prevPrice !== null
        ? ((d.predicted - prevPrice) / prevPrice * 100).toFixed(2)
        : '—';
      const changeClass = change === '—' ? '' : (parseFloat(change) >= 0 ? 'change-positive' : 'change-negative');
      const changeText  = change === '—' ? '—' : (parseFloat(change) >= 0 ? '+' : '') + change + '%';

      row.innerHTML = `
        <td>${formatShortDate(d.date)}</td>
        <td>${currSym}${d.predicted.toFixed(2)}</td>
        <td>${currSym}${d.upper.toFixed(2)}</td>
        <td>${currSym}${d.lower.toFixed(2)}</td>
        <td class="${changeClass}">${changeText}</td>
      `;
      forecastBody.appendChild(row);
      prevPrice = d.predicted;
    });
  }

  // ===== Data Generation (Simulated) =====
  function generateHistoricalData(basePrice, start, end) {
    const data = [];
    let price = basePrice;
    const current = new Date(start);

    while (current <= end) {
      // Skip weekends
      if (current.getDay() !== 0 && current.getDay() !== 6) {
        // Random walk with slight upward drift
        const change = (Math.random() - 0.48) * (basePrice * 0.025);
        price = Math.max(price + change, basePrice * 0.5);
        data.push({ date: new Date(current), price: price });
      }
      current.setDate(current.getDate() + 1);
    }

    return data;
  }

  function generateForecast(actual, days) {
    const forecast = [];
    let lastPrice = actual[actual.length - 1].price;
    const basePrice = lastPrice;
    const lastDate = new Date(actual[actual.length - 1].date);
    const current = new Date(lastDate);
    current.setDate(current.getDate() + 1);

    let count = 0;
    while (count < days) {
      if (current.getDay() !== 0 && current.getDay() !== 6) {
        const trend  = (Math.random() - 0.45) * (basePrice * 0.018);
        lastPrice    = Math.max(lastPrice + trend, basePrice * 0.6);
        const spread = basePrice * 0.02 * (1 + count / days);

        forecast.push({
          date: new Date(current),
          predicted: lastPrice,
          upper: lastPrice + spread,
          lower: lastPrice - spread,
        });
        count++;
      }
      current.setDate(current.getDate() + 1);
    }

    return forecast;
  }

  // ===== Helpers =====
  function showState(state) {
    emptyState.style.display   = state === 'empty'   ? 'flex'  : 'none';
    loadingState.style.display = state === 'loading' ? 'flex'  : 'none';
    chartState.style.display   = state === 'chart'   ? 'block' : 'none';
  }

  function formatDate(d) {
    return d.toISOString().split('T')[0];
  }

  function formatShortDate(d) {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear().toString().slice(-2);
  }

  function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

})();
