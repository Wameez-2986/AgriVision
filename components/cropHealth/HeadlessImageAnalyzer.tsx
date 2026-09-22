import React, { useRef, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';
import { getHeadlessAnalyzerHtml, ImageAnalysisResult } from '../../services/imageAnalysisService';

interface Props {
  imageBase64: string | null;
  noiseReduce?: boolean;
  onAnalysisStart?: () => void;
  onAnalysisComplete: (result: ImageAnalysisResult) => void;
  onError: (error: string) => void;
}

export const HeadlessImageAnalyzer: React.FC<Props> = ({
  imageBase64,
  noiseReduce = false,
  onAnalysisStart,
  onAnalysisComplete,
  onError,
}) => {
  const webViewRef = useRef<WebView>(null);
  const htmlContent = useRef(getHeadlessAnalyzerHtml()).current;

  useEffect(() => {
    if (!imageBase64) return;
    onAnalysisStart?.();
    const payload = JSON.stringify({
      type: 'ANALYZE',
      base64: imageBase64.startsWith('data:') ? imageBase64 : `data:image/jpeg;base64,${imageBase64}`,
      noiseReduce,
    });
    // Send message to webview
    webViewRef.current?.postMessage(payload);
  }, [imageBase64, noiseReduce]);

  const handleMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'SUCCESS') {
        onAnalysisComplete(data.result);
      } else if (data.type === 'ERROR') {
        onError(data.message || 'Image analysis failed.');
      }
    } catch (e: any) {
      onError(e.message || 'Failed to parse image analysis output.');
    }
  };

  return (
    <View style={styles.hiddenContainer} pointerEvents="none">
      <WebView
        ref={webViewRef}
        originWhitelist={['*']}
        source={{ html: htmlContent }}
        onMessage={handleMessage}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        style={styles.webView}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  hiddenContainer: {
    width: 1,
    height: 1,
    opacity: 0,
    position: 'absolute',
    left: -9999,
  },
  webView: {
    width: 1,
    height: 1,
  },
});
