import React from 'react';

export default function GovBackground() {
  // Generate spokes for the Ashoka Chakra (24 spokes, 15 degrees apart)
  const spokeIndices = Array.from({ length: 24 }, (_, i) => i);

  return (
    <div className="gov-background-container fixed inset-0 z-0 pointer-events-none select-none overflow-hidden bg-gradient-to-br from-[#faf8f5] via-[#f7eedc] to-[#ede4d0] dark:from-[#080d1a] dark:via-[#0c1428] dark:to-[#121c36] transition-colors duration-500">
      
      {/* 1. Subtle dot grid overlay */}
      <div className="absolute inset-0 bg-grid-dots opacity-[0.08] dark:opacity-[0.04]"></div>

      {/* 2. Stylized network mesh / node constellation in the background */}
      <svg className="absolute inset-0 w-full h-full text-slate-400 dark:text-slate-600" xmlns="http://www.w3.org/2000/svg">
        {/* Dynamic mesh connection lines */}
        <g stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" className="opacity-15 dark:opacity-20">
          <line x1="5%" y1="15%" x2="15%" y2="25%" />
          <line x1="15%" y1="25%" x2="10%" y2="45%" />
          <line x1="15%" y1="25%" x2="30%" y2="20%" />
          <line x1="30%" y1="20%" x2="25%" y2="35%" />
          <line x1="10%" y1="45%" x2="25%" y2="35%" />
          <line x1="10%" y1="45%" x2="8%" y2="70%" />
          <line x1="8%" y1="70%" x2="18%" y2="85%" />
          <line x1="25%" y1="35%" x2="35%" y2="50%" />
          <line x1="35%" y1="50%" x2="30%" y2="75%" />
          <line x1="18%" y1="85%" x2="30%" y2="75%" />
          
          {/* Right side connection lines */}
          <line x1="85%" y1="15%" x2="90%" y2="35%" />
          <line x1="90%" y1="35%" x2="80%" y2="55%" />
          <line x1="80%" y1="55%" x2="95%" y2="65%" />
          <line x1="80%" y1="55%" x2="72%" y2="40%" />
          <line x1="72%" y1="40%" x2="85%" y2="15%" />
          <line x1="95%" y1="65%" x2="88%" y2="85%" />
          <line x1="72%" y1="40%" x2="65%" y2="60%" />
        </g>
        
        {/* Solid connection lines (tighter integration) */}
        <g stroke="currentColor" strokeWidth="1" className="opacity-20 dark:opacity-30">
          <line x1="15%" y1="25%" x2="25%" y2="35%" />
          <line x1="25%" y1="35%" x2="18%" y2="85%" />
          <line x1="85%" y1="15%" x2="80%" y2="55%" />
          <line x1="80%" y1="55%" x2="88%" y2="85%" />
        </g>

        {/* Network Nodes (Decorative circles) */}
        <g fill="currentColor" className="text-slate-400 dark:text-slate-600 opacity-30 dark:opacity-40">
          <circle cx="5%" cy="15%" r="3" />
          <circle cx="30%" cy="20%" r="3.5" />
          <circle cx="8%" cy="70%" r="3" />
          <circle cx="30%" cy="75%" r="4" />
          <circle cx="85%" cy="15%" r="3" />
          <circle cx="90%" cy="35%" r="3" />
          <circle cx="95%" cy="65%" r="3.5" />
          <circle cx="65%" cy="60%" r="2.5" />
        </g>

        {/* Pulsating Amber/Orange Active Nodes */}
        <g className="text-amber-500/80 dark:text-amber-400/80">
          {/* Node 1 */}
          <circle cx="15%" cy="25%" r="5" fill="currentColor" />
          <circle cx="15%" cy="25%" r="12" fill="none" stroke="currentColor" strokeWidth="1" className="animate-ping" style={{ animationDuration: '3s' }} />
          
          {/* Node 2 */}
          <circle cx="25%" cy="35%" r="4" fill="currentColor" />
          
          {/* Node 3 */}
          <circle cx="10%" cy="45%" r="4" fill="currentColor" />

          {/* Node 4 (Right side active node) */}
          <circle cx="72%" cy="40%" r="5" fill="currentColor" />
          <circle cx="72%" cy="40%" r="12" fill="none" stroke="currentColor" strokeWidth="1" className="animate-ping" style={{ animationDuration: '4s' }} />

          {/* Node 5 */}
          <circle cx="88%" cy="85%" r="4.5" fill="currentColor" />
        </g>
      </svg>

      {/* 3. Floating Government Portal Icon Badges (connected to node network) */}
      
      {/* Icon 1: Chat/Grievance Bubble (Left side - connected to node 15%, 25%) */}
      <div 
        className="absolute flex items-center justify-center rounded-full border border-slate-300 bg-white/40 shadow-[0_8px_32px_0_rgba(148,163,184,0.08)] backdrop-blur-md dark:border-slate-700 dark:bg-slate-900/40 w-16 h-16 sm:w-20 sm:h-20"
        style={{ top: '21%', left: '11%' }}
      >
        <div className="absolute inset-0 rounded-full border border-white/20 animate-pulse"></div>
        {/* Chat SVG Icon */}
        <svg className="w-8 h-8 sm:w-10 sm:h-10 text-slate-500/80 dark:text-slate-400/80" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
        </svg>
      </div>

      {/* Icon 2: Citizens Group (Bottom Center/Left - connected to node 30%, 75% & 18%, 85%) */}
      <div 
        className="absolute flex items-center justify-center rounded-full border border-slate-300 bg-white/40 shadow-[0_8px_32px_0_rgba(148,163,184,0.08)] backdrop-blur-md dark:border-slate-700 dark:bg-slate-900/40 w-16 h-16 sm:w-20 sm:h-20"
        style={{ bottom: '15%', left: '26%' }}
      >
        <div className="absolute inset-0 rounded-full border border-white/20 animate-pulse"></div>
        {/* People/Group SVG Icon */}
        <svg className="w-8 h-8 sm:w-10 sm:h-10 text-slate-500/80 dark:text-slate-400/80" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.97 5.97 0 00-.75-2.985m-.001-3.197a5.003 5.003 0 011.5 3.986m-1.5-3.986a5.007 5.007 0 00-3.75-3.75m0 0a5.003 5.003 0 01-3.987-1.5m3.987 1.5A5.003 5.003 0 0012 3a5.003 5.003 0 00-3.986 1.5m3.986-1.5c-1.353 0-2.527.765-3.118 1.884m6.236 0A5.006 5.006 0 0118 8.25c0 1.353-.765 2.527-1.884 3.118m-6.236 0A5.006 5.006 0 016 8.25c0-1.353.765-2.527 1.884-3.118m3.118-1.884a5.006 5.006 0 00-3.118 1.884M12 21c-2.17 0-4.207-.576-5.963-1.584m0 0A12.02 12.02 0 013 18.72m0 0a8.003 8.003 0 018-8m0 0v-1.5" />
        </svg>
      </div>

      {/* Icon 3: Security Lock (Right Side - connected to node 80%, 55%) */}
      <div 
        className="absolute flex items-center justify-center rounded-full border border-slate-300 bg-white/40 shadow-[0_8px_32px_0_rgba(148,163,184,0.08)] backdrop-blur-md dark:border-slate-700 dark:bg-slate-900/40 w-16 h-16 sm:w-20 sm:h-20"
        style={{ top: '50%', right: '7%' }}
      >
        <div className="absolute inset-0 rounded-full border border-white/20 animate-pulse"></div>
        {/* Lock SVG Icon */}
        <svg className="w-8 h-8 sm:w-10 sm:h-10 text-slate-500/80 dark:text-slate-400/80" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
        </svg>
      </div>

      {/* 4. Ashoka Chakra Watermarks */}

      {/* Watermark A: Large Chakra in top-right */}
      <div className="absolute select-none pointer-events-none text-slate-400 dark:text-slate-600 opacity-[0.05] dark:opacity-[0.03] transition-opacity duration-500"
           style={{ top: '-150px', right: '-150px', width: '700px', height: '700px' }}>
        <svg 
          viewBox="0 0 200 200" 
          className="w-full h-full animate-slow-spin"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Outer Ring */}
          <circle cx="100" cy="100" r="90" fill="none" stroke="currentColor" strokeWidth="4.5" />
          <circle cx="100" cy="100" r="85" fill="none" stroke="currentColor" strokeWidth="1.5" />
          
          {/* Inner Hub Ring */}
          <circle cx="100" cy="100" r="18" fill="none" stroke="currentColor" strokeWidth="3.5" />
          <circle cx="100" cy="100" r="14" fill="none" stroke="currentColor" strokeWidth="1.5" />
          {/* Center Hub Solid Pin */}
          <circle cx="100" cy="100" r="5" fill="currentColor" />
          
          {/* 24 Spindle-shaped Spokes & Rim Arcs */}
          <g>
            {spokeIndices.map((i) => {
              const rotation = i * 15;
              return (
                <g key={`spoke-a-${i}`} transform={`rotate(${rotation} 100 100)`}>
                  {/* Tapered Spoke Polygon */}
                  <polygon 
                    points="98.2,85 97.4,50 100,16 102.6,50 101.8,85" 
                    fill="currentColor" 
                  />
                  {/* Tiny circle on the outer rim (scallop joint) */}
                  <circle cx="100" cy="16" r="2.2" fill="currentColor" />
                  {/* Small decorative half-circle inside the rim border */}
                  <path d="M96.5,16.5 A 3.5 3.5 0 0 1 103.5,16.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* Watermark B: Medium Chakra in bottom-left */}
      <div className="absolute select-none pointer-events-none text-slate-400 dark:text-slate-600 opacity-[0.06] dark:opacity-[0.035] transition-opacity duration-500"
           style={{ bottom: '-100px', left: '-100px', width: '450px', height: '450px' }}>
        <svg 
          viewBox="0 0 200 200" 
          className="w-full h-full animate-slow-spin-reverse"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Outer Ring */}
          <circle cx="100" cy="100" r="90" fill="none" stroke="currentColor" strokeWidth="4.5" />
          <circle cx="100" cy="100" r="85" fill="none" stroke="currentColor" strokeWidth="1.5" />
          
          {/* Inner Hub Ring */}
          <circle cx="100" cy="100" r="18" fill="none" stroke="currentColor" strokeWidth="3.5" />
          <circle cx="100" cy="100" r="14" fill="none" stroke="currentColor" strokeWidth="1.5" />
          {/* Center Hub Solid Pin */}
          <circle cx="100" cy="100" r="5" fill="currentColor" />
          
          {/* 24 Spindle-shaped Spokes & Rim Arcs */}
          <g>
            {spokeIndices.map((i) => {
              const rotation = i * 15;
              return (
                <g key={`spoke-b-${i}`} transform={`rotate(${rotation} 100 100)`}>
                  {/* Tapered Spoke Polygon */}
                  <polygon 
                    points="98.2,85 97.4,50 100,16 102.6,50 101.8,85" 
                    fill="currentColor" 
                  />
                  {/* Tiny circle on the outer rim (scallop joint) */}
                  <circle cx="100" cy="16" r="2.2" fill="currentColor" />
                  {/* Small decorative half-circle inside the rim border */}
                  <path d="M96.5,16.5 A 3.5 3.5 0 0 1 103.5,16.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
                </g>
              );
            })}
          </g>
        </svg>
      </div>

    </div>
  );
}
