import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Download,
  FileSpreadsheet,
  Filter,
  Package,
  Phone,
  Printer,
  Search,
  ShoppingBag,
  Trash2,
  Truck,
  User,
  MapPin,
} from 'lucide-react';
import { StoreOrder, StoreOrderStatus } from '../../types';
import {
  downloadOrderReceiptPng,
  downloadOrdersCsvReport,
  formatOrderDateBn,
  getOrderStatusMeta,
  printOrderReceipt,
  printOrdersReport,
} from '../../utils/orderReceipt';

type ReportFilterMode = 'all' | 'weekly' | 'monthly' | 'specific-date' | 'date-range';

interface StoreOrdersAdminPanelProps {
  orders: StoreOrder[];
  onUpdateStatus: (orderId: string, status: StoreOrderStatus) => void;
  onRequestDeleteOrder: (order: StoreOrder) => void;
}

function getLocalYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getLocalYm(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export const StoreOrdersAdminPanel: React.FC<StoreOrdersAdminPanelProps> = ({
  orders,
  onUpdateStatus,
  onRequestDeleteOrder,
}) => {
  const today = useMemo(() => new Date(), []);
  const [filterMode, setFilterMode] = useState<ReportFilterMode>('all');
  const [selectedMonth, setSelectedMonth] = useState<string>(() => getLocalYm(today));
  const [specificDate, setSpecificDate] = useState<string>(() => getLocalYmd(today));
  const [rangeStart, setRangeStart] = useState<string>(() => {
    const d = new Date(today);
    d.setDate(d.getDate() - 6);
    return getLocalYmd(d);
  });
  const [rangeEnd, setRangeEnd] = useState<string>(() => getLocalYmd(today));
  const [statusFilter, setStatusFilter] = useState<'all' | StoreOrderStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filterDescription = useMemo(() => {
    switch (filterMode) {
      case 'weekly':
        return 'সাপ্তাহিক রিপোর্ট (গত ৭ দিন)';
      case 'monthly':
        return `মাসিক রিপোর্ট (${selectedMonth})`;
      case 'specific-date':
        return `নির্দিষ্ট তারিখ (${specificDate})`;
      case 'date-range':
        return `তারিখ রেঞ্জ (${rangeStart} হতে ${rangeEnd})`;
      case 'all':
      default:
        return 'সকল অর্ডার (সম্পূর্ণ তালিকা)';
    }
  }, [filterMode, selectedMonth, specificDate, rangeStart, rangeEnd]);

  const filteredOrders = useMemo(() => {
    const now = new Date();
    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setHours(0, 0, 0, 0);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

    return orders.filter((order) => {
      const orderDate = new Date(order.createdAt);
      const orderYmd = getLocalYmd(orderDate);
      const orderYm = getLocalYm(orderDate);

      if (filterMode === 'weekly') {
        if (orderDate < sevenDaysAgo) return false;
      } else if (filterMode === 'monthly') {
        if (selectedMonth && orderYm !== selectedMonth) return false;
      } else if (filterMode === 'specific-date') {
        if (specificDate && orderYmd !== specificDate) return false;
      } else if (filterMode === 'date-range') {
        if (rangeStart && orderYmd < rangeStart) return false;
        if (rangeEnd && orderYmd > rangeEnd) return false;
      }

      if (statusFilter !== 'all' && order.status !== statusFilter) {
        return false;
      }

      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase().trim();
        const hay = [
          order.orderReference,
          order.customerName,
          order.customerPhone,
          order.customerAddress,
          order.productTitleBn,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [orders, filterMode, selectedMonth, specificDate, rangeStart, rangeEnd, statusFilter, searchQuery]);

  const summary = useMemo(() => {
    return filteredOrders.reduce(
      (acc, order) => {
        if (order.status !== 'cancelled') {
          acc.totalRevenue += order.grandTotal;
          acc.totalQuantity += order.quantity;
          acc.totalDeliveryAndPackaging += order.deliveryCost + order.packagingCost;
        }
        acc.totalOrders += 1;
        return acc;
      },
      {
        totalOrders: 0,
        totalQuantity: 0,
        totalDeliveryAndPackaging: 0,
        totalRevenue: 0,
      }
    );
  }, [filteredOrders]);

  return (
    <div className="space-y-6">
      {/* Header & Report Buttons */}
      <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <h3 className="font-serif font-bold text-xl sm:text-2xl text-stone-900">
              কাস্টমার অর্ডার, রিসিট প্রিন্ট ও বিক্রয় রিপোর্ট
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            ফিল্টারকৃত সময়কাল: <strong className="text-emerald-900">{filterDescription}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => printOrdersReport(filteredOrders, filterDescription, summary)}
            className="px-4 py-2.5 bg-emerald-900 hover:bg-emerald-950 text-white font-semibold text-xs sm:text-sm rounded-xl transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4 text-amber-300" />
            <span>রিপোর্ট প্রিন্ট করুন</span>
          </button>
          <button
            type="button"
            onClick={() =>
              downloadOrdersCsvReport(
                filteredOrders,
                `chandpur-store-report-${getLocalYmd(new Date())}`
              )
            }
            className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-stone-950 font-bold text-xs sm:text-sm rounded-xl transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>CSV রিপোর্ট ডাউনলোড</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-stone-200 shadow-xs">
          <p className="text-xs font-semibold text-stone-500">ফিল্টারকৃত মোট অর্ডার</p>
          <p className="text-2xl font-extrabold text-stone-900 mt-1">{summary.totalOrders} টি</p>
        </div>
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-stone-200 shadow-xs">
          <p className="text-xs font-semibold text-stone-500">মোট পণ্যের পরিমাণ</p>
          <p className="text-2xl font-extrabold text-emerald-900 mt-1">
            {summary.totalQuantity} ইউনিট
          </p>
        </div>
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-stone-200 shadow-xs">
          <p className="text-xs font-semibold text-stone-500">প্যাকেজিং ও ডেলিভারি</p>
          <p className="text-2xl font-extrabold text-stone-800 mt-1">
            ৳ {summary.totalDeliveryAndPackaging}
          </p>
        </div>
        <div className="bg-emerald-900 text-white p-4 sm:p-5 rounded-2xl shadow-sm">
          <p className="text-xs font-semibold text-emerald-200">মোট অর্ডার বিক্রয় (বাতিল বাদে)</p>
          <p className="text-2xl font-extrabold text-amber-300 mt-1">৳ {summary.totalRevenue}</p>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white p-5 rounded-3xl border border-stone-200 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-stone-600 flex items-center gap-1 mr-1">
            <Filter className="w-3.5 h-3.5 text-emerald-700" />
            সময়কাল ফিল্টার:
          </span>
          {(
            [
              { id: 'all', label: 'সব অর্ডার' },
              { id: 'weekly', label: 'সাপ্তাহিক (গত ৭ দিন)' },
              { id: 'monthly', label: 'মাসিক রিপোর্ট' },
              { id: 'specific-date', label: 'নির্দিষ্ট তারিখ' },
              { id: 'date-range', label: 'তারিখ রেঞ্জ' },
            ] as { id: ReportFilterMode; label: string }[]
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setFilterMode(mode.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                filterMode === mode.id
                  ? 'bg-emerald-900 text-white shadow-xs'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-stone-100">
          {/* Dynamic Date Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {filterMode === 'monthly' && (
              <div className="flex items-center gap-2 w-full">
                <Calendar className="w-4 h-4 text-emerald-700 shrink-0" />
                <label className="text-xs font-semibold text-stone-600 whitespace-nowrap">
                  মাস বাছাই:
                </label>
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="flex-1 px-3 py-2 bg-stone-50 border border-stone-300 rounded-xl text-xs font-semibold"
                />
              </div>
            )}

            {filterMode === 'specific-date' && (
              <div className="flex items-center gap-2 w-full">
                <Calendar className="w-4 h-4 text-emerald-700 shrink-0" />
                <label className="text-xs font-semibold text-stone-600 whitespace-nowrap">
                  তারিখ বাছাই:
                </label>
                <input
                  type="date"
                  value={specificDate}
                  onChange={(e) => setSpecificDate(e.target.value)}
                  className="flex-1 px-3 py-2 bg-stone-50 border border-stone-300 rounded-xl text-xs font-semibold"
                />
              </div>
            )}

            {filterMode === 'date-range' && (
              <div className="flex flex-wrap items-center gap-2 w-full">
                <input
                  type="date"
                  value={rangeStart}
                  onChange={(e) => setRangeStart(e.target.value)}
                  className="flex-1 px-2.5 py-2 bg-stone-50 border border-stone-300 rounded-xl text-xs font-semibold"
                />
                <span className="text-xs text-stone-500">হতে</span>
                <input
                  type="date"
                  value={rangeEnd}
                  onChange={(e) => setRangeEnd(e.target.value)}
                  className="flex-1 px-2.5 py-2 bg-stone-50 border border-stone-300 rounded-xl text-xs font-semibold"
                />
              </div>
            )}

            {(filterMode === 'all' || filterMode === 'weekly') && (
              <div className="text-xs text-stone-500 flex items-center gap-1.5 py-2">
                <Calendar className="w-4 h-4 text-emerald-700" />
                <span>
                  {filterMode === 'weekly'
                    ? 'আজসহ গত ৭ দিনের সকল অর্ডার প্রদর্শিত হচ্ছে।'
                    : 'সর্বশেষ অর্ডারগুলো উপরে দেখানো হচ্ছে।'}
                </span>
              </div>
            )}
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | StoreOrderStatus)}
              className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-xl text-xs font-semibold text-stone-800"
            >
              <option value="all">সকল স্ট্যাটাস</option>
              <option value="pending">পেন্ডিং (অপেক্ষমাণ)</option>
              <option value="confirmed">কনফার্মড</option>
              <option value="delivered">ডেলিভারড (সম্পন্ন)</option>
              <option value="cancelled">বাতিল</option>
            </select>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="অর্ডার নং, নাম, মোবাইল বা পণ্য..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-stone-50 border border-stone-300 rounded-xl text-xs"
            />
          </div>
        </div>
      </div>

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border-2 border-dashed border-stone-200 space-y-3">
          <div className="w-16 h-16 rounded-2xl bg-stone-100 text-stone-400 flex items-center justify-center mx-auto">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <h4 className="font-serif font-bold text-lg text-stone-900">
            কোনো অর্ডার পাওয়া যায়নি
          </h4>
          <p className="text-xs sm:text-sm text-stone-500 max-w-md mx-auto">
            নির্বাচিত তারিখ বা ফিল্টারের মধ্যে কোনো কাস্টমার অর্ডার নেই। কাস্টমাররা Frame Store থেকে অর্ডার করলে এখানে স্বয়ংক্রিয়ভাবে যুক্ত হবে।
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const statusMeta = getOrderStatusMeta(order.status);
            return (
              <div
                key={order.id}
                className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 shadow-xs hover:shadow-md transition-all space-y-4"
              >
                {/* Top row: Ref, Date, Status, Grand Total */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono font-extrabold text-sm bg-emerald-900 text-amber-300 px-3 py-1 rounded-lg">
                      {order.orderReference}
                    </span>
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${statusMeta.badgeClass}`}
                    >
                      {statusMeta.label}
                    </span>
                    <span className="text-xs text-stone-500">
                      {formatOrderDateBn(order.createdAt)}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className="text-[11px] text-stone-500 block">সর্বমোট বিল</span>
                      <span className="text-lg font-extrabold text-emerald-900">
                        ৳ {order.grandTotal}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Middle: Product + Customer Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
                  {/* Product & Charges */}
                  <div className="bg-stone-50 rounded-xl p-3.5 space-y-1.5 border border-stone-100">
                    <div className="font-bold text-stone-900 flex items-center gap-1.5">
                      <ShoppingBag className="w-4 h-4 text-emerald-700 shrink-0" />
                      <span>{order.productTitleBn}</span>
                    </div>
                    <p className="text-stone-700">
                      পরিমাণ: <strong>{order.quantity} {order.unit}</strong> × ৳ {order.unitPrice} ={' '}
                      <strong>৳ {order.itemsTotal}</strong>
                    </p>
                    <p className="text-stone-600 flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                      <span>
                        প্যাকেজিং: {order.packagingName} (৳ {order.packagingCost})
                      </span>
                    </p>
                    <p className="text-stone-600 flex items-center gap-1.5">
                      <Truck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                      <span>
                        {order.deliveryOptionLabel}:{' '}
                        <strong>
                          {order.deliveryChargeText
                            ? `${order.deliveryChargeText} (৳ ${order.deliveryCost})`
                            : `৳ ${order.deliveryCost}`}
                        </strong>
                      </span>
                    </p>
                  </div>

                  {/* Customer Info */}
                  <div className="bg-emerald-50/40 rounded-xl p-3.5 space-y-1.5 border border-emerald-100">
                    <div className="font-bold text-stone-900 flex items-center gap-1.5">
                      <User className="w-4 h-4 text-emerald-700 shrink-0" />
                      <span>{order.customerName}</span>
                    </div>
                    <p className="text-stone-700 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                      <span className="font-semibold">{order.customerPhone}</span>
                    </p>
                    <p className="text-stone-700 flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                      <span>{order.customerAddress}</span>
                    </p>
                    {order.customerNote && (
                      <p className="text-stone-600 italic text-xs pt-0.5">
                        নোট: {order.customerNote}
                      </p>
                    )}
                  </div>
                </div>

                {/* Bottom Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-100">
                  <div className="flex items-center gap-2">
                    <label className="text-xs font-semibold text-stone-600">
                      স্ট্যাটাস পরিবর্তন:
                    </label>
                    <select
                      value={order.status}
                      onChange={(e) =>
                        onUpdateStatus(order.id, e.target.value as StoreOrderStatus)
                      }
                      className="px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs font-bold text-stone-800 cursor-pointer"
                    >
                      <option value="pending">পেন্ডিং</option>
                      <option value="confirmed">কনফার্মড</option>
                      <option value="delivered">ডেলিভারড</option>
                      <option value="cancelled">বাতিল</option>
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => printOrderReceipt(order)}
                      className="px-3 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>রিসিট প্রিন্ট</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadOrderReceiptPng(order)}
                      className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-700" />
                      <span>রিসিট ডাউনলোড</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestDeleteOrder(order)}
                      className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>ডিলিট</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
