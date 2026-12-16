import { ReactElement, useState } from 'react';
import { Image, StyleSheet, TouchableHighlightProps } from 'react-native';

import { faUser } from '@fortawesome/free-regular-svg-icons';
import { PersonOverview } from '@polito/student-api-client';

import { useGetPersonPicture } from '../../features/people/queries/peopleHooks';
import { useTheme } from '../hooks/useTheme';
import { Icon } from './Icon';
import { ListItem } from './ListItem';

interface Props {
  person: Pick<PersonOverview, 'id' | 'firstName' | 'lastName'> | undefined;
  subtitle?: string | ReactElement;
  navigateEnabled?: boolean;
}

export const PersonListItem = ({
  person,
  subtitle,
  navigateEnabled = true,
}: TouchableHighlightProps & Props) => {
  const { fontSizes } = useTheme();
  const { data: picture } = useGetPersonPicture(person?.id);
  const [pictureFailed, setPictureFailed] = useState(false);

  return (
    <ListItem
      leadingItem={
        picture && !pictureFailed ? (
          <Image
            source={{ uri: picture }}
            style={styles.picture}
            onError={() => setPictureFailed(true)}
          />
        ) : (
          <Icon icon={faUser} size={fontSizes['2xl']} />
        )
      }
      title={person ? `${person.firstName} ${person.lastName}` : ''}
      accessibilityLabel={
        person
          ? `${subtitle}: ${person.firstName} ${person.lastName}`
          : undefined
      }
      linkTo={
        person?.id && navigateEnabled
          ? {
              screen: 'Person',
              params: { id: person.id },
            }
          : undefined
      }
      subtitle={subtitle}
    />
  );
};

const styles = StyleSheet.create({
  picture: {
    width: '100%',
    height: '100%',
    borderRadius: 20,
  },
});
