import React, { useState, useEffect, useRef } from 'react';
import { CustomMap, MapPin } from '../types';
import { INITIAL_CUSTOM_MAPS } from '../data/mockData';
import { loadPersistedData, persistData, readSyncCache } from '../utils/persistentDb';
import {
  Map as MapIcon,
  Plus,
  Trash2,
  Share2,
  Download,
  Printer,
  Compass,
  Layers,
  CheckCircle2,
  Navigation,
  MoveUp,
  MoveDown,
  Info,
  Edit2,
  Check,
  X,
  Sparkles,
  Maximize2,
  RotateCcw
} from 'lucide-react';

const STORAGE_KEY = 'frame_of_chandpur_custom_maps';

export const MyMapPage: React.FC = () => {
  // Load saved maps from IndexedDB/cache or initial defaults
  const [maps, setMaps] = useState<CustomMap[]>(() => {
    const cached = readSyncCache<CustomMap[]>(STORAGE_KEY);
    return Array.isArray(cached) && cached.length > 0 ? cached : INITIAL_CUSTOM_MAPS;
  });

  useEffect(() => {
    void loadPersistedData<CustomMap[]>(STORAGE_KEY).then((dbMaps) => {
      if (Array.isArray(dbMaps) && dbMaps.length > 0) {
        setMaps(dbMaps);
      }
    });
  }, []);

  const [activeMapId, setActiveMapId] = useState<string>(() => {
    return maps[0]?.id || 'map-1day-tour';
  });

  // Selected Pin for editing
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);

  // New Map Modal state
  const [showNewMapModal, setShowNewMapModal] = useState(false);
  const [newMapTitle, setNewMapTitle] = useState('');
  const [newMapDesc, setNewMapDesc] = useState('');
  const [newMapCat, setNewMapCat] = useState<'trip' | 'photo-walk' | 'food-trail' | 'heritage'>('trip');

  // New Pin form state
  const [showAddPinModal, setShowAddPinModal] = useState(false);
  const [newPinCoords, setNewPinCoords] = useState<{ x: number; y: number } | null>(null);
  const [newPinTitle, setNewPinTitle] = useState('');
  const [newPinNote, setNewPinNote] = useState('');
  const [newPinType, setNewPinType] = useState<MapPin['type']>('spot');
  const [newPinColor, setNewPinColor] = useState('#0f766e');

  // Travel Mode for duration estimation
  const [travelMode, setTravelMode] = useState<'cng' | 'rickshaw' | 'boat' | 'walk'>('cng');

  // Layer Toggles
  const [showRivers, setShowRivers] = useState(true);
  const [showUpazilas, setShowUpazilas] = useState(true);
  const [showRouteLine, setShowRouteLine] = useState(true);
  const [showGrid, setShowGrid] = useState(true);

  // Map canvas container ref
  const mapCanvasRef = useRef<HTMLDivElement>(null);

  // Active Map instance
  const activeMap = maps.find((m) => m.id === activeMapId) || maps[0];

  // Save to IndexedDB on change
  useEffect(() => {
    void persistData(STORAGE_KEY, maps);
  }, [maps]);

  // Handle map click to drop pin
  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!mapCanvasRef.current) return;
    const rect = mapCanvasRef.current.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);

    setNewPinCoords({ x, y });
    setNewPinTitle(`পয়েন্ট #${(activeMap?.pins.length || 0) + 1}`);
    setNewPinNote('');
    setShowAddPinModal(true);
  };

  // Add pin to active map
  const handleSavePin = () => {
    if (!newPinCoords || !newPinTitle.trim() || !activeMap) return;

    const newPin: MapPin = {
      id: `pin-${Date.now()}`,
      title: newPinTitle.trim(),
      note: newPinNote.trim(),
      x: newPinCoords.x,
      y: newPinCoords.y,
      type: newPinType,
      color: newPinColor,
      visited: false,
      order: activeMap.pins.length + 1
    };

    const updatedMaps = maps.map((m) => {
      if (m.id === activeMap.id) {
        return {
          ...m,
          updatedAt: new Date().toISOString().split('T')[0],
          pins: [...m.pins, newPin]
        };
      }
      return m;
    });

    setMaps(updatedMaps);
    setShowAddPinModal(false);
    setSelectedPinId(newPin.id);
  };

  // Delete a pin
  const handleDeletePin = (pinId: string) => {
    if (!activeMap) return;
    const updatedPins = activeMap.pins
      .filter((p) => p.id !== pinId)
      .map((p, idx) => ({ ...p, order: idx + 1 }));

    const updatedMaps = maps.map((m) => {
      if (m.id === activeMap.id) {
        return { ...m, pins: updatedPins };
      }
      return m;
    });

    setMaps(updatedMaps);
    if (selectedPinId === pinId) setSelectedPinId(null);
  };

  // Toggle visited
  const handleToggleVisited = (pinId: string) => {
    if (!activeMap) return;
    const updatedPins = activeMap.pins.map((p) =>
      p.id === pinId ? { ...p, visited: !p.visited } : p
    );
    setMaps(maps.map((m) => (m.id === activeMap.id ? { ...m, pins: updatedPins } : m)));
  };

  // Move Pin Up or Down
  const handleMovePin = (index: number, direction: 'up' | 'down') => {
    if (!activeMap) return;
    const pins = [...activeMap.pins];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;

    if (targetIndex < 0 || targetIndex >= pins.length) return;

    const temp = pins[index];
    pins[index] = pins[targetIndex];
    pins[targetIndex] = temp;

    const reordered = pins.map((p, i) => ({ ...p, order: i + 1 }));
    setMaps(maps.map((m) => (m.id === activeMap.id ? { ...m, pins: reordered } : m)));
  };

  // Create New Map
  const handleCreateNewMap = () => {
    if (!newMapTitle.trim()) return;

    const newMap: CustomMap = {
      id: `map-${Date.now()}`,
      title: newMapTitle.trim(),
      description: newMapDesc.trim() || 'আমার ব্যক্তিগত চাঁদপুর ভ্রমণ পরিকল্পনা।',
      createdAt: new Date().toISOString().split('T')[0],
      updatedAt: new Date().toISOString().split('T')[0],
      category: newMapCat,
      pins: []
    };

    setMaps([newMap, ...maps]);
    setActiveMapId(newMap.id);
    setShowNewMapModal(false);
    setNewMapTitle('');
    setNewMapDesc('');
  };

  // Delete Current Map
  const handleDeleteCurrentMap = () => {
    if (maps.length <= 1) {
      alert('কমপক্ষে একটি ম্যাপ সংরক্ষণ থাকা আবশ্যক।');
      return;
    }
    if (confirm(`আপনি কি "${activeMap.title}" ম্যাপটি মুছে ফেলতে নিশ্চিত?`)) {
      const remaining = maps.filter((m) => m.id !== activeMap.id);
      setMaps(remaining);
      setActiveMapId(remaining[0].id);
    }
  };

  // Duplicate Current Map
  const handleDuplicateMap = () => {
    const copy: CustomMap = {
      ...activeMap,
      id: `map-copy-${Date.now()}`,
      title: `${activeMap.title} (কপি)`,
      createdAt: new Date().toISOString().split('T')[0],
      updatedAt: new Date().toISOString().split('T')[0]
    };
    setMaps([copy, ...maps]);
    setActiveMapId(copy.id);
  };

  // Calculate Distance and Time
  const calculateRouteMetrics = () => {
    if (!activeMap || activeMap.pins.length < 2) {
      return { distanceKm: 0, timeMinutes: 0 };
    }
    let totalDist = 0;
    for (let i = 0; i < activeMap.pins.length - 1; i++) {
      const p1 = activeMap.pins[i];
      const p2 = activeMap.pins[i + 1];
      // Approx scale: Chandpur district height ~ 45km, width ~ 35km
      const dx = ((p2.x - p1.x) / 100) * 35;
      const dy = ((p2.y - p1.y) / 100) * 45;
      totalDist += Math.sqrt(dx * dx + dy * dy);
    }

    const roundedDist = Math.round(totalDist * 10) / 10;
    // Speed factor: CNG: 25 km/h, Rickshaw: 10 km/h, Boat: 15 km/h, Walk: 4 km/h
    const speeds = { cng: 25, rickshaw: 10, boat: 15, walk: 4 };
    const hours = roundedDist / speeds[travelMode];
    const minutes = Math.round(hours * 60);

    return { distanceKm: roundedDist, timeMinutes: minutes };
  };

  const metrics = calculateRouteMetrics();

  // Export as GeoJSON
  const handleExportMap = () => {
    const exportData = {
      type: 'FeatureCollection',
      name: activeMap.title,
      description: activeMap.description,
      properties: {
        createdWith: 'Frame of Chandpur - My Map Creator',
        createdAt: activeMap.createdAt,
        totalStops: activeMap.pins.length
      },
      features: activeMap.pins.map((pin) => ({
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [
            90.6 + (pin.x / 100) * 0.35,
            23.35 - (pin.y / 100) * 0.35
          ]
        },
        properties: {
          order: pin.order,
          title: pin.title,
          note: pin.note,
          type: pin.type,
          visited: pin.visited
        }
      }))
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeMap.title.replace(/\s+/g, '_')}_chandpur_map.geojson`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleShareMap = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      alert('ম্যাপ লিংক ক্লিপবোর্ডে কপি করা হয়েছে!');
    }
  };

  // Build SVG polyline points for the route
  const routePointsString = activeMap.pins
    .map((p) => `${p.x},${p.y}`)
    .join(' ');

  return (
    <div className="min-h-screen bg-[#FAF8F5] pb-24">
      {/* Studio Header Bar */}
      <div className="bg-white border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  ম্যাপ ক্রিয়েশন ও ম্যানেজমেন্ট
                </span>
                <span className="text-xs text-stone-400">·</span>
                <span className="text-xs text-stone-500">My Map Studio</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 tracking-tight">
                আমার ম্যাপ স্টুডিও (My Map)
              </h1>
              <p className="text-xs sm:text-sm text-stone-600">
                চাঁদপুরের নিজস্ব ভ্রমণ রুট তৈরি করুন, পয়েন্ট ড্রপ করুন এবং রুট প্ল্যান ম্যানেজ করুন।
              </p>
            </div>

            {/* Quick Map Actions */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setShowNewMapModal(true)}
                className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-emerald-900 hover:bg-emerald-950 text-white transition-colors shadow flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>নতুন ম্যাপ তৈরি করুন</span>
              </button>

              <button
                onClick={handleExportMap}
                className="px-3 py-2 text-xs font-medium rounded-xl bg-white border border-stone-200 hover:bg-stone-50 text-stone-700 transition-colors flex items-center gap-1.5"
                title="GeoJSON / ডেটা এক্সপোর্ট"
              >
                <Download className="w-3.5 h-3.5" />
                <span>এক্সপোর্ট</span>
              </button>

              <button
                onClick={handleShareMap}
                className="px-3 py-2 text-xs font-medium rounded-xl bg-white border border-stone-200 hover:bg-stone-50 text-stone-700 transition-colors flex items-center gap-1.5"
                title="ম্যাপ শেয়ার করুন"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>শেয়ার</span>
              </button>

              <button
                onClick={() => window.print()}
                className="p-2 text-stone-600 hover:text-stone-900 bg-white border border-stone-200 hover:bg-stone-50 rounded-xl transition-colors"
                title="প্রিন্ট করুন"
              >
                <Printer className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Map Switcher Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pt-4 border-t border-stone-100 mt-4 text-xs">
            <span className="font-semibold text-stone-600 shrink-0">সংরক্ষিত ম্যাপ:</span>
            {maps.map((m) => {
              const isActive = m.id === activeMap.id;
              return (
                <button
                  key={m.id}
                  onClick={() => {
                    setActiveMapId(m.id);
                    setSelectedPinId(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all font-medium flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-emerald-900 text-white shadow-sm'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                  }`}
                >
                  <MapIcon className="w-3.5 h-3.5" />
                  <span>{m.title}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isActive ? 'bg-emerald-800' : 'bg-stone-200'}`}>
                    {m.pins.length} স্টপ
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Studio Workspace Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: Interactive Map Canvas (8 Cols) */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-3">
            {/* Canvas Toolbar & Indicators */}
            <div className="bg-white p-3 rounded-xl border border-stone-200 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-stone-700">
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
                <span className="font-semibold text-stone-900">ইন্টারেক্টিভ ক্যানভাস:</span>
                <span className="text-stone-500">ম্যাপের যেকোনো স্থানে ক্লিক করে পিন ড্রপ করুন</span>
              </div>

              {/* Layer Toggles */}
              <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-lg">
                <button
                  onClick={() => setShowRivers(!showRivers)}
                  className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                    showRivers ? 'bg-white text-emerald-900 shadow-xs' : 'text-stone-500'
                  }`}
                >
                  নদী স্তর
                </button>
                <button
                  onClick={() => setShowUpazilas(!showUpazilas)}
                  className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                    showUpazilas ? 'bg-white text-emerald-900 shadow-xs' : 'text-stone-500'
                  }`}
                >
                  উপজেলা
                </button>
                <button
                  onClick={() => setShowRouteLine(!showRouteLine)}
                  className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                    showRouteLine ? 'bg-white text-emerald-900 shadow-xs' : 'text-stone-500'
                  }`}
                >
                  রুট লাইন
                </button>
              </div>
            </div>

            {/* SVG Vector Map Canvas */}
            <div
              ref={mapCanvasRef}
              onClick={handleCanvasClick}
              className="relative w-full aspect-[4/3] sm:aspect-[16/11] bg-[#eef4f1] rounded-2xl border-2 border-stone-300 overflow-hidden shadow-inner cursor-crosshair select-none group"
            >
              {/* Background Grid Texture */}
              {showGrid && (
                <div
                  className="absolute inset-0 opacity-20 pointer-events-none"
                  style={{
                    backgroundImage: 'linear-gradient(#0f766e 1px, transparent 1px), linear-gradient(90deg, #0f766e 1px, transparent 1px)',
                    backgroundSize: '40px 40px'
                  }}
                />
              )}

              {/* Vector SVG Layer: Rivers, Confluence & Upazila Boundaries */}
              <svg
                className="absolute inset-0 w-full h-full pointer-events-none"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
              >
                {/* Landmass shading */}
                <path
                  d="M10,0 L90,0 L98,30 L95,85 L80,100 L25,100 L5,70 L2,20 Z"
                  fill="#f6f3eb"
                  stroke="#ded6c5"
                  strokeWidth="0.5"
                />

                {/* Upazila Regions (Illustrative Cartography) */}
                {showUpazilas && (
                  <g opacity="0.35" stroke="#a89e8a" strokeWidth="0.3" strokeDasharray="1,1" fill="none">
                    {/* Matlab North & South */}
                    <path d="M25,5 Q45,15 65,10 L75,25 Q50,30 35,28 Z" fill="#ebf0e6" />
                    {/* Hajiganj / Shahrasti */}
                    <path d="M60,35 Q80,38 92,45 L88,65 Q70,55 58,45 Z" fill="#f2efe4" />
                    {/* Faridganj */}
                    <path d="M48,60 Q65,65 75,78 L65,92 Q50,85 45,75 Z" fill="#ebf0e6" />
                    {/* Haimchar */}
                    <path d="M30,80 Q45,85 55,95 L40,100 L28,95 Z" fill="#e8ebe3" />
                  </g>
                )}

                {/* River Systems of Chandpur */}
                {showRivers && (
                  <g>
                    {/* Padma River (North-West entering) */}
                    <path
                      d="M0,25 Q20,38 38,52"
                      fill="none"
                      stroke="#80b8bd"
                      strokeWidth="5"
                      strokeLinecap="round"
                      opacity="0.85"
                    />

                    {/* Dakatia River (Winding from East to Molhead) */}
                    <path
                      d="M95,48 Q70,50 55,54 T38,52"
                      fill="none"
                      stroke="#73a9ae"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                      opacity="0.8"
                    />

                    {/* Meghna River Confluence and Mega Riverbed flowing South to Bay of Bengal */}
                    <path
                      d="M38,52 Q40,70 35,100 L20,100 Q24,70 28,45 Z"
                      fill="#68a5ab"
                      opacity="0.85"
                    />

                    {/* Upper Meghna from Narayanganj down */}
                    <path
                      d="M28,0 Q32,25 38,52"
                      fill="none"
                      stroke="#80b8bd"
                      strokeWidth="6"
                      strokeLinecap="round"
                      opacity="0.85"
                    />

                    {/* Molhead Confluence Circle Highlight */}
                    <circle cx="38" cy="52" r="3" fill="#0f766e" opacity="0.3" />
                  </g>
                )}

                {/* Route Connecting Polyline */}
                {showRouteLine && activeMap.pins.length > 1 && (
                  <g>
                    <polyline
                      points={routePointsString}
                      fill="none"
                      stroke="#0f766e"
                      strokeWidth="0.8"
                      strokeDasharray="2,2"
                      className="animate-pulse"
                    />
                    <polyline
                      points={routePointsString}
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="0.3"
                    />
                  </g>
                )}
              </svg>

              {/* Geographic Labels on Map */}
              <div className="absolute top-2 left-6 text-[10px] font-semibold text-teal-800 tracking-wider pointer-events-none opacity-70">
                পদ্মা নদী (PADMA)
              </div>
              <div className="absolute top-20 right-6 text-[10px] font-semibold text-stone-500 tracking-wider pointer-events-none opacity-60">
                মতলব ও হাজীগঞ্জ
              </div>
              <div className="absolute bottom-16 right-10 text-[10px] font-semibold text-stone-500 tracking-wider pointer-events-none opacity-60">
                ফরিদগঞ্জ
              </div>
              <div className="absolute bottom-6 left-10 text-[10px] font-semibold text-teal-800 tracking-wider pointer-events-none opacity-70">
                মেঘনা নদী ও হাইমচর চর
              </div>
              <div className="absolute top-[48%] left-[26%] text-[10px] font-bold text-emerald-950 bg-white/80 px-1 rounded shadow-xs pointer-events-none">
                বড় স্টেশন মোলহেড ⚓
              </div>

              {/* Interactive Pins on Canvas */}
              {activeMap.pins.map((pin) => {
                const isSelected = pin.id === selectedPinId;
                return (
                  <div
                    key={pin.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedPinId(pin.id);
                    }}
                    style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer z-20 group/pin transition-transform hover:scale-125"
                  >
                    <div
                      className={`relative flex items-center justify-center w-7 h-7 rounded-full text-white font-bold text-xs shadow-lg transition-all ${
                        pin.visited
                          ? 'bg-emerald-600 ring-2 ring-emerald-300'
                          : isSelected
                          ? 'bg-amber-500 ring-4 ring-amber-200 scale-110'
                          : 'bg-emerald-900 ring-2 ring-white'
                      }`}
                      style={{ backgroundColor: pin.color || undefined }}
                    >
                      <span>{pin.order}</span>

                      {/* Visited Checkmark */}
                      {pin.visited && (
                        <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-emerald-500 text-white rounded-full flex items-center justify-center text-[8px]">
                          ✓
                        </span>
                      )}
                    </div>

                    {/* Hover Pin Popup with Image Preview */}
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover/pin:flex flex-col items-center pointer-events-none z-30">
                      <div className="bg-stone-900 text-white text-[11px] p-2 rounded-xl shadow-2xl whitespace-nowrap flex items-center gap-2.5 border border-stone-700">
                        {pin.imageUrl && (
                          <img
                            src={pin.imageUrl}
                            alt={pin.title}
                            className="w-9 h-9 rounded-lg object-cover border border-stone-600 shrink-0"
                          />
                        )}
                        <div>
                          <p className="font-semibold text-white">{pin.title}</p>
                          {pin.note && <p className="text-[10px] text-stone-300 max-w-[170px] truncate">{pin.note}</p>}
                        </div>
                      </div>
                      <div className="w-1.5 h-1.5 bg-stone-900 rotate-45 -mt-1" />
                    </div>
                  </div>
                );
              })}

              {/* Empty State Instruction overlay if no pins */}
              {activeMap.pins.length === 0 && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-stone-900/10 backdrop-blur-[1px] pointer-events-none">
                  <div className="w-12 h-12 bg-white/90 rounded-2xl flex items-center justify-center shadow mb-2 text-emerald-900">
                    <Navigation className="w-6 h-6 animate-bounce" />
                  </div>
                  <p className="font-bold text-stone-900 text-sm">ম্যাপ ক্যানভাসে এখনো কোনো স্টপ নেই</p>
                  <p className="text-xs text-stone-600 max-w-xs mt-1">
                    ক্যানভাসের যেকোনো জায়গায় ক্লিক করে আপনার ভ্রমণ স্টপ বা পয়েন্ট যুক্ত করুন।
                  </p>
                </div>
              )}
            </div>

            {/* Travel Summary Bar */}
            <div className="bg-white p-4 rounded-xl border border-stone-200 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="space-y-0.5">
                <p className="text-stone-400">মোট স্টপ (Waypoints)</p>
                <p className="text-base font-bold text-stone-900">{activeMap.pins.length} টি পয়েন্ট</p>
              </div>

              <div className="space-y-0.5">
                <p className="text-stone-400">আনুমানিক দূরত্ব</p>
                <p className="text-base font-bold text-emerald-900">
                  {metrics.distanceKm} কিমি
                </p>
              </div>

              <div className="space-y-0.5">
                <p className="text-stone-400">আনুমানিক সময় ({travelMode === 'cng' ? 'সিএনজি' : travelMode === 'rickshaw' ? 'রিকশা' : travelMode === 'boat' ? 'নৌকা' : 'হাঁটা'})</p>
                <p className="text-base font-bold text-emerald-900">
                  {Math.floor(metrics.timeMinutes / 60)} ঘণ্টা {metrics.timeMinutes % 60} মি.
                </p>
              </div>

              {/* Mode Selector */}
              <div className="space-y-1">
                <p className="text-stone-400">বাহন নির্বাচন</p>
                <select
                  value={travelMode}
                  onChange={(e) => setTravelMode(e.target.value as any)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-lg px-2 py-1 text-xs text-stone-800 font-medium focus:outline-none"
                >
                  <option value="cng">সিএনজি / অটোরিকশা</option>
                  <option value="rickshaw">রিকশা / ভ্যান</option>
                  <option value="boat">ট্রলার ও নৌকা</option>
                  <option value="walk">হাঁটা পথ (Walking)</option>
                </select>
              </div>
            </div>
          </div>

          {/* RIGHT: Route Management Drawer & Stop List (4 Cols) */}
          <div className="lg:col-span-5 xl:col-span-4 space-y-4">
            {/* Active Map Info Card */}
            <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-lg font-serif font-bold text-stone-900">
                    {activeMap.title}
                  </h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    {activeMap.description}
                  </p>
                </div>
                <button
                  onClick={handleDuplicateMap}
                  className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
                  title="ম্যাপ ডুপ্লিকেট করুন"
                >
                  <Sparkles className="w-4 h-4" />
                </button>
              </div>

              {/* Controls */}
              <div className="flex items-center justify-between pt-2 border-t border-stone-100 text-xs">
                <button
                  onClick={() => {
                    setNewPinCoords({ x: 50, y: 50 });
                    setNewPinTitle(`পয়েন্ট #${activeMap.pins.length + 1}`);
                    setNewPinNote('');
                    setShowAddPinModal(true);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-900 border border-emerald-200 font-semibold hover:bg-emerald-100 flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>স্টপ যুক্ত করুন</span>
                </button>

                <button
                  onClick={handleDeleteCurrentMap}
                  className="text-stone-400 hover:text-rose-600 transition-colors flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>ম্যাপ মুছুন</span>
                </button>
              </div>
            </div>

            {/* Stops Order Management List */}
            <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
              <div className="p-4 bg-stone-50/70 border-b border-stone-200 flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-stone-900 uppercase tracking-wider">
                    ভ্রমণ স্টপ তালিকা ({activeMap.pins.length})
                  </h3>
                  <p className="text-[11px] text-stone-500">ক্রম পরিবর্তন ও ম্যানেজ করুন</p>
                </div>
              </div>

              <div className="p-3 max-h-[500px] overflow-y-auto space-y-2">
                {activeMap.pins.length === 0 ? (
                  <div className="py-8 text-center text-stone-400 text-xs">
                    কোনো স্টপ নেই। ম্যাপে ক্লিক করে স্টপ তৈরি করুন।
                  </div>
                ) : (
                  activeMap.pins.map((pin, index) => {
                    const isSelected = pin.id === selectedPinId;
                    return (
                      <div
                        key={pin.id}
                        onClick={() => setSelectedPinId(pin.id)}
                        className={`p-3 rounded-xl border transition-all text-xs cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-50/80 border-emerald-400 shadow-sm'
                            : 'bg-white hover:bg-stone-50 border-stone-200'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2.5">
                            {pin.imageUrl ? (
                              <div className="relative w-10 h-10 rounded-lg overflow-hidden border border-stone-200 shrink-0 mt-0.5 bg-stone-900">
                                <img
                                  src={pin.imageUrl}
                                  alt={pin.title}
                                  className="w-full h-full object-cover"
                                />
                                <span className="absolute bottom-0 right-0 bg-emerald-950/80 text-white font-bold text-[8px] px-1 rounded-tl">
                                  {pin.order}
                                </span>
                              </div>
                            ) : (
                              <span
                                className="w-5 h-5 rounded-full text-white font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5"
                                style={{ backgroundColor: pin.color || '#0f766e' }}
                              >
                                {pin.order}
                              </span>
                            )}
                            <div>
                              <p className={`font-semibold ${pin.visited ? 'line-through text-stone-400' : 'text-stone-900'}`}>
                                {pin.title}
                              </p>
                              {pin.note && (
                                <p className="text-[11px] text-stone-500 mt-0.5">
                                  {pin.note}
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Reordering and Actions */}
                          <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() => handleToggleVisited(pin.id)}
                              className={`p-1 rounded ${pin.visited ? 'text-emerald-700' : 'text-stone-300 hover:text-stone-600'}`}
                              title={pin.visited ? 'অসম্পূর্ণ চিহ্নিত করুন' : 'সম্পন্ন চিহ্নিত করুন'}
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                            <button
                              disabled={index === 0}
                              onClick={() => handleMovePin(index, 'up')}
                              className="p-1 text-stone-400 hover:text-stone-700 disabled:opacity-30"
                              title="উপরে নিন"
                            >
                              <MoveUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              disabled={index === activeMap.pins.length - 1}
                              onClick={() => handleMovePin(index, 'down')}
                              className="p-1 text-stone-400 hover:text-stone-700 disabled:opacity-30"
                              title="নিচে নিন"
                            >
                              <MoveDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeletePin(pin.id)}
                              className="p-1 text-stone-400 hover:text-rose-600"
                              title="মুছে ফেলুন"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL: Create New Map */}
      {showNewMapModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-[#FAF8F5] w-full max-w-md rounded-2xl shadow-2xl border border-stone-200 overflow-hidden p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <h3 className="font-serif font-bold text-lg text-stone-900">নতুন ম্যাপ তৈরি করুন</h3>
              <button onClick={() => setShowNewMapModal(false)} className="text-stone-400 hover:text-stone-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-stone-700 mb-1">ম্যাপের নাম *</label>
                <input
                  type="text"
                  placeholder="যেমন: চাঁদপুর ইলিশ ও নদী রুট"
                  value={newMapTitle}
                  onChange={(e) => setNewMapTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-emerald-700"
                />
              </div>

              <div>
                <label className="block font-medium text-stone-700 mb-1">বর্ণনা বা উদ্দেশ্য</label>
                <textarea
                  rows={2}
                  placeholder="এই রুটে কী কী ভ্রমণ করবেন..."
                  value={newMapDesc}
                  onChange={(e) => setNewMapDesc(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-emerald-700"
                />
              </div>

              <div>
                <label className="block font-medium text-stone-700 mb-1">ক্যাটাগরি</label>
                <select
                  value={newMapCat}
                  onChange={(e) => setNewMapCat(e.target.value as any)}
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-emerald-700"
                >
                  <option value="trip">সাধারণ ট্যুর রুট (Trip)</option>
                  <option value="photo-walk">ফটোওয়াক ট্রেইল (Photo Walk)</option>
                  <option value="food-trail">ফুড অ্যান্ড ইলিশ ট্রেইল (Food Trail)</option>
                  <option value="heritage">ঐতিহ্য ও জমিদার বাড়ি অন্বেষণ (Heritage)</option>
                </select>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2">
                <button
                  onClick={() => setShowNewMapModal(false)}
                  className="px-4 py-2 text-stone-600 hover:text-stone-900"
                >
                  বাতিল
                </button>
                <button
                  onClick={handleCreateNewMap}
                  disabled={!newMapTitle.trim()}
                  className="px-4 py-2 bg-emerald-900 hover:bg-emerald-950 disabled:opacity-40 text-white font-semibold rounded-lg shadow"
                >
                  ম্যাপ তৈরি করুন
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Add / Drop Pin Details */}
      {showAddPinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-[#FAF8F5] w-full max-w-md rounded-2xl shadow-2xl border border-stone-200 overflow-hidden p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <div>
                <h3 className="font-serif font-bold text-lg text-stone-900">স্টপ পয়েন্ট যোগ করুন</h3>
                <p className="text-xs text-stone-500">ক্যানভাসে নির্দেশিত অবস্থানে নতুন পয়েন্ট</p>
              </div>
              <button onClick={() => setShowAddPinModal(false)} className="text-stone-400 hover:text-stone-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-stone-700 mb-1">পয়েন্টের নাম *</label>
                <input
                  type="text"
                  placeholder="যেমন: বড় স্টেশন মোলহেড"
                  value={newPinTitle}
                  onChange={(e) => setNewPinTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-emerald-700"
                />
              </div>

              <div>
                <label className="block font-medium text-stone-700 mb-1">নোট বা নির্দেশিকা</label>
                <input
                  type="text"
                  placeholder="যেমন: সকাল ১০:০০ - সূর্যাস্ত দেখা ও ছবি তোলা"
                  value={newPinNote}
                  onChange={(e) => setNewPinNote(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-emerald-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-stone-700 mb-1">পয়েন্ট টাইপ</label>
                  <select
                    value={newPinType}
                    onChange={(e) => setNewPinType(e.target.value as any)}
                    className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-emerald-700"
                  >
                    <option value="spot">দর্শনীয় স্থান</option>
                    <option value="food">খাবার বিরতি</option>
                    <option value="photo">ফটো স্পট</option>
                    <option value="transport">লঞ্চ / বাস পয়েন্ট</option>
                    <option value="stay">হোটেল / বিশ্রাম</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-stone-700 mb-1">মার্কার রঙ</label>
                  <div className="flex items-center gap-2 pt-1">
                    {['#0f766e', '#0369a1', '#b45309', '#dc2626', '#7c3aed'].map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setNewPinColor(c)}
                        style={{ backgroundColor: c }}
                        className={`w-6 h-6 rounded-full transition-transform ${newPinColor === c ? 'scale-125 ring-2 ring-stone-900' : ''}`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2">
                <button
                  onClick={() => setShowAddPinModal(false)}
                  className="px-4 py-2 text-stone-600 hover:text-stone-900"
                >
                  বাতিল
                </button>
                <button
                  onClick={handleSavePin}
                  disabled={!newPinTitle.trim()}
                  className="px-4 py-2 bg-emerald-900 hover:bg-emerald-950 disabled:opacity-40 text-white font-semibold rounded-lg shadow"
                >
                  সংরক্ষণ করুন
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
