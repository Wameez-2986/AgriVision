import { PriceRecord, CommodityStats } from './marketModels';

export const analyticsService = {
  // Groups records by commodity to calculate averages, bounds, and list previews
  getCommodityStats(records: PriceRecord[]): CommodityStats[] {
    const grouped: { [key: string]: PriceRecord[] } = {};

    for (const record of records) {
      const name = record.commodity;
      if (!grouped[name]) {
        grouped[name] = [];
      }
      grouped[name].push(record);
    }

    return Object.keys(grouped).map((commodity) => {
      const cropRecords = grouped[commodity];
      
      let minPrice = Infinity;
      let maxPrice = -Infinity;
      let totalModal = 0;
      
      const varieties = new Set<string>();
      const mandis = new Set<string>();

      for (const r of cropRecords) {
        if (r.minPrice < minPrice) minPrice = r.minPrice;
        if (r.maxPrice > maxPrice) maxPrice = r.maxPrice;
        totalModal += r.modalPrice;
        varieties.add(r.variety);
        mandis.add(`${r.state}_${r.district}_${r.market}`);
      }

      const avgModalPrice = Math.round(totalModal / cropRecords.length);

      // Group records by date to find historical average prices
      const dateMap: { [date: string]: number[] } = {};
      cropRecords.forEach((r) => {
        const dateStr = r.arrivalDate;
        if (!dateMap[dateStr]) dateMap[dateStr] = [];
        dateMap[dateStr].push(r.modalPrice);
      });

      const uniqueDates = Object.keys(dateMap).sort((a, b) => {
        const parseDate = (dStr: string) => {
          const parts = dStr.split('/');
          if (parts.length === 3) {
            return new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0])).getTime();
          }
          return new Date(dStr).getTime();
        };
        return parseDate(a) - parseDate(b);
      });

      let priceChangePercent: number | null = null;
      let sparklineData: number[] | null = null;

      if (uniqueDates.length >= 2) {
        // We have dated historical price records!
        const dailyAverages = uniqueDates.map((dStr) => {
          const vals = dateMap[dStr];
          return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
        });

        const latestAvg = dailyAverages[dailyAverages.length - 1];
        const prevAvg = dailyAverages[dailyAverages.length - 2];
        if (prevAvg !== undefined && prevAvg > 0) {
          priceChangePercent = parseFloat((((latestAvg - prevAvg) / prevAvg) * 100).toFixed(1));
        } else {
          priceChangePercent = null;
        }
        sparklineData = dailyAverages;
      } else {
        // Expose as unavailable (null)
        priceChangePercent = null;
        sparklineData = null;
      }

      return {
        commodity,
        minPrice: minPrice === Infinity ? 0 : minPrice,
        maxPrice: maxPrice === -Infinity ? 0 : maxPrice,
        avgModalPrice,
        varietyCount: varieties.size,
        mandiCount: mandis.size,
        priceChangePercent,
        sparklineData,
      };
    });
  },

  // Returns sorted list of top gainers and top losers
  getTopGainersAndLosers(records: PriceRecord[]): {
    gainers: CommodityStats[];
    losers: CommodityStats[];
  } {
    const stats = this.getCommodityStats(records);
    const sorted = [...stats]
      .filter(x => x.priceChangePercent !== null && x.priceChangePercent !== undefined)
      .sort((a, b) => (b.priceChangePercent ?? 0) - (a.priceChangePercent ?? 0));
    
    const gainers = sorted.filter(x => (x.priceChangePercent ?? 0) > 0).slice(0, 5);
    const losers = [...sorted].reverse().filter(x => (x.priceChangePercent ?? 0) < 0).slice(0, 5);

    return { gainers, losers };
  },

  // Ranks mandis based on modal price for a specific commodity
  getMandiRankings(
    records: PriceRecord[],
    commodity: string,
    variety?: string
  ): PriceRecord[] {
    return records
      .filter((r) => {
        const matchCommodity = r.commodity.toLowerCase() === commodity.toLowerCase();
        const matchVariety = variety ? r.variety.toLowerCase() === variety.toLowerCase() : true;
        return matchCommodity && matchVariety;
      })
      .sort((a, b) => b.modalPrice - a.modalPrice);
  },

  // Returns average modal price of a commodity grouped by State
  getStateAverages(
    records: PriceRecord[],
    commodity: string
  ): { state: string; avgPrice: number }[] {
    const stateGroups: { [key: string]: number[] } = {};

    records
      .filter(r => r.commodity.toLowerCase() === commodity.toLowerCase())
      .forEach((r) => {
        if (!stateGroups[r.state]) {
          stateGroups[r.state] = [];
        }
        stateGroups[r.state].push(r.modalPrice);
      });

    return Object.keys(stateGroups).map((state) => {
      const prices = stateGroups[state];
      const sum = prices.reduce((a, b) => a + b, 0);
      return {
        state,
        avgPrice: Math.round(sum / prices.length),
      };
    });
  }
};
