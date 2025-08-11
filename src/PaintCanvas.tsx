import React, { useRef, useEffect, useState, MouseEvent } from "react";
import { cosmosService } from './services/cosmosClient.ts';

type DrawMode = "pen" | "rectangle" | "circle" | "line" | "select";

interface Point {
  x: number;
  y: number;
}

interface Shape {
  id: string;
  type: "rectangle" | "circle" | "line";
  start: Point;
  end: Point;
  color: string;
  lineWidth: number;
  selected?: boolean;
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
    }

    context.stroke();

    if (shape.selected) {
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
      const context = canvas.getContext("2d");
      if (!context) return;

      context.strokeStyle = currentColor;
      context.lineWidth = lineWidth;
      context.beginPath();
      context.moveTo(x, y);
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
      const newStartX = currentPoint.x - dragOffset.x;
      const newStartY = currentPoint.y - dragOffset.y;
      const width = selectedShape.end.x - selectedShape.start.x;
      const height = selectedShape.end.y - selectedShape.start.y;

      const updatedShape = {
        ...selectedShape,
        start: { x: newStartX, y: newStartY },
        end: { x: newStartX + width, y: newStartY + height },
      };

      setShapes((prev) =>
        prev.map((s) => (s.id === selectedShape.id ? updatedShape : s))
      );
      setSelectedShape(updatedShape);
      return;
    }

    if (!isDrawing) return;

    if (drawMode === "pen") {
      const context = canvas.getContext("2d");
      if (!context) return;

      context.lineTo(x, y);
      context.stroke();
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

    if (drawMode !== "pen" && startPoint && e) {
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
    return null;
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

  const handleLineWidthChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ): void => {
    setLineWidth(parseInt(e.target.value));
  };

  return (
    <div style={{ textAlign: "center", padding: "20px" }}>
      <h1>ペイントツール</h1>

      <div style={{ marginBottom: "20px" }}>
        <div style={{ marginBottom: "10px" }}>
          <label style={{ marginRight: "10px" }}>ツール:</label>
          {(["pen", "rectangle", "circle", "line", "select"] as DrawMode[]).map(
            (mode) => (
              <button
                key={mode}
                onClick={() => setDrawMode(mode)}
                style={{
                  marginRight: "5px",
                  padding: "5px 10px",
                  backgroundColor: drawMode === mode ? "#007bff" : "#f8f9fa",
                  color: drawMode === mode ? "white" : "#333",
                  border: "1px solid #ccc",
                  borderRadius: "3px",
                  cursor: "pointer",
                }}
              >
                {mode === "pen"
                  ? "ペン"
                  : mode === "rectangle"
                  ? "矩形"
                  : mode === "circle"
                  ? "円"
                  : mode === "line"
                  ? "直線"
                  : "選択"}
              </button>
            )
          )}
        </div>

        <label style={{ marginRight: "10px" }}>
          色:
          <input
            type="color"
            value={currentColor}
            onChange={handleColorChange}
            style={{ marginLeft: "5px" }}
          />
        </label>

        <label style={{ marginRight: "10px" }}>
          太さ:
          <input
            type="range"
            min="1"
            max="20"
            value={lineWidth}
            onChange={handleLineWidthChange}
            style={{ marginLeft: "5px" }}
          />
          <span style={{ marginLeft: "5px" }}>{lineWidth}px</span>
        </label>

        <button
          onClick={clearCanvas}
          style={{
            marginLeft: "10px",
            padding: "5px 10px",
            backgroundColor: "#ff4444",
            color: "white",
            border: "none",
            borderRadius: "3px",
            cursor: "pointer",
          }}
        >
          クリア
        </button>
      </div>

      <div style={{ marginBottom: "20px" }}>
        <label style={{ marginRight: "10px" }}>
          キャンバスID:
          <input
            type="text"
            value={canvasId}
            onChange={(e) => setCanvasId(e.target.value)}
            placeholder="読み込み用ID（保存時は自動生成）"
            style={{
              marginLeft: "5px",
              padding: "5px",
              width: "300px",
              border: "1px solid #ccc",
              borderRadius: "3px",
            }}
          />
        </label>

        <button
          onClick={saveShapes}
          disabled={isLoading}
          style={{
            marginLeft: "10px",
            padding: "5px 15px",
            backgroundColor: isLoading ? "#ccc" : "#28a745",
            color: "white",
            border: "none",
            borderRadius: "3px",
            cursor: isLoading ? "not-allowed" : "pointer",
          }}
        >
          {isLoading ? "保存中..." : "保存"}
        </button>

        <button
          onClick={() => loadShapes()}
          disabled={isLoading || !canvasId}
          style={{
            marginLeft: "5px",
            padding: "5px 15px",
            backgroundColor: isLoading || !canvasId ? "#ccc" : "#007bff",
            color: "white",
            border: "none",
            borderRadius: "3px",
            cursor: isLoading || !canvasId ? "not-allowed" : "pointer",
          }}
        >
          {isLoading ? "読み込み中..." : "読み込み"}
        </button>

        {message && (
          <div
            style={{
              marginLeft: "10px",
              display: "inline-block",
              padding: "5px 10px",
              backgroundColor: message.includes("エラー")
                ? "#f8d7da"
                : "#d4edda",
              color: message.includes("エラー") ? "#721c24" : "#155724",
              border: `1px solid ${
                message.includes("エラー") ? "#f5c6cb" : "#c3e6cb"
              }`,
              borderRadius: "3px",
              fontSize: "14px",
            }}
          >
            {message}
          </div>
        )}
      </div>

      <div style={{ marginBottom: "10px", fontSize: "14px", color: "#666" }}>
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
      </div>

      <canvas
        ref={canvasRef}
        onMouseDown={startDrawing}
        onMouseMove={draw}
        onMouseUp={(e) => stopDrawing(e)}
        onMouseOut={() => stopDrawing()}
        style={{
          border: "2px solid #333",
          cursor: drawMode === "select" ? "default" : "crosshair",
          backgroundColor: "white",
        }}
      />
    </div>
  );
};

export default PaintCanvas;
