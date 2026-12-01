'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  Search, MapPin, Calendar, Users, Star, Filter, Heart, ChevronRight, CheckCircle2, 
  Home, FileText, Wrench, FileCheck, Bell, MessageSquare, Menu, Shield, Zap, Coffee, 
  Wifi, Droplet, LayoutDashboard, Building2, BedDouble, Receipt, Settings, PieChart as PieIcon,
  LogOut, Upload, Plus, Check, Clock, AlertTriangle, ChevronDown, Download, User as UserIcon, Building,
  ArrowRight, Sparkles, ExternalLink
} from 'lucide-react';

// --- MOCK DATA ---
const revenueData = [
  { month: 'Jan', revenue: 200000, collections: 180000 },
  { month: 'Feb', revenue: 220000, collections: 200000 },
  { month: 'Mar', revenue: 280000, collections: 250000 },
  { month: 'Apr', revenue: 310000, collections: 290000 },
  { month: 'May', revenue: 380000, collections: 350000 },
  { month: 'Jun', revenue: 420000, collections: 400000 },
  { month: 'Jul', revenue: 450000, collections: 430000 },
  { month: 'Aug', revenue: 485000, collections: 470000 },
];

const occupancyData = [
  { name: 'Sunrise PG', value: 98, color: '#10b981' },
  { name: 'Green Valley', value: 88, color: '#3b82f6' },
  { name: 'Elite Coliving', value: 90, color: '#f59e0b' },
  { name: 'Maple Residency', value: 85, color: '#8b5cf6' },
];

const roomsData = [
  { id: '101', beds: [{ id: 'B1', status: 'vacant', user: null }, { id: 'B2', status: 'occupied', user: 'Aman K.' }] },
  { id: '102', beds: [{ id: 'B1', status: 'vacant', user: null }, { id: 'B2', status: 'occupied', user: 'Kiran K.' }] },
  { id: '103', beds: [{ id: 'B1', status: 'vacant', user: null }, { id: 'B2', status: 'vacant', user: null }] },
  { id: '104', beds: [{ id: 'B1', status: 'vacant', user: null }, { id: 'B2', status: 'maintenance', user: null }] },
  { id: '201', beds: [{ id: 'B1', status: 'vacant', user: null }, { id: 'B2', status: 'vacant', user: null }] },
  { id: '202', beds: [{ id: 'B1', status: 'vacant', user: null }, { id: 'B2', status: 'occupied', user: 'Akhil' }] },
];

// --- ICONS ---
const HexagonIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 2L21 7V17L12 22L3 17V7L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="fill-blue-500 text-blue-600"/>
  </svg>
);

const MinusIcon = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="5" y1="12" x2="19" y2="12"></line>
  </svg>
);

// --- SVG REVENUE CHART ---
const SvgRevenueChart = () => {
  const width = 500;
  const height = 220;
  const padding = 35;
  const maxVal = 500000;
  
  const getX = (i: number) => padding + (i * (width - 2 * padding)) / (revenueData.length - 1);
  const getY = (val: number) => height - padding - (val / maxVal) * (height - 2 * padding);
  
  const revPoints = revenueData.map((d, i) => `${getX(i)},${getY(d.revenue)}`).join(' ');
  const colPoints = revenueData.map((d, i) => `${getX(i)},${getY(d.collections)}`).join(' ');

  return (
    <div className="w-full h-full flex flex-col justify-between">
      <div className="flex items-center justify-end gap-4 text-xs mb-2">
        <span className="flex items-center gap-1.5 text-blue-600 font-bold">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span> Revenue
        </span>
        <span className="flex items-center gap-1.5 text-emerald-600 font-bold">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Collections
        </span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-56">
        {/* Horizontal gridlines */}
        {[100000, 200000, 300000, 400000, 500000].map((v) => {
          const y = getY(v);
          return (
            <g key={v}>
              <line x1={padding} y1={y} x2={width - padding} y2={y} stroke="#f1f5f9" strokeWidth="1" strokeDasharray="3 3" />
              <text x={padding - 8} y={y + 3} textAnchor="end" className="text-[10px] fill-slate-400 font-medium">
                {v / 100000}L
              </text>
            </g>
          );
        })}

        {/* Polylines */}
        <polyline fill="none" stroke="#3b82f6" strokeWidth="3" points={revPoints} />
        <polyline fill="none" stroke="#10b981" strokeWidth="3" points={colPoints} />

        {/* Dots */}
        {revenueData.map((d, i) => (
          <g key={i}>
            <circle cx={getX(i)} cy={getY(d.revenue)} r="4" fill="#3b82f6" stroke="#ffffff" strokeWidth="2" />
            <circle cx={getX(i)} cy={getY(d.collections)} r="4" fill="#10b981" stroke="#ffffff" strokeWidth="2" />
            <text x={getX(i)} y={height - 10} textAnchor="middle" className="text-[10px] fill-slate-400 font-medium">
              {d.month}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
};

// --- SVG DONUT CHART ---
const SvgOccupancyDonut = () => {
  return (
    <div className="relative flex items-center justify-center w-44 h-44">
      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="38" fill="transparent" stroke="#f1f5f9" strokeWidth="12" />
        <circle cx="50" cy="50" r="38" fill="transparent" stroke="#10b981" strokeWidth="12" strokeDasharray="238" strokeDashoffset="19" strokeLinecap="round" />
        <circle cx="50" cy="50" r="38" fill="transparent" stroke="#3b82f6" strokeWidth="12" strokeDasharray="238" strokeDashoffset="70" strokeLinecap="round" />
        <circle cx="50" cy="50" r="38" fill="transparent" stroke="#f59e0b" strokeWidth="12" strokeDasharray="238" strokeDashoffset="140" strokeLinecap="round" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-2xl font-black text-slate-800">92%</span>
        <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Occupied</span>
      </div>
    </div>
  );
};

// --- 1. Landing Page ---
const LandingPage = () => (
  <div className="min-h-screen bg-slate-50 flex flex-col">
    <header className="bg-white px-8 py-4 flex justify-between items-center shadow-xs">
      <div className="flex items-center text-blue-600 font-bold text-2xl">
        <HexagonIcon /> <span className="ml-2">ApnaSpace</span>
      </div>
      <nav className="hidden md:flex space-x-6 text-sm font-medium text-slate-600">
        <span className="text-blue-600 cursor-pointer font-bold">Find PG</span>
        <span className="cursor-pointer hover:text-blue-600 transition">Cities</span>
        <span className="cursor-pointer hover:text-blue-600 transition">How it Works</span>
        <span className="cursor-pointer hover:text-blue-600 transition">For Owners</span>
        <span className="cursor-pointer hover:text-blue-600 transition">Pricing</span>
      </nav>
      <Link href="/login" className="border border-slate-300 px-6 py-2 rounded-full font-medium hover:bg-slate-50 transition text-sm text-slate-800">
        Login
      </Link>
    </header>
    
    <main className="flex-1 max-w-6xl mx-auto w-full px-6 py-12 flex flex-col items-center">
      <div className="text-center max-w-3xl mb-12">
        <p className="text-emerald-600 font-medium text-sm mb-4 flex items-center justify-center">
          <CheckCircle2 size={16} className="mr-1" /> India&apos;s Trusted PG & Hostel Platform
        </p>
        <h1 className="text-5xl font-extrabold text-slate-900 mb-6 leading-tight">
          Find Your <span className="text-blue-600">Second Home</span>
        </h1>
        <p className="text-lg text-slate-600 mb-8">
          Verified PGs, Hostels & Co-living spaces for students and working professionals across India.
        </p>
        
        {/* Search Bar */}
        <div className="bg-white p-2 rounded-full shadow-lg border border-slate-200 flex items-center text-left">
          <div className="flex-1 px-4 py-2 border-r border-slate-200">
            <p className="text-xs font-bold text-slate-800">Select City</p>
            <p className="text-sm text-slate-500">Bengaluru</p>
          </div>
          <div className="flex-1 px-4 py-2 border-r border-slate-200">
            <p className="text-xs font-bold text-slate-800">Move-in Date</p>
            <p className="text-sm text-slate-500">Select Date</p>
          </div>
          <div className="flex-1 px-4 py-2">
            <p className="text-xs font-bold text-slate-800">Room Type</p>
            <p className="text-sm text-slate-500">Any</p>
          </div>
          <Link href="/find-pg" className="bg-blue-600 text-white px-6 py-3.5 rounded-full font-bold flex items-center ml-2 hover:bg-blue-700 transition">
            <Search size={18} className="mr-2"/> Search
          </Link>
        </div>
      </div>

      <div className="w-full mt-8">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold text-slate-800">Popular Cities</h3>
          <span className="text-blue-600 font-medium text-sm flex items-center cursor-pointer hover:underline">
            View All Cities <ChevronRight size={16}/>
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {[
            { city: 'Bengaluru', count: '800+ PGs', img: 'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&w=400&q=80' },
            { city: 'Pune', count: '650+ PGs', img: 'https://images.unsplash.com/photo-1605649487212-47bdab064df8?auto=format&fit=crop&w=400&q=80' },
            { city: 'Hyderabad', count: '500+ PGs', img: 'https://images.unsplash.com/photo-1605007493699-ce65834f8a00?auto=format&fit=crop&w=400&q=80' },
            { city: 'Mumbai', count: '750+ PGs', img: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?auto=format&fit=crop&w=400&q=80' },
            { city: 'Delhi NCR', count: '900+ PGs', img: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=400&q=80' },
          ].map(item => (
            <div key={item.city} className="rounded-2xl overflow-hidden shadow-xs relative group cursor-pointer h-44 bg-slate-800">
              <img src={item.img} alt={item.city} className="w-full h-full object-cover group-hover:scale-105 transition duration-300 opacity-80" />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/30 to-transparent z-10"/>
              <div className="absolute bottom-4 left-4 z-20">
                <p className="text-white font-bold text-base">{item.city}</p>
                <p className="text-slate-300 text-xs">{item.count}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  </div>
);

// --- 2. Search & Filter ---
const SearchPage = () => (
  <div className="h-screen flex flex-col bg-slate-50">
    <header className="bg-white px-6 py-3 border-b border-slate-200 flex justify-between items-center">
      <div className="flex items-center text-blue-600 font-bold text-xl w-64">
        <HexagonIcon /> <span className="ml-2">ApnaSpace</span>
      </div>
      <div className="flex-1 max-w-2xl relative">
        <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
        <input 
          type="text" 
          placeholder="Search by area, college or landmark..." 
          className="w-full pl-10 pr-4 py-2 bg-slate-100 rounded-lg border-none focus:ring-2 focus:ring-blue-500 outline-none text-sm" 
          defaultValue="Bengaluru" 
        />
      </div>
      <div className="w-64 flex justify-end">
        <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-xs">
          AD
        </div>
      </div>
    </header>
    
    <div className="flex-1 flex overflow-hidden">
      <div className="w-[600px] overflow-y-auto border-r border-slate-200 bg-white flex flex-col">
        <div className="p-4 border-b border-slate-100 flex space-x-2 overflow-x-auto scrollbar-none">
          {['PG', 'Hostel', 'Coliving', 'Boys', 'Girls', 'AC', 'Food Included'].map((f, i) => (
            <span key={f} className={`px-3 py-1.5 border rounded-full text-xs font-bold whitespace-nowrap cursor-pointer transition ${i === 0 ? 'bg-blue-50 text-blue-600 border-blue-200' : 'border-slate-200 text-slate-700 hover:bg-slate-50'}`}>
              {f}
            </span>
          ))}
        </div>
        <div className="p-4 flex-1 overflow-y-auto space-y-4">
          <div className="flex justify-between items-center mb-2">
            <h2 className="font-bold text-slate-800 text-sm">124 PGs found <span className="font-normal text-slate-500">in Bengaluru</span></h2>
            <select className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700">
              <option>Sort by: Relevance</option>
              <option>Price: Low to High</option>
              <option>Price: High to Low</option>
            </select>
          </div>
          
          {[
            { name: 'Sunrise PG & Hostel', loc: 'HSR Layout, Bengaluru', rent: '8,500', rating: '4.7', reviews: '256', tags: ['AC', 'Food', 'WiFi'], img: 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=400&q=80' },
            { name: 'Green Valley Co-living', loc: 'Koramangala, Bengaluru', rent: '9,500', rating: '4.9', reviews: '184', tags: ['AC', 'Gym', 'WiFi'], img: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=400&q=80' },
            { name: 'Elite Luxury Residency', loc: 'Indiranagar, Bengaluru', rent: '12,000', rating: '4.8', reviews: '312', tags: ['Single', 'Food', 'Housekeeping'], img: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=400&q=80' },
          ].map((item, i) => (
            <div key={i} className="border border-slate-200 rounded-2xl p-3 flex gap-4 hover:shadow-md transition-shadow cursor-pointer bg-white">
              <div className="w-40 h-32 bg-slate-200 rounded-xl relative overflow-hidden shrink-0">
                <img src={item.img} alt={item.name} className="w-full h-full object-cover" />
                <span className="absolute top-2 left-2 bg-emerald-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-xs">Verified</span>
                <Heart className="absolute top-2 right-2 text-white drop-shadow-md hover:text-rose-500 transition" size={18} />
              </div>
              <div className="flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start">
                    <h3 className="font-bold text-slate-800 text-sm">{item.name}</h3>
                    <span className="flex items-center text-xs font-bold text-slate-700">
                      <Star size={13} className="text-amber-400 fill-amber-400 mr-1"/> {item.rating} <span className="text-slate-400 font-normal ml-1 text-[11px]">({item.reviews})</span>
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 flex items-center mt-1"><MapPin size={12} className="mr-1 text-slate-400"/> {item.loc}</p>
                  <div className="flex gap-1.5 mt-2.5">
                    {item.tags.map(t => (
                      <span key={t} className="text-[10px] bg-slate-100 text-slate-600 font-bold px-2 py-0.5 rounded-md">{t}</span>
                    ))}
                  </div>
                </div>
                <div className="flex justify-between items-end pt-2">
                  <p className="font-black text-base text-slate-900">₹{item.rent} <span className="text-xs text-slate-500 font-normal">/ month</span></p>
                  <button className="bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold transition">View Details</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      
      {/* Map Mockup */}
      <div className="flex-1 bg-slate-100 relative overflow-hidden flex items-center justify-center">
        <div className="absolute inset-0 opacity-40 bg-[radial-gradient(#94a3b8_1px,transparent_1px)] [background-size:16px_16px]"></div>
        <div className="absolute top-4 right-4 flex flex-col gap-2">
          <button className="bg-white p-2 rounded-xl shadow-xs border border-slate-200 text-slate-700 hover:bg-slate-50"><Plus size={18}/></button>
          <button className="bg-white p-2 rounded-xl shadow-xs border border-slate-200 text-slate-700 hover:bg-slate-50"><MinusIcon size={18}/></button>
        </div>
        <div className="absolute top-1/3 left-1/4 bg-white px-3 py-1.5 rounded-xl shadow-md border border-slate-200 text-xs font-black text-slate-800 flex flex-col items-center">
          ₹8.5K
          <div className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[6px] border-t-white absolute -bottom-[6px]"></div>
        </div>
        <div className="absolute top-1/2 left-1/2 bg-blue-600 text-white px-3 py-1.5 rounded-xl shadow-md text-xs font-black flex flex-col items-center">
          ₹9.5K
          <div className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[6px] border-t-blue-600 absolute -bottom-[6px]"></div>
        </div>
      </div>
    </div>
  </div>
);

// --- 3. PG Detail Page ---
const PGDetailPage = () => (
  <div className="min-h-screen bg-white">
    <div className="max-w-6xl mx-auto py-6 px-6">
      <div className="text-xs text-slate-500 mb-4 flex items-center gap-1.5">
        <span>Home</span> &gt; <span>Bengaluru</span> &gt; <span>HSR Layout</span> &gt; <span className="text-slate-800 font-bold">Sunrise PG & Hostel</span>
      </div>
      
      {/* Image Gallery */}
      <div className="grid grid-cols-4 grid-rows-2 gap-2 h-[380px] mb-8 rounded-3xl overflow-hidden shadow-xs">
        <div className="col-span-2 row-span-2 bg-slate-300 overflow-hidden">
          <img src="https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80" alt="Room" className="w-full h-full object-cover" />
        </div>
        <div className="bg-slate-200 overflow-hidden">
          <img src="https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=400&q=80" alt="Bed" className="w-full h-full object-cover" />
        </div>
        <div className="bg-slate-300 overflow-hidden">
          <img src="https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=400&q=80" alt="Interior" className="w-full h-full object-cover" />
        </div>
        <div className="bg-slate-400 overflow-hidden">
          <img src="https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=400&q=80" alt="Living" className="w-full h-full object-cover" />
        </div>
        <div className="bg-slate-200 relative flex items-center justify-center cursor-pointer group overflow-hidden">
          <img src="https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=400&q=80" alt="Balcony" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-black/50 group-hover:bg-black/60 transition-colors"></div>
          <span className="text-white font-bold text-sm relative z-10">+12 Photos</span>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-8">
        <div className="flex-[2]">
          <div className="flex items-center gap-2.5 mb-2">
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">Sunrise PG & Hostel</h1>
            <span className="bg-emerald-100 text-emerald-700 text-xs font-bold px-2.5 py-1 rounded-full flex items-center">
              <CheckCircle2 size={12} className="mr-1"/> Verified Property
            </span>
          </div>
          <p className="flex items-center text-slate-600 text-xs sm:text-sm mb-6">
            <Star size={16} className="text-amber-400 fill-amber-400 mr-1"/> 4.7 <span className="ml-1 text-slate-500 underline">(236 reviews)</span>
            <span className="mx-2 text-slate-300">•</span>
            <MapPin size={16} className="mr-1 text-slate-400"/> HSR Layout, Bengaluru
          </p>

          <div className="flex border-b border-slate-200 mb-6 space-x-6 text-sm">
            {['Overview', 'Rooms & Pricing', 'Amenities', 'Reviews', 'Location'].map((t, i) => (
              <div key={t} className={`pb-3 font-bold cursor-pointer transition ${i === 0 ? 'border-b-2 border-blue-600 text-blue-600' : 'text-slate-500 hover:text-slate-800'}`}>
                {t}
              </div>
            ))}
          </div>

          <h3 className="text-lg font-bold mb-2 text-slate-800">About this PG</h3>
          <p className="text-slate-600 leading-relaxed text-sm mb-6">
            A modern and well-maintained PG in the heart of HSR Layout with delicious home-cooked food, high-speed WiFi and 24/7 security. Walking distance from major IT parks and colleges.
          </p>
          
          <h3 className="text-lg font-bold mb-3 text-slate-800">Amenities</h3>
          <div className="grid grid-cols-2 gap-y-3.5 mb-8 text-sm">
            {[
              { i: Shield, t: '24/7 Security' },
              { i: Zap, t: 'Power Backup' },
              { i: Wifi, t: 'High-Speed WiFi' },
              { i: Coffee, t: 'Home Cooked Food' },
              { i: Wrench, t: 'Daily Cleaning' },
              { i: Droplet, t: 'Hot & Cold Water' },
            ].map((item, idx) => (
              <div key={idx} className="flex items-center text-slate-700">
                <item.i size={18} className="mr-2.5 text-blue-600"/> {item.t}
              </div>
            ))}
          </div>
        </div>

        {/* Pricing Card */}
        <div className="flex-1">
          <div className="border border-slate-200 rounded-3xl p-6 shadow-lg sticky top-6 bg-white">
            <p className="text-slate-500 text-xs font-bold mb-1 uppercase tracking-wider">Starting from</p>
            <h2 className="text-3xl font-black text-slate-900 mb-6">
              ₹8,500 <span className="text-sm font-normal text-slate-500">/ month</span>
            </h2>
            <button className="w-full bg-blue-600 text-white font-bold py-3 rounded-2xl mb-3 hover:bg-blue-700 transition shadow-xs text-sm">
              Book a Visit
            </button>
            <div className="flex gap-3 mb-6">
              <button className="flex-1 border border-slate-300 py-2.5 rounded-xl text-slate-700 font-bold text-xs flex items-center justify-center hover:bg-slate-50 transition">
                Call Now
              </button>
              <button className="flex-1 border border-emerald-500 text-emerald-600 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center hover:bg-emerald-50 transition">
                WhatsApp
              </button>
            </div>
            <div className="text-center text-xs text-slate-500 flex items-center justify-center gap-1.5 pt-3 border-t border-slate-100">
              <CheckCircle2 size={14} className="text-emerald-500"/> Verified by ApnaSpace
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);

// --- 4. Resident Portal Dashboard ---
const ResidentDashboard = () => (
  <div className="flex h-screen bg-slate-50">
    <div className="w-64 bg-white border-r border-slate-200 p-4 flex flex-col shrink-0">
      <div className="flex items-center text-blue-600 font-bold text-xl mb-8 pl-2 mt-2">
        <HexagonIcon /> <span className="ml-2">ApnaSpace</span>
      </div>
      <nav className="flex-1 space-y-1 text-sm font-bold">
        {[
          { i: Home, t: 'Home', a: true },
          { i: BedDouble, t: 'My Stay' },
          { i: Receipt, t: 'Invoices' },
          { i: Wrench, t: 'Maintenance' },
          { i: FileCheck, t: 'KYC & Documents' },
          { i: Bell, t: 'Notices' },
          { i: MessageSquare, t: 'Support' }
        ].map(n => (
          <div key={n.t} className={`flex items-center px-3.5 py-2.5 rounded-xl cursor-pointer transition ${n.a ? 'bg-blue-50 text-blue-600' : 'text-slate-600 hover:bg-slate-50'}`}>
            <n.i size={18} className="mr-3" /> {n.t}
          </div>
        ))}
      </nav>
    </div>
    <div className="flex-1 overflow-y-auto p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Welcome back, Anshuman! 👋</h1>
          <p className="text-slate-500 text-sm">Here&apos;s your stay overview.</p>
        </div>
        <div className="flex items-center gap-4">
          <Bell className="text-slate-400 cursor-pointer" size={20} />
          <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 border-2 border-white shadow-xs flex items-center justify-center font-bold text-sm">
            AD
          </div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        <div className="flex-[2] space-y-6">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center font-bold">
                <Building2 size={28} />
              </div>
              <div>
                <h3 className="font-bold text-lg text-slate-900">Sunrise PG & Hostel</h3>
                <p className="text-slate-500 text-xs sm:text-sm">Room B-201 • HSR Layout, Bengaluru</p>
              </div>
            </div>
            <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-xs font-bold flex items-center">
              <Check size={14} className="mr-1"/> Active
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <p className="text-slate-400 text-xs font-bold mb-1 uppercase tracking-wider">Next Rent Due</p>
              <p className="text-2xl font-black text-slate-900 mb-1">₹8,500</p>
              <p className="text-rose-500 text-[10px] font-bold mb-3">Due on 05 Nov 2026</p>
              <button className="bg-blue-600 hover:bg-blue-700 text-white w-full py-2 rounded-xl text-xs font-bold transition">Pay Now</button>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
              <div>
                <p className="text-slate-400 text-xs font-bold mb-1 uppercase tracking-wider">Maintenance</p>
                <p className="text-2xl font-black text-slate-900">0</p>
                <p className="text-slate-400 text-[10px] font-medium">Open Tickets</p>
              </div>
              <button className="text-blue-600 text-xs font-bold text-left mt-2 hover:underline">Raise Ticket</button>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
              <div>
                <p className="text-slate-400 text-xs font-bold mb-1 uppercase tracking-wider">Documents</p>
                <p className="text-2xl font-black text-slate-900">3/4</p>
                <p className="text-slate-400 text-[10px] font-medium">Completed</p>
              </div>
              <button className="text-blue-600 text-xs font-bold text-left mt-2 hover:underline">Complete KYC</button>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
              <div>
                <p className="text-slate-400 text-xs font-bold mb-1 uppercase tracking-wider">Notices</p>
                <p className="text-2xl font-black text-rose-500">2</p>
                <p className="text-rose-400 text-[10px] font-medium">Unread</p>
              </div>
              <button className="text-blue-600 text-xs font-bold text-left mt-2 hover:underline">View Notices</button>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-800 text-sm">Rent Payment History</h3>
            </div>
            <table className="w-full text-xs text-left">
              <tbody className="divide-y divide-slate-100">
                {['Oct 2026', 'Sep 2026', 'Aug 2026', 'Jul 2026'].map((m, i) => (
                  <tr key={i} className="hover:bg-slate-50 transition">
                    <td className="px-6 py-4 font-bold text-slate-700">{m}</td>
                    <td className="px-6 py-4 font-black text-slate-900">₹8,500</td>
                    <td className="px-6 py-4">
                      <span className="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full text-[10px] font-bold">Paid</span>
                    </td>
                    <td className="px-6 py-4 text-slate-400">05 {m}</td>
                    <td className="px-6 py-4 text-right">
                      <button className="text-blue-600 font-bold hover:underline">Download</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex-1 space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-bold text-slate-800 text-sm">Stay Progress</h3>
              <span className="text-xs text-emerald-600 font-bold">5/5 completed</span>
            </div>
            <div className="space-y-4">
              {['Profile Created', 'KYC Verification', 'Agreement Signed', 'Security Deposit Paid', 'Room Allotted', 'Active Stay'].map((step, i) => (
                <div key={i} className="flex items-center gap-3">
                  <CheckCircle2 size={18} className="text-emerald-500 shrink-0" />
                  <span className="text-xs font-bold text-slate-700">{step}</span>
                </div>
              ))}
            </div>
          </div>
          
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs">
            <h3 className="font-bold text-slate-800 text-sm mb-4">Quick Actions</h3>
            <div className="space-y-2 text-xs">
              <button className="w-full text-left p-3 rounded-2xl border border-slate-200 flex items-center hover:bg-slate-50 transition font-bold text-slate-800">
                <Receipt size={16} className="mr-3 text-blue-600"/> <span>Pay Rent</span>
              </button>
              <button className="w-full text-left p-3 rounded-2xl border border-slate-200 flex items-center hover:bg-slate-50 transition font-bold text-slate-800">
                <Wrench size={16} className="mr-3 text-amber-500"/> <span>Raise Maintenance</span>
              </button>
              <button className="w-full text-left p-3 rounded-2xl border border-slate-200 flex items-center hover:bg-slate-50 transition font-bold text-slate-800">
                <Download size={16} className="mr-3 text-emerald-500"/> <span>Download Receipt</span>
              </button>
              <button className="w-full text-left p-3 rounded-2xl border border-slate-200 flex items-center hover:bg-slate-50 transition font-bold text-slate-800">
                <FileText size={16} className="mr-3 text-slate-500"/> <span>View Agreement</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);

// --- 5. Owner Dashboard ---
const OwnerDashboard = () => (
  <div className="flex h-screen bg-slate-50">
    <div className="w-64 bg-white border-r border-slate-200 p-4 flex flex-col shrink-0">
      <div className="flex items-center text-blue-600 font-bold text-xl mb-8 pl-2 mt-2">
        <HexagonIcon /> <span className="ml-2">ApnaSpace</span>
      </div>
      <nav className="flex-1 space-y-1 text-sm font-bold">
        {[
          { i: LayoutDashboard, t: 'Dashboard', a: true },
          { i: Building2, t: 'Properties' },
          { i: BedDouble, t: 'Rooms & Beds' },
          { i: Users, t: 'Residents' },
          { i: Receipt, t: 'Invoices' },
          { i: PieIcon, t: 'Payments' },
          { i: LogOut, t: 'Check-outs' },
          { i: Bell, t: 'Notifications' },
          { i: UserIcon, t: 'Public Profile' },
          { i: Settings, t: 'Settings' }
        ].map(n => (
          <div key={n.t} className={`flex items-center px-3.5 py-2.5 rounded-xl cursor-pointer transition ${n.a ? 'bg-blue-50 text-blue-600' : 'text-slate-600 hover:bg-slate-50'}`}>
            <n.i size={18} className="mr-3" /> {n.t}
          </div>
        ))}
      </nav>
    </div>
    <div className="flex-1 overflow-y-auto p-8">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-3">
          <select className="border border-slate-300 rounded-xl px-3.5 py-2 font-bold text-xs text-slate-800 bg-white shadow-2xs">
            <option>All Properties</option>
            <option>Sunrise PG & Hostel</option>
            <option>Green Valley Co-living</option>
          </select>
        </div>
        <div className="flex items-center gap-3">
          <Bell className="text-slate-400 cursor-pointer" size={20} />
          <div className="flex items-center gap-2 bg-white border border-slate-200 px-3 py-1.5 rounded-full shadow-2xs">
            <div className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-[10px] font-bold">O</div>
            <span className="text-xs font-bold text-slate-700">Owner</span>
          </div>
        </div>
      </div>

      <div className="flex justify-between items-end mb-6">
        <h2 className="text-xl font-black text-slate-900 tracking-tight">Business Overview</h2>
        <select className="border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-bold bg-white text-slate-700">
          <option>This Month</option>
          <option>Last Quarter</option>
          <option>Financial Year</option>
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
          <p className="text-slate-400 text-xs font-bold mb-1 uppercase tracking-wider">Total Revenue</p>
          <h3 className="text-2xl font-black text-slate-900 mb-2">₹4,85,000</h3>
          <p className="text-emerald-500 text-xs font-bold">+11.2% from last month</p>
        </div>
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
          <p className="text-slate-400 text-xs font-bold mb-1 uppercase tracking-wider">Occupancy Rate</p>
          <h3 className="text-2xl font-black text-slate-900 mb-2">92%</h3>
          <p className="text-emerald-500 text-xs font-bold">+5% from last month</p>
        </div>
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
          <p className="text-slate-400 text-xs font-bold mb-1 uppercase tracking-wider">Active Residents</p>
          <h3 className="text-2xl font-black text-slate-900 mb-2">186</h3>
          <p className="text-emerald-500 text-xs font-bold">+48 this month</p>
        </div>
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
          <p className="text-slate-400 text-xs font-bold mb-1 uppercase tracking-wider">Overdue Rent</p>
          <h3 className="text-2xl font-black text-slate-900 mb-2">₹45,000</h3>
          <p className="text-rose-500 text-xs font-bold">12 residents</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
          <h3 className="font-bold text-slate-800 mb-4 text-sm">Revenue & Collections</h3>
          <SvgRevenueChart />
        </div>
        
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex flex-col items-center justify-between">
          <h3 className="font-bold text-slate-800 self-start text-sm mb-4">Property-wise Occupancy</h3>
          <SvgOccupancyDonut />
          <div className="flex flex-col gap-2 w-full mt-6">
            {occupancyData.map((d, i) => (
              <div key={i} className="flex justify-between text-xs">
                <span className="flex items-center text-slate-600 font-medium">
                  <div className="w-2.5 h-2.5 rounded-full mr-2" style={{ backgroundColor: d.color }}></div>
                  {d.name}
                </span>
                <span className="font-bold text-slate-900">{d.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
          <h3 className="font-bold text-slate-800 mb-4 text-sm">Recent Activities</h3>
          <div className="space-y-4">
            <div className="flex justify-between items-start">
              <div className="flex gap-3">
                <div className="bg-emerald-100 text-emerald-600 p-2.5 rounded-xl"><UserIcon size={16}/></div>
                <div>
                  <p className="text-xs font-bold text-slate-800">New resident checked-in</p>
                  <p className="text-[11px] text-slate-500">Room B-201 • Sunrise PG</p>
                </div>
              </div>
              <span className="text-[11px] text-slate-400 font-medium">10 mins ago</span>
            </div>
            <div className="flex justify-between items-start">
              <div className="flex gap-3">
                <div className="bg-blue-100 text-blue-600 p-2.5 rounded-xl"><Receipt size={16}/></div>
                <div>
                  <p className="text-xs font-bold text-slate-800">Rent payment received</p>
                  <p className="text-[11px] text-slate-500">₹8,500 • UPI</p>
                </div>
              </div>
              <span className="text-[11px] text-slate-400 font-medium">2 hours ago</span>
            </div>
            <div className="flex justify-between items-start">
              <div className="flex gap-3">
                <div className="bg-rose-100 text-rose-600 p-2.5 rounded-xl"><Wrench size={16}/></div>
                <div>
                  <p className="text-xs font-bold text-slate-800">Maintenance ticket raised</p>
                  <p className="text-[11px] text-slate-500">AC not working • Room A-105</p>
                </div>
              </div>
              <span className="text-[11px] text-slate-400 font-medium">4 hours ago</span>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
          <h3 className="font-bold text-slate-800 mb-4 text-sm">Pending Actions</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center p-3 border border-slate-100 bg-slate-50 rounded-2xl">
              <div className="flex items-center gap-3">
                <AlertTriangle size={18} className="text-amber-500 shrink-0"/> 
                <span className="font-bold text-slate-800 text-xs">12 Overdue Payments</span>
              </div>
              <button className="text-blue-600 text-xs font-bold hover:underline">Send reminders &gt;</button>
            </div>
            <div className="flex justify-between items-center p-3 border border-slate-100 bg-slate-50 rounded-2xl">
              <div className="flex items-center gap-3">
                <LogOut size={18} className="text-rose-500 shrink-0"/> 
                <span className="font-bold text-slate-800 text-xs">3 Check-out Requests</span>
              </div>
              <button className="text-blue-600 text-xs font-bold hover:underline">Review now &gt;</button>
            </div>
            <div className="flex justify-between items-center p-3 border border-slate-100 bg-slate-50 rounded-2xl">
              <div className="flex items-center gap-3">
                <Wrench size={18} className="text-slate-500 shrink-0"/> 
                <span className="font-bold text-slate-800 text-xs">5 Maintenance Tickets</span>
              </div>
              <button className="text-blue-600 text-xs font-bold hover:underline">View tickets &gt;</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);

// --- 6. Manager Occupancy Grid ---
const ManagerGrid = () => (
  <div className="flex h-screen bg-slate-50">
    <div className="w-64 bg-white border-r border-slate-200 p-4 flex flex-col shrink-0">
      <div className="flex items-center text-blue-600 font-bold text-xl mb-8 pl-2 mt-2">
        <HexagonIcon /> <span className="ml-2">ApnaSpace</span>
      </div>
      <nav className="flex-1 space-y-1 text-sm font-bold">
        {[
          { i: LayoutDashboard, t: 'Dashboard' },
          { i: CheckCircle2, t: 'Check-in / Check-out' },
          { i: Building, t: 'Occupancy', a: true },
          { i: Users, t: 'Residents' },
          { i: Wrench, t: 'Maintenance' },
          { i: Coffee, t: 'Housekeeping' },
          { i: FileText, t: 'Inventory' },
          { i: Receipt, t: 'Reports' }
        ].map(n => (
          <div key={n.t} className={`flex items-center px-3.5 py-2.5 rounded-xl cursor-pointer transition ${n.a ? 'bg-blue-50 text-blue-600' : 'text-slate-600 hover:bg-slate-50'}`}>
            <n.i size={18} className="mr-3" /> {n.t}
          </div>
        ))}
      </nav>
    </div>
    <div className="flex-1 overflow-y-auto p-8">
      <div className="flex justify-between items-center mb-8">
        <div className="flex gap-4">
          <select className="border border-slate-300 rounded-xl px-3.5 py-2 font-bold text-xs text-slate-800 bg-white shadow-2xs">
            <option>Sunrise PG & Hostel</option>
          </select>
          <select className="border border-slate-300 rounded-xl px-3.5 py-2 font-bold text-xs text-slate-800 bg-white shadow-2xs">
            <option>Floor 1</option>
            <option>Floor 2</option>
          </select>
        </div>
        <div className="flex gap-4 text-xs font-bold text-slate-600">
          <span className="flex items-center"><div className="w-3 h-3 bg-emerald-400 rounded-md mr-1.5"></div> Available</span>
          <span className="flex items-center"><div className="w-3 h-3 bg-blue-400 rounded-md mr-1.5"></div> Occupied</span>
          <span className="flex items-center"><div className="w-3 h-3 bg-rose-400 rounded-md mr-1.5"></div> Maintenance</span>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
        {roomsData.map(room => (
          <div key={room.id} className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs flex flex-col items-center">
            <h3 className="font-bold text-slate-800 text-base">Room {room.id}</h3>
            <p className="text-[11px] text-slate-400 mb-4 font-medium">({room.beds.length} beds)</p>
            <div className="flex gap-3">
              {room.beds.map(bed => (
                <div key={bed.id} className="flex flex-col items-center">
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-black text-xs mb-1 border-2 transition ${
                    bed.status === 'vacant' 
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800' 
                      : bed.status === 'occupied' 
                      ? 'bg-blue-50 border-blue-300 text-blue-800' 
                      : 'bg-rose-50 border-rose-300 text-rose-800'
                  }`}>
                    {bed.id}
                  </div>
                  <span className="text-[10px] text-slate-600 font-bold truncate w-14 text-center">
                    {bed.user ? bed.user : 'Vacant'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

// --- 7. Invoice Resident ---
const InvoiceView = () => (
  <div className="min-h-screen bg-slate-100 flex items-center justify-center py-10 px-4">
    <div className="bg-white max-w-3xl w-full p-10 rounded-3xl shadow-lg border border-slate-200">
      <div className="flex justify-between items-start border-b border-slate-200 pb-6 mb-6">
        <div>
          <h1 className="text-2xl font-black text-slate-900 mb-2 tracking-tight">Invoice #INV-2026-10-001</h1>
          <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-xs font-bold">Paid</span>
        </div>
        <button className="flex items-center text-blue-600 font-bold border border-blue-200 bg-blue-50 px-4 py-2 rounded-xl text-xs hover:bg-blue-100 transition">
          <Download size={14} className="mr-2"/> Download PDF
        </button>
      </div>

      <div className="flex justify-between items-start mb-8 text-xs">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center font-bold">
            <Building2 size={24} />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm">Sunrise PG & Hostel</h3>
            <p className="text-slate-500">HSR Layout, Bengaluru</p>
          </div>
        </div>
        <div className="text-right">
          <h3 className="font-bold text-slate-800 text-sm">Anshuman Das</h3>
          <p className="text-slate-500">Room B-201</p>
          <p className="text-slate-500">Oct 2026</p>
        </div>
      </div>

      <table className="w-full text-xs text-left mb-8 border-t border-b border-slate-200">
        <thead className="bg-slate-50 text-slate-600 font-bold">
          <tr>
            <th className="py-3 px-4">Description</th>
            <th className="py-3 px-4 text-right">Amount</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          <tr>
            <td className="py-3.5 px-4 font-bold text-slate-800">Monthly Rent</td>
            <td className="py-3.5 px-4 text-right font-black text-slate-900">₹8,000</td>
          </tr>
          <tr>
            <td className="py-3.5 px-4 font-bold text-slate-800">Food Charges</td>
            <td className="py-3.5 px-4 text-right font-black text-slate-900">₹500</td>
          </tr>
          <tr>
            <td className="py-3.5 px-4 font-bold text-slate-800">Other Charges</td>
            <td className="py-3.5 px-4 text-right font-black text-slate-900">₹0</td>
          </tr>
        </tbody>
        <tfoot>
          <tr className="bg-slate-50">
            <td className="py-4 px-4 font-bold text-slate-900 text-sm">Total</td>
            <td className="py-4 px-4 text-right font-black text-slate-900 text-base">₹8,500</td>
          </tr>
        </tfoot>
      </table>

      <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100">
        <h3 className="font-bold text-slate-800 mb-4 text-xs uppercase tracking-wider">Payment Details</h3>
        <div className="grid grid-cols-2 gap-y-3 text-xs">
          <p className="text-slate-500 font-medium">Status</p>
          <p className="font-bold text-emerald-600">Paid</p>
          <p className="text-slate-500 font-medium">Payment Mode</p>
          <p className="font-bold text-slate-800">UPI (GPay)</p>
          <p className="text-slate-500 font-medium">Transaction ID</p>
          <p className="font-bold text-slate-800 font-mono">UPI1234567890</p>
          <p className="text-slate-500 font-medium">Payment Date</p>
          <p className="font-bold text-slate-800">05 Oct 2026</p>
        </div>
      </div>
    </div>
  </div>
);

// --- 8. Maintenance Ticket ---
const MaintenanceTicket = () => (
  <div className="min-h-screen bg-slate-100 flex items-center justify-center py-10 px-4">
    <div className="bg-white max-w-3xl w-full rounded-3xl shadow-lg border border-slate-200 overflow-hidden">
      <div className="flex border-b border-slate-200 text-xs">
        <div className="flex-1 text-center py-4 border-b-2 border-slate-200 text-slate-400 font-bold flex items-center justify-center gap-2 bg-slate-50">
          <div className="w-4 h-4 rounded-full border-2 border-slate-300 flex items-center justify-center"><Check size={10}/></div> Open
        </div>
        <div className="flex-1 text-center py-4 border-b-2 border-blue-600 text-blue-600 font-bold flex items-center justify-center gap-2 bg-white">
          <Clock size={14}/> In Progress
        </div>
        <div className="flex-1 text-center py-4 border-b-2 border-transparent text-slate-400 font-bold flex items-center justify-center gap-2 bg-slate-50">
          <CheckCircle2 size={14}/> Resolved
        </div>
      </div>
      
      <div className="p-8 flex flex-col md:flex-row gap-8">
        <div className="flex-[2]">
          <div className="flex items-center gap-3 mb-3">
            <span className="text-slate-500 text-xs font-bold font-mono">#MT-2025-1042</span>
            <span className="bg-amber-100 text-amber-700 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">In Progress</span>
          </div>
          <h2 className="text-2xl font-black text-slate-900 mb-1.5 tracking-tight">AC not working</h2>
          <p className="text-slate-500 text-xs mb-6 flex items-center"><MapPin size={13} className="mr-1 text-slate-400"/> Room A-105 • Sunrise PG</p>
          <p className="text-slate-700 text-xs leading-relaxed mb-6 bg-slate-50 p-4 rounded-2xl border border-slate-100">
            The AC is not cooling properly and making a strange buzzing noise. Please check and fix it at the earliest.
          </p>
          
          <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider mb-3">Images</h3>
          <div className="flex gap-3">
            <div className="w-20 h-20 bg-slate-200 rounded-2xl overflow-hidden">
              <img src="https://images.unsplash.com/photo-1585338107529-13afc5f02586?auto=format&fit=crop&w=200&q=80" alt="AC" className="w-full h-full object-cover" />
            </div>
            <div className="w-20 h-20 bg-slate-200 rounded-2xl overflow-hidden">
              <img src="https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=200&q=80" alt="Remote" className="w-full h-full object-cover" />
            </div>
            <div className="w-20 h-20 border-2 border-dashed border-slate-300 rounded-2xl flex flex-col items-center justify-center text-slate-400 cursor-pointer hover:bg-slate-50 transition">
              <Plus size={16}/>
              <span className="text-[10px] font-bold mt-1">Add Photo</span>
            </div>
          </div>
        </div>

        <div className="flex-1 border-t md:border-t-0 md:border-l border-slate-200 pt-6 md:pt-0 md:pl-8 space-y-5 text-xs">
          <div>
            <p className="text-slate-400 font-bold uppercase tracking-wider mb-1">Assigned To</p>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-[10px]"><UserIcon size={12}/></div>
              <p className="font-bold text-slate-800">Maintenance Team</p>
            </div>
          </div>
          <div>
            <p className="text-slate-400 font-bold uppercase tracking-wider mb-1">Priority</p>
            <div className="flex items-center gap-1.5">
              <AlertTriangle size={15} className="text-amber-500"/>
              <p className="font-bold text-amber-600">Medium</p>
            </div>
          </div>
          <div>
            <p className="text-slate-400 font-bold uppercase tracking-wider mb-1">Expected Resolution</p>
            <div className="flex items-center gap-1.5">
              <Clock size={15} className="text-blue-500"/>
              <p className="font-bold text-slate-800">15 Oct 2026</p>
            </div>
          </div>
          <button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl mt-4 transition shadow-xs">
            Update Status
          </button>
        </div>
      </div>
    </div>
  </div>
);

// --- 9. Check-out & Deposit ---
const CheckoutProcess = () => (
  <div className="min-h-screen bg-slate-100 flex items-center justify-center py-10 px-4">
    <div className="bg-white max-w-3xl w-full p-8 rounded-3xl shadow-lg border border-slate-200">
      <div className="flex items-center justify-between mb-8 relative">
        <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-slate-200 -z-10 -translate-y-1/2"></div>
        <div className="flex flex-col items-center bg-white px-3">
          <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs mb-1">1</div>
          <span className="text-[11px] font-bold text-slate-800">Inspection</span>
        </div>
        <div className="flex flex-col items-center bg-white px-3">
          <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-500 flex items-center justify-center font-bold text-xs mb-1">2</div>
          <span className="text-[11px] font-bold text-slate-400">Deductions</span>
        </div>
        <div className="flex flex-col items-center bg-white px-3">
          <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-500 flex items-center justify-center font-bold text-xs mb-1">3</div>
          <span className="text-[11px] font-bold text-slate-400">Refund</span>
        </div>
      </div>

      <h2 className="text-xl font-black text-slate-900 mb-1 tracking-tight">Room Inspection Checklist</h2>
      <p className="text-slate-500 text-xs mb-6">Room B-201 • Sunrise PG</p>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-8">
        {[
          { l: 'Walls & Paint', s: 'No damage' },
          { l: 'Bed & Mattress', s: 'Good condition' },
          { l: 'Furniture', s: 'Good condition' },
          { l: 'Electrical Fittings', s: 'Working' },
          { l: 'Cleanliness', s: 'Clean' }
        ].map((item, i) => (
          <div key={i} className="border border-emerald-200 bg-emerald-50 rounded-2xl p-3">
            <p className="text-xs text-slate-700 font-bold mb-1.5">{item.l}</p>
            <div className="flex items-center text-emerald-700 text-[10px] font-bold">
              <CheckCircle2 size={12} className="mr-1 text-emerald-600"/> {item.s}
            </div>
          </div>
        ))}
      </div>

      <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider mb-3">Room Photos</h3>
      <div className="flex gap-3 mb-8">
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="w-20 h-20 bg-slate-200 rounded-2xl overflow-hidden">
            <img src="https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=200&q=80" alt="Room" className="w-full h-full object-cover" />
          </div>
        ))}
        <div className="w-20 h-20 border-2 border-dashed border-slate-300 rounded-2xl flex flex-col items-center justify-center text-slate-400 cursor-pointer hover:bg-slate-50 transition">
          <Plus size={16}/>
          <span className="text-[10px] font-bold mt-1">Add</span>
        </div>
      </div>

      <div className="flex justify-end">
        <button className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-2.5 rounded-xl text-xs transition shadow-xs">
          Next: Deductions
        </button>
      </div>
    </div>
  </div>
);

// --- 10. Auth Pages ---
const AuthPages = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [role, setRole] = useState('Resident');
  
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center py-10 px-4">
      <div className="bg-white w-full max-w-sm p-8 rounded-3xl shadow-xl border border-slate-100 text-center">
        <div className="flex items-center justify-center text-blue-600 font-bold text-2xl mb-4">
          <HexagonIcon /> <span className="ml-2">ApnaSpace</span>
        </div>
        
        <h1 className="text-2xl font-black text-slate-900 mb-1 tracking-tight">
          {isLogin ? 'Login to ApnaSpace' : 'Create Account'}
        </h1>
        <p className="text-slate-500 text-xs mb-6">Access your account to continue</p>

        <div className="flex bg-slate-100 p-1 rounded-xl mb-6">
          {(isLogin ? ['Resident', 'Owner', 'Manager', 'Admin'] : ['Resident', 'Owner']).map(r => (
            <button 
              key={r} 
              onClick={() => setRole(r)} 
              className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors ${role === r ? 'bg-white shadow-2xs text-slate-900' : 'text-slate-500 hover:text-slate-700'}`}
            >
              {r}
            </button>
          ))}
        </div>

        <form className="space-y-4 text-left">
          {!isLogin && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
              <input type="text" className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-slate-50" placeholder="Anshuman Das" />
            </div>
          )}
          
          <div className={!isLogin ? "flex gap-3" : ""}>
            <div className={!isLogin ? "flex-1" : ""}>
              <label className="block text-xs font-bold text-slate-700 mb-1">{isLogin ? 'Email / Phone' : 'Mobile Number'}</label>
              <input type="text" className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-slate-50" placeholder={isLogin ? "anshuman@gmail.com" : "+91 9876543210"} />
            </div>
            {!isLogin && (
              <div className="flex-1">
                <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
                <input type="email" className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-slate-50" placeholder="anshuman@gmail.com" />
              </div>
            )}
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-xs font-bold text-slate-700">Password</label>
              {isLogin && <span className="text-xs text-blue-600 font-bold cursor-pointer hover:underline">Forgot password?</span>}
            </div>
            <input type="password" className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-slate-50" placeholder="••••••••••••" />
          </div>

          <button type="button" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl text-xs mt-2 transition shadow-xs">
            {isLogin ? 'Login' : 'Create Account'}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-center">
          <div className="h-px bg-slate-200 flex-1"></div>
          <span className="px-3 text-[11px] text-slate-400 font-medium">or continue with</span>
          <div className="h-px bg-slate-200 flex-1"></div>
        </div>
        
        <div className="flex justify-center gap-3 mt-4 mb-6">
          <button className="w-9 h-9 rounded-full border border-slate-200 flex items-center justify-center hover:bg-slate-50 font-bold text-xs text-slate-700 transition">G</button>
          <button className="w-9 h-9 rounded-full border border-slate-200 flex items-center justify-center hover:bg-slate-50 font-bold text-xs text-slate-700 transition">A</button>
        </div>

        <p className="text-xs text-slate-600">
          {isLogin ? "Don't have an account? " : "Already have an account? "}
          <span className="text-blue-600 font-bold cursor-pointer hover:underline" onClick={() => setIsLogin(!isLogin)}>
            {isLogin ? 'Sign up' : 'Login'}
          </span>
        </p>
      </div>
    </div>
  );
};

// --- Main Showcase Container ---
export default function ApnaSpaceFullApp() {
  const [activeScreen, setActiveScreen] = useState(1);

  const renderScreen = () => {
    switch (activeScreen) {
      case 1: return <LandingPage />;
      case 2: return <SearchPage />;
      case 3: return <PGDetailPage />;
      case 4: return <ResidentDashboard />;
      case 5: return <OwnerDashboard />;
      case 6: return <ManagerGrid />;
      case 7: return <InvoiceView />;
      case 8: return <MaintenanceTicket />;
      case 9: return <CheckoutProcess />;
      case 10: return <AuthPages />;
      default: return <LandingPage />;
    }
  };

  return (
    <div className="relative font-sans text-slate-900 h-screen overflow-hidden flex flex-col">
      {/* Content Area */}
      <div className="flex-1 overflow-auto bg-white">
        {renderScreen()}
      </div>

      {/* Persistent Demo Navigation Bar at Bottom */}
      <div className="bg-slate-900 text-white px-4 py-3 flex-shrink-0 flex items-center justify-between border-t border-slate-800 z-50 shadow-xl">
        <div className="flex items-center gap-2">
          <HexagonIcon />
          <span className="text-xs font-black tracking-wider text-slate-300 uppercase">ApnaSpace Design System</span>
        </div>
        <div className="flex gap-2 overflow-x-auto scrollbar-none">
          {[
            { id: 1, label: '1. Landing' },
            { id: 2, label: '2. Search' },
            { id: 3, label: '3. Detail' },
            { id: 4, label: '4. Resident' },
            { id: 5, label: '5. Owner' },
            { id: 6, label: '6. Manager' },
            { id: 7, label: '7. Invoice' },
            { id: 8, label: '8. Ticket' },
            { id: 9, label: '9. Check-out' },
            { id: 10, label: '10. Auth' }
          ].map(screen => (
            <button 
              key={screen.id}
              onClick={() => setActiveScreen(screen.id)}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl whitespace-nowrap transition ${
                activeScreen === screen.id 
                  ? 'bg-blue-600 text-white shadow-xs' 
                  : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white'
              }`}
            >
              {screen.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
