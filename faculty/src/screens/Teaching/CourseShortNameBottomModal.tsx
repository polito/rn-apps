import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { faCheck } from '@fortawesome/free-solid-svg-icons';
import { Col, CtaButton, ModalContent, Text, TextField } from '@polito/lib/ui';

const MAX_LENGTH = 10;

type Props = {
  initialValue?: string;
  onClose: () => void;
  onConfirm: (shortName: string | undefined) => void;
};

export const CourseShortNameBottomModal = ({
  initialValue = '',
  onClose,
  onConfirm,
}: Props) => {
  const { t } = useTranslation();
  const [value, setValue] = useState(initialValue);

  const confirm = () => onConfirm(value.trim() || undefined);

  return (
    <ModalContent title={t('courseShortNameModal.title')} close={onClose}>
      <Col ph={4} pv={3} gap={2}>
        <Text>{t('courseShortNameModal.description')}</Text>
        <TextField
          label={t('courseShortNameModal.label')}
          value={value}
          onChangeText={setValue}
          maxLength={MAX_LENGTH}
          autoCapitalize="characters"
          autoCorrect={false}
          autoFocus
          returnKeyType="done"
          onSubmitEditing={confirm}
        />
        <Text
          variant="secondaryText"
          style={styles.counter}
          accessibilityLabel={t('courseShortNameModal.counter', {
            count: value.length,
            max: MAX_LENGTH,
          })}
          accessibilityLiveRegion="polite"
        >
          {`${value.length}/${MAX_LENGTH}`}
        </Text>
        <CtaButton
          title={t('common.confirm')}
          icon={faCheck}
          absolute={false}
          action={confirm}
        />
      </Col>
    </ModalContent>
  );
};

const styles = StyleSheet.create({
  counter: {
    textAlign: 'right',
  },
});
