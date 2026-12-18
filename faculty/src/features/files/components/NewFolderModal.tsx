import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, StyleSheet, TextInput, View } from 'react-native';

import { faPlus } from '@fortawesome/free-solid-svg-icons';
import {
  BottomModal,
  CtaButton,
  ModalContent,
  Text,
  Theme,
  useStylesheet,
  useTheme,
} from '@polito/lib/ui';

import { FolderNameCard } from './FolderNameCard';

type Props = {
  visible: boolean;
  location: string;
  onClose: () => void;
  onSubmit: (name: string) => Promise<unknown>;
};

export const NewFolderModal = ({
  visible,
  location,
  onClose,
  onSubmit,
}: Props) => {
  const { t } = useTranslation();
  const { colors, palettes } = useTheme();
  const styles = useStylesheet(createStyles);
  const [folderName, setFolderName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputRef = useRef<TextInput>(null);
  const normalizedName = folderName.trim();

  useEffect(() => {
    if (visible) setFolderName('');
  }, [visible]);

  const submit = async () => {
    if (!normalizedName || isSubmitting) return;
    Keyboard.dismiss();
    setIsSubmitting(true);
    try {
      await onSubmit(normalizedName);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <BottomModal visible={visible} onClose={onClose} dismissable>
      <ModalContent
        title={t('courseFilesTab.newFolder')}
        close={onClose}
        footer={
          <CtaButton
            title={t('courseFilesTab.createFolder')}
            icon={faPlus}
            absolute={false}
            loading={isSubmitting}
            disabled={!normalizedName || isSubmitting}
            action={submit}
          />
        }
      >
        <View style={styles.content}>
          <Text style={styles.location}>
            {t('courseFilesTab.location', { folder: location })}
          </Text>
          <FolderNameCard
            label={t('courseFilesTab.folderName')}
            value={folderName}
            inputRef={inputRef}
            onChangeText={setFolderName}
            onPress={() => inputRef.current?.focus()}
            placeholder={t('courseFilesTab.typeFolderName')}
            placeholderTextColor={colors.secondaryText}
            selectionColor={palettes.secondary[500]}
            leadingIconColor={colors.prose}
            containerStyle={styles.card}
            labelStyle={styles.cardLabel}
            inputStyle={styles.cardInput}
            inputProps={{
              autoFocus: true,
              returnKeyType: 'done',
              accessibilityLabel: t('courseFilesTab.folderName'),
              accessibilityHint: t('courseFilesTab.typeFolderName'),
              onSubmitEditing: submit,
            }}
          />
        </View>
      </ModalContent>
    </BottomModal>
  );
};

const createStyles = ({ colors, spacing, fontFamilies, fontSizes }: Theme) =>
  StyleSheet.create({
    content: {
      paddingHorizontal: spacing[4],
      paddingTop: spacing[3],
      gap: spacing[2],
    },
    location: {
      color: colors.title,
      fontFamily: fontFamilies.heading,
      fontSize: fontSizes.sm,
    },
    card: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.divider,
    },
    cardLabel: {
      color: colors.prose,
      fontFamily: fontFamilies.heading,
      fontSize: fontSizes.md,
    },
    cardInput: {
      color: colors.prose,
      fontFamily: fontFamilies.body,
      fontSize: fontSizes.sm,
      includeFontPadding: false,
    },
  });
