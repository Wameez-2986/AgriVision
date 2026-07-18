import React, { useState, useRef, useMemo } from 'react';
import { View, Text, StyleSheet, Dimensions, GestureResponderEvent, PanResponder } from 'react-native';
import Svg, { Path, Rect, Circle, Line, Text as SvgText, G } from 'react-native-svg';
import { PriceHistoryItem } from '../services/marketModels';
import { Colors } from '../constants/theme';

interface PriceChartProps {
  data: PriceHistoryItem[];
  height?: number;
}

const screenWidth = Dimensions.get('window').width;

export const PriceChart: React.FC<PriceChartProps> = ({ data, height = 220 }) => {
  const [containerWidth, setContainerWidth] = useState(screenWidth - 48);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return (
      <View style={[styles.fallback, { height }]}>
        <Text style={styles.fallbackText}>No historical price data available</Text>
      </View>
    );
  }

  // Margin spacing
  const paddingLeft = 45;
  const paddingRight = 15;
  const paddingTop = 25;
  const paddingBottom = 30;

  const chartWidth = containerWidth - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;

  // Extract min and max values to establish scale
  const allPrices = data.flatMap((item) => [item.minPrice, item.maxPrice, item.modalPrice]);
  const minVal = Math.min(...allPrices) * 0.95; // 5% padding below
  const maxVal = Math.max(...allPrices) * 1.05; // 5% padding above
  const priceRange = maxVal - minVal || 1;

  // Helper coordinate mappers
  const getX = (index: number) => {
    if (data.length <= 1) return paddingLeft;
    return paddingLeft + (index / (data.length - 1)) * chartWidth;
  };

  const getY = (val: number) => {
    const ratio = (val - minVal) / priceRange;
    return paddingTop + chartHeight - ratio * chartHeight;
  };

  // Generate paths
  // 1. Shaded range area between Min and Max prices
  let areaPath = '';
  if (data.length > 1) {
    const topPoints = data.map((item, idx) => `${getX(idx)},${getY(item.maxPrice)}`);
    const bottomPoints = [...data]
      .reverse()
      .map((item, idx) => `${getX(data.length - 1 - idx)},${getY(item.minPrice)}`);
    areaPath = `M ${topPoints.join(' L ')} L ${bottomPoints.join(' L ')} Z`;
  }

  // 2. Modal price solid trend line
  const modalPoints = data.map((item, idx) => `${getX(idx)},${getY(item.modalPrice)}`);
  const modalLinePath = `M ${modalPoints.join(' L ')}`;

  // Grid lines
  const gridLinesCount = 4;
  const gridLines = Array.from({ length: gridLinesCount }).map((_, idx) => {
    const val = minVal + (idx / (gridLinesCount - 1)) * priceRange;
    return {
      y: getY(val),
      value: Math.round(val),
    };
  });

  // X-Axis labels (display up to 5 evenly spaced labels to avoid overlap)
  const xLabelsCount = Math.min(data.length, 5);
  const xLabelsIndices = Array.from({ length: xLabelsCount }).map((_, idx) => {
    if (xLabelsCount <= 1) return 0;
    return Math.round((idx / (xLabelsCount - 1)) * (data.length - 1));
  });

  // Gesture interaction
  const handleTouch = (event: GestureResponderEvent) => {
    const touchX = event.nativeEvent.locationX;
    const chartTouchX = touchX - paddingLeft;
    
    if (chartTouchX < 0) {
      setActiveIndex(0);
      return;
    }
    if (chartTouchX > chartWidth) {
      setActiveIndex(data.length - 1);
      return;
    }

    const ratio = chartTouchX / chartWidth;
    const index = Math.round(ratio * (data.length - 1));
    setActiveIndex(Math.max(0, Math.min(data.length - 1, index)));
  };

  const handleTouchEnd = () => {
    setActiveIndex(null);
  };

  // PanResponder to intercept horizontal gestures but let vertical swipes scroll
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onStartShouldSetPanResponderCapture: () => false,
        onMoveShouldSetPanResponder: (evt, gestureState) => {
          return Math.abs(gestureState.dx) > 10 && Math.abs(gestureState.dx) > Math.abs(gestureState.dy);
        },
        onMoveShouldSetPanResponderCapture: (evt, gestureState) => {
          return Math.abs(gestureState.dx) > 10 && Math.abs(gestureState.dx) > Math.abs(gestureState.dy);
        },
        onPanResponderGrant: (evt) => {
          handleTouch(evt);
        },
        onPanResponderMove: (evt) => {
          handleTouch(evt);
        },
        onPanResponderRelease: () => {
          handleTouchEnd();
        },
        onPanResponderTerminate: () => {
          handleTouchEnd();
        },
      }),
    [chartWidth, data.length]
  );

  const activeItem = activeIndex !== null ? data[activeIndex] : null;

  return (
    <View style={styles.container}>
      {activeItem && (
        <View style={styles.tooltipCard}>
          <Text style={styles.tooltipDate}>{activeItem.date}</Text>
          <View style={styles.tooltipRow}>
            <View style={styles.tooltipIndicatorGroup}>
              <View style={[styles.dot, { backgroundColor: Colors.primary }]} />
              <Text style={styles.tooltipLabel}>Modal: </Text>
              <Text style={styles.tooltipValue}>₹{activeItem.modalPrice}</Text>
            </View>
            <View style={styles.tooltipDivider} />
            <Text style={styles.tooltipRange}>
              Range: ₹{activeItem.minPrice} - ₹{activeItem.maxPrice}
            </Text>
          </View>
        </View>
      )}

      <View
        style={styles.chartWrapper}
        onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}
        {...panResponder.panHandlers}
      >
        <Svg width={containerWidth} height={height}>
          {/* Horizontal Grid lines & Y labels */}
          {gridLines.map((line, idx) => (
            <G key={`grid-${idx}`}>
              <Line
                x1={paddingLeft}
                y1={line.y}
                x2={containerWidth - paddingRight}
                y2={line.y}
                stroke={Colors.border}
                strokeWidth={1}
                strokeDasharray="4 4"
              />
              <SvgText
                x={paddingLeft - 8}
                y={line.y + 4}
                fill={Colors.text.secondary}
                fontSize={10}
                textAnchor="end"
              >
                ₹{line.value}
              </SvgText>
            </G>
          ))}

          {/* Shaded Price bounds (Min-Max area) */}
          {areaPath ? (
            <Path d={areaPath} fill={`${Colors.primary}12`} />
          ) : null}

          {/* Modal Trend Line */}
          <Path
            d={modalLinePath}
            fill="none"
            stroke={Colors.primary}
            strokeWidth={3}
            strokeLinecap="round"
          />

          {/* X Axis labels */}
          {xLabelsIndices.map((dataIndex, idx) => (
            <SvgText
              key={`x-label-${idx}`}
              x={getX(dataIndex)}
              y={height - 8}
              fill={Colors.text.secondary}
              fontSize={10}
              textAnchor="middle"
            >
              {data[dataIndex].date}
            </SvgText>
          ))}

          {/* Tooltip vertical line & highlight circles */}
          {activeIndex !== null && activeItem && (
            <G>
              <Line
                x1={getX(activeIndex)}
                y1={paddingTop}
                x2={getX(activeIndex)}
                y2={height - paddingBottom}
                stroke={Colors.primary}
                strokeWidth={1.5}
              />
              {/* Highlight Circle on Modal Line */}
              <Circle
                cx={getX(activeIndex)}
                cy={getY(activeItem.modalPrice)}
                r={6}
                fill={Colors.primary}
                stroke="#fff"
                strokeWidth={2}
              />
              {/* Shaded boundaries indicators */}
              <Circle
                cx={getX(activeIndex)}
                cy={getY(activeItem.maxPrice)}
                r={4}
                fill={Colors.secondary}
              />
              <Circle
                cx={getX(activeIndex)}
                cy={getY(activeItem.minPrice)}
                r={4}
                fill={Colors.secondary}
              />
            </G>
          )}
        </Svg>
      </View>
      {!activeItem && (
        <Text style={styles.infoHint}>👆 Hold and slide finger to explore prices</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  chartWrapper: {
    alignSelf: 'stretch',
  },
  tooltipCard: {
    backgroundColor: '#1E1E24',
    borderRadius: 10,
    padding: 8,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  tooltipDate: {
    color: '#E0E0E0',
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 2,
    textAlign: 'center',
  },
  tooltipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tooltipIndicatorGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 4,
  },
  tooltipLabel: {
    color: '#888888',
    fontSize: 12,
  },
  tooltipValue: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  tooltipDivider: {
    width: 1,
    height: 12,
    backgroundColor: '#444444',
    marginHorizontal: 8,
  },
  tooltipRange: {
    color: '#BBBBBB',
    fontSize: 12,
  },
  fallback: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9F9F9',
    borderRadius: 12,
  },
  fallbackText: {
    color: '#888888',
    fontSize: 14,
  },
  infoHint: {
    color: '#888888',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 4,
  },
});

export default PriceChart;
