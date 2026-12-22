import React from 'react';
import { AppShell } from './components/layout/AppShell';
import { ConfigScreen } from './components/screens/ConfigScreen';
import { P01Inbox } from './components/screens/P01Inbox';
import { P02FinanciadorDetail } from './components/screens/P02FinanciadorDetail';
import { P03FinanciadorMatrix } from './components/screens/P03FinanciadorMatrix';
import { P04NomencladorDiff } from './components/screens/P04NomencladorDiff';
import { P05MsRequest } from './components/screens/P05MsRequest';
import { P06MsDetail } from './components/screens/P06MsDetail';
import { P07HomologationAssistant } from './components/screens/P07HomologationAssistant';
import { P08HomologationMatrix } from './components/screens/P08HomologationMatrix';
import { P09UnmappedCodes } from './components/screens/P09UnmappedCodes';
import { P10Progress } from './components/screens/P10Progress';
import { P11ExceptionForm } from './components/screens/P11ExceptionForm';
import { P12MassPriceUpdate } from './components/screens/P12MassPriceUpdate';
import { P13BillingSimulator } from './components/screens/P13BillingSimulator';
import { P14IntegrationMonitor } from './components/screens/P14IntegrationMonitor';
import { P15NewsConfirmations } from './components/screens/P15NewsConfirmations';
import { SecurityAuditScreen } from './components/screens/SecurityAuditScreen';
import { AppProvider, useAppStore } from './store/useAppStore';

function ActiveScreen() {
  const { state } = useAppStore();

  switch (state.activeScreen) {
    case 'P-01':
      return <P01Inbox />;
    case 'P-02':
      return <P02FinanciadorDetail />;
    case 'P-03':
      return <P03FinanciadorMatrix />;
    case 'P-04':
      return <P04NomencladorDiff />;
    case 'P-05':
      return <P05MsRequest />;
    case 'P-06':
      return <P06MsDetail />;
    case 'P-07':
      return <P07HomologationAssistant />;
    case 'P-08':
      return <P08HomologationMatrix />;
    case 'P-09':
      return <P09UnmappedCodes />;
    case 'P-10':
      return <P10Progress />;
    case 'P-11':
      return <P11ExceptionForm />;
    case 'P-12':
      return <P12MassPriceUpdate />;
    case 'P-13':
      return <P13BillingSimulator />;
    case 'P-14':
      return <P14IntegrationMonitor />;
    case 'P-15':
      return <P15NewsConfirmations />;
    case 'CONFIG':
      return <ConfigScreen />;
    case 'SECURITY':
      return <SecurityAuditScreen />;
    default:
      return <P01Inbox />;
  }
}

export default function App() {
  return (
    <AppProvider>
      <AppShell>
        <ActiveScreen />
      </AppShell>
    </AppProvider>
  );
}
