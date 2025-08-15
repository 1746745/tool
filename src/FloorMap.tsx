import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Typography,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Stack,
  Card,
  CardContent,
} from '@mui/material';
import {
  Delete as DeleteIcon,
  Add as AddIcon,
  Upload as UploadIcon,
} from '@mui/icons-material';

interface Area {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  equipment: Equipment[];
}

interface Equipment {
  id: string;
  name: string;
  type: string;
  description: string;
}

const FloorMap: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [floorImage, setFloorImage] = useState<HTMLImageElement | null>(null);
  const [imageUploaded, setImageUploaded] = useState(false);
  const [areas, setAreas] = useState<Area[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [currentArea, setCurrentArea] = useState<Partial<Area> | null>(null);
  const [selectedArea, setSelectedArea] = useState<Area | null>(null);
  const [showAreaDialog, setShowAreaDialog] = useState(false);
  const [showEquipmentDialog, setShowEquipmentDialog] = useState(false);
  const [areaName, setAreaName] = useState('');
  const [equipmentForm, setEquipmentForm] = useState({
    name: '',
    type: '',
    description: '',
  });

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (floorImage) {
      ctx.drawImage(floorImage, 0, 0);
    }

    areas.forEach(area => {
      ctx.strokeStyle = '#1976d2';
      ctx.lineWidth = 2;
      ctx.setLineDash([]);
      ctx.strokeRect(area.x, area.y, area.width, area.height);
      
      ctx.fillStyle = 'rgba(25, 118, 210, 0.1)';
      ctx.fillRect(area.x, area.y, area.width, area.height);

      ctx.fillStyle = '#1976d2';
      ctx.font = '14px Arial';
      ctx.fillText(area.name, area.x + 5, area.y + 20);
    });

    if (currentArea) {
      ctx.strokeStyle = '#ff9800';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(currentArea.x!, currentArea.y!, currentArea.width!, currentArea.height!);
    }
  }, [floorImage, areas, currentArea]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas]);

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const img = new Image();
      img.onload = () => {
        setFloorImage(img);
        setImageUploaded(true);
        const canvas = canvasRef.current;
        if (canvas) {
          canvas.width = img.width;
          canvas.height = img.height;
        }
      };
      img.src = URL.createObjectURL(file);
    }
  };

  const getMousePos = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!imageUploaded) return;
    const pos = getMousePos(e);
    setStartPos(pos);
    setIsDrawing(true);
    setCurrentArea({
      x: pos.x,
      y: pos.y,
      width: 0,
      height: 0,
    });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !imageUploaded) return;
    const pos = getMousePos(e);
    setCurrentArea(prev => ({
      ...prev,
      width: pos.x - startPos.x,
      height: pos.y - startPos.y,
    }));
  };

  const handleMouseUp = () => {
    if (!isDrawing || !currentArea) return;
    setIsDrawing(false);
    if (Math.abs(currentArea.width!) > 20 && Math.abs(currentArea.height!) > 20) {
      setShowAreaDialog(true);
    } else {
      setCurrentArea(null);
    }
  };

  const handleCreateArea = () => {
    if (!currentArea || !areaName.trim()) return;
    const newArea: Area = {
      id: Date.now().toString(),
      name: areaName,
      x: currentArea.x!,
      y: currentArea.y!,
      width: currentArea.width!,
      height: currentArea.height!,
      equipment: [],
    };
    setAreas([...areas, newArea]);
    setCurrentArea(null);
    setAreaName('');
    setShowAreaDialog(false);
  };

  const handleAreaClick = (area: Area) => {
    setSelectedArea(area);
  };

  const handleAddEquipment = () => {
    if (!selectedArea) return;
    setShowEquipmentDialog(true);
  };

  const handleSaveEquipment = () => {
    if (!selectedArea || !equipmentForm.name.trim()) return;
    const newEquipment: Equipment = {
      id: Date.now().toString(),
      ...equipmentForm,
    };
    setAreas(areas.map(area => 
      area.id === selectedArea.id 
        ? { ...area, equipment: [...area.equipment, newEquipment] }
        : area
    ));
    setEquipmentForm({ name: '', type: '', description: '' });
    setShowEquipmentDialog(false);
  };

  const handleDeleteArea = (areaId: string) => {
    setAreas(areas.filter(area => area.id !== areaId));
    if (selectedArea?.id === areaId) {
      setSelectedArea(null);
    }
  };

  const handleDeleteEquipment = (equipmentId: string) => {
    if (!selectedArea) return;
    setAreas(areas.map(area =>
      area.id === selectedArea.id
        ? { ...area, equipment: area.equipment.filter(eq => eq.id !== equipmentId) }
        : area
    ));
  };

  return (
    <Box sx={{ height: 'calc(100vh - 64px)', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
        <input
          accept="image/*"
          style={{ display: 'none' }}
          id="image-upload"
          type="file"
          onChange={handleImageUpload}
        />
        <label htmlFor="image-upload">
          <Button
            variant="contained"
            component="span"
            startIcon={<UploadIcon />}
          >
            画像アップロード
          </Button>
        </label>
      </Box>

      <Box sx={{ display: 'flex', flex: 1 }}>
        <Box sx={{ flex: 1, position: 'relative', overflow: 'auto' }}>
          {imageUploaded ? (
            <canvas
              ref={canvasRef}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              style={{
                border: '1px solid #ccc',
                cursor: isDrawing ? 'crosshair' : 'default',
                maxWidth: '100%',
                maxHeight: '100%',
              }}
            />
          ) : (
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                height: '100%',
                bgcolor: 'grey.100',
              }}
            >
              <Typography variant="h6" color="textSecondary">
                フロアマップ画像をアップロードしてください
              </Typography>
            </Box>
          )}
        </Box>

        <Box sx={{ width: 300, p: 2, bgcolor: 'background.paper', borderLeft: 1, borderColor: 'divider' }}>
          <Typography variant="h6" gutterBottom>
            エリア一覧
          </Typography>
          <List>
            {areas.map(area => (
              <ListItem
                key={area.id}
                button
                selected={selectedArea?.id === area.id}
                onClick={() => handleAreaClick(area)}
              >
                <ListItemText 
                  primary={area.name}
                  secondary={`備品: ${area.equipment.length}点`}
                />
                <ListItemSecondaryAction>
                  <IconButton
                    edge="end"
                    onClick={() => handleDeleteArea(area.id)}
                    size="small"
                  >
                    <DeleteIcon />
                  </IconButton>
                </ListItemSecondaryAction>
              </ListItem>
            ))}
          </List>

          {selectedArea && (
            <Card sx={{ mt: 2 }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  {selectedArea.name}
                </Typography>
                <Typography variant="subtitle2" gutterBottom>
                  登録備品
                </Typography>
                <List dense>
                  {selectedArea.equipment.map(equipment => (
                    <ListItem key={equipment.id}>
                      <ListItemText
                        primary={equipment.name}
                        secondary={equipment.type}
                      />
                      <ListItemSecondaryAction>
                        <IconButton
                          edge="end"
                          onClick={() => handleDeleteEquipment(equipment.id)}
                          size="small"
                        >
                          <DeleteIcon />
                        </IconButton>
                      </ListItemSecondaryAction>
                    </ListItem>
                  ))}
                </List>
                <Button
                  variant="contained"
                  startIcon={<AddIcon />}
                  onClick={handleAddEquipment}
                  fullWidth
                  sx={{ mt: 1 }}
                >
                  備品追加
                </Button>
              </CardContent>
            </Card>
          )}
        </Box>
      </Box>

      <Dialog open={showAreaDialog} onClose={() => setShowAreaDialog(false)}>
        <DialogTitle>エリア名を入力</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="エリア名"
            fullWidth
            variant="outlined"
            value={areaName}
            onChange={(e) => setAreaName(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowAreaDialog(false)}>キャンセル</Button>
          <Button onClick={handleCreateArea} variant="contained">
            作成
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={showEquipmentDialog} onClose={() => setShowEquipmentDialog(false)}>
        <DialogTitle>備品情報を入力</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              label="備品名"
              fullWidth
              variant="outlined"
              value={equipmentForm.name}
              onChange={(e) => setEquipmentForm(prev => ({ ...prev, name: e.target.value }))}
            />
            <TextField
              label="種別"
              fullWidth
              variant="outlined"
              value={equipmentForm.type}
              onChange={(e) => setEquipmentForm(prev => ({ ...prev, type: e.target.value }))}
            />
            <TextField
              label="説明"
              fullWidth
              multiline
              rows={3}
              variant="outlined"
              value={equipmentForm.description}
              onChange={(e) => setEquipmentForm(prev => ({ ...prev, description: e.target.value }))}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowEquipmentDialog(false)}>キャンセル</Button>
          <Button onClick={handleSaveEquipment} variant="contained">
            保存
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default FloorMap;