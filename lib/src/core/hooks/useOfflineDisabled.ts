import { useEffect, useState } from 'react';

import { onlineManager } from '@tanstack/react-query';

export const useOfflineDisabled = (
  isDataMissingCallback: () => boolean = () => true,
) => {
  const [isDisabled, setIsDisabled] = useState(
    !onlineManager.isOnline() && isDataMissingCallback(),
  );

  useEffect(
    () =>
      onlineManager.subscribe(isOnline => {
        setIsDisabled(!isOnline && isDataMissingCallback());
      }),
    [isDataMissingCallback],
  );

  return isDisabled;
};
