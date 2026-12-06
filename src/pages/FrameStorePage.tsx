import React, { useState, useMemo, useEffect } from 'react';
import {
  ShoppingBag,
  Sparkles,
  CheckCircle2,
  Phone,
  MessageSquare,
  Send,
  Truck,
  Star,
  ArrowRight,
  Play,
  X,
  Package,
  Layers,
  Info,
  MapPin,
  ChevronRight,
  Plus,
  Minus,
  Check,
  Search,
  Eye,
  Film,
  Download,
  Printer
} from 'lucide-react';
import { StoreOrder, StoreProduct } from '../types';
import { ShareLinkButton } from '../components/common/ShareLinkButton';
import { buildFullShareUrl } from '../utils/router';
import {
  downloadOrderReceiptPng,
  getAvailableDeliveryOptions,
  printOrderReceipt,
} from '../utils/orderReceipt';

interface FrameStorePageProps {
  products?: StoreProduct[];
  initialProductId?: string;
  onSelectProductId?: (productId?: string) => void;
  onSaveProduct?: (product: StoreProduct) => void;
  onCreateOrder?: (order: StoreOrder) => void;
  onNavigate?: (page: any) => void;
}

export const FrameStorePage: React.FC<FrameStorePageProps> = ({
  products: propProducts,
  initialProductId,
  onSelectProductId,
  onCreateOrder
}) => {
  // Use propProducts directly so the store starts empty and updates instantly from Admin
  const products = propProducts ?? [];

  const [searchQuery, setSearchQuery] = useState('');
  const [sortOption, setSortOption] = useState<'featured' | 'price-asc' | 'price-desc' | 'discount'>('featured');

  // Detail / Order Modal State
  const [activeProduct, setActiveProduct] = useState<StoreProduct | null>(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState<number>(0);
  const [showVideoModal, setShowVideoModal] = useState<boolean>(false);
  const [videoUrlToPlay, setVideoUrlToPlay] = useState<string | null>(null);

  // Order Configuration State inside Modal
  const [quantity, setQuantity] = useState<number>(1);
  const [selectedPackagingId, setSelectedPackagingId] = useState<string>('');
  const [selectedDeliveryOptionKey, setSelectedDeliveryOptionKey] = useState<string>('');

  // Customer Checkout Details
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [customerNote, setCustomerNote] = useState('');
  const [orderSubmitted, setOrderSubmitted] = useState(false);
  const [orderReference, setOrderReference] = useState('');
  const [submittedOrder, setSubmittedOrder] = useState<StoreOrder | null>(null);

  const initProductState = (product: StoreProduct) => {
    setActiveProduct(product);
    setSelectedImageIndex(0);
    setQuantity(product.minQuantity || 1);

    const recPack = product.packagingOptions.find((p) => p.recommended) || product.packagingOptions[0];
    setSelectedPackagingId(recPack ? recPack.id : '');

    const opts = getAvailableDeliveryOptions(product);
    setSelectedDeliveryOptionKey(opts[0]?.key || '');
    setOrderSubmitted(false);
    setSubmittedOrder(null);
  };

  // Sync with URL initialProductId when navigated directly or via Back/Forward
  useEffect(() => {
    if (initialProductId) {
      const found = products.find((p) => p.id === initialProductId);
      if (found) {
        initProductState(found);
      }
    } else {
      setActiveProduct(null);
    }
  }, [initialProductId, products]);

  // When opening product modal, initialize quantity and packaging + push URL
  const handleOpenProduct = (product: StoreProduct) => {
    initProductState(product);
    onSelectProductId?.(product.id);
  };

  const handleCloseProduct = () => {
    setActiveProduct(null);
    onSelectProductId?.(undefined);
  };

  // Filter and sort products
  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        const matchesSearch =
          searchQuery.trim() === '' ||
          p.titleBn.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.titleEn.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.tagline.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesSearch;
      })
      .sort((a, b) => {
        const priceA = a.discountPrice ?? a.regularPrice;
        const priceB = b.discountPrice ?? b.regularPrice;
        if (sortOption === 'price-asc') return priceA - priceB;
        if (sortOption === 'price-desc') return priceB - priceA;
        if (sortOption === 'discount') {
          const discA = a.discountPrice ? a.regularPrice - a.discountPrice : 0;
          const discB = b.discountPrice ? b.regularPrice - b.discountPrice : 0;
          return discB - discA;
        }
        return 0; // featured default
      });
  }, [products, searchQuery, sortOption]);

  // Available delivery options populated by Admin for activeProduct
  const availableDeliveryOptions = useMemo(() => {
    if (!activeProduct) return [];
    return getAvailableDeliveryOptions(activeProduct);
  }, [activeProduct]);

  // Pricing calculations for current active product in modal
  const activePricing = useMemo(() => {
    if (!activeProduct) return null;

    const baseUnitCost = activeProduct.discountPrice ?? activeProduct.regularPrice;
    const itemsTotal = baseUnitCost * quantity;

    // Selected packaging cost
    const chosenPackaging = activeProduct.packagingOptions.find((p) => p.id === selectedPackagingId);
    const packagingCost = chosenPackaging ? chosenPackaging.price : 0;

    // Custom delivery charge option (only populated options)
    const chosenDelivery =
      availableDeliveryOptions.find((opt) => opt.key === selectedDeliveryOptionKey) ||
      availableDeliveryOptions[0] ||
      null;
    const deliveryCost = chosenDelivery ? chosenDelivery.fee : 0;
    const deliveryLabel = chosenDelivery
      ? chosenDelivery.label
      : 'ডেলিভারি চার্জ (আলোচনা সাপেক্ষ)';
    const deliveryChargeText = chosenDelivery ? chosenDelivery.chargeText : 'আলোচনা সাপেক্ষ';

    // Discount savings
    const singleSaving = activeProduct.discountPrice
      ? activeProduct.regularPrice - activeProduct.discountPrice
      : 0;
    const totalSavings = singleSaving * quantity;

    const grandTotal = itemsTotal + packagingCost + deliveryCost;

    return {
      baseUnitCost,
      itemsTotal,
      chosenPackaging,
      packagingCost,
      chosenDelivery,
      deliveryLabel,
      deliveryChargeText,
      deliveryCost,
      totalSavings,
      grandTotal
    };
  }, [activeProduct, quantity, selectedPackagingId, selectedDeliveryOptionKey, availableDeliveryOptions]);

  // Handle Order Submit
  const handleConfirmOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProduct || !activePricing) return;

    const ref = `FOC-${Math.floor(100000 + Math.random() * 900000)}`;
    const newOrder: StoreOrder = {
      id: `order-${Date.now()}`,
      orderReference: ref,
      productId: activeProduct.id,
      productTitleBn: activeProduct.titleBn,
      productCategoryNameBn: activeProduct.categoryNameBn,
      unit: activeProduct.unit,
      unitPrice: activePricing.baseUnitCost,
      quantity,
      itemsTotal: activePricing.itemsTotal,
      packagingName: activePricing.chosenPackaging?.nameBn || 'সাধারণ',
      packagingCost: activePricing.packagingCost,
      deliveryOptionKey: activePricing.chosenDelivery?.key,
      deliveryOptionLabel: activePricing.deliveryLabel,
      deliveryChargeText: activePricing.deliveryChargeText,
      deliveryCost: activePricing.deliveryCost,
      savings: activePricing.totalSavings,
      grandTotal: activePricing.grandTotal,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerAddress: customerAddress.trim(),
      customerNote: customerNote.trim() || undefined,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    onCreateOrder?.(newOrder);
    setSubmittedOrder(newOrder);
    setOrderReference(ref);
    setOrderSubmitted(true);
  };

  // Generate WhatsApp Order Link with Pre-filled formatted message
  const handleWhatsAppOrder = () => {
    if (!activeProduct || !activePricing) return;

    const packName = activePricing.chosenPackaging ? activePricing.chosenPackaging.nameBn : 'সাধারণ';
    const refLine = orderReference ? `*অর্ডার রেফারেন্স:* ${orderReference}\n` : '';

    const message = `*নতুন অর্ডার অনুসন্ধান (Frame Store)*
------------------------------------
${refLine}*পণ্য:* ${activeProduct.titleBn}
*ক্যাটাগরি:* ${activeProduct.categoryNameBn}
*পরিমাণ:* ${quantity} ${activeProduct.unit}
*পণ্যের মূল্য:* ৳ ${activePricing.itemsTotal} (দর: ৳ ${activePricing.baseUnitCost}/${activeProduct.unit})
*প্যাকেজিং:* ${packName} (৳ ${activePricing.packagingCost})
*ডেলিভারি মাধ্যম:* ${activePricing.deliveryLabel} (${activePricing.deliveryChargeText})
------------------------------------
*সর্বমোট প্রদেয় বিল:* ৳ ${activePricing.grandTotal} (ক্যাশ অন ডেলিভারি)
${activePricing.totalSavings > 0 ? `*মোট সাশ্রয়:* ৳ ${activePricing.totalSavings}\n` : ''}
*ক্রেতার নাম:* ${customerName || 'প্রদান করা হয়নি'}
*ফোন নম্বর:* ${customerPhone || 'প্রদান করা হয়নি'}
*ঠিকানা:* ${customerAddress || 'প্রদান করা হয়নি'}
${customerNote ? `*নোট:* ${customerNote}` : ''}
------------------------------------
ধন্যবাদ, ফ্রেম অব চাঁদপুর স্টোর!`;

    const encoded = encodeURIComponent(message);
    window.open(`https://wa.me/8801711000000?text=${encoded}`, '_blank');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
      {/* Hero Header */}
      <div className="bg-gradient-to-br from-stone-900 via-emerald-950 to-stone-900 rounded-3xl p-6 sm:p-10 text-white shadow-xl relative overflow-hidden border border-emerald-900/50">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-800/60 border border-amber-300/35 text-amber-300 text-xs sm:text-sm font-semibold tracking-wider">
              <ShoppingBag className="w-4 h-4 text-amber-300" />
              <span>চাঁদপুরের খাঁটি পণ্য ও অফিসিয়াল স্টোর</span>
              <span>·</span>
              <span>Frame Store Official</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-serif font-bold tracking-tight text-white leading-tight">
              Frame Store • ফ্রেম স্টোর
            </h1>
          </div>

          <ShareLinkButton
            url={buildFullShareUrl('frame-store')}
            title="Frame Store • ফ্রেম অব চাঁদপুর"
            label="স্টোর লিংক শেয়ার"
            className="self-start md:self-auto shrink-0"
          />
        </div>
      </div>



      {/* Search & Sort Toolbar */}
      <div className="space-y-4">

        {/* Search & Sort Bar */}
        <div className="bg-white p-4 rounded-2xl border border-stone-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              placeholder="পণ্য বা আইটেম খুঁজুন..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 focus:outline-none focus:border-emerald-700 text-base text-stone-800 placeholder-stone-400"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 text-sm"
              >
                ✕
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <span className="text-sm sm:text-base font-medium text-stone-500 whitespace-nowrap">
              সাজান:
            </span>
            <select
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value as any)}
              className="px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-stone-800 text-sm sm:text-base font-medium focus:outline-none focus:border-emerald-700"
            >
              <option value="featured">ফিচার্ড পণ্য</option>
              <option value="discount">সর্বাধিক ছাড়</option>
              <option value="price-asc">দাম: কম থেকে বেশি</option>
              <option value="price-desc">দাম: বেশি থেকে কম</option>
            </select>
          </div>
        </div>
      </div>

      {/* Product Cards Grid */}
      {products.length === 0 ? null : filteredProducts.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-stone-200 space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-stone-100 text-stone-400 flex items-center justify-center mx-auto">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <h3 className="text-xl sm:text-2xl font-serif font-bold text-stone-800">
            কোনো পণ্য পাওয়া যায়নি
          </h3>
          <p className="text-base text-stone-600">
            অনুগ্রহ করে সার্চ কুয়েরি পরিবর্তন করে আবার চেষ্টা করুন।
          </p>
          <button
            onClick={() => {
              setSearchQuery('');
            }}
            className="px-6 py-2.5 bg-emerald-900 text-white font-semibold rounded-xl text-base"
          >
            সব পণ্য দেখুন
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {filteredProducts.map((product) => {
            const hasDiscount = product.discountPrice && product.discountPrice < product.regularPrice;
            const discountPercent = hasDiscount
              ? Math.round(((product.regularPrice - product.discountPrice!) / product.regularPrice) * 100)
              : 0;

            const activePrice = product.discountPrice ?? product.regularPrice;
            const savings = hasDiscount ? product.regularPrice - product.discountPrice! : 0;

            return (
              <div
                key={product.id}
                className="bg-white rounded-3xl overflow-hidden border border-stone-200/90 shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col justify-between group"
              >
                {/* Image Section */}
                <div className="relative aspect-[16/10] bg-stone-100 overflow-hidden">
                  <img
                    src={product.mainImage}
                    alt={product.titleBn}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />

                  {/* Badges Overlay */}
                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    <span className="bg-emerald-900/90 backdrop-blur-xs text-white text-xs sm:text-sm font-semibold px-3 py-1 rounded-full shadow-xs">
                      {product.categoryNameBn}
                    </span>
                    {product.badge && (
                      <span className="bg-amber-400 text-stone-950 text-xs sm:text-sm font-bold px-2.5 py-1 rounded-full shadow-xs flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{product.badge}</span>
                      </span>
                    )}
                  </div>

                  {/* Discount Badge */}
                  {hasDiscount && (
                    <div className="absolute top-3 right-3 bg-red-600 text-white text-xs sm:text-sm font-extrabold px-3 py-1 rounded-full shadow-md animate-pulse">
                      {discountPercent}% ছাড়
                    </div>
                  )}

                  {/* Video Play Pill Button on Image */}
                  {product.videoUrl && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setVideoUrlToPlay(product.videoUrl || null);
                        setShowVideoModal(true);
                      }}
                      className="absolute bottom-3 right-3 bg-stone-900/80 hover:bg-stone-900 text-white text-xs sm:text-sm font-semibold px-3 py-1.5 rounded-full backdrop-blur-xs flex items-center gap-1.5 shadow-md cursor-pointer transition-colors"
                    >
                      <Play className="w-3.5 h-3.5 fill-current text-amber-400" />
                      <span>ভিডিও দেখুন</span>
                    </button>
                  )}

                  {/* Multi-Photo Indicator */}
                  {product.galleryImages && product.galleryImages.length > 1 && (
                    <div className="absolute bottom-3 left-3 bg-stone-900/70 text-white text-xs px-2.5 py-1 rounded-md backdrop-blur-xs flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5" />
                      <span>{product.galleryImages.length}টি ছবি</span>
                    </div>
                  )}
                </div>

                {/* Content Section */}
                <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <h3 className="font-serif font-bold text-xl sm:text-2xl text-stone-900 leading-snug group-hover:text-emerald-900 transition-colors">
                      {product.titleBn}
                    </h3>
                    <p className="text-xs sm:text-sm text-stone-400 font-medium">
                      {product.titleEn}
                    </p>
                    <p className="text-sm sm:text-base font-semibold text-emerald-800">
                      {product.tagline}
                    </p>
                    <p className="text-base text-stone-600 line-clamp-3 leading-[1.48] text-justify">
                      {product.description}
                    </p>
                  </div>

                  {/* Key Highlights */}
                  <div className="pt-3 border-t border-stone-100 space-y-1.5">
                    {product.features.slice(0, 3).map((feat, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-sm sm:text-base text-stone-700">
                        <Check className="w-4 h-4 text-emerald-700 shrink-0 mt-1" />
                        <span className="line-clamp-1">{feat}</span>
                      </div>
                    ))}
                  </div>

                  {/* Packaging & Delivery Preview Badges */}
                  <div className="pt-2 flex flex-wrap gap-2 text-xs sm:text-sm text-stone-600">
                    <span className="bg-stone-100 px-2.5 py-1 rounded-lg flex items-center gap-1">
                      <Package className="w-3.5 h-3.5 text-stone-500" />
                      <span>প্যাকেজিং অপশন যুক্ত</span>
                    </span>
                    {getAvailableDeliveryOptions(product).map((opt) => (
                      <span
                        key={opt.key}
                        className="bg-emerald-50 text-emerald-800 px-2.5 py-1 rounded-lg flex items-center gap-1 font-medium"
                      >
                        <Truck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        <span>
                          {opt.label}: {opt.chargeText}
                        </span>
                      </span>
                    ))}
                  </div>

                  {/* Pricing and Action Button */}
                  <div className="pt-4 border-t border-stone-100 space-y-3">
                    <div className="flex items-baseline justify-between">
                      <div>
                        <div className="flex items-baseline gap-2">
                          <span className="text-2xl sm:text-3xl font-bold text-stone-900">
                            ৳ {activePrice}
                          </span>
                          <span className="text-xs sm:text-sm text-stone-500 font-medium">
                            / {product.unit}
                          </span>
                        </div>
                        {hasDiscount && (
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-sm text-stone-400 line-through">
                              ৳ {product.regularPrice}
                            </span>
                            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                              সাশ্রয় ৳ {savings}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenProduct(product)}
                        className="flex-1 py-3 bg-emerald-900 hover:bg-emerald-950 text-white font-bold text-base rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer group-hover:shadow-lg"
                      >
                        <span>বিস্তারিত ও অর্ডার করুন</span>
                        <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                      </button>
                      <ShareLinkButton
                        url={buildFullShareUrl('frame-store', product.id)}
                        title={`${product.titleBn} • Frame Store`}
                        variant="icon"
                        className="p-3"
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* RICH PRODUCT DETAIL & DIRECT ORDER MODAL */}
      {activeProduct && activePricing && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in"
          onClick={handleCloseProduct}
        >
          <div
            className="bg-white rounded-3xl max-w-4xl w-full my-6 max-h-[92vh] overflow-y-auto shadow-2xl border border-stone-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-md px-6 py-4 border-b border-stone-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="px-3 py-1 bg-emerald-100 text-emerald-900 text-xs sm:text-sm font-bold rounded-full shrink-0">
                  {activeProduct.categoryNameBn}
                </span>
                <span className="text-stone-400 hidden sm:inline">·</span>
                <span className="text-xs sm:text-sm text-stone-600 font-semibold truncate hidden sm:inline">
                  অফিসিয়াল প্রোডাক্ট ইনকোয়ারি ও অর্ডার
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <ShareLinkButton
                  url={buildFullShareUrl('frame-store', activeProduct.id)}
                  title={`${activeProduct.titleBn} • Frame Store`}
                  variant="compact"
                  label="পণ্যের লিংক"
                />
                <button
                  onClick={handleCloseProduct}
                  className="p-2 rounded-full hover:bg-stone-100 text-stone-500 hover:text-stone-900 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {orderSubmitted && submittedOrder ? (
              /* Success Screen with Receipt Download & Print */
              <div className="p-8 sm:p-12 text-center space-y-6">
                <div className="w-20 h-20 bg-emerald-100 text-emerald-800 rounded-full flex items-center justify-center mx-auto shadow-inner">
                  <CheckCircle2 className="w-10 h-10" />
                </div>
                <div className="space-y-2">
                  <span className="text-xs font-mono font-bold text-stone-500 uppercase">
                    অর্ডার রেফারেন্স: {orderReference}
                  </span>
                  <h3 className="font-serif font-bold text-2xl sm:text-4xl text-stone-900">
                    আপনার অর্ডারটি সফলভাবে গ্রহণ করা হয়েছে!
                  </h3>
                  <p className="text-base sm:text-lg text-stone-700 max-w-lg mx-auto leading-relaxed">
                    ধন্যবাদ! ফ্রেম অব চাঁদপুরের কাস্টমার কেয়ার প্রতিনিধি শীঘ্রই আপনার দেওয়া নম্বরে কল করে ডেলিভারি ও সময় নিশ্চিত করবেন।
                  </p>
                </div>

                <div className="bg-stone-50 p-6 rounded-2xl max-w-md mx-auto text-left space-y-2 border border-stone-200 text-base">
                  <p className="font-bold text-stone-900">{submittedOrder.productTitleBn}</p>
                  <p className="text-stone-700">
                    পরিমাণ: {submittedOrder.quantity} {submittedOrder.unit} (৳ {submittedOrder.itemsTotal})
                  </p>
                  <p className="text-stone-700">
                    প্যাকেজিং: {submittedOrder.packagingName} (৳ {submittedOrder.packagingCost})
                  </p>
                  <p className="text-stone-700">
                    ডেলিভারি: {submittedOrder.deliveryOptionLabel} ({submittedOrder.deliveryChargeText})
                  </p>
                  <p className="text-stone-700 pt-1 border-t border-stone-200 text-sm">
                    ক্রেতা: <strong>{submittedOrder.customerName}</strong> · {submittedOrder.customerPhone}
                  </p>
                  <p className="font-bold text-emerald-900 pt-2 border-t border-stone-200 text-lg">
                    সর্বমোট প্রদেয়: ৳ {submittedOrder.grandTotal} (ক্যাশ অন ডেলিভারি)
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => downloadOrderReceiptPng(submittedOrder)}
                    className="w-full sm:w-auto px-6 py-3 bg-emerald-900 hover:bg-emerald-950 text-white font-bold text-base rounded-xl transition-colors shadow-md flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Download className="w-5 h-5 text-amber-300" />
                    <span>অর্ডার রিসিট ডাউনলোড করুন</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => printOrderReceipt(submittedOrder)}
                    className="w-full sm:w-auto px-5 py-3 bg-amber-400 hover:bg-amber-500 text-stone-950 font-bold text-base rounded-xl transition-colors shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Printer className="w-5 h-5" />
                    <span>প্রিন্ট করুন</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleWhatsAppOrder}
                    className="w-full sm:w-auto px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-base rounded-xl transition-colors shadow flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <MessageSquare className="w-5 h-5" />
                    <span>হোয়াটসঅ্যাপে আপডেট পান</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCloseProduct}
                    className="w-full sm:w-auto px-6 py-3 bg-stone-200 hover:bg-stone-300 text-stone-900 font-bold text-base rounded-xl transition-colors cursor-pointer"
                  >
                    বন্ধ করুন
                  </button>
                </div>
              </div>
            ) : (
              /* Product Details & Ordering Form */
              <div className="p-6 sm:p-8 space-y-8">
                {/* Product Core Overview (Two Columns) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Left: Multi-Image Gallery & Video Preview */}
                  <div className="space-y-4">
                    {/* Main Active Image */}
                    <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-stone-100 border border-stone-200 shadow-sm">
                      <img
                        src={
                          activeProduct.galleryImages[selectedImageIndex] ||
                          activeProduct.mainImage
                        }
                        alt={activeProduct.titleBn}
                        className="w-full h-full object-cover"
                      />

                      {/* Video Button Overlay */}
                      {activeProduct.videoUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setVideoUrlToPlay(activeProduct.videoUrl || null);
                            setShowVideoModal(true);
                          }}
                          className="absolute bottom-3 right-3 px-3 py-2 bg-stone-900/80 hover:bg-stone-900 text-white text-sm font-semibold rounded-xl backdrop-blur-md flex items-center gap-1.5 shadow cursor-pointer transition-colors"
                        >
                          <Film className="w-4 h-4 text-amber-400" />
                          <span>ভিডিও প্লে করুন</span>
                        </button>
                      )}
                    </div>

                    {/* Gallery Thumbnails Carousel */}
                    {activeProduct.galleryImages && activeProduct.galleryImages.length > 1 && (
                      <div className="space-y-1.5">
                        <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">
                          সকল ফটো গ্যালারি ({activeProduct.galleryImages.length}টি ছবি):
                        </span>
                        <div className="flex items-center gap-2 overflow-x-auto pb-1">
                          {activeProduct.galleryImages.map((imgUrl, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setSelectedImageIndex(idx)}
                              className={`w-20 h-16 rounded-xl overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                                selectedImageIndex === idx
                                  ? 'border-emerald-700 ring-2 ring-emerald-600/30 shadow'
                                  : 'border-stone-200 opacity-70 hover:opacity-100'
                              }`}
                            >
                              <img
                                src={imgUrl}
                                alt={`Thumbnail ${idx + 1}`}
                                className="w-full h-full object-cover"
                              />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right: Description & Specs */}
                  <div className="space-y-4">
                    <div>
                      <h2 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 leading-snug">
                        {activeProduct.titleBn}
                      </h2>
                      <p className="text-xs sm:text-sm text-stone-400 font-medium">
                        {activeProduct.titleEn}
                      </p>
                      <p className="text-base font-semibold text-emerald-800 mt-1">
                        {activeProduct.tagline}
                      </p>
                    </div>

                    {/* Price Block */}
                    <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 flex items-baseline justify-between">
                      <div>
                        <span className="text-xs text-stone-500 font-bold uppercase block mb-1">
                          ইউনিট প্রাইস (অফার মূল্য):
                        </span>
                        <div className="flex items-baseline gap-2">
                          <span className="text-3xl font-extrabold text-stone-900">
                            ৳ {activePricing.baseUnitCost}
                          </span>
                          <span className="text-sm font-medium text-stone-600">
                            / {activeProduct.unit}
                          </span>
                        </div>
                      </div>
                      {activeProduct.discountPrice && (
                        <div className="text-right">
                          <span className="text-xs text-stone-400 line-through block">
                            পূর্বমূল্য: ৳ {activeProduct.regularPrice}
                          </span>
                          <span className="text-xs sm:text-sm font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full inline-block mt-0.5">
                            সাশ্রয় ৳ {activeProduct.regularPrice - activeProduct.discountPrice}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Populated Custom Delivery Charges Box (Shown only when Admin fills them) */}
                    {availableDeliveryOptions.length > 0 && (
                      <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2">
                        <div className="flex items-center gap-2 text-emerald-900 font-bold text-sm">
                          <Truck className="w-4 h-4 text-emerald-700" />
                          <span>ডেলিভারি চার্জ তথ্য:</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {availableDeliveryOptions.map((opt) => (
                            <div
                              key={opt.key}
                              className="bg-white/90 px-3 py-2 rounded-xl border border-emerald-100 flex items-center justify-between gap-2 text-xs sm:text-sm"
                            >
                              <span className="text-stone-700 font-medium">{opt.label}</span>
                              <span className="font-bold text-emerald-900 shrink-0">
                                {opt.chargeText}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Short Description */}
                    <p className="text-base text-stone-700 leading-[1.48] font-normal text-justify">
                      {activeProduct.description}
                    </p>

                    {/* Bullet Features */}
                    <div className="space-y-2">
                      <span className="text-sm font-bold text-stone-900 block">
                        পণ্যের মূল বৈশিষ্ট্যসমূহ:
                      </span>
                      <ul className="space-y-1.5 text-base text-stone-700">
                        {activeProduct.features.map((feat, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-1" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                {/* Rich Details Section (উৎস, আড়ত, খাঁটি চেনার উপায় ও যত্ন) */}
                {activeProduct.richDetails && (
                  <div className="p-5 rounded-2xl bg-emerald-50/50 border border-emerald-100 space-y-2">
                    <div className="flex items-center gap-2 text-emerald-900 font-bold text-base">
                      <Info className="w-5 h-5 text-emerald-700" />
                      <span>বিস্তারিত বিবরণ ও খাঁটি চেনার নিশ্চয়তা:</span>
                    </div>
                    <div className="text-base text-stone-700 leading-[1.5] whitespace-pre-line pl-7 text-justify">
                      {activeProduct.richDetails}
                    </div>
                  </div>
                )}

                {/* INTERACTIVE ORDER BUILDER */}
                <form onSubmit={handleConfirmOrder} className="space-y-6 pt-4 border-t border-stone-200">
                  <div className="bg-stone-50 p-6 rounded-3xl border border-stone-200 space-y-6">
                    <h3 className="font-serif font-bold text-xl sm:text-2xl text-stone-900">
                      অর্ডার কনফিগারেশন ও লাইভ প্রাইস হিসাব
                    </h3>

                    {/* ১. পরিমাণ বক্স (Quantity Box) */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="font-bold text-base sm:text-lg text-stone-900">
                          ১. পরিমাণ নির্বাচন করুন ({activeProduct.unit}) *
                        </label>
                        <span className="text-sm text-stone-500">
                          সর্বনিম্ন: {activeProduct.minQuantity || 1} {activeProduct.unit}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex items-center border border-stone-300 rounded-xl bg-white overflow-hidden shadow-xs">
                          <button
                            type="button"
                            onClick={() => setQuantity((q) => Math.max(activeProduct.minQuantity || 1, q - 1))}
                            className="p-3 text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition-colors cursor-pointer"
                          >
                            <Minus className="w-5 h-5" />
                          </button>
                          <input
                            type="number"
                            min={activeProduct.minQuantity || 1}
                            value={quantity}
                            onChange={(e) =>
                              setQuantity(Math.max(activeProduct.minQuantity || 1, parseInt(e.target.value) || 1))
                            }
                            className="w-16 sm:w-20 text-center font-bold text-lg text-stone-900 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setQuantity((q) => q + 1)}
                            className="p-3 text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition-colors cursor-pointer"
                          >
                            <Plus className="w-5 h-5" />
                          </button>
                        </div>
                        <div className="text-base text-stone-700">
                          মোট পণ্যের মূল্য: <strong className="text-stone-900 font-bold">৳ {activePricing.itemsTotal}</strong>
                        </div>
                      </div>
                    </div>

                    {/* ২. প্যাকেজিং প্রাইস বক্স (Packaging Price Box) */}
                    <div className="space-y-3 pt-4 border-t border-stone-200">
                      <div className="flex items-center justify-between">
                        <label className="font-bold text-base sm:text-lg text-stone-900">
                          ২. প্যাকেজিং অপশন নির্বাচন করুন (প্যাকেজিং প্রাইস বক্স) *
                        </label>
                        <span className="text-xs text-stone-500 font-medium">
                          দূরপাল্লার জন্য থার্মাল প্যাকিং সুপারিশকৃত
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {activeProduct.packagingOptions.map((pack) => {
                          const isSelected = selectedPackagingId === pack.id;
                          return (
                            <label
                              key={pack.id}
                              className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-3 ${
                                isSelected
                                  ? 'border-emerald-700 bg-white ring-2 ring-emerald-600/20 shadow-xs'
                                  : 'border-stone-200 bg-white hover:border-stone-300'
                              }`}
                            >
                              <input
                                type="radio"
                                name="packaging"
                                checked={isSelected}
                                onChange={() => setSelectedPackagingId(pack.id)}
                                className="mt-1 text-emerald-800 focus:ring-emerald-700"
                              />
                              <div className="flex-1 space-y-1">
                                <div className="flex items-center justify-between">
                                  <span className="font-bold text-base text-stone-900">
                                    {pack.nameBn}
                                  </span>
                                  <span className="font-bold text-base text-emerald-800">
                                    {pack.price > 0 ? `+ ৳ ${pack.price}` : 'ফ্রি (৳ ০)'}
                                  </span>
                                </div>
                                {pack.description && (
                                  <p className="text-xs sm:text-sm text-stone-600 leading-normal">
                                    {pack.description}
                                  </p>
                                )}
                                {pack.recommended && (
                                  <span className="inline-block text-[11px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md mt-1">
                                    সুপারিশকৃত প্যাকিং
                                  </span>
                                )}
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    {/* ৩. ডেলিভারি চার্জ ও মাধ্যম নির্বাচন (শুধুমাত্র অ্যাডমিন কর্তৃক প্রদত্ত তথ্যসমূহ) */}
                    {availableDeliveryOptions.length > 0 && (
                      <div className="space-y-3 pt-4 border-t border-stone-200">
                        <div className="flex items-center justify-between">
                          <label className="font-bold text-base sm:text-lg text-stone-900">
                            ৩. ডেলিভারি মাধ্যম ও চার্জ নির্বাচন করুন *
                          </label>
                          <span className="text-xs text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full font-bold">
                            ক্যাশ অন ডেলিভারি
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {availableDeliveryOptions.map((opt) => {
                            const isSelected =
                              (activePricing.chosenDelivery?.key ?? availableDeliveryOptions[0]?.key) ===
                              opt.key;

                            return (
                              <label
                                key={opt.key}
                                className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-start justify-between gap-3 ${
                                  isSelected
                                    ? 'border-emerald-700 bg-white ring-2 ring-emerald-600/20 shadow-xs'
                                    : 'border-stone-200 bg-white hover:border-stone-300'
                                }`}
                              >
                                <div className="space-y-1">
                                  <span className="font-bold text-base text-stone-900 block">
                                    {opt.label}
                                  </span>
                                  <span className="text-base font-extrabold text-emerald-800 inline-flex items-center gap-1.5">
                                    <Truck className="w-4 h-4 text-emerald-700 shrink-0" />
                                    <span>{opt.chargeText}</span>
                                  </span>
                                </div>
                                <input
                                  type="radio"
                                  name="deliveryOption"
                                  checked={isSelected}
                                  onChange={() => setSelectedDeliveryOptionKey(opt.key)}
                                  className="mt-1 text-emerald-800 focus:ring-emerald-700"
                                />
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* ৪. লাইভ বিল সামারি বক্স (Live Price Breakdown) */}
                    <div className="bg-emerald-900 text-white p-5 rounded-2xl space-y-3">
                      <div className="flex items-center justify-between text-sm sm:text-base text-amber-200">
                        <span>পণ্যের মোট মূল্য ({quantity} {activeProduct.unit} x ৳ {activePricing.baseUnitCost}):</span>
                        <span className="font-bold text-white">৳ {activePricing.itemsTotal}</span>
                      </div>

                      <div className="flex items-center justify-between text-sm sm:text-base text-amber-200">
                        <span>প্যাকেজিং খরচ ({activePricing.chosenPackaging?.nameBn}):</span>
                        <span className="font-bold text-white">৳ {activePricing.packagingCost}</span>
                      </div>

                      {availableDeliveryOptions.length > 0 && (
                        <div className="flex items-center justify-between text-sm sm:text-base text-amber-200">
                          <span>ডেলিভারি চার্জ ({activePricing.deliveryLabel}):</span>
                          <span className="font-bold text-white">
                            ৳ {activePricing.deliveryCost}
                            {activePricing.deliveryChargeText &&
                            !/^\d+$/.test(activePricing.deliveryChargeText.trim())
                              ? ` (${activePricing.deliveryChargeText})`
                              : ''}
                          </span>
                        </div>
                      )}

                      {activePricing.totalSavings > 0 && (
                        <div className="flex items-center justify-between text-sm sm:text-base text-amber-300">
                          <span>অফারে আপনার মোট সাশ্রয়:</span>
                          <span className="font-bold">- ৳ {activePricing.totalSavings}</span>
                        </div>
                      )}

                      <div className="pt-3 border-t border-emerald-800 flex items-baseline justify-between">
                        <div>
                          <span className="text-xs text-amber-300 font-semibold uppercase block">
                            সর্বমোট প্রদেয় বিল (Cash on Delivery):
                          </span>
                          <span className="text-2xl sm:text-3xl font-extrabold text-white">
                            ৳ {activePricing.grandTotal}
                          </span>
                        </div>
                        <span className="text-xs text-amber-200">
                          পণ্য হাতে পেয়ে মূল্য পরিশোধ
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* ৫. ক্রেতার তথ্য ফর্ম */}
                  <div className="space-y-4">
                    <h4 className="font-bold text-lg text-stone-900">
                      আপনার ডেলিভারি তথ্য প্রদান করুন
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block font-semibold text-stone-800 text-base mb-1">
                          আপনার নাম *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="আপনার পুরো নাম লিখুন"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          className="w-full px-4 py-3 rounded-xl border border-stone-300 focus:outline-none focus:border-emerald-700 text-base"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-stone-800 text-base mb-1">
                          মোবাইল নম্বর *
                        </label>
                        <input
                          type="tel"
                          required
                          placeholder="০১৭১১-XXXXXX"
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          className="w-full px-4 py-3 rounded-xl border border-stone-300 focus:outline-none focus:border-emerald-700 text-base"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold text-stone-800 text-base mb-1">
                        সম্পূর্ণ ডেলিভারি ঠিকানা *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="বাসা/হোল্ডিং নং, রোড, এলাকা, থানা ও জেলা"
                        value={customerAddress}
                        onChange={(e) => setCustomerAddress(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-stone-300 focus:outline-none focus:border-emerald-700 text-base"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-stone-800 text-base mb-1">
                        অতিরিক্ত নোট (টি-শার্ট সাইজ, মাছ কাটার অনুরোধ ইত্যাদি)
                      </label>
                      <textarea
                        rows={2}
                        placeholder="যেমন: সাইজ L, অথবা আস্ত মাছ বরফে দেওয়া..."
                        value={customerNote}
                        onChange={(e) => setCustomerNote(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-stone-300 focus:outline-none focus:border-emerald-700 text-base"
                      />
                    </div>
                  </div>

                  {/* Submission Buttons */}
                  <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
                    <button
                      type="submit"
                      className="w-full sm:flex-1 py-4 bg-emerald-900 hover:bg-emerald-950 text-white font-bold text-base sm:text-lg rounded-2xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Send className="w-5 h-5 text-amber-300" />
                      <span>অর্ডার নিশ্চিত করুন (৳ {activePricing.grandTotal})</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleWhatsAppOrder}
                      className="w-full sm:w-auto px-6 py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-base sm:text-lg rounded-2xl transition-colors shadow flex items-center justify-center gap-2 cursor-pointer"
                      title="সরাসরি হোয়াটসঅ্যাপে অর্ডার পাঠান"
                    >
                      <MessageSquare className="w-5 h-5" />
                      <span>WhatsApp এ অর্ডার</span>
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIDEO PREVIEW MODAL */}
      {showVideoModal && videoUrlToPlay && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/90 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => {
            setShowVideoModal(false);
            setVideoUrlToPlay(null);
          }}
        >
          <div
            className="bg-stone-900 rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl border border-stone-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 flex items-center justify-between border-b border-stone-800">
              <div className="flex items-center gap-2 text-white">
                <Film className="w-5 h-5 text-amber-400" />
                <span className="font-bold text-base sm:text-lg">
                  {activeProduct ? activeProduct.videoTitle || activeProduct.titleBn : 'পণ্য ও প্যাকিং ভিডিও'}
                </span>
              </div>
              <button
                onClick={() => {
                  setShowVideoModal(false);
                  setVideoUrlToPlay(null);
                }}
                className="p-1.5 rounded-lg bg-stone-800 text-stone-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative aspect-video bg-black">
              <iframe
                src={videoUrlToPlay}
                title="Product Video"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0"
              />
            </div>
            <div className="p-4 bg-stone-900 text-sm sm:text-base text-stone-300 flex items-center justify-between">
              <span>মেঘনা নদীর আসল রূপালি ইলিশ ও চাঁদপুরের খাঁটি পণ্যের ভিডিও শোকেস</span>
              <button
                onClick={() => {
                  setShowVideoModal(false);
                  setVideoUrlToPlay(null);
                }}
                className="px-4 py-1.5 bg-stone-800 hover:bg-stone-700 text-white rounded-lg text-sm"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
