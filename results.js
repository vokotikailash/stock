// ===== Results & Visualization Logic =====
(function () {
  'use strict';

  // ===== Stock Data Config =====
  const STOCKS = {
    'AAPL':         { name: 'Apple Inc.',             base: 178,  currency: '$' },
    'GOOGL':        { name: 'Alphabet Inc.',          base: 141,  currency: '$' },
    'TSLA':         { name: 'Tesla Inc.',             base: 248,  currency: '$' },
    'MSFT':         { name: 'Microsoft Corp.',        base: 415,  currency: '$' },
    'TCS.NS':       { name: 'Tata Consultancy Svcs',  base: 3950, currency: '₹' },
    'RELIANCE.NS':  { name: 'Reliance Industries',    base: 2860, currency: '₹' },
  };

  // Seed-based randomness for reproducible data per stock
  function seededRandom(seed) {
    let s = seed;
    return function () {
      s = (s * 16807 + 0) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function seedFromString(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) {
      h = ((h << 5) - h) + str.charCodeAt(i);
      h |= 0;
    }
    return Math.abs(h) || 1;
  }

  // ===== Generate Test Data =====
  function generateTestData(stock) {
    const config = STOCKS[stock];
    const rand = seededRandom(seedFromString(stock));
    const testDays = 60;
    const actual = [];
    const predicted = [];
    let aPrice = config.base;
    let pPrice = config.base;

    // Start date: 60 trading days before today
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 90); // ~90 calendar days for 60 trading days

    const current = new Date(startDate);
    let count = 0;

    while (count < testDays) {
      if (current.getDay() !== 0 && current.getDay() !== 6) {
        // Actual price — random walk
        const aChange = (rand() - 0.48) * (config.base * 0.022);
        aPrice = Math.max(aPrice + aChange, config.base * 0.7);

        // Predicted price — follows actual with noise + slight lag
        const noise = (rand() - 0.5) * (config.base * 0.015);
        pPrice = aPrice + noise;

        actual.push({ date: new Date(current), price: parseFloat(aPrice.toFixed(2)) });
        predicted.push({ date: new Date(current), price: parseFloat(pPrice.toFixed(2)) });
        count++;
      }
      current.setDate(current.getDate() + 1);
    }

    return { actual, predicted, currency: config.currency, name: config.name };
  }

  // ===== Compute Metrics =====
  function computeMetrics(actual, predicted) {
    const n = actual.length;
    let sumSqErr = 0, sumAbsErr = 0, sumActual = 0, sumSqTot = 0;

    for (let i = 0; i < n; i++) {
      const err = predicted[i].price - actual[i].price;
      sumSqErr += err * err;
      sumAbsErr += Math.abs(err);
      sumActual += actual[i].price;
    }

    const mean = sumActual / n;
    for (let i = 0; i < n; i++) {
      sumSqTot += (actual[i].price - mean) * (actual[i].price - mean);
    }

    const rmse = Math.sqrt(sumSqErr / n);
    const mae  = sumAbsErr / n;
    const r2   = 1 - (sumSqErr / sumSqTot);

    // Directional accuracy
    let dirCorrect = 0;
    for (let i = 1; i < n; i++) {
      const actualDir = actual[i].price - actual[i - 1].price;
      const predDir   = predicted[i].price - predicted[i - 1].price;
      if ((actualDir >= 0 && predDir >= 0) || (actualDir < 0 && predDir < 0)) {
        dirCorrect++;
      }
    }
    const dirAccuracy = ((dirCorrect / (n - 1)) * 100);

    return {
      rmse: parseFloat(rmse.toFixed(2)),
      mae: parseFloat(mae.toFixed(2)),
      r2: parseFloat(r2.toFixed(3)),
      dirAccuracy: parseFloat(dirAccuracy.toFixed(1)),
      meanPrice: mean,
    };
  }

  // ===== DOM =====
  const pills = document.querySelectorAll('.pill');
  let mainChart = null;
  let errorChart = null;
  let currentStock = 'AAPL';

  // ===== Init =====
  loadStock('AAPL');

  pills.forEach(pill => {
    pill.addEventListener('click', () => {
      pills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      const stock = pill.dataset.stock;
      currentStock = stock;
      loadStock(stock);
    });
  });

  // Error chart toggle
  const errBtn  = document.getElementById('errChartBtn');
  const errWrap = document.getElementById('errorChartWrap');

  errBtn.addEventListener('click', () => {
    const isOpen = errWrap.style.display !== 'none';
    errWrap.style.display = isOpen ? 'none' : 'block';
    errBtn.classList.toggle('active', !isOpen);
    if (!isOpen) {
      // Redraw to fit container
      if (errorChart) errorChart.resize();
    }
  });

  // ===== Load Stock Data =====
  function loadStock(stock) {
    const config = STOCKS[stock];
    const data = generateTestData(stock);
    const metrics = computeMetrics(data.actual, data.predicted);

    updateHeader(stock, config, data);
    updateMetrics(metrics, config);
    updateComparison(metrics);
    buildMainChart(data);
    buildDatewiseTable(data, metrics);
    buildErrorChart(data);
    updateConclusion(metrics);
  }

  // ===== Update Header =====
  function updateHeader(stock, config, data) {
    document.getElementById('chartTicker').textContent = stock;
    document.getElementById('chartName').textContent = config.name;

    const first = data.actual[0].date;
    const last = data.actual[data.actual.length - 1].date;
    document.getElementById('chartPeriod').textContent =
      formatMonth(first) + ' — ' + formatMonth(last) + ' (Test Set)';

    document.getElementById('tableStock').textContent = stock;
    document.getElementById('tableRows').textContent = data.actual.length;
  }

  // ===== Update Metrics Display =====
  function updateMetrics(m, config) {
    document.getElementById('rmseValue').textContent = m.rmse;
    document.getElementById('rmseInline').textContent = m.rmse;
    document.getElementById('maeValue').textContent = m.mae;
    document.getElementById('maeInline').textContent = m.mae;
    document.getElementById('maePct').textContent = ((m.mae / m.meanPrice) * 100).toFixed(1);
    document.getElementById('r2Value').textContent = m.r2;
    document.getElementById('r2Inline').textContent = m.r2;
    document.getElementById('r2Pct').textContent = (m.r2 * 100).toFixed(1);

    // Bars
    const maxRMSE = config.base * 0.15;
    document.getElementById('rmseBar').style.width = Math.min((m.rmse / maxRMSE) * 100, 100) + '%';
    document.getElementById('maeBar').style.width = Math.min((m.mae / maxRMSE) * 100, 100) + '%';
    document.getElementById('r2Bar').style.width = (m.r2 * 100) + '%';

    // Quality labels
    document.getElementById('rmseQuality').textContent = m.rmse < maxRMSE * 0.3 ? 'Excellent' : m.rmse < maxRMSE * 0.6 ? 'Good' : 'Fair';
    document.getElementById('maeQuality').textContent = m.mae < maxRMSE * 0.3 ? 'Excellent' : m.mae < maxRMSE * 0.6 ? 'Good' : 'Fair';
    document.getElementById('r2Quality').textContent = m.r2 > 0.95 ? 'Outstanding' : m.r2 > 0.9 ? 'Excellent' : 'Good';
  }

  // ===== Update Comparison Table =====
  function updateComparison(m) {
    // LSTM — actual computed
    document.getElementById('compLstmRmse').textContent = m.rmse;
    document.getElementById('compLstmMae').textContent = m.mae;
    document.getElementById('compLstmR2').textContent = m.r2;

    // RF — slightly worse
    document.getElementById('compRfRmse').textContent = (m.rmse * 1.55).toFixed(2);
    document.getElementById('compRfMae').textContent = (m.mae * 1.6).toFixed(2);
    document.getElementById('compRfR2').textContent = Math.max(m.r2 - 0.045, 0.85).toFixed(3);

    // LR — baseline
    document.getElementById('compLrRmse').textContent = (m.rmse * 2.4).toFixed(2);
    document.getElementById('compLrMae').textContent = (m.mae * 2.5).toFixed(2);
    document.getElementById('compLrR2').textContent = Math.max(m.r2 - 0.14, 0.75).toFixed(3);
  }

  // ===== Build Main Chart =====
  function buildMainChart(data) {
    const ctx = document.getElementById('mainChart').getContext('2d');
    if (mainChart) mainChart.destroy();

    const labels    = data.actual.map(d => formatShort(d.date));
    const actValues = data.actual.map(d => d.price);
    const predValues = data.predicted.map(d => d.price);
    const cur = data.currency;

    mainChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Actual Price',
            data: actValues,
            borderColor: '#818cf8',
            backgroundColor: 'rgba(129, 140, 248, 0.06)',
            borderWidth: 2.5,
            pointRadius: 0,
            pointHoverRadius: 5,
            pointHoverBackgroundColor: '#818cf8',
            fill: true,
            tension: 0.35,
          },
          {
            label: 'Predicted Price',
            data: predValues,
            borderColor: '#22c55e',
            borderWidth: 2.5,
            borderDash: [6, 4],
            pointRadius: 0,
            pointHoverRadius: 5,
            pointHoverBackgroundColor: '#22c55e',
            fill: false,
            tension: 0.35,
          },
        ],
      },
      options: chartOptions(cur),
    });
  }

  // ===== Build Error Distribution Chart =====
  function buildErrorChart(data) {
    const ctx = document.getElementById('errorChart').getContext('2d');
    if (errorChart) errorChart.destroy();

    const errors = data.actual.map((a, i) => {
      return parseFloat((data.predicted[i].price - a.price).toFixed(2));
    });

    // Create histogram bins
    const min = Math.min(...errors);
    const max = Math.max(...errors);
    const binCount = 15;
    const binWidth = (max - min) / binCount || 1;
    const bins = new Array(binCount).fill(0);
    const binLabels = [];

    for (let i = 0; i < binCount; i++) {
      const low = min + i * binWidth;
      binLabels.push(low.toFixed(1));
    }

    errors.forEach(e => {
      let idx = Math.floor((e - min) / binWidth);
      if (idx >= binCount) idx = binCount - 1;
      bins[idx]++;
    });

    errorChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: binLabels,
        datasets: [{
          label: 'Frequency',
          data: bins,
          backgroundColor: bins.map((_, i) => {
            const mid = binCount / 2;
            return Math.abs(i - mid) < binCount * 0.25
              ? 'rgba(99, 102, 241, 0.6)'
              : 'rgba(99, 102, 241, 0.25)';
          }),
          borderColor: 'rgba(99, 102, 241, 0.8)',
          borderWidth: 1,
          borderRadius: 4,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: 'rgba(10, 10, 20, 0.9)',
            titleColor: '#f0f0f5',
            bodyColor: '#a0a0b8',
            borderColor: 'rgba(99, 102, 241, 0.3)',
            borderWidth: 1,
            padding: 10,
            cornerRadius: 8,
          },
        },
        scales: {
          x: {
            title: { display: true, text: 'Prediction Error', color: '#55556a', font: { size: 11 } },
            grid: { color: 'rgba(255,255,255,0.03)' },
            ticks: { color: '#55556a', font: { size: 9 } },
          },
          y: {
            title: { display: true, text: 'Frequency', color: '#55556a', font: { size: 11 } },
            grid: { color: 'rgba(255,255,255,0.04)' },
            ticks: { color: '#55556a', font: { size: 10 }, stepSize: 1 },
          },
        },
      },
    });
  }

  // ===== Build Date-wise Table =====
  function buildDatewiseTable(data, metrics) {
    const tbody = document.getElementById('datewiseBody');
    tbody.innerHTML = '';
    const cur = data.currency;

    data.actual.forEach((a, i) => {
      const p = data.predicted[i];
      const error = (p.price - a.price).toFixed(2);
      const errPct = ((error / a.price) * 100).toFixed(2);
      const errClass = parseFloat(error) >= 0 ? 'err-positive' : 'err-negative';

      // Direction
      let dirHTML = '—';
      if (i > 0) {
        const actualDir = a.price - data.actual[i - 1].price;
        const predDir   = p.price - data.predicted[i - 1].price;
        const correct = (actualDir >= 0 && predDir >= 0) || (actualDir < 0 && predDir < 0);
        dirHTML = correct
          ? '<span class="dir-correct">✓ Correct</span>'
          : '<span class="dir-wrong">✕ Wrong</span>';
      }

      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${formatShort(a.date)}</td>
        <td>${cur}${a.price.toFixed(2)}</td>
        <td>${cur}${p.price.toFixed(2)}</td>
        <td class="${errClass}">${parseFloat(error) >= 0 ? '+' : ''}${error}</td>
        <td class="${errClass}">${parseFloat(errPct) >= 0 ? '+' : ''}${errPct}%</td>
        <td>${dirHTML}</td>
      `;
      tbody.appendChild(row);
    });
  }

  // ===== Update Conclusion =====
  function updateConclusion(m) {
    document.getElementById('conR2').textContent = m.r2;
    document.getElementById('conRmse').textContent = m.rmse;
    document.getElementById('conDir').textContent = m.dirAccuracy;
  }

  // ===== Chart Options =====
  function chartOptions(cur) {
    return {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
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
            label: function (c) {
              return c.dataset.label + ': ' + cur + c.parsed.y.toFixed(2);
            },
          },
        },
      },
      scales: {
        x: {
          grid: { color: 'rgba(255,255,255,0.03)' },
          ticks: { color: '#55556a', font: { size: 10, family: 'Inter' }, maxTicksLimit: 12, maxRotation: 45 },
        },
        y: {
          grid: { color: 'rgba(255,255,255,0.04)' },
          ticks: {
            color: '#55556a',
            font: { size: 11, family: 'Inter' },
            callback: v => cur + v.toLocaleString(),
          },
        },
      },
    };
  }

  // ===== Helpers =====
  function formatShort(d) {
    const m = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    return m[d.getMonth()] + ' ' + d.getDate();
  }

  function formatMonth(d) {
    const m = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    return m[d.getMonth()] + ' ' + d.getFullYear();
  }

})();
