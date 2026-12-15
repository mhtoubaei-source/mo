/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { CMSProvider, useCMS } from './context/CMSContext';
import { PublicSite } from './components/public/PublicSite';
import { AdminLayout } from './components/admin/AdminLayout';

const AppContent: React.FC = () => {
  const { isPublicView } = useCMS();
  return isPublicView ? <PublicSite /> : <AdminLayout />;
};

export default function App() {
  return (
    <CMSProvider>
      <AppContent />
    </CMSProvider>
  );
}
