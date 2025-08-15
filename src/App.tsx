import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import theme from './theme.ts';
import PaintCanvas from './PaintCanvas.tsx';
import FloorMap from './FloorMap.tsx';
import Navigation from './Navigation.tsx';

const App: React.FC = () => {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Router>
        <Navigation />
        <Routes>
          <Route path="/paint" element={<PaintCanvas />} />
          <Route path="/floormap" element={<FloorMap />} />
          <Route path="/" element={<Navigate to="/paint" replace />} />
        </Routes>
      </Router>
    </ThemeProvider>
  );
};

export default App;