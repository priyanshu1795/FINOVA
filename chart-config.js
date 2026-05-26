/* charts/chart-config.js — FINOVA Chart Configuration */

const FINOVA_CHARTS = {
  pieChart: null,
  barChart: null,
  lineChart: null,

  getChartDefaults() {
    const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
    return {
      textColor: isDark ? 'rgba(232,240,254,0.6)' : 'rgba(17,24,39,0.6)',
      gridColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(79,142,247,0.08)',
      tooltipBg: isDark ? '#0d1526' : '#ffffff',
    };
  },

  CATEGORY_COLORS: {
    Food: '#f97316', Travel: '#22d3ee', Shopping: '#ec4899',
    Bills: '#f43f5e', Education: '#8b5cf6', Health: '#10b981',
    Entertainment: '#facc15', Salary: '#4f8ef7', Freelancing: '#a78bfa',
    Investment: '#34d399', Business: '#60a5fa', Other: '#94a3b8',
  },

  MONTH_NAMES: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],

  initPieChart(data) {
    const ctx = document.getElementById('pie-chart');
    if (!ctx) return;
    if (this.pieChart) this.pieChart.destroy();
    const d = this.getChartDefaults();

    const labels = Object.keys(data);
    const values = Object.values(data);
    const colors = labels.map(l => this.CATEGORY_COLORS[l] || '#94a3b8');

    this.pieChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [{
          data: values,
          backgroundColor: colors.map(c => c + 'cc'),
          borderColor: colors,
          borderWidth: 2,
          hoverOffset: 12,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        cutout: '65%',
        animation: { animateRotate: true, duration: 900, easing: 'easeInOutQuart' },
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: d.textColor, padding: 14, font: { size: 12, family: 'DM Sans' },
              usePointStyle: true, pointStyleWidth: 8,
            }
          },
          tooltip: {
            backgroundColor: d.tooltipBg,
            borderColor: 'rgba(79,142,247,0.3)', borderWidth: 1,
            titleColor: '#e8f0fe', bodyColor: d.textColor,
            padding: 12, cornerRadius: 10,
            callbacks: {
              label: (ctx) => {
                const total = ctx.dataset.data.reduce((a,b)=>a+b,0);
                const pct = ((ctx.parsed / total)*100).toFixed(1);
                return ` ${ctx.label}: ${window.FINOVA_APP?.formatAmount(ctx.parsed) || ctx.parsed} (${pct}%)`;
              }
            }
          }
        }
      }
    });
  },

  initBarChart(monthlyData) {
    const ctx = document.getElementById('bar-chart');
    if (!ctx) return;
    if (this.barChart) this.barChart.destroy();
    const d = this.getChartDefaults();

    this.barChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: monthlyData.map(m => m.label),
        datasets: [
          {
            label: 'Income',
            data: monthlyData.map(m => m.income),
            backgroundColor: 'rgba(16,185,129,0.7)',
            borderColor: '#10b981',
            borderWidth: 1, borderRadius: 8, borderSkipped: false,
          },
          {
            label: 'Expenses',
            data: monthlyData.map(m => m.expense),
            backgroundColor: 'rgba(244,63,94,0.7)',
            borderColor: '#f43f5e',
            borderWidth: 1, borderRadius: 8, borderSkipped: false,
          }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        animation: { duration: 800, easing: 'easeInOutQuart' },
        plugins: {
          legend: { labels: { color: d.textColor, font: { size: 12, family: 'DM Sans' }, usePointStyle: true } },
          tooltip: {
            backgroundColor: d.tooltipBg,
            borderColor: 'rgba(79,142,247,0.3)', borderWidth: 1,
            titleColor: '#e8f0fe', bodyColor: d.textColor,
            padding: 12, cornerRadius: 10,
            callbacks: {
              label: (ctx) => ` ${ctx.dataset.label}: ${window.FINOVA_APP?.formatAmount(ctx.parsed.y) || ctx.parsed.y}`
            }
          }
        },
        scales: {
          x: { ticks: { color: d.textColor, font: { family: 'DM Sans' } }, grid: { color: d.gridColor } },
          y: {
            ticks: { color: d.textColor, font: { family: 'DM Sans' }, callback: (v) => window.FINOVA_APP?.formatAmount(v) || v },
            grid: { color: d.gridColor }
          }
        }
      }
    });
  },

  initLineChart(savingsData) {
    const ctx = document.getElementById('line-chart');
    if (!ctx) return;
    if (this.lineChart) this.lineChart.destroy();
    const d = this.getChartDefaults();

    this.lineChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: savingsData.map(s => s.label),
        datasets: [{
          label: 'Cumulative Savings',
          data: savingsData.map(s => s.savings),
          fill: true,
          borderColor: '#8b5cf6',
          backgroundColor: 'rgba(139,92,246,0.12)',
          pointBackgroundColor: '#8b5cf6',
          pointBorderColor: '#8b5cf6',
          pointRadius: 5, pointHoverRadius: 8,
          tension: 0.4,
          borderWidth: 2.5,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        animation: { duration: 1000, easing: 'easeInOutQuart' },
        plugins: {
          legend: { labels: { color: d.textColor, font: { size: 12, family: 'DM Sans' }, usePointStyle: true } },
          tooltip: {
            backgroundColor: d.tooltipBg,
            borderColor: 'rgba(139,92,246,0.3)', borderWidth: 1,
            titleColor: '#e8f0fe', bodyColor: d.textColor,
            padding: 12, cornerRadius: 10,
            callbacks: {
              label: (ctx) => ` Savings: ${window.FINOVA_APP?.formatAmount(ctx.parsed.y) || ctx.parsed.y}`
            }
          }
        },
        scales: {
          x: { ticks: { color: d.textColor, font: { family: 'DM Sans' } }, grid: { color: d.gridColor } },
          y: {
            ticks: { color: d.textColor, font: { family: 'DM Sans' }, callback: (v) => window.FINOVA_APP?.formatAmount(v) || v },
            grid: { color: d.gridColor }
          }
        }
      }
    });
  },

  updateAll(transactions, currency) {
    this.updatePieChart(transactions);
    this.updateBarChart(transactions);
    this.updateLineChart(transactions);
  },

  updatePieChart(transactions) {
    const expenseByCategory = {};
    transactions.filter(t => t.type === 'expense').forEach(t => {
      expenseByCategory[t.category] = (expenseByCategory[t.category] || 0) + t.amount;
    });
    if (Object.keys(expenseByCategory).length === 0) {
      expenseByCategory['No Data'] = 1;
    }
    this.initPieChart(expenseByCategory);
  },

  updateBarChart(transactions) {
    const now = new Date();
    const monthlyData = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const month = d.getMonth(); const year = d.getFullYear();
      const label = this.MONTH_NAMES[month];
      let income = 0, expense = 0;
      transactions.forEach(t => {
        const td = new Date(t.date);
        if (td.getMonth() === month && td.getFullYear() === year) {
          if (t.type === 'income') income += t.amount;
          else expense += t.amount;
        }
      });
      monthlyData.push({ label, income, expense });
    }
    this.initBarChart(monthlyData);
  },

  updateLineChart(transactions) {
    const now = new Date();
    const savingsData = [];
    let cumulative = 0;
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const month = d.getMonth(); const year = d.getFullYear();
      const label = this.MONTH_NAMES[month];
      transactions.forEach(t => {
        const td = new Date(t.date);
        if (td.getMonth() === month && td.getFullYear() === year) {
          if (t.type === 'income') cumulative += t.amount;
          else cumulative -= t.amount;
        }
      });
      savingsData.push({ label, savings: Math.max(0, cumulative) });
    }
    this.initLineChart(savingsData);
  }
};
