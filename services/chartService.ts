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

    const history: (PriceHistoryItem & { isSimulated?: boolean })[] = [];
    const today = new Date();

    // Deterministic seed based on commodity and variety so the chart doesn't reload randomly
    const str = `${commodity}_${variety}`;
    let seed = 0;
    for (let i = 0; i < str.length; i++) {
      seed += str.charCodeAt(i);
    }

    const nextRandom = (): number => {
      const x = Math.sin(seed++) * 10000;
      return x - Math.floor(x);
    };

    let modalWalk = currentModal;

    for (let i = 0; i < days; i++) {
      const date = new Date(today.getTime() - i * 24 * 60 * 60 * 1000);
      const dayLabel = date.toLocaleDateString('en-US', {
        day: '2-digit',
        month: 'short',
      });

      // Price drifts by up to 2.5% per step
      const stepChange = (nextRandom() - 0.49) * 0.02 * currentModal;
      modalWalk = Math.round(modalWalk - stepChange);

      // Bound within +/- 20% of current modal price
      const lowerLimit = Math.round(currentModal * 0.75);
      const upperLimit = Math.round(currentModal * 1.25);
      if (modalWalk < lowerLimit) modalWalk = lowerLimit;
      if (modalWalk > upperLimit) modalWalk = upperLimit;

      // Calculate min and max with reasonable spreads
      const spreadMultiplier = 0.08 + nextRandom() * 0.08; // 8% - 16% spread
      const minPrice = Math.round(modalWalk * (1 - spreadMultiplier / 2));
      const maxPrice = Math.round(modalWalk * (1 + spreadMultiplier / 2));

      history.push({
        date: dayLabel,
        minPrice,
        maxPrice,
        modalPrice: modalWalk,
        isSimulated: true
      });
    }

    // Return chronological order
    return history.reverse();
  }
};
