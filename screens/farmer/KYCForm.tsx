import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  TextInput,
  Alert,
  ActivityIndicator
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Picker } from '@react-native-picker/picker';
import { Colors, Theme } from '../../constants/theme';
import { kycSchema, KYCFormData, INDIAN_STATES, CROP_OPTIONS } from '../../utils/kycSchema';
import { sanitizeTextInput } from '../../utils/inputValidation';
import { StepProgressBar } from '../../components/StepProgressBar';
import { RadioGroup } from '../../components/RadioGroup';
import { TagInput } from '../../components/TagInput';
import { CheckboxItem } from '../../components/CheckboxItem';
import { api } from '../../services/api';
import { ArrowLeft, ArrowRight, CheckCircle2, Check } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { showSuccess, showError } from '../../utils/errorHandler';

export const KYCForm = ({ navigation }: any) => {
  const { t } = useTranslation();
  const { user, clearRole, refreshUser } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { control, handleSubmit, watch, formState: { errors } } = useForm<KYCFormData>({
    resolver: zodResolver(kycSchema),
    defaultValues: {
      fullName: user?.fullName || '',
      phoneNumber: user?.phoneNumber || '',
      otherCrops: [],
      confirmCorrect: false,
      agreeTerms: false,
      authorizeData: false,
    }
  });

  const nextStep = () => {
    // Basic validation for each step before proceeding
    if (currentStep === 1) {
      if (!watch('fullName') || !watch('phoneNumber') || !watch('dateOfBirth') || errors.fullName || errors.phoneNumber || errors.dateOfBirth) {
        showError(t('validation.personal_incomplete', { defaultValue: 'Please fill all personal information correctly.' }), t('validation.incomplete', { defaultValue: 'Incomplete Form' }));
        return;
      }
    } else if (currentStep === 2) {
      if (!watch('houseNo') || !watch('gramPanchayat') || !watch('district') || !watch('state') || !watch('pinCode') || errors.houseNo || errors.gramPanchayat || errors.district || errors.state || errors.pinCode) {
        showError(t('validation.address_incomplete', { defaultValue: 'Please fill address details correctly.' }), t('validation.incomplete', { defaultValue: 'Incomplete Form' }));
        return;
      }
    } else if (currentStep === 3) {
      if (!watch('primaryCrop') || errors.primaryCrop) {
        showError(t('validation.crop_incomplete', { defaultValue: 'Please fill all crop details correctly.' }), t('validation.incomplete', { defaultValue: 'Incomplete Form' }));
        return;
      }
    }
    setCurrentStep(prev => Math.min(prev + 1, 4));
  };

  const prevStep = async () => {
    if (currentStep === 1) {
      if (navigation.canGoBack()) {
        navigation.goBack();
      } else {
        try {
          const result = await clearRole();
          if (!result || !result.success) {
            showError(t('auth.roleSaveError', { defaultValue: 'Failed to clear role. Please try again.' }));
          }
        } catch (error) {
          showError(error, undefined, t('auth.roleSaveError', { defaultValue: 'Failed to clear role. Please try again.' }));
        }
      }
    } else {
      setCurrentStep(prev => Math.max(prev - 1, 1));
    }
  };

  const onSubmit = async (data: KYCFormData) => {
    if (!user?.id) {
      showError(t('validation.user_missing', { defaultValue: 'User ID is missing. Please sign in again.' }));
      return;
    }

    // Sanitize all text fields against XSS & script injection
    const sanitizedPayload: KYCFormData = {
      ...data,
      fullName: sanitizeTextInput(data.fullName, 100),
      houseNo: sanitizeTextInput(data.houseNo, 150),
      gramPanchayat: sanitizeTextInput(data.gramPanchayat, 150),
      district: sanitizeTextInput(data.district, 100),
      state: sanitizeTextInput(data.state, 100),
      landmark: data.landmark ? sanitizeTextInput(data.landmark, 150) : undefined,
      primaryCrop: sanitizeTextInput(data.primaryCrop, 100),
      secondaryCrop: data.secondaryCrop ? sanitizeTextInput(data.secondaryCrop, 100) : undefined,
      otherCrops: data.otherCrops ? data.otherCrops.map(c => sanitizeTextInput(c, 100)) : undefined,
    };

    setSubmitting(true);
    try {
      const response = await api.submitKyc({ ...sanitizedPayload, userId: user.id }, user.id);
      if (response.success) {
        await refreshUser();
        showSuccess(t('kyc.successDesc', { defaultValue: 'Your KYC application has been submitted successfully for verification.' }));
      } else {
        showError(undefined, undefined, t('kyc.save_error', { defaultValue: 'Failed to submit KYC. Please try again.' }));
      }
    } catch (error) {
      showError(error, undefined, t('kyc.save_error', { defaultValue: 'Failed to submit KYC. Please try again.' }));
    } finally {
      setSubmitting(false);
    }
  };

  const renderStep = () => {
    return (
      <>
        <View style={[styles.stepContainer, { display: currentStep === 1 ? 'flex' : 'none' }]}>
            <Text style={styles.stepTitle}>{t('kyc.personalInfoTitle')}</Text>
            
            <View style={styles.field}>
              <Text style={styles.label}>{t('buyer.fullName')}</Text>
              <Controller
                control={control}
                name="fullName"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    style={[styles.input, errors.fullName && styles.errorInput]}
                    placeholder={t('buyer.fullName')}
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value}
                  />
                )}
              />
              {errors.fullName && <Text style={styles.errorText}>{t(errors.fullName.message!)}</Text>}
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>{t('auth.enterPhone')}</Text>
              <Controller
                control={control}
                name="phoneNumber"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    style={[styles.input, errors.phoneNumber && styles.errorInput]}
                    placeholder={t('auth.enterPhone')}
                    keyboardType="phone-pad"
                    maxLength={10}
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value}
                  />
                )}
              />
              {errors.phoneNumber && <Text style={styles.errorText}>{t(errors.phoneNumber.message!)}</Text>}
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>{t('kyc.dob')}</Text>
              <Controller
                control={control}
                name="dateOfBirth"
                render={({ field: { onChange, value } }) => (
                  <>
                    <TouchableOpacity
                      style={[styles.input, styles.dateSelector, errors.dateOfBirth && styles.errorInput]}
                      onPress={() => setShowDatePicker(true)}
                    >
                      <Text style={{ color: value ? Colors.text.primary : Colors.text.secondary }}>
                        {value ? new Date(value).toLocaleDateString() : t('kyc.dob')}
                      </Text>
                    </TouchableOpacity>
                    {showDatePicker && (
                      <DateTimePicker
                        value={value ? new Date(value) : new Date('2000-01-01')}
                        mode="date"
                        display="default"
                        maximumDate={new Date()}
                        onChange={(event, selectedDate) => {
                          setShowDatePicker(false);
                          if (selectedDate) onChange(selectedDate);
                        }}
                      />
                    )}
                  </>
                )}
              />
              {errors.dateOfBirth && <Text style={styles.errorText}>{t(errors.dateOfBirth.message!)}</Text>}
            </View>

            <Controller
              control={control}
              name="gender"
              render={({ field: { onChange, value } }) => (
                <RadioGroup
                  label={t('kyc.gender')}
                  options={[
                    { label: t('kyc.male'), value: 'Male' },
                    { label: t('kyc.female'), value: 'Female' },
                    { label: t('kyc.other'), value: 'Other' },
                  ]}
                  selectedValue={value}
                  onValueChange={onChange}
                  error={errors.gender?.message ? t(errors.gender.message) : undefined}
                />
              )}
            />
          </View>

        <View style={[styles.stepContainer, { display: currentStep === 2 ? 'flex' : 'none' }]}>
            <Text style={styles.stepTitle}>{t('kyc.addressDetailsTitle')}</Text>
            
            <View style={styles.field}>
              <Text style={styles.label}>{t('kyc.houseNo')}</Text>
              <Controller
                control={control}
                name="houseNo"
                render={({ field: { onChange, value } }) => (
                  <TextInput style={styles.input} onChangeText={onChange} value={value} />
                )}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>{t('kyc.panchayat')}</Text>
              <Controller
                control={control}
                name="gramPanchayat"
                render={({ field: { onChange, value } }) => (
                  <TextInput style={styles.input} onChangeText={onChange} value={value} />
                )}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>{t('buyer.district')}</Text>
              <Controller
                control={control}
                name="district"
                render={({ field: { onChange, value } }) => (
                  <TextInput style={styles.input} onChangeText={onChange} value={value} />
                )}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>{t('kyc.state')}</Text>
              <Controller
                control={control}
                name="state"
                render={({ field: { onChange, value } }) => (
                  <View style={styles.pickerWrapper}>
                    <Picker
                      selectedValue={value}
                      onValueChange={onChange}
                      style={styles.picker}
                      dropdownIconColor={Colors.text.primary}
                    >
                      <Picker.Item label={t('kyc.state')} value="" color={Colors.text.secondary} />
                      {INDIAN_STATES.map((item) => (
                        <Picker.Item key={item.value} label={item.label} value={item.value} color={Colors.text.primary} />
                      ))}
                    </Picker>
                  </View>
                )}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>{t('kyc.pinCode')}</Text>
              <Controller
                control={control}
                name="pinCode"
                render={({ field: { onChange, value } }) => (
                  <TextInput 
                    style={styles.input} 
                    onChangeText={onChange} 
                    value={value} 
                    keyboardType="number-pad"
                    maxLength={6}
                  />
                )}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>{t('kyc.landmark')}</Text>
              <Controller
                control={control}
                name="landmark"
                render={({ field: { onChange, value } }) => (
                  <TextInput style={styles.input} onChangeText={onChange} value={value} />
                )}
              />
            </View>
          </View>

        <View style={[styles.stepContainer, { display: currentStep === 3 ? 'flex' : 'none' }]}>
            <Text style={styles.stepTitle}>{t('kyc.cropInfoTitle')}</Text>
            
            <View style={styles.field}>
              <Text style={styles.label}>{t('buyer.primaryCrop')}</Text>
              <Controller
                control={control}
                name="primaryCrop"
                render={({ field: { onChange, value } }) => (
                  <View style={styles.pickerWrapper}>
                    <Picker
                      selectedValue={value}
                      onValueChange={onChange}
                      style={styles.picker}
                      dropdownIconColor={Colors.text.primary}
                    >
                      <Picker.Item label={t('buyer.primaryCrop')} value="" color={Colors.text.secondary} />
                      {CROP_OPTIONS.map((crop) => (
                        <Picker.Item key={crop.value} label={crop.label} value={crop.value} color={Colors.text.primary} />
                      ))}
                    </Picker>
                  </View>
                )}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>{t('kyc.secondaryCrop')}</Text>
              <Controller
                control={control}
                name="secondaryCrop"
                render={({ field: { onChange, value } }) => (
                  <View style={styles.pickerWrapper}>
                    <Picker
                      selectedValue={value}
                      onValueChange={onChange}
                      style={styles.picker}
                      dropdownIconColor={Colors.text.primary}
                    >
                      <Picker.Item label={t('kyc.secondaryCrop')} value="" color={Colors.text.secondary} />
                      {CROP_OPTIONS.map((crop) => (
                        <Picker.Item key={crop.value} label={crop.label} value={crop.value} color={Colors.text.primary} />
                      ))}
                    </Picker>
                  </View>
                )}
              />
            </View>

            <Controller
              control={control}
              name="otherCrops"
              render={({ field: { onChange, value } }) => (
                <TagInput
                  label={t('kyc.otherCrops')}
                  placeholder={t('kyc.otherCrops')}
                  tags={value || []}
                  onTagsChange={onChange}
                />
              )}
            />
          </View>

        <View style={[styles.stepContainer, { display: currentStep === 4 ? 'flex' : 'none' }]}>
            <Text style={styles.stepTitle}>{t('kyc.consentTitle')}</Text>
            <View style={styles.consentCard}>
              <Controller
                control={control}
                name="confirmCorrect"
                render={({ field: { onChange, value } }) => (
                  <CheckboxItem
                    label={t('kyc.confirmDetails')}
                    checked={value}
                    onPress={() => onChange(!value)}
                    error={errors.confirmCorrect?.message ? t(errors.confirmCorrect.message) : undefined}
                  />
                )}
              />
              <Controller
                control={control}
                name="agreeTerms"
                render={({ field: { onChange, value } }) => (
                  <View style={styles.checkboxWrapper}>
                    <View style={styles.checkboxContainer}>
                      <TouchableOpacity
                        style={[
                          styles.customCheckbox,
                          value && styles.customCheckboxChecked,
                          errors.agreeTerms ? styles.customCheckboxError : null
                        ]}
                        onPress={() => onChange(!value)}
                        activeOpacity={0.7}
                      >
                        {value && <Check size={16} color="#FFFFFF" strokeWidth={3} />}
                      </TouchableOpacity>
                      <Text style={styles.checkboxLabel}>
                        {t('kyc.agreeTerms')}{' '}
                        <Text 
                          style={styles.legalLinkText} 
                          onPress={() => navigation.navigate('TermsOfUse')}
                        >
                          {t('profile.termsOfService')}
                        </Text>{' '}
                        {t('common.and', { defaultValue: 'and' })}{' '}
                        <Text 
                          style={styles.legalLinkText} 
                          onPress={() => navigation.navigate('PrivacyPolicy')}
                        >
                          {t('profile.privacyPolicy')}
                        </Text>.
                      </Text>
                    </View>
                    {errors.agreeTerms && errors.agreeTerms.message && (
                      <Text style={styles.customErrorText}>{t(errors.agreeTerms.message)}</Text>
                    )}
                  </View>
                )}
              />
              <Controller
                control={control}
                name="authorizeData"
                render={({ field: { onChange, value } }) => (
                  <CheckboxItem
                    label={t('kyc.authorizeData')}
                    checked={value}
                    onPress={() => onChange(!value)}
                    error={errors.authorizeData?.message ? t(errors.authorizeData.message as string) : undefined}
                  />
                )}
              />
            </View>
            <View style={styles.summaryCard}>
              <CheckCircle2 size={48} color={Colors.primary} />
              <Text style={styles.summaryText}>{t('kyc.successDesc')}</Text>
            </View>
          </View>
      </>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity onPress={prevStep} style={styles.headerButton} accessibilityLabel={t('accessibility.back_button')}>
          <ArrowLeft size={24} color={Colors.text.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('kyc.kycTitle')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.container}>
        <StepProgressBar currentStep={currentStep} totalSteps={4} />
        
        {renderStep()}

        <View style={styles.footer}>
          {currentStep < 4 ? (
            <TouchableOpacity style={styles.nextButton} onPress={nextStep}>
              <Text style={styles.buttonText}>{t('kyc.nextStep')}</Text>
              <ArrowRight size={20} color="#FFFFFF" strokeWidth={3} />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity 
              style={[styles.submitButton, submitting && styles.disabledButton]} 
              onPress={handleSubmit(onSubmit, (errors: any) => {
                console.log('Validation Errors:', errors);
                let errorMsg = t('validation.fill_required', { defaultValue: 'Please fill all required fields.' });
                
                const hasPersonalErrors = errors.fullName || errors.gender || errors.dateOfBirth;
                const hasAddressErrors = errors.houseNo || errors.gramPanchayat || errors.district || errors.state || errors.pinCode;
                const hasCropErrors = errors.primaryCrop;
                const hasConsentErrors = errors.confirmCorrect || errors.agreeTerms || errors.authorizeData;
                
                if (hasPersonalErrors) {
                  errorMsg = t('validation.personal_incomplete');
                } else if (hasAddressErrors) {
                  errorMsg = t('validation.address_incomplete');
                } else if (hasCropErrors) {
                  errorMsg = t('validation.crop_incomplete', { defaultValue: 'Please fill all crop details correctly.' });
                } else if (hasConsentErrors) {
                  errorMsg = t('validation.consent_incomplete', { defaultValue: 'Please accept all agreements and declarations to continue.' });
                }
                
                showError(errorMsg, t('validation.incomplete', { defaultValue: 'Incomplete Form' }));
              })}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.buttonText}>{t('kyc.submitKyc')}</Text>
              )}
            </TouchableOpacity>
          )}
          {currentStep > 1 && (
            <TouchableOpacity style={styles.backLink} onPress={prevStep}>
              <Text style={styles.backLinkText}>{t('kyc.prevStep')}</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Theme.spacing.md,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  container: {
    padding: Theme.spacing.md,
    paddingBottom: 40,
  },
  stepContainer: {
    backgroundColor: '#FFFFFF',
    padding: Theme.spacing.lg,
    borderRadius: Theme.borderRadius.lg,
    elevation: 2,
  },
  stepTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.primary,
    marginBottom: Theme.spacing.xl,
  },
  field: {
    marginBottom: Theme.spacing.lg,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text.primary,
    marginBottom: Theme.spacing.xs,
  },
  input: {
    height: 52,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Theme.borderRadius.md,
    paddingHorizontal: Theme.spacing.md,
    fontSize: 16,
    color: Colors.text.primary,
    backgroundColor: '#FAFAFA',
  },
  disabledInput: {
    backgroundColor: '#EEEEEE',
    color: Colors.text.secondary,
  },
  errorInput: {
    borderColor: '#D32F2F',
  },
  dateSelector: {
    justifyContent: 'center',
  },
  pickerWrapper: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Theme.borderRadius.md,
    backgroundColor: '#FAFAFA',
    justifyContent: 'center',
  },
  picker: {
    height: 52,
    color: Colors.text.primary,
  },
  errorText: {
    color: '#D32F2F',
    fontSize: 12,
    marginTop: 4,
  },
  consentCard: {
    gap: Theme.spacing.sm,
  },
  summaryCard: {
    alignItems: 'center',
    marginTop: Theme.spacing.xl,
    padding: Theme.spacing.lg,
    backgroundColor: Colors.primary + '08',
    borderRadius: Theme.borderRadius.md,
    gap: Theme.spacing.md,
  },
  summaryText: {
    textAlign: 'center',
    fontSize: 14,
    color: Colors.text.secondary,
    lineHeight: 20,
  },
  footer: {
    marginTop: Theme.spacing.xl,
    gap: Theme.spacing.md,
  },
  nextButton: {
    backgroundColor: Colors.primary,
    height: 56,
    borderRadius: Theme.borderRadius.md,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    elevation: 3,
  },
  submitButton: {
    backgroundColor: Colors.accent,
    height: 56,
    borderRadius: Theme.borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
  },
  disabledButton: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  backLink: {
    alignItems: 'center',
    padding: 8,
  },
  backLinkText: {
    color: Colors.text.secondary,
    fontWeight: '600',
  },
  checkboxWrapper: {
    marginBottom: Theme.spacing.md,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.md,
  },
  customCheckbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.card,
  },
  customCheckboxChecked: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  customCheckboxError: {
    borderColor: '#D32F2F',
  },
  checkboxLabel: {
    flex: 1,
    fontSize: 14,
    color: Colors.text.primary,
    lineHeight: 20,
  },
  legalLinkText: {
    color: Colors.primary,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  customErrorText: {
    color: '#D32F2F',
    fontSize: 12,
    marginTop: 4,
    marginLeft: 36,
  },
});
