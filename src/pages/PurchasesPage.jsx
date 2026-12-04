import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Plus,
  Search,
  Trash2,
  Truck,
} from 'lucide-react';
import Modal from '../components/Modal';
import { useStore } from '../context/StoreContext';
import { formatCurrency, formatDate } from '../utils/formatters';

const today = () => new Date().toISOString().slice(0, 10);

const createPurchaseItem = (medicineId = '') => ({
  medicineId: medicineId ? String(medicineId) : '',
  quickAdd: false,
  newMedicine: { name: '', category: 'General', genericName: '', manufacturer: '' },
  batchNumber: '',
  quantity: '',
  purchasePrice: '',
  sellingPrice: '',
  mfgDate: '',
  expiryDate: '',
});

const createForm = (supplierId = '') => ({
  supplierId: supplierId ? String(supplierId) : '',
  invoiceNumber: '',
  purchaseDate: today(),
  items: [createPurchaseItem()],
});

const fieldClass = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-100';

export default function PurchasesPage({ setActivePage }) {
  const { purchases, medicines, suppliers, categories, addPurchase, showToast } = useStore();
  const activeSuppliers = suppliers.filter((supplier) => supplier.status?.toLowerCase() !== 'inactive');
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [formData, setFormData] = useState(() => createForm(suppliers[0]?.id));
  const [isSaving, setIsSaving] = useState(false);

  const openPurchaseForm = () => {
    setFormData(createForm(activeSuppliers[0]?.id));
    setIsAddModalOpen(true);
  };

  const updateItem = (index, key, value) => {
    setFormData((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) => (
        itemIndex === index ? { ...item, [key]: value } : item
      )),
    }));
  };

  const updateQuickMedicine = (index, key, value) => {
    setFormData((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) => (
        itemIndex === index
          ? { ...item, newMedicine: { ...item.newMedicine, [key]: value } }
          : item
      )),
    }));
  };

  const subtotal = useMemo(() => formData.items.reduce(
    (sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.purchasePrice) || 0),
    0,
  ), [formData.items]);

  const filteredPurchases = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return purchases.filter((purchase) => (
      [purchase.purchaseCode, purchase.purchaseId, purchase.supplierName, purchase.medicineName, purchase.batchNumber, purchase.invoiceNumber]
        .some((value) => String(value || '').toLowerCase().includes(query))
    ));
  }, [purchases, searchQuery]);

  const totalPurchaseValue = purchases.reduce((sum, purchase) => sum + (Number(purchase.totalAmount) || 0), 0);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!formData.supplierId) {
      showToast('Select a distributor before recording this purchase.', 'error', 'Distributor Required');
      return;
    }

    for (const [index, item] of formData.items.entries()) {
      if ((!item.quickAdd && !item.medicineId) || (item.quickAdd && !item.newMedicine.name.trim())) {
        showToast(`Choose or enter a medicine for line ${index + 1}.`, 'error', 'Medicine Required');
        return;
      }
      if (!item.batchNumber.trim() || !item.quantity || Number(item.quantity) <= 0 ||
          !item.purchasePrice || Number(item.purchasePrice) <= 0 ||
          !item.sellingPrice || Number(item.sellingPrice) <= 0 || !item.expiryDate) {
        showToast(`Complete the batch, quantity, prices and expiry date on line ${index + 1}.`, 'error', 'Purchase Details Required');
        return;
      }
    }

    setIsSaving(true);
    const created = await addPurchase({
      supplierId: formData.supplierId,
      invoiceNumber: formData.invoiceNumber.trim(),
      purchaseDate: formData.purchaseDate,
      items: formData.items.map((item) => ({
        medicineId: item.quickAdd ? null : item.medicineId,
        ...(item.quickAdd ? {
          newMedicine: {
            ...item.newMedicine,
            name: item.newMedicine.name.trim(),
          },
        } : {}),
        batchNumber: item.batchNumber,
        quantity: item.quantity,
        purchasePrice: item.purchasePrice,
        sellingPrice: item.sellingPrice,
        mfgDate: item.mfgDate || null,
        expiryDate: item.expiryDate,
      })),
    });
    setIsSaving(false);
    if (created) setIsAddModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-800">Purchases & Inward Stock</h2>
          <p className="mt-1 text-xs text-slate-500">Record distributor invoices and receive multiple medicine batches in one transaction.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActivePage('inventory')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-medium text-teal-800 hover:bg-teal-100"
          >
            View Batch Stock <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={openPurchaseForm}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
          >
            <Plus className="h-4 w-4" /> New Purchase Entry
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total purchase value</span>
          <p className="mt-1 text-xl font-bold text-slate-800">{formatCurrency(totalPurchaseValue)}</p>
          <p className="mt-1 text-[11px] text-slate-400">{purchases.length} recorded purchases</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Distributors</span>
          <p className="mt-1 text-xl font-bold text-slate-800">{activeSuppliers.length}</p>
          <p className="mt-1 text-[11px] text-slate-400">Available to this store</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Stock receipt</span>
          <p className="mt-1 flex items-center gap-2 text-xl font-bold text-emerald-700">
            <CheckCircle2 className="h-5 w-5" /> Transactional
          </p>
          <p className="mt-1 text-[11px] text-slate-400">Inventory updates only when the purchase saves</p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search purchase, distributor, medicine..."
              className={`${fieldClass} pl-9`}
            />
          </div>
          <span className="text-xs text-slate-500">Showing <strong className="text-teal-700">{filteredPurchases.length}</strong> of {purchases.length}</span>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-700">
              <tr>
                <th className="px-4 py-3">Purchase</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Distributor</th>
                <th className="px-4 py-3">Invoice</th>
                <th className="px-4 py-3">Medicines / Batches</th>
                <th className="px-4 py-3 text-center">Lines</th>
                <th className="px-4 py-3 text-right">Grand total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPurchases.length ? filteredPurchases.map((purchase) => (
                <tr key={purchase.id || purchase.purchaseId} className="align-top hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono font-semibold text-slate-800">{purchase.purchaseCode || purchase.purchaseId}</td>
                  <td className="px-4 py-3 text-slate-600">{formatDate(purchase.purchaseDate || purchase.date)}</td>
                  <td className="px-4 py-3 font-medium text-slate-800">{purchase.supplierName || 'Historical distributor'}</td>
                  <td className="px-4 py-3 font-mono text-slate-600">{purchase.invoiceNumber || '-'}</td>
                  <td className="max-w-sm px-4 py-3 text-slate-700">
                    {(purchase.items || []).map((item) => (
                      <div key={item.id || `${item.batchNumber}-${item.medicineName}`} className="mb-1 last:mb-0">
                        <span className="font-medium">{item.medicineName}</span>
                        <span className="ml-1 font-mono text-slate-500">· {item.batchNumber}</span>
                        <span className="ml-1 text-slate-500">× {item.quantity}</span>
                      </div>
                    ))}
                    {!purchase.items?.length && (purchase.medicineName || '-')}
                  </td>
                  <td className="px-4 py-3 text-center font-semibold text-slate-700">{purchase.items?.length || 0}</td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900">{formatCurrency(purchase.totalAmount)}</td>
                </tr>
              )) : (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-slate-400">
                    <Truck className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                    No purchase records match this search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={isAddModalOpen}
        onClose={() => !isSaving && setIsAddModalOpen(false)}
        title="New Purchase Entry"
        subtitle="Select the distributor, then add all received medicines and batch details."
        maxWidth="max-w-5xl"
        footer={(
          <>
            <button type="button" onClick={() => setIsAddModalOpen(false)} disabled={isSaving} className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">Cancel</button>
            <button type="button" onClick={handleSubmit} disabled={isSaving || activeSuppliers.length === 0} className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50">
              {isSaving ? 'Saving purchase...' : 'Save purchase & update stock'}
            </button>
          </>
        )}
      >
        {activeSuppliers.length === 0 ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            Add a distributor before recording a purchase.
            <button type="button" onClick={() => { setIsAddModalOpen(false); setActivePage('suppliers'); }} className="ml-2 font-semibold underline">Open distributors</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Distributor *</label>
                <select required value={formData.supplierId} onChange={(event) => setFormData({ ...formData, supplierId: event.target.value })} className={fieldClass}>
                  <option value="">Select a distributor</option>
                  {activeSuppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Distributor invoice number</label>
                <input value={formData.invoiceNumber} onChange={(event) => setFormData({ ...formData, invoiceNumber: event.target.value })} maxLength="80" placeholder="Optional invoice reference" className={fieldClass} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Purchase date *</label>
                <input type="date" required value={formData.purchaseDate} onChange={(event) => setFormData({ ...formData, purchaseDate: event.target.value })} className={fieldClass} />
              </div>
            </div>

            <div className="space-y-4">
              {formData.items.map((item, index) => (
                <section key={index} className="rounded-xl border border-slate-200 p-4">
                  <div className="mb-4 flex items-center justify-between">
                    <h4 className="text-sm font-bold text-slate-800">Purchase item {index + 1}</h4>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => updateItem(index, 'quickAdd', !item.quickAdd)}
                        className="text-xs font-semibold text-teal-700 hover:text-teal-900"
                      >
                        {item.quickAdd ? 'Select existing medicine' : '＋ Quick add medicine'}
                      </button>
                      {formData.items.length > 1 && (
                        <button type="button" onClick={() => setFormData((current) => ({ ...current, items: current.items.filter((_, itemIndex) => itemIndex !== index) }))} aria-label={`Remove purchase item ${index + 1}`} className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {item.quickAdd ? (
                    <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">New medicine name *</label>
                        <input required value={item.newMedicine.name} onChange={(event) => updateQuickMedicine(index, 'name', event.target.value)} maxLength="150" className={fieldClass} />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">Category</label>
                        <select value={item.newMedicine.category} onChange={(event) => updateQuickMedicine(index, 'category', event.target.value)} className={fieldClass}>
                          {[...new Set(['General', ...categories])].map((category) => <option key={category} value={category}>{category}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">Generic name</label>
                        <input value={item.newMedicine.genericName} onChange={(event) => updateQuickMedicine(index, 'genericName', event.target.value)} maxLength="150" className={fieldClass} />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">Manufacturer</label>
                        <input value={item.newMedicine.manufacturer} onChange={(event) => updateQuickMedicine(index, 'manufacturer', event.target.value)} maxLength="100" className={fieldClass} />
                      </div>
                    </div>
                  ) : (
                    <div className="mb-4">
                      <label className="mb-1 block text-xs font-semibold text-slate-700">Existing medicine *</label>
                      <select required value={item.medicineId} onChange={(event) => updateItem(index, 'medicineId', event.target.value)} className={fieldClass}>
                        <option value="">Select medicine</option>
                        {medicines.map((medicine) => <option key={medicine.id} value={medicine.id}>{medicine.name}{medicine.genericName ? ` (${medicine.genericName})` : ''} · {medicine.category}</option>)}
                      </select>
                      {!medicines.length && <p className="mt-1 text-xs text-amber-700">No medicines are registered yet. Use Quick add medicine for this item.</p>}
                    </div>
                  )}

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">Batch number *</label>
                      <input required value={item.batchNumber} onChange={(event) => updateItem(index, 'batchNumber', event.target.value)} maxLength="50" className={`${fieldClass} font-mono uppercase`} />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">Quantity *</label>
                      <input required type="number" min="1" step="1" value={item.quantity} onChange={(event) => updateItem(index, 'quantity', event.target.value)} className={fieldClass} />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">Purchase price / unit (₹) *</label>
                      <input required type="number" min="0.01" step="0.01" value={item.purchasePrice} onChange={(event) => updateItem(index, 'purchasePrice', event.target.value)} className={fieldClass} />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">Selling price / unit (₹) *</label>
                      <input required type="number" min="0.01" step="0.01" value={item.sellingPrice} onChange={(event) => updateItem(index, 'sellingPrice', event.target.value)} className={fieldClass} />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">Manufacturing date</label>
                      <input type="date" value={item.mfgDate} onChange={(event) => updateItem(index, 'mfgDate', event.target.value)} className={fieldClass} />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">Expiry date *</label>
                      <input required type="date" min={item.mfgDate || undefined} value={item.expiryDate} onChange={(event) => updateItem(index, 'expiryDate', event.target.value)} className={fieldClass} />
                    </div>
                    <div className="flex items-end justify-end text-sm font-semibold text-slate-700 lg:col-span-2">
                      Line subtotal: <span className="ml-2 text-teal-800">{formatCurrency((Number(item.quantity) || 0) * (Number(item.purchasePrice) || 0))}</span>
                    </div>
                  </div>
                </section>
              ))}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button type="button" onClick={() => setFormData((current) => ({ ...current, items: [...current.items, createPurchaseItem(medicines[0]?.id)] }))} className="inline-flex items-center gap-1.5 self-start rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100">
                <Plus className="h-4 w-4" /> Add another medicine
              </button>
              <div className="rounded-lg bg-slate-50 px-4 py-3 text-right">
                <span className="text-xs text-slate-500">Purchase grand total</span>
                <p className="text-lg font-bold text-teal-800">{formatCurrency(subtotal)}</p>
              </div>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
