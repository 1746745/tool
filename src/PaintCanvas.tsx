import React, { useRef, useEffect, useState, MouseEvent } from "react";
import {
  Container,
  Typography,
  Box,
  Button,
  TextField,
  Paper,
  ButtonGroup,
  Slider,
  Alert,
  CircularProgress,
} from '@mui/material';
import {
  Brush,
  RectangleOutlined,
  RadioButtonUnchecked,
  Remove,
  TouchApp,
  Clear,
  Save,
  FileOpen,
} from '@mui/icons-material';
import { cosmosService } from './services/cosmosClient.ts';

type DrawMode = "pen" | "rectangle" | "circle" | "line" | "select";

interface Point {
  x: number;
  y: number;
}

interface Shape {
  id: string;
  type: "rectangle" | "circle" | "line" | "pen";
  start: Point;
  end: Point;
  color: string;
  lineWidth: number;
  selected?: boolean;
  points?: Point[]; // For pen strokes
}

interface PaintCanvasProps {}

const PaintCanvas: React.FC<PaintCanvasProps> = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [currentColor, setCurrentColor] = useState<string>("#000000");
  const [lineWidth, setLineWidth] = useState<number>(2);
  const [drawMode, setDrawMode] = useState<DrawMode>("pen");
  const [shapes, setShapes] = useState<Shape[]>([]);
  const [selectedShape, setSelectedShape] = useState<Shape | null>(null);
  const [startPoint, setStartPoint] = useState<Point | null>(null);
  const [dragOffset, setDragOffset] = useState<Point>({ x: 0, y: 0 });
  const [canvasId, setCanvasId] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [message, setMessage] = useState<string>("");
  const [currentPenStroke, setCurrentPenStroke] = useState<Point[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    canvas.width = 800;
    canvas.height = 600;

    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.lineCap = "round";
    context.lineJoin = "round";
  }, []);

  useEffect(() => {
    redrawCanvas();
  }, [shapes]); // eslint-disable-line react-hooks/exhaustive-deps

  const redrawCanvas = (): void => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);

    shapes.forEach((shape) => {
      drawShape(context, shape);
    });
  };

  const drawShape = (context: CanvasRenderingContext2D, shape: Shape): void => {
    context.strokeStyle = shape.color;
    context.lineWidth = shape.lineWidth;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.beginPath();

    const width = shape.end.x - shape.start.x;
    const height = shape.end.y - shape.start.y;

    switch (shape.type) {
      case "rectangle":
        context.rect(shape.start.x, shape.start.y, width, height);
        break;
      case "circle":
        const radius = Math.sqrt(width * width + height * height) / 2;
        const centerX = shape.start.x + width / 2;
        const centerY = shape.start.y + height / 2;
        context.arc(centerX, centerY, Math.abs(radius), 0, 2 * Math.PI);
        break;
      case "line":
        context.moveTo(shape.start.x, shape.start.y);
        context.lineTo(shape.end.x, shape.end.y);
        break;
      case "pen":
        if (shape.points && shape.points.length > 1) {
          context.moveTo(shape.points[0].x, shape.points[0].y);
          for (let i = 1; i < shape.points.length; i++) {
            context.lineTo(shape.points[i].x, shape.points[i].y);
          }
        }
        break;
    }

    context.stroke();

    if (shape.selected) {
      if (shape.type === "pen") {
        // ペンストロークの選択表示（ハイライト）
        if (shape.points && shape.points.length > 1) {
          context.strokeStyle = "#ff0000";
          context.lineWidth = Math.max(shape.lineWidth + 4, 6);
          context.lineCap = "round";
          context.lineJoin = "round";
          context.globalAlpha = 0.3;
          context.setLineDash([]);
          context.beginPath();
          context.moveTo(shape.points[0].x, shape.points[0].y);
          for (let i = 1; i < shape.points.length; i++) {
            context.lineTo(shape.points[i].x, shape.points[i].y);
          }
          context.stroke();
          context.globalAlpha = 1.0;
        }
      } else {
        // 他の図形の選択表示
        context.strokeStyle = "#ff0000";
        context.lineWidth = 1;
        context.setLineDash([5, 5]);
        context.strokeRect(
          Math.min(shape.start.x, shape.end.x) - 5,
          Math.min(shape.start.y, shape.end.y) - 5,
          Math.abs(width) + 10,
          Math.abs(height) + 10
        );
        context.setLineDash([]);
      }
    }
  };

  const startDrawing = (e: MouseEvent<HTMLCanvasElement>): void => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const point = { x, y };

    if (drawMode === "select") {
      const clickedShape = getShapeAtPoint(point);
      if (clickedShape) {
        setSelectedShape(clickedShape);
        setIsDragging(true);
        setDragOffset({
          x: point.x - clickedShape.start.x,
          y: point.y - clickedShape.start.y,
        });
        setShapes((prev) =>
          prev.map((s) => ({ ...s, selected: s.id === clickedShape.id }))
        );
      } else {
        setSelectedShape(null);
        setShapes((prev) => prev.map((s) => ({ ...s, selected: false })));
      }
      return;
    }

    if (drawMode === "pen") {
      setIsDrawing(true);
      setCurrentPenStroke([point]);
    } else {
      setIsDrawing(true);
      setStartPoint(point);
    }
  };

  const draw = (e: MouseEvent<HTMLCanvasElement>): void => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const currentPoint = { x, y };

    if (isDragging && selectedShape && drawMode === "select") {
      const deltaX = currentPoint.x - dragOffset.x;
      const deltaY = currentPoint.y - dragOffset.y;

      let updatedShape: Shape;

      if (selectedShape.type === "pen") {
        // ペンストロークの場合は全ての点を移動
        const originalStart = selectedShape.start;
        const moveX = deltaX - originalStart.x;
        const moveY = deltaY - originalStart.y;

        const movedPoints = selectedShape.points?.map(point => ({
          x: point.x + moveX,
          y: point.y + moveY
        })) || [];

        updatedShape = {
          ...selectedShape,
          start: { x: deltaX, y: deltaY },
          end: movedPoints.length > 0 ? movedPoints[movedPoints.length - 1] : selectedShape.end,
          points: movedPoints,
        };
      } else {
        // 他の図形の場合は従来の処理
        const width = selectedShape.end.x - selectedShape.start.x;
        const height = selectedShape.end.y - selectedShape.start.y;

        updatedShape = {
          ...selectedShape,
          start: { x: deltaX, y: deltaY },
          end: { x: deltaX + width, y: deltaY + height },
        };
      }

      setShapes((prev) =>
        prev.map((s) => (s.id === selectedShape.id ? updatedShape : s))
      );
      setSelectedShape(updatedShape);
      return;
    }

    if (!isDrawing) return;

    if (drawMode === "pen") {
      setCurrentPenStroke(prev => [...prev, currentPoint]);
      
      // Draw the current stroke in real-time
      const context = canvas.getContext("2d");
      if (context && currentPenStroke.length > 0) {
        context.strokeStyle = currentColor;
        context.lineWidth = lineWidth;
        context.lineCap = "round";
        context.lineJoin = "round";
        context.beginPath();
        context.moveTo(currentPenStroke[currentPenStroke.length - 1].x, currentPenStroke[currentPenStroke.length - 1].y);
        context.lineTo(currentPoint.x, currentPoint.y);
        context.stroke();
      }
    } else if (startPoint) {
      redrawCanvas();

      const context = canvas.getContext("2d");
      if (!context) return;

      context.strokeStyle = currentColor;
      context.lineWidth = lineWidth;
      context.beginPath();

      const tempShape: Shape = {
        id: "",
        type: drawMode as "rectangle" | "circle" | "line",
        start: startPoint,
        end: currentPoint,
        color: currentColor,
        lineWidth: lineWidth,
      };

      drawShape(context, tempShape);
    }
  };

  const stopDrawing = (e?: MouseEvent<HTMLCanvasElement>): void => {
    if (isDragging) {
      setIsDragging(false);
      return;
    }

    if (!isDrawing) return;

    if (drawMode === "pen" && currentPenStroke.length > 0) {
      // Save pen stroke as a shape
      const penShape: Shape = {
        id: Date.now().toString(),
        type: "pen",
        start: currentPenStroke[0],
        end: currentPenStroke[currentPenStroke.length - 1],
        color: currentColor,
        lineWidth: lineWidth,
        points: [...currentPenStroke],
      };

      setShapes((prev) => [...prev, penShape]);
      setCurrentPenStroke([]);
    } else if (drawMode !== "pen" && startPoint && e) {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const endPoint = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };

      const newShape: Shape = {
        id: Date.now().toString(),
        type: drawMode as "rectangle" | "circle" | "line",
        start: startPoint,
        end: endPoint,
        color: currentColor,
        lineWidth: lineWidth,
      };

      setShapes((prev) => [...prev, newShape]);
      setStartPoint(null);
    }

    setIsDrawing(false);
  };

  const getShapeAtPoint = (point: Point): Shape | null => {
    for (let i = shapes.length - 1; i >= 0; i--) {
      const shape = shapes[i];

      if (shape.type === "pen") {
        // ペンストロークの場合は線に近い点をチェック
        if (shape.points && isPointNearPenStroke(point, shape.points, shape.lineWidth)) {
          return shape;
        }
      } else {
        // 矩形、円、直線の場合は従来の判定
        const minX = Math.min(shape.start.x, shape.end.x);
        const maxX = Math.max(shape.start.x, shape.end.x);
        const minY = Math.min(shape.start.y, shape.end.y);
        const maxY = Math.max(shape.start.y, shape.end.y);

        if (
          point.x >= minX &&
          point.x <= maxX &&
          point.y >= minY &&
          point.y <= maxY
        ) {
          return shape;
        }
      }
    }
    return null;
  };

  const isPointNearPenStroke = (point: Point, strokePoints: Point[], lineWidth: number): boolean => {
    const threshold = Math.max(lineWidth / 2 + 5, 10); // 最小10pxの判定範囲

    for (let i = 0; i < strokePoints.length - 1; i++) {
      const p1 = strokePoints[i];
      const p2 = strokePoints[i + 1];
      
      const distance = distanceFromPointToLineSegment(point, p1, p2);
      if (distance <= threshold) {
        return true;
      }
    }
    return false;
  };

  const distanceFromPointToLineSegment = (point: Point, p1: Point, p2: Point): number => {
    const A = point.x - p1.x;
    const B = point.y - p1.y;
    const C = p2.x - p1.x;
    const D = p2.y - p1.y;

    const dot = A * C + B * D;
    const lenSq = C * C + D * D;
    
    if (lenSq === 0) {
      // p1とp2が同じ点の場合
      return Math.sqrt(A * A + B * B);
    }

    let param = dot / lenSq;

    let xx, yy;
    if (param < 0) {
      xx = p1.x;
      yy = p1.y;
    } else if (param > 1) {
      xx = p2.x;
      yy = p2.y;
    } else {
      xx = p1.x + param * C;
      yy = p1.y + param * D;
    }

    const dx = point.x - xx;
    const dy = point.y - yy;
    return Math.sqrt(dx * dx + dy * dy);
  };

  const saveShapes = async (): Promise<void> => {
    try {
      setIsLoading(true);
      setMessage("");

      const result = await cosmosService.saveCanvas(shapes, canvasId || undefined);

      if (result.success) {
        setCanvasId(result.canvasId);
        setMessage(`保存成功: ${result.shapesCount}個の図形を保存しました`);
      } else {
        throw new Error(result.error || "保存に失敗しました");
      }
    } catch (error) {
      console.error("Save error:", error);
      setMessage(
        `保存エラー: ${error instanceof Error ? error.message : "不明なエラー"}`
      );
    } finally {
      setIsLoading(false);
      setTimeout(() => setMessage(""), 3000);
    }
  };

  const loadShapes = async (loadCanvasId?: string): Promise<void> => {
    try {
      setIsLoading(true);
      setMessage("");

      const targetCanvasId = loadCanvasId || canvasId;
      if (!targetCanvasId) {
        setMessage("読み込むキャンバスIDを入力してください");
        return;
      }

      const result = await cosmosService.loadCanvas(targetCanvasId);

      if (result.success !== false) {
        setShapes(result.shapes || []);
        setCanvasId(result.canvasId);
        setSelectedShape(null);
        setMessage(`読み込み成功: ${result.shapesCount}個の図形を読み込みました`);
      } else {
        throw new Error(result.error || "指定されたキャンバスが見つかりません");
      }
    } catch (error) {
      console.error("Load error:", error);
      setMessage(
        `読み込みエラー: ${
          error instanceof Error ? error.message : "不明なエラー"
        }`
      );
    } finally {
      setIsLoading(false);
      setTimeout(() => setMessage(""), 3000);
    }
  };

  const clearCanvas = (): void => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
    setShapes([]);
    setSelectedShape(null);
    setMessage("キャンバスをクリアしました");
    setTimeout(() => setMessage(""), 2000);
  };

  const handleColorChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    setCurrentColor(e.target.value);
  };


  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h1" component="h1" align="center" gutterBottom>
        ペイントツール
      </Typography>

      <Paper sx={{ p: 3, mb: 3 }}>
        <Box sx={{ mb: 3 }}>
          <Typography variant="h6" component="label" sx={{ mb: 2, display: 'block' }}>
            ツール:
          </Typography>
          <ButtonGroup variant="contained" size="medium" sx={{ mb: 2 }}>
            <Button
              startIcon={<Brush />}
              onClick={() => setDrawMode("pen")}
              variant={drawMode === "pen" ? "contained" : "outlined"}
            >
              ペン
            </Button>
            <Button
              startIcon={<RectangleOutlined />}
              onClick={() => setDrawMode("rectangle")}
              variant={drawMode === "rectangle" ? "contained" : "outlined"}
            >
              矩形
            </Button>
            <Button
              startIcon={<RadioButtonUnchecked />}
              onClick={() => setDrawMode("circle")}
              variant={drawMode === "circle" ? "contained" : "outlined"}
            >
              円
            </Button>
            <Button
              startIcon={<Remove />}
              onClick={() => setDrawMode("line")}
              variant={drawMode === "line" ? "contained" : "outlined"}
            >
              直線
            </Button>
            <Button
              startIcon={<TouchApp />}
              onClick={() => setDrawMode("select")}
              variant={drawMode === "select" ? "contained" : "outlined"}
            >
              選択
            </Button>
          </ButtonGroup>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, flexWrap: 'wrap' }}>
          <Box>
            <Typography component="label" sx={{ mr: 1 }}>色:</Typography>
            <input
              type="color"
              value={currentColor}
              onChange={handleColorChange}
              style={{ width: 50, height: 40, border: 'none', borderRadius: 8, cursor: 'pointer' }}
            />
          </Box>

          <Box sx={{ minWidth: 200 }}>
            <Typography component="label" sx={{ mb: 1, display: 'block' }}>太さ: {lineWidth}px</Typography>
            <Slider
              value={lineWidth}
              onChange={(_, value) => setLineWidth(value as number)}
              min={1}
              max={20}
              step={1}
              valueLabelDisplay="auto"
            />
          </Box>

          <Button
            variant="contained"
            color="error"
            startIcon={<Clear />}
            onClick={clearCanvas}
          >
            クリア
          </Button>
        </Box>
      </Paper>

      <Paper sx={{ p: 3, mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap', mb: 2 }}>
          <TextField
            label="キャンバスID"
            value={canvasId}
            onChange={(e) => setCanvasId(e.target.value)}
            placeholder="読み込み用ID（保存時は自動生成）"
            sx={{ minWidth: 300 }}
            size="small"
          />

          <Button
            variant="contained"
            color="success"
            startIcon={isLoading ? <CircularProgress size={16} color="inherit" /> : <Save />}
            onClick={saveShapes}
            disabled={isLoading}
          >
            {isLoading ? "保存中..." : "保存"}
          </Button>

          <Button
            variant="contained"
            startIcon={isLoading ? <CircularProgress size={16} color="inherit" /> : <FileOpen />}
            onClick={() => loadShapes()}
            disabled={isLoading || !canvasId}
          >
            {isLoading ? "読み込み中..." : "読み込み"}
          </Button>
        </Box>

        {message && (
          <Alert
            severity={message.includes("エラー") ? "error" : "success"}
            sx={{ mb: 2 }}
          >
            {message}
          </Alert>
        )}
      </Paper>

      <Typography variant="body2" color="text.secondary" align="center" sx={{ mb: 2 }}>
        図形数: {shapes.length}個 | 選択中のツール:{" "}
        {drawMode === "pen"
          ? "ペン"
          : drawMode === "rectangle"
          ? "矩形"
          : drawMode === "circle"
          ? "円"
          : drawMode === "line"
          ? "直線"
          : "選択"}
      </Typography>

      <Box sx={{ display: 'flex', justifyContent: 'center' }}>
        <canvas
          ref={canvasRef}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={(e) => stopDrawing(e)}
          onMouseOut={() => stopDrawing()}
          style={{
            border: "2px solid #1976d2",
            borderRadius: "12px",
            cursor: drawMode === "select" ? "default" : "crosshair",
            backgroundColor: "white",
            boxShadow: "0 4px 12px rgba(25, 118, 210, 0.15)",
          }}
        />
      </Box>
    </Container>
  );
};

export default PaintCanvas;