import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
} from '@mui/material';
import {
  Brush as BrushIcon,
  Map as MapIcon,
} from '@mui/icons-material';

const Navigation: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const handleNavigation = (path: string) => {
    navigate(path);
  };

  return (
    <AppBar position="static">
      <Toolbar>
        <Typography variant="h6" sx={{ flexGrow: 1 }}>
          ペイントツール & フロアマップ
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            color="inherit"
            startIcon={<BrushIcon />}
            onClick={() => handleNavigation('/paint')}
            variant={location.pathname === '/paint' ? 'outlined' : 'text'}
            sx={{
              borderColor: location.pathname === '/paint' ? 'white' : 'transparent',
              color: 'white',
            }}
          >
            ペイントツール
          </Button>
          <Button
            color="inherit"
            startIcon={<MapIcon />}
            onClick={() => handleNavigation('/floormap')}
            variant={location.pathname === '/floormap' ? 'outlined' : 'text'}
            sx={{
              borderColor: location.pathname === '/floormap' ? 'white' : 'transparent',
              color: 'white',
            }}
          >
            フロアマップ
          </Button>
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default Navigation;