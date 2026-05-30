import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Linking } from 'react-native';
import { Calendar, ExternalLink } from 'lucide-react-native';
import { Colors } from '../constants/theme';
import * as WebBrowser from 'expo-web-browser';

interface NewsCardProps {
  news: any;
}

export const NewsCard: React.FC<NewsCardProps> = ({ news }) => {
  const openLink = async () => {
    await WebBrowser.openBrowserAsync(news.url, {
      toolbarColor: Colors.primary,
      presentationStyle: WebBrowser.WebBrowserPresentationStyle.FORM_SHEET,
      showTitle: true,
    });
  };

  return (
    <TouchableOpacity style={styles.card} onPress={openLink} activeOpacity={0.8}>
      <Image source={{ uri: news.imageUrl }} style={styles.image} />
      <View style={styles.content}>
        <Text style={styles.headline} numberOfLines={2}>{news.headline}</Text>
        <Text style={styles.description} numberOfLines={2}>{news.description}</Text>
        
        <View style={styles.footer}>
          <View style={styles.sourceInfo}>
            <Text style={styles.source}>{news.source}</Text>
            <View style={styles.dateRow}>
              <Calendar size={12} color={Colors.text.secondary} />
              <Text style={styles.date}>{news.date}</Text>
            </View>
          </View>
          <ExternalLink size={18} color={Colors.primary} />
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
    marginHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  image: {
    width: '100%',
    height: 160,
    backgroundColor: '#e0e0e0',
  },
  content: {
    padding: 16,
  },
  headline: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text.primary,
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    color: Colors.text.secondary,
    lineHeight: 20,
    marginBottom: 12,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  sourceInfo: {
    flexDirection: 'column',
    gap: 4,
  },
  source: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.primary,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  date: {
    fontSize: 12,
    color: Colors.text.secondary,
  }
});
