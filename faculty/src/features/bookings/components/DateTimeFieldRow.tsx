import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { Row } from '@polito/lib/ui';

import { DateTimeFieldCard } from './DateTimeFieldCard';

interface Field {
  icon: IconDefinition;
  label: string;
  value: string;
  onPress: () => void;
}

interface Props {
  fields: [Field, Field];
}

export const DateTimeFieldRow = ({ fields }: Props) => (
  <Row gap={3} ph={4}>
    {fields.map(field => (
      <DateTimeFieldCard
        key={field.label}
        icon={field.icon}
        label={field.label}
        value={field.value}
        onPress={field.onPress}
      />
    ))}
  </Row>
);
