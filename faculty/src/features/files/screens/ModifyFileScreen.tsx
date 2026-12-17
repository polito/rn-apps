import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  Card,
  CtaButton,
  Text,
  TextField,
  Theme,
  useHideTabs,
  useStylesheet,
} from '@polito/lib/ui';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

import { useRenameCourseFile } from '../../../core/queries/facultyCourseHooks';
import { useCourseFilesData } from '../hooks/useCourseFilesData';
import { FileStackParamList } from '../navigation/FileNavigator';

type Props = NativeStackScreenProps<FileStackParamList, 'ModifyFileScreen'>;

export const ModifyFileScreen = ({ navigation, route }: Props) => {
  const { courseId, fileId } = route.params;
  const { t } = useTranslation();
  const styles = useStylesheet(createStyles);
  const { files } = useCourseFilesData(courseId);
  const file = files.find(entry => entry.id === fileId);
  const { mutate: renameFile, isPending } = useRenameCourseFile(courseId);
  const [title, setTitle] = useState('');
  const name = title.trim();

  useHideTabs();

  useEffect(() => {
    setTitle(file?.name ?? '');
  }, [file?.name]);

  const handlePublish = () =>
    renameFile(
      { fileId, name },
      {
        onSuccess: () => navigation.goBack(),
        onError: () => Alert.alert(t('common.error')),
      },
    );

  return (
    <SafeAreaView style={styles.root} edges={['bottom']}>
      <View style={styles.container}>
        <Card style={styles.card}>
          <Text variant="heading" style={styles.sectionTitle}>
            {t('courseFilesTab.fileTitle')}
          </Text>
          <TextField
            label={t('courseFilesTab.insertFileTitle')}
            value={title}
            onChangeText={setTitle}
            inputStyle={styles.textInput}
          />
        </Card>
      </View>
      <CtaButton
        title={t('courseFilesTab.confirmEdit')}
        action={handlePublish}
        absolute={false}
        variant="filled"
        loading={isPending}
        disabled={!file || !name || name === file.name || isPending}
      />
    </SafeAreaView>
  );
};

const createStyles = ({ spacing, fontSizes }: Theme) =>
  StyleSheet.create({
    root: {
      flex: 1,
    },
    container: {
      flex: 1,
      paddingTop: spacing[4],
    },
    card: {
      marginBottom: spacing[4],
    },
    sectionTitle: {
      marginLeft: spacing[3],
      marginTop: spacing[1],
    },
    textInput: {
      borderBottomWidth: 0,
      padding: spacing[2],
      marginLeft: spacing[2.5],
      fontSize: fontSizes.md,
    },
  });
