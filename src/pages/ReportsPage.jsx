import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  IndianRupee,
  Download,
  Printer,
  Package,
  Truck,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import StatsCard from '../components/StatsCard';
import { SalesBarChart, MonthlyRevenueChart } from '../components/Charts';
import { useStore } from '../context/StoreContext';
import { formatCurrency, formatDate } from '../utils/formatters';

export default function ReportsPage() {
  const {
    sales,
    purchases,
    batches,
    medicines,
    showToast,
    isAdmin,
    user,
    storeProfile,
  } = useStore();

  const [dateRange, setDateRange] = useState('month'); // 'week', 'month', 'year'
  const range = useMemo(() => {
    const end = new Date();
    const start = new Date(end);
    if (dateRange === 'week') start.setDate(end.getDate() - 6);
    else if (dateRange === 'year') start.setMonth(0, 1);
    else start.setDate(1);
    const toDateString = (date) => [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, '0'),
      String(date.getDate()).padStart(2, '0'),
    ].join('-');
    return {
      start: toDateString(start),
      end: toDateString(end),
      label: dateRange === 'week' ? 'Last 7 days' : dateRange === 'year' ? 'Year to date' : 'Month to date',
    };
  }, [dateRange]);

  const filteredSales = useMemo(() => sales.filter((sale) => {
    const date = sale.saleDate || sale.date;
    return date >= range.start && date <= range.end;
  }), [sales, range]);

  const filteredPurchases = useMemo(() => purchases.filter((purchase) => {
    const date = purchase.purchaseDate || purchase.date;
    return date >= range.start && date <= range.end;
  }), [purchases, range]);

  const periodRevenue = filteredSales.reduce((sum, sale) => sum + (Number(sale.grandTotal) || 0), 0);
  const periodPurchaseValue = filteredPurchases.reduce((sum, purchase) => sum + (Number(purchase.totalAmount) || 0), 0);
  const storeName = storeProfile?.storeName || user?.storeName || 'Medical Store';
  const storeAddress = [storeProfile?.address, storeProfile?.city, storeProfile?.state, storeProfile?.pincode]
    .filter(Boolean).join(', ');

  // Calculate Fast Moving Medicines (from sales items)
  const medicineSalesMap = {};
  filteredSales.forEach((s) => {
    if (s.items) {
      s.items.forEach((item) => {
        if (!medicineSalesMap[item.medicineName]) {
          medicineSalesMap[item.medicineName] = {
            name: item.medicineName,
            unitsSold: 0,
            revenue: 0,
            category: ''
          };
        }
        medicineSalesMap[item.medicineName].unitsSold += Number(item.quantity) || 0;
        medicineSalesMap[item.medicineName].revenue += Number(item.total) || 0;
      });
    }
  });

  // Convert to array and sort descending
  const fastMoving = Object.values(medicineSalesMap).sort((a, b) => b.unitsSold - a.unitsSold);

  // Slow moving medicines (medicines in catalog with 0 or very few units sold)
  const slowMoving = medicines
    .filter((m) => !medicineSalesMap[m.name] || medicineSalesMap[m.name].unitsSold <= 1)
    .map((m) => {
      const stock = batches.filter((b) => String(b.medicineId) === String(m.id)).reduce((s, b) => s + b.quantity, 0);
      return {
        id: m.id,
        name: m.name,
        category: m.category,
        rackLocation: m.rackLocation,
        unitsSold: medicineSalesMap[m.name]?.unitsSold || 0,
        stockRemaining: stock
      };
    });

  // Inventory valuation
  const inventoryCostValue = batches.reduce(
    (sum, b) => sum + (Number(b.quantity) || 0) * (Number(b.purchasePrice) || 0),
    0
  );
  const inventoryRetailValue = batches.reduce(
    (sum, b) => sum + (Number(b.quantity) || 0) * (Number(b.sellingPrice) || 0),
    0
  );
  const potentialProfit = inventoryRetailValue - inventoryCostValue;

  const handlePrintReport = () => {
    const cleanup = () => document.body.classList.remove('print-report');
    document.body.classList.add('print-report');
    window.addEventListener('afterprint', cleanup, { once: true });
    window.print();
  };

  const handleExportCSV = () => {
    const columns = [
      'Store Name', 'Report From', 'Report To', 'Invoice Number', 'Date', 'Time',
      'Customer', 'Customer Phone', 'Payment Method', 'Items', 'Subtotal',
      'Discount', 'Tax', 'Grand Total',
    ];
    const rows = filteredSales.map((sale) => [
      storeName,
      range.start,
      range.end,
      sale.invoiceNumber,
      sale.saleDate || sale.date,
      sale.saleTime || sale.time,
      sale.customerName,
      sale.customerPhone,
      sale.paymentMethod,
      (sale.items || []).map((item) => `${item.medicineName} [${item.batchNumber}] x ${item.quantity}`).join('; '),
      sale.subtotal,
      sale.discount,
      sale.tax,
      sale.grandTotal,
    ]);
    const csvValue = (value) => {
      const text = String(value ?? '');
      const safeText = /^[=+\-@]/.test(text) ? `'${text}` : text;
      return `"${safeText.replace(/"/g, '""')}"`;
    };
    const csv = `\uFEFF${[columns, ...rows].map((row) => row.map(csvValue).join(',')).join('\r\n')}`;
    const file = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    const safeStoreName = storeName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'medical-store';
    link.download = `${safeStoreName}-sales-${range.start}-to-${range.end}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Exported ${filteredSales.length} sales for ${range.label.toLowerCase()}.`, 'success', 'Report Exported');
  };

  if (!isAdmin) {
    return (
      <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center max-w-lg mx-auto my-12 shadow-sm">
        <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-slate-800 mb-1">
          Access Restricted: Financial Reports
        </h3>
        <p className="text-xs text-slate-500 mb-4 leading-relaxed">
          Store turnover, purchase costs, and profit margin analytics are restricted to <strong>Store Administrators</strong>. Staff member <strong>{user?.name || 'Staff'}</strong> is not authorized to view financial statements.
        </p>
        <div className="p-3 bg-slate-50 rounded-lg text-[11px] text-slate-600 border border-slate-200">
          This role restriction is strictly enforced via Spring Security method authorization and frontend routing.
        </div>
      </div>
    );
  }

  return (
    <div id="printable-report" className="space-y-6">
      <div className="report-print-header">
        <h1>{storeName}</h1>
        <p>{storeAddress}</p>
        {storeProfile?.phone && <p>Contact: {storeProfile.phone}</p>}
        <h2>Sales & Inventory Report</h2>
        <p>{range.label}: {formatDate(range.start)} – {formatDate(range.end)}</p>
      </div>
      {/* Page Header */}
      <div className="no-print bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-800 tracking-tight">
            Financial Reports & Performance Analytics
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Store turnover trends, fast vs slow moving drug inventory, and profit margin analysis.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto">
          <label className="sr-only" htmlFor="report-range">Report date range</label>
          <select
            id="report-range"
            value={dateRange}
            onChange={(event) => setDateRange(event.target.value)}
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="week">Last 7 days</option>
            <option value="month">Month to date</option>
            <option value="year">Year to date</option>
          </select>
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={handlePrintReport}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 active:bg-teal-800 rounded-lg transition-colors shadow-xs"
          >
            <Printer className="w-4 h-4" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Gross Revenue in Period"
          value={formatCurrency(periodRevenue)}
          subtitle={`${filteredSales.length} invoices · ${range.label}`}
          icon={IndianRupee}
          badgeText={`${filteredSales.length} invoices`}
          badgeType="teal"
        />

        <StatsCard
          title="Inventory At Cost"
          value={formatCurrency(inventoryCostValue)}
          subtitle="Capital locked in current stock"
          icon={Package}
          badgeText="Asset"
          badgeType="teal"
        />

        <StatsCard
          title="Purchases in Period"
          value={formatCurrency(periodPurchaseValue)}
          subtitle={`${filteredPurchases.length} purchase entries · ${range.label}`}
          icon={Truck}
          badgeText={range.label}
          badgeType="teal"
        />

        <StatsCard
          title="Current Stock Potential Profit"
          value={formatCurrency(potentialProfit)}
          subtitle="Current stock retail value less cost"
          icon={BarChart3}
          badgeText={potentialProfit >= 0 ? 'Positive' : 'Review'}
          badgeType={potentialProfit >= 0 ? 'success' : 'warning'}
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weekly Trend */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-800">
                Sales Turnover
              </h3>
              <p className="text-xs text-slate-500">
                Daily bill collection for the selected period
              </p>
            </div>
            <span className="text-xs font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
              {range.label}
            </span>
          </div>
          <SalesBarChart height={220} sales={filteredSales} />
        </div>

        {/* Monthly Trend */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-800">
                Monthly Revenue & Profit Progression
              </h3>
              <p className="text-xs text-slate-500">
                Historical monthly turnover vs purchase cost
              </p>
            </div>
            <span className="text-xs font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
              Recent months
            </span>
          </div>
          <MonthlyRevenueChart sales={filteredSales} purchases={filteredPurchases} />
        </div>
      </div>

      <section className="report-section overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-100 p-4">
          <h3 className="text-sm font-bold text-slate-800">Sales transactions</h3>
          <p className="mt-1 text-xs text-slate-500">{range.label} · {formatDate(range.start)} to {formatDate(range.end)}</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-2.5">Invoice</th>
                <th className="px-4 py-2.5">Date</th>
                <th className="px-4 py-2.5">Customer</th>
                <th className="px-4 py-2.5">Payment</th>
                <th className="px-4 py-2.5 text-right">Subtotal</th>
                <th className="px-4 py-2.5 text-right">Discount</th>
                <th className="px-4 py-2.5 text-right">Tax</th>
                <th className="px-4 py-2.5 text-right">Grand total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSales.length ? filteredSales.map((sale) => (
                <tr key={sale.id || sale.invoiceNumber}>
                  <td className="px-4 py-2.5 font-mono font-medium">{sale.invoiceNumber}</td>
                  <td className="px-4 py-2.5">{formatDate(sale.saleDate || sale.date)}</td>
                  <td className="px-4 py-2.5">{sale.customerName || '-'}</td>
                  <td className="px-4 py-2.5">{sale.paymentMethod || '-'}</td>
                  <td className="px-4 py-2.5 text-right">{formatCurrency(sale.subtotal)}</td>
                  <td className="px-4 py-2.5 text-right">{formatCurrency(sale.discount)}</td>
                  <td className="px-4 py-2.5 text-right">{formatCurrency(sale.tax)}</td>
                  <td className="px-4 py-2.5 text-right font-semibold">{formatCurrency(sale.grandTotal)}</td>
                </tr>
              )) : (
                <tr><td colSpan="8" className="px-4 py-8 text-center text-slate-400">No sales recorded in this period.</td></tr>
              )}
            </tbody>
            <tfoot className="border-t border-slate-200 bg-slate-50 font-semibold text-slate-800">
              <tr>
                <td colSpan="7" className="px-4 py-3 text-right">Period sales total</td>
                <td className="px-4 py-3 text-right">{formatCurrency(periodRevenue)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      {/* Fast-Moving vs Slow-Moving Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Fast-Moving Medicines */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
                <ArrowUpRight className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800">
                  Fast-Moving Medicines (Top Demand)
                </h3>
                <p className="text-xs text-slate-500">High turnover items to keep well-stocked</p>
              </div>
            </div>
            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              High Velocity
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4">#</th>
                  <th className="py-2.5 px-4">Medicine Name</th>
                  <th className="py-2.5 px-4 text-center">Units Sold</th>
                  <th className="py-2.5 px-4 text-right">Revenue Generated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {fastMoving.slice(0, 5).map((med, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50">
                    <td className="py-2.5 px-4 font-bold text-slate-400">{idx + 1}</td>
                    <td className="py-2.5 px-4 font-semibold text-slate-800">
                      {med.name}
                    </td>
                    <td className="py-2.5 px-4 text-center font-bold text-teal-800">
                      {med.unitsSold} units
                    </td>
                    <td className="py-2.5 px-4 text-right font-semibold text-slate-900">
                      {formatCurrency(med.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Slow-Moving / Dead Stock Risk */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200">
                <ArrowDownRight className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800">
                  Slow-Moving / Dead Stock Watchlist
                </h3>
                <p className="text-xs text-slate-500">Low turnover items at risk of expiry</p>
              </div>
            </div>
            <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
              Low Velocity
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4">Medicine Name</th>
                  <th className="py-2.5 px-4">Category</th>
                  <th className="py-2.5 px-4">Location</th>
                  <th className="py-2.5 px-4 text-center">Unsold Units</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {slowMoving.slice(0, 5).map((med, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50">
                    <td className="py-2.5 px-4 font-semibold text-slate-800">
                      {med.name}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600">
                      {med.category}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-slate-600">
                      {med.rackLocation || 'Shelf'}
                    </td>
                    <td className="py-2.5 px-4 text-center font-bold text-amber-800">
                      {med.stockRemaining} units
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
