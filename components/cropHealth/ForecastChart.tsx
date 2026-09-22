import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Svg, { Rect, Polyline, Text as SvgText, Line } from 'react-native-svg';
import { Colors } from '../../constants/theme';
import { DailyForecast } from '../../services/cropHealthService';

interface Props {
  daily: DailyForecast | null;
}

const screenWidth = Dimensions.get('window').width;

export const ForecastChart: React.FC<Props> = ({ daily }) => {
  if (!daily || !daily.time.length) {
    return null;
  }

  const chartWidth = screenWidth - 64; // account for card padding
  const chartHeight = 130;
  const paddingBottom = 22;
  const paddingTop = 12;
  const usableHeight = chartHeight - paddingBottom - paddingTop;

  const count = Math.min(7, daily.time.length);
  const rainData = daily.precipitation_sum.slice(0, count);
  const tempData = daily.temperature_2m_max.slice(0, count);

  const maxRain = Math.max(10, ...rainData);
  const maxTemp = Math.max(35, ...tempData);
  const minTemp = Math.min(15, ...tempData);
  const tempRange = Math.max(1, maxTemp - minTemp);

  const colWidth = chartWidth / count;
  const barWidth = Math.max(8, colWidth * 0.35);

  // Points for temperature line
  const points = tempData
    .map((t, i) => {
      const x = i * colWidth + colWidth / 2;
      const y = paddingTop + usableHeight - ((t - minTemp) / tempRange) * usableHeight;
      return `${x},${y}`;
    })
    .join(' ');

  const getDayName = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', { weekday: 'short' });
    } catch {
      return dateStr.slice(-2);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.colorBox, { backgroundColor: '#6FB6E0' }]} />
          <Text style={styles.legendText}>Rain (mm)</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.colorLine, { backgroundColor: Colors.accent }]} />
          <Text style={styles.legendText}>Max Temp (°C)</Text>
        </View>
      </View>

      <Svg width={chartWidth} height={chartHeight}>
        {/* Baseline */}
        <Line
          x1={0}
          y1={chartHeight - paddingBottom}
          x2={chartWidth}
          y2={chartHeight - paddingBottom}
          stroke={Colors.border}
          strokeWidth={1}
        />

        {/* Rain Bars */}
        {rainData.map((r, i) => {
          const barHeight = Math.max(2, (r / maxRain) * usableHeight);
          const x = i * colWidth + (colWidth - barWidth) / 2;
          const y = chartHeight - paddingBottom - barHeight;
          return (
            <Rect
              key={`bar-${i}`}
              x={x}
              y={y}
              width={barWidth}
              height={barHeight}
              fill="#6FB6E0"
              rx={3}
            />
          );
        })}

        {/* Temperature Line */}
        <Polyline
          points={points}
          fill="none"
          stroke={Colors.accent}
          strokeWidth={2.5}
        />

        {/* Labels and Temperature Points */}
        {tempData.map((t, i) => {
          const x = i * colWidth + colWidth / 2;
          const y = paddingTop + usableHeight - ((t - minTemp) / tempRange) * usableHeight;
          const dayName = getDayName(daily.time[i]);
          return (
            <React.Fragment key={`lbl-${i}`}>
              {/* Temp text */}
              <SvgText
                x={x}
                y={Math.max(10, y - 6)}
                fontSize={9}
                fontWeight="700"
                fill={Colors.accent}
                textAnchor="middle"
              >
                {Math.round(t)}°
              </SvgText>

              {/* Day label */}
              <SvgText
                x={x}
                y={chartHeight - 4}
                fontSize={10}
                fill={Colors.text.muted}
                textAnchor="middle"
              >
                {dayName}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 8,
    alignItems: 'center',
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 14,
    width: '100%',
    marginBottom: 6,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  colorBox: {
    width: 10,
    height: 10,
    borderRadius: 2,
  },
  colorLine: {
    width: 12,
    height: 3,
    borderRadius: 2,
  },
  legendText: {
    fontSize: 10,
    color: Colors.text.muted,
  },
});
