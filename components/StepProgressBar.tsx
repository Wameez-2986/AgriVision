import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Theme } from '../constants/theme';

interface StepProgressBarProps {
  currentStep: number;
  totalSteps: number;
}

export const StepProgressBar: React.FC<StepProgressBarProps> = ({ currentStep, totalSteps }) => {
  return (
    <View style={styles.container}>
      <View style={styles.stepsContainer}>
        {Array.from({ length: totalSteps }).map((_, index) => (
          <React.Fragment key={index}>
            <View
              style={[
                styles.stepCircle,
                index < currentStep ? styles.completedStep : (index === currentStep - 1 ? styles.activeStep : styles.inactiveStep)
              ]}
            >
              <Text
                style={[
                  styles.stepNumber,
                  index < currentStep ? styles.completedText : (index === currentStep - 1 ? styles.activeText : styles.inactiveText)
                ]}
              >
                {index + 1}
              </Text>
            </View>
            {index < totalSteps - 1 && (
              <View
                style={[
                  styles.connector,
                  index < currentStep - 1 ? styles.completedConnector : styles.inactiveConnector
                ]}
              />
            )}
          </React.Fragment>
        ))}
      </View>
      <View style={styles.labelContainer}>
        <Text style={styles.progressText}>Step {currentStep} of {totalSteps}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: Theme.spacing.md,
    backgroundColor: Colors.card,
    borderRadius: Theme.borderRadius.md,
    marginBottom: Theme.spacing.lg,
  },
  stepsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Theme.spacing.xl,
  },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
  },
  activeStep: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  completedStep: {
    backgroundColor: Colors.secondary,
    borderColor: Colors.secondary,
  },
  inactiveStep: {
    backgroundColor: Colors.card,
    borderColor: Colors.border,
  },
  stepNumber: {
    fontWeight: '700',
    fontSize: 14,
  },
  activeText: {
    color: '#FFFFFF',
  },
  completedText: {
    color: '#FFFFFF',
  },
  inactiveText: {
    color: Colors.text.secondary,
  },
  connector: {
    flex: 1,
    height: 2,
    marginHorizontal: 4,
  },
  completedConnector: {
    backgroundColor: Colors.secondary,
  },
  inactiveConnector: {
    backgroundColor: Colors.border,
  },
  labelContainer: {
    alignItems: 'center',
    marginTop: Theme.spacing.sm,
  },
  progressText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text.secondary,
    textTransform: 'uppercase',
  },
});
