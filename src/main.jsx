import { MantineProvider } from '@mantine/core';
import '@mantine/core/styles.css';
import { Notifications } from '@mantine/notifications';
import '@mantine/notifications/styles.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AdminAuthProvider } from './context/AdminAuthContext.jsx';
import './index.css';
import { adminTheme } from './styles/theme.js';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <MantineProvider theme={adminTheme}>
      <Notifications position="top-right" />
      <BrowserRouter>
        <AdminAuthProvider>
          <App />
        </AdminAuthProvider>
      </BrowserRouter>
    </MantineProvider>
  </StrictMode>
);
