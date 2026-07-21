import { PriceRecord, PriceHistoryItem } from './marketModels';

export const chartService = {
  /**
   * Generates price history points for a crop.
   * Uses real historical dated price records if available, otherwise walks backwards deterministically.
   */
  generatePriceHistory(
    commodity: string,
    variety: string,
    currentModal: number,
    days: number,
    allRecords?: PriceRecord[]
  ): (PriceHistoryItem & { isSimulated?: boolean })[] {
    if (allRecords && allRecords.length > 0) {
      // Filter records matching commodity and variety
      const filtered = allRecords.filter(r => 
        r.commodity.toLowerCase() === commodity.toLowerCase() &&
        (variety === 'All' || r.variety.toLowerCase() === variety.toLowerCase())
      );

      if (filtered.length > 0) {
        // Group by arrivalDate
        const groups: { [date: string]: PriceRecord[] } = {};
        filtered.forEach(r => {
          if (!groups[r.arrivalDate]) groups[r.arrivalDate] = [];
          groups[r.arrivalDate].push(r);
        });

        const parseDate = (dStr: string) => {
          const parts = dStr.split('/');
          if (parts.length === 3) {
            return new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0])).getTime();
          }
          return new Date(dStr).getTime();
        };

        // Sort unique dates ascending
        const sortedDates = Object.keys(groups).sort((a, b) => parseDate(a) - parseDate(b));

        const mapped = sortedDates.map(dateStr => {
          const group = groups[dateStr];
          const minPriceAvg = Math.round(group.reduce((acc, curr) => acc + curr.minPrice, 0) / group.length);
          const maxPriceAvg = Math.round(group.reduce((acc, curr) => acc + curr.maxPrice, 0) / group.length);
          const modalPriceAvg = Math.round(group.reduce((acc, curr) => acc + curr.modalPrice, 0) / group.length);

          const dtParts = dateStr.split('/');
          let formattedDate = dateStr;
          if (dtParts.length === 3) {
            const d = new Date(Number(dtParts[2]), Number(dtParts[1]) - 1, Number(dtParts[0]));
            formattedDate = d.toLocaleDateString('en-US', { day: '2-digit', month: 'short' });
          } else {
            const d = new Date(dateStr);
            if (!isNaN(d.getTime())) {
              formattedDate = d.toLocaleDateString('en-US', { day: '2-digit', month: 'short' });
            }
          }

          return {
            date: formattedDate,
            minPrice: minPriceAvg,
            maxPrice: maxPriceAvg,
            modalPrice: modalPriceAvg,
            isSimulated: false
          };
        });

        const limitCount = Math.min(mapped.length, days);
        return mapped.slice(mapped.length - limitCount);
      }
    }

    return [];
  }
};
