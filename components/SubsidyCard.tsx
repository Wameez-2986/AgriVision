import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Landmark, ArrowRight } from 'lucide-react-native';
import { Colors } from '../constants/theme';

interface SubsidyCardProps {
  subsidy: any;
  onPress: () => void;
}

export const SubsidyCard: React.FC<SubsidyCardProps> = ({ subsidy, onPress }) => {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress}>
      <View style={styles.header}>
        <View style={styles.iconContainer}>
          <Landmark size={20} color={Colors.primary} />
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{subsidy.type}</Text>
        </View>
      </View>
      
      <View style={styles.content}>
        <Text style={styles.name} numberOfLines={2}>{subsidy.name}</Text>
        <Text style={styles.ministry}>{subsidy.ministry}</Text>
        
        <View style={styles.benefitContainer}>
          <Text style={styles.benefitInfo}>{subsidy.benefit}</Text>
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>View details</Text>
        <ArrowRight size={16} color={Colors.primary} />
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    marginHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(46, 125, 50, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: Colors.accent + '20',
  },
  badgeText: {
    color: Colors.accent,
    fontSize: 12,
    fontWeight: 'bold',
  },
  content: {
    marginBottom: 16,
  },
  name: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text.primary,
    marginBottom: 4,
  },
  ministry: {
    fontSize: 13,
    color: Colors.text.secondary,
    marginBottom: 12,
  },
  benefitContainer: {
    backgroundColor: Colors.primary + '10',
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: Colors.primary,
  },
  benefitInfo: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.primary,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 4,
  },
  footerText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.primary,
  }
});
