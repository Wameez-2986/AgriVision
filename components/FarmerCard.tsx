import React from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity 
} from 'react-native';
import { BadgeCheck, MapPin, Sprout, ChevronRight } from 'lucide-react-native';
import { Colors, Theme } from '../constants/theme';

interface Farmer {
  id: string;
  fullName: string;
  primaryCrop: string;
  district: string;
  state: string;
  phoneNumber: string;
  verified: boolean;
}

interface FarmerCardProps {
  farmer: Farmer;
  onPress: () => void;
}

export const FarmerCard: React.FC<FarmerCardProps> = ({
  farmer,
  onPress
}) => {
  return (
    <TouchableOpacity 
      style={styles.card} 
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View style={styles.content}>
        <View style={styles.info}>
          <View style={styles.nameRow}>
            <Text style={styles.name}>{farmer.fullName}</Text>
            {farmer.verified && (
              <BadgeCheck size={18} color={Colors.primary} style={styles.badge} />
            )}
          </View>
          
          <View style={styles.detailRow}>
            <Sprout size={16} color={Colors.primary} />
            <Text style={styles.detailText}>Primary: {farmer.primaryCrop}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <MapPin size={16} color={Colors.text.secondary} />
            <Text style={styles.detailText}>{farmer.district}, {farmer.state}</Text>
          </View>
        </View>

        <View style={styles.arrowContainer}>
          <ChevronRight size={24} color={Colors.border} />
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  info: {
    flex: 1,
    gap: 8,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  name: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text.primary,
  },
  badge: {
    marginTop: 2,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailText: {
    fontSize: 14,
    color: Colors.text.secondary,
    fontWeight: '600',
  },
  arrowContainer: {
    paddingLeft: 12,
  },
});
