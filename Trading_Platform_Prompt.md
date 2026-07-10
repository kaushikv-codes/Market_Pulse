## **INDIAN STOCK MARKET INTELLIGENCE PLATFORM** 

Real-Time NSE/BSE Trading Dashboard — Build Specification 

Prepared: July 08, 2026 · Version 1.0 · Confidential 

Responsive Web App NSE / BSE — **Platform Type Market** (Mobile-First) India Free public APIs — NSE Unofficial, Rule-Based AMT **Data Source Signal Engine** Yahoo Finance, Stooq Logic (no ML) **TECH STACK TradingView LW React (Vite) Tailwind CSS Charts Python FastAPI** 

## **01 MODULE 1 — Live Market Feed** 

Auto-refreshes every **30 minutes** during market hours. Covers NSE and BSE equities. 

|**Gainers / Losers**|Top 10 stocks by % move — both NSE and BSE. Color-coded green/red.|
|---|---|
|**Sector Heatmap**|11 NSE sectors displayed by P&L; intensity. Identifies rotation early.|
|**Auction Flags**|POC break alerts, Value Area rejection signals, Single Print zone markers.|
|**Refresh Stamp**|Last-updated timestamp always visible. 'Market Closed' state when<br>off-hours.|



_Pre-market section activates 8:45–9:15 AM IST: shows Gift Nifty level and pre-open equilibrium price._ 

## **02 MODULE 2 — Real-Time Stock Charts** 

TradingView Lightweight Charts library. One chart per stock. Volume Profile rendered as horizontal reference lines. 

Page 1 

|**Chart Type**|Candlestick — 5min / 15min / 1hr / 1day timeframe toggle.|
|---|---|
|**Volume Profile**|POC (amber line), VAH (green dashed), VAL (red dashed) overlaid per<br>session.|
|**Bid-Ask Depth**|Level-1 order book bar from NSE feed. Shows imbalance visually.|
|**Instruments**|Nifty 50, Bank Nifty, and user-selected large-cap stocks.|



## **03 MODULE 3 — 5-Day Prediction Panel** 

Rule-based directional forecasts — no machine learning. All signals derived from Auction Market Theory principles applied to prior session data. 

|**Instruments**|Nifty 50, Bank Nifty, top 10 liquid NSE stocks.|
|---|---|
|**Signal Inputs**|Prior session Volume Profile structure + price acceptance/rejection vs.<br>VAH/VAL + sector momentum + 20-day VWAP position.|
|**Output**|Bullish / Bearish / Neutral direction + confidence score (%) + key price level<br>to watch.|
|**Visual**|5-day forward bar chart showing predicted range per instrument.|
|**Signal Label**|Plain-English AMT reason shown per signal. Example: 'Price rejected VAL<br>at 11:20 AM — auction favours upside toward POC at 24,310'.|



## **04 MODULE 4 — Strategy & Risk Hub** 

Three AMT setups displayed as structured cards. Integrated position sizing calculator based on user capital input. 

|**Setup Cards**|Value Area Return Trade · POC Retest · Opening Range Breakout — each<br>with entry trigger, stop-loss rule, and target zone.|
|---|---|
|**Position Sizer**|User inputs capital→auto-calculates max shares (1% risk rule) and daily<br>loss limit (3% rule).|
|**Trade Log**|Manual entry table. Columns: Date, Instrument, Entry, Stop, Target, Result,<br>P&L.; Persists in localStorage.|



## **05 MODULE 5 — Sector Intelligence** 

Macro-level auction context across all 11 NSE sectors. Designed to identify which sectors institutions are actively auctioning. 

Page 2 

**Heatmap Tiles** 

**Warning Labels** 

11 sectors. Color intensity = momentum score (price + volume combined). 'Likely to Trend' · 'Reversal Risk' · 'Balanced' — derived from Value Area width of sector ETFs. 

**FII/DII Flow** 

Net institutional flow indicator scraped daily from NSE Bhav Copy files. 

## **UI / UX SPECIFICATION** 

## **Visual Design** 

|**Theme**|Dark only. Premium glassmorphism surfaces. No light mode.|
|---|---|
|**Accent Color**|Amber / gold (#F5A623) — all highlights, borders, active states.|
|**Typography**|Inter or Geist Sans. Body 14px. Headings 500 weight. Sentence case<br>always.|
|**Cards**|Semi-transparent dark surfaces with 0.5px amber/border glow on hover.|
|**Animations**|Smooth micro-animations on data refresh. Zero layout shift on update.|
|**Layout**||
|**Mobile**|Single-column. Bottom navigation bar with 5 module icons.|
|**Desktop**|Left sidebar navigation. Main content area. Optional right panel for risk hub.|
|**Responsive**|Mobile-first breakpoints. All charts resize to container width automatically.|
|**Market State Handling**||
|**Market Hours**|9:15 AM – 3:30 PM IST — live data active, all modules refresh.|
|**Pre-Market**|9:00 AM – 9:15 AM IST — Gift Nifty + pre-open auction section visible.|
|**Market Closed**|Show last known values with 'Closed' badge. No stale data presented as<br>live.|
|**All times**|IST only. All prices in INR (I).|



## **NON-NEGOTIABLE RULES** 

**Data** 

Free public APIs only NSE unofficial API · Yahoo Finance · Stooq 

Page 3 

> **Signals** Rule-based AMT only No ML models. Every signal must cite its AMT reason in plain English. 

> **Risk** 1% per trade · 3% daily max Position sizing auto-calculated. Never show a trade without a stop level. 

> **UI** No placeholder data If data unavailable → show explicit closed/error state, not fake numbers. 

> **Language** Plain English always No jargon in user-facing signal explanations. Beginner-readable. 

> **Timing** IST only All timestamps, session labels, and countdowns in Indian Standard Time. 

No ML models. Every signal must cite its AMT reason in plain English. 

## **PRE-BUILD QUESTIONS** 

Before development begins, confirm the following three decisions: 

- **Q1** Should the Python FastAPI backend be containerized with **Docker** or run as a **plain local server** ? (Docker recommended for deployment; local simpler for development.) 

- **Q2** Should the **Trade Log** data persist via **localStorage** (no backend needed) or a **simple JSON file** written by the FastAPI backend? (localStorage = simpler; JSON file = survives browser clears.) 

- **Q3** Are there specific stocks or sectors to **prioritize on the default dashboard** ? (Default suggestion: Nifty 50, Bank Nifty, Reliance, TCS, HDFC Bank — overrideable by user.) 

This document is a build specification prompt for a real-time Indian market intelligence platform. All data sources referenced are publicly available. No SEBI-regulated advisory service is implied. Trading involves risk — this platform is an analytical tool, not financial advice. 

Generated on July 08, 2026 · Indian Stock Market Intelligence Platform v1.0 

Page 4 

