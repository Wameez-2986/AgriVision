import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Image, StyleSheet, Animated, Easing } from 'react-native';
import { Colors } from '../constants/theme';

interface SplashScreenProps {
  isLoading: boolean;
  onFinish?: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ isLoading, onFinish }) => {
  const progressAnim = useRef(new Animated.Value(0)).current;
  const [percentage, setPercentage] = useState(0);

  useEffect(() => {
    let target = 20;
    if (!isLoading) {
      target = 100;
    } else {
      target = 40;
    }

    const listenerId = progressAnim.addListener(({ value }) => {
      setPercentage(Math.min(100, Math.floor(value)));
    });

    Animated.timing(progressAnim, {
      toValue: target,
      duration: isLoading ? 1000 : 400,
      easing: Easing.out(Easing.quad),
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (!isLoading && finished && onFinish) {
        onFinish();
      }
    });

    return () => {
      progressAnim.removeListener(listenerId);
    };
  }, [isLoading]);

  // Stage-based increment while loading
  useEffect(() => {
    if (!isLoading) return;

    const interval = setInterval(() => {
      progressAnim.stopAnimation((currentVal) => {
        if (currentVal < 88 && isLoading) {
          const nextVal = Math.min(88, currentVal + Math.floor(Math.random() * 10 + 6));
          Animated.timing(progressAnim, {
            toValue: nextVal,
            duration: 700,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: false,
          }).start();
        }
      });
    }, 800);

    return () => clearInterval(interval);
  }, [isLoading]);

  const widthInterpolation = progressAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.container}>
      <View style={styles.contentContainer}>
        <Image
          source={require('../assets/logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />

        <Text style={styles.subtitle}>Loading AgriVision...</Text>

        <Text style={styles.percentageText}>{percentage}%</Text>

        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressBar, { width: widthInterpolation }]} />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  contentContainer: {
    alignItems: 'center',
    width: '100%',
    maxWidth: 300,
  },
  logo: {
    width: 130,
    height: 130,
    marginBottom: 24,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4A5568',
    marginBottom: 16,
    letterSpacing: 0.2,
  },
  percentageText: {
    fontSize: 28,
    fontWeight: '700',
    color: Colors.primary || '#2E7D32',
    marginBottom: 12,
  },
  progressTrack: {
    width: '100%',
    height: 8,
    backgroundColor: '#E2E8F0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: Colors.primary || '#2E7D32',
    borderRadius: 4,
  },
});
