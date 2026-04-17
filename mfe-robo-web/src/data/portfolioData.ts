// Portfolio data type
export type PortfolioData = {
  title: string;
  description: string;
  assetAllocation: Array<{ name: string; value: number; color: string }>;
  equity: Array<{ name: string; value: number; color: string }>;
  table: Array<{ name: string; assetClass: string; allocation: string }>;
};

// Portfolio data helper function
export const getPortfolioData = (strategy: string): PortfolioData => {
  switch (strategy.toLowerCase()) {
    case 'aggressive':
      return {
        title: 'AGGRESSIVE',
        description:
          'An aggressive portfolio is designed to maximise long term returns. While having the highest potential returns, an aggressive portfolio may experience major fluctuations in value as it absorbs market shocks and high risk events. Statistically, such a portfolio could increase or decrease in value by 16% on an average year, and increase or decrease by over 20% for a period of one year once every 20 years.',
        assetAllocation: [
          { name: 'IFS Investment Grade Bonds', value: 2, color: '#4CAF50' },
          { name: 'Annuities Equities', value: 16.83, color: '#8BC34A' },
          { name: 'Canada Equities', value: 1.79, color: '#CDDC39' },
          { name: 'Emerging Market Equities', value: 21.25, color: '#FFC107' },
          { name: 'Europe Equities', value: 9.86, color: '#FF9800' },
          { name: 'Japan Equities', value: 2.92, color: '#FF5722' },
          { name: 'Gold', value: 2, color: '#FFD700' },
          { name: 'U.S. Equities', value: 36.43, color: '#9C27B0' },
          { name: 'U.S. Corporate High Yield', value: 0.64, color: '#673AB7' },
          { name: 'E.G. High Yield Bonds', value: 1.56, color: '#3F51B5' },
          { name: 'U.S. Aggregate Bonds', value: 0, color: '#2196F3' },
          { name: 'Commodities', value: 0, color: '#00BCD4' },
        ],
        equity: [
          { name: 'Equity', value: 89.08, color: '#64B5F6' },
          { name: 'Fixed Income', value: 8.2, color: '#424242' },
          { name: 'Commodities', value: 2, color: '#FFD700' },
        ],
        table: [
          { name: 'Gold', assetClass: 'Commodities', allocation: '2.00' },
          { name: 'U.S Equities', assetClass: 'Equity', allocation: '36.43' },
          { name: 'Emerging Market Equities', assetClass: 'Equity', allocation: '21.25' },
          { name: 'Europe Equities', assetClass: 'Equity', allocation: '9.86' },
          { name: 'Japan Equities', assetClass: 'Equity', allocation: '2.92' },
          { name: 'Canada Equities', assetClass: 'Equity', allocation: '1.79' },
          { name: 'Australia Equities', assetClass: 'Equity', allocation: '1.22' },
          { name: 'Emerging Market U/S Bonds', assetClass: 'Fixed Income', allocation: '3.20' },
          {
            name: 'Emerging Market Local Currency Bonds',
            assetClass: 'Fixed Income',
            allocation: '2.00',
          },
          { name: 'U.S. Aggregate Bonds', assetClass: 'Fixed Income', allocation: '2.00' },
          { name: 'US Investment Grade Bonds', assetClass: 'Fixed Income', allocation: '2.00' },
          { name: 'E.G. High Yield Bonds', assetClass: 'Fixed Income', allocation: '1.56' },
          { name: 'U.S. Corporate High Yield', assetClass: 'Fixed Income', allocation: '0.64' },
        ],
      };
    case 'moderate':
      return {
        title: 'MODERATE',
        description:
          'A moderate portfolio is designed for a balance between growth and stability. It is most useful for investors who may require liquidity in the next set to 15 years rather than over 10 years will still be subject to ongoing market volatility compared to a 100% stock portfolio. This portfolio will have a portion of the portfolio in bonds, which are less volatile than stocks. Statistically, such a portfolio could increase or decrease in value by 12% on an average year, are increase or decrease in value by over 20% over a period of one year once every 20 years.',
        assetAllocation: [
          { name: 'U/S Investment Grade Bonds', value: 21.12, color: '#4CAF50' },
          { name: 'Australia Equities', value: 1.22, color: '#8BC34A' },
          { name: 'Canada Equities', value: 1.79, color: '#CDDC39' },
          { name: 'Emerging Market Equities', value: 16.83, color: '#FFC107' },
          { name: 'Emerging Market U/S Bonds', value: 2, color: '#FF9800' },
          { name: 'Emerging Market Local Currency Bonds', value: 2, color: '#FF5722' },
          { name: 'E.G. High Yield Bonds', value: 3.7, color: '#9C27B0' },
          { name: 'Europe Equities', value: 7.87, color: '#673AB7' },
          { name: 'Gold', value: 2, color: '#FFD700' },
          { name: 'Japan Equities', value: 3.08, color: '#3F51B5' },
          { name: 'U/S Equities', value: 36.43, color: '#2196F3' },
          { name: 'U.S. Aggregate Bonds', value: 2, color: '#00BCD4' },
        ],
        equity: [
          { name: 'Equity', value: 67.22, color: '#64B5F6' },
          { name: 'Fixed Income', value: 30.78, color: '#424242' },
          { name: 'Commodities', value: 2, color: '#FFD700' },
        ],
        table: [
          { name: 'Gold', assetClass: 'Commodities', allocation: '2.00' },
          { name: 'U/S Equities', assetClass: 'Equity', allocation: '36.43' },
          { name: 'Emerging Market Equities', assetClass: 'Equity', allocation: '16.83' },
          { name: 'Europe Equities', assetClass: 'Equity', allocation: '7.87' },
          { name: 'Japan Equities', assetClass: 'Equity', allocation: '3.08' },
          { name: 'Canada Equities', assetClass: 'Equity', allocation: '1.79' },
          { name: 'Australia Equities', assetClass: 'Equity', allocation: '1.22' },
          { name: 'U.S. Aggregate Bonds', assetClass: 'Fixed Income', allocation: '21.12' },
          { name: 'E.G. High Yield Bonds', assetClass: 'Fixed Income', allocation: '3.70' },
          {
            name: 'Emerging Market Local Currency Bonds',
            assetClass: 'Fixed Income',
            allocation: '2.00',
          },
          { name: 'Emerging Market U/S Bonds', assetClass: 'Fixed Income', allocation: '2.00' },
          { name: 'US Investment Grade Bonds', assetClass: 'Fixed Income', allocation: '2.00' },
          { name: 'U.S. Corporate High Yield', assetClass: 'Fixed Income', allocation: '0.00' },
        ],
      };
    case 'conservative':
      return {
        title: 'CONSERVATIVE',
        description:
          'A conservative portfolio is designed for stability and reduced volatility. It is most useful for investors who may require liquidity in the next set to 10 years rather than over 10 years will still be subject to ongoing market volatility compared to a 100% stock portfolio. This portfolio will have a significant portion of the portfolio in bonds, which are less volatile than stocks. Statistically, such a portfolio could increase or decrease in value by 7% on an average year, are increase or decrease in value by over 15% over a period of one year once every 20 years.',
        assetAllocation: [
          { name: 'U/S Investment Grade Bonds', value: 49.69, color: '#4CAF50' },
          { name: 'Australia Equities', value: 0.63, color: '#8BC34A' },
          { name: 'U.S. Corporate High Yield', value: 7.28, color: '#CDDC39' },
          { name: 'Canada Equities', value: 0.92, color: '#FFC107' },
          { name: 'Emerging Market Equities', value: 8.68, color: '#FF9800' },
          { name: 'Emerging Market U/S Bonds', value: 2, color: '#FF5722' },
          { name: 'Emerging Market Local Currency Bonds', value: 2, color: '#9C27B0' },
          { name: 'Europe Equities', value: 4.07, color: '#673AB7' },
          { name: 'Gold', value: 2, color: '#FFD700' },
          { name: 'Japan Equities', value: 1.59, color: '#3F51B5' },
          { name: 'U/S Equities', value: 18.82, color: '#2196F3' },
          { name: 'U.S. Aggregate Bonds', value: 2, color: '#00BCD4' },
          { name: 'Commodities', value: 0, color: '#90A4AE' },
        ],
        equity: [
          { name: 'Equity', value: 34.71, color: '#64B5F6' },
          { name: 'Fixed Income', value: 62.97, color: '#424242' },
          { name: 'Commodities', value: 2, color: '#FFD700' },
        ],
        table: [
          { name: 'Gold', assetClass: 'Commodities', allocation: '2.00' },
          { name: 'U/S Equities', assetClass: 'Equity', allocation: '18.82' },
          { name: 'Emerging Market Equities', assetClass: 'Equity', allocation: '8.68' },
          { name: 'Europe Equities', assetClass: 'Equity', allocation: '4.07' },
          { name: 'Japan Equities', assetClass: 'Equity', allocation: '1.59' },
          { name: 'Canada Equities', assetClass: 'Equity', allocation: '0.92' },
          { name: 'Australia Equities', assetClass: 'Equity', allocation: '0.63' },
          { name: 'U.S. Aggregate Bonds', assetClass: 'Fixed Income', allocation: '49.69' },
          { name: 'E.G. High Yield Bonds', assetClass: 'Fixed Income', allocation: '7.28' },
          {
            name: 'Emerging Market Local Currency Bonds',
            assetClass: 'Fixed Income',
            allocation: '2.00',
          },
          { name: 'Emerging Market U/S Bonds', assetClass: 'Fixed Income', allocation: '2.00' },
          { name: 'US Investment Grade Bonds', assetClass: 'Fixed Income', allocation: '2.00' },
          { name: 'U.S. Corporate High Yield', assetClass: 'Fixed Income', allocation: '0.00' },
        ],
      };
    default:
      return getPortfolioData('aggressive');
  }
};
