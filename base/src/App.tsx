/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */
import React, { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useSplashContext } from '@polito/lib/core';
import { FeedbackProvider, SplashProvider } from '@polito/lib/ui';
import { NewAppScreen as RawNewAppScreen } from '@react-native/new-app-screen';

const NewAppScreen = RawNewAppScreen as unknown as React.FC;

function AppContent(): React.JSX.Element {
  const splashContext = useSplashContext();

  useEffect(() => {
    splashContext.setIsAppLoaded(true);
  }, [splashContext]);

  return <NewAppScreen />;
}

const App = () => {
  return (
    <SafeAreaProvider>
      <SplashProvider>
        {/* Provide the app-specific preference key lists and types */}
        <FeedbackProvider>
          <AppContent />
        </FeedbackProvider>
      </SplashProvider>
    </SafeAreaProvider>
  );
};

export default App;
