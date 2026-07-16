import React, { useState } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Linking } from 'react-native';
import { Calendar, ArrowRight } from 'lucide-react-native';
import { Colors } from '../constants/theme';
import { useTranslation } from 'react-i18next';
import { formatPublishedDate } from '../services/newsService';

interface NewsCardProps {
  news: {
    id: string;
    headline: string;
    source: string;
    date: string;
    description: string;
    imageUrl: string;
    url: string;
  };
}

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1586771107445-d3ca888129ff?w=600';

export const NewsCard: React.FC<NewsCardProps> = ({ news }) => {
  const { t, i18n } = useTranslation();
  const [imageUri, setImageUri] = useState(news.imageUrl);

  const formattedDate = React.useMemo(() => {
    return formatPublishedDate(news.date, i18n.language);
  }, [news.date, i18n.language]);

  const openLink = async () => {
    try {
      const supported = await Linking.canOpenURL(news.url);
      if (supported) {
        await Linking.openURL(news.url);
      } else {
        console.warn(`Cannot open URL: ${news.url}`);
      }
    } catch (err) {
      console.error('Error opening article URL:', err);
    }
  };

  return (
    <TouchableOpacity 
      style={styles.card} 
      onPress={openLink} 
      activeOpacity={0.9}
      accessibilityLabel={`${news.headline}, ${news.source}, ${formattedDate}`}
      accessibilityRole="button"
    >
      <View style={styles.imageContainer}>
        <Image 
          source={{ uri: imageUri || FALLBACK_IMAGE }} 
          style={styles.image} 
          onError={() => setImageUri(FALLBACK_IMAGE)}
          resizeMode="cover"
        />
        <View style={styles.sourceTag}>
          <Text style={styles.sourceText}>{news.source}</Text>
        </View>
      </View>
      
      <View style={styles.content}>
        <Text style={styles.headline} numberOfLines={2}>{news.headline}</Text>
        <Text style={styles.description} numberOfLines={3}>{news.description}</Text>
        
        <View style={styles.divider} />
        
        <View style={styles.footer}>
          <View style={styles.dateRow}>
            <Calendar size={13} color={Colors.text.secondary} />
            <Text style={styles.dateText}>{formattedDate}</Text>
          </View>
          
          <TouchableOpacity 
            style={styles.readMoreBtn} 
            onPress={openLink} 
            activeOpacity={0.7}
            accessibilityLabel={`${t('common.readMore')} - ${news.headline}`}
          >
            <Text style={styles.readMoreText}>{t('common.readMore')}</Text>
            <ArrowRight size={14} color={Colors.primary} />
          </TouchableOpacity>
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
    marginBottom: 20,
    marginHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 4,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.03)',
  },
  imageContainer: {
    position: 'relative',
    width: '100%',
    height: 180,
    backgroundColor: '#F0F0F0',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  sourceTag: {
    position: 'absolute',
    top: 12,
    start: 12,
    backgroundColor: 'rgba(46, 125, 50, 0.9)', // Primary brand green with opacity
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  sourceText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  content: {
    padding: 16,
  },
  headline: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text.primary,
    lineHeight: 23,
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    color: Colors.text.secondary,
    lineHeight: 21,
    marginBottom: 16,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginBottom: 12,
    opacity: 0.6,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dateText: {
    fontSize: 12,
    color: Colors.text.secondary,
    fontWeight: '500',
  },
  readMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(46, 125, 50, 0.06)', // Very light primary tint
  },
  readMoreText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.primary,
  },
});
