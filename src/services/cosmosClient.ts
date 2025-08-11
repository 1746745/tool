import { CosmosClient, Database, Container } from '@azure/cosmos';
import { cosmosConfig } from './cosmosConfig.ts';

export interface CanvasData {
  id: string;
  canvasId: string;
  shapes: Shape[];
  createdAt: Date;
  updatedAt: Date;
  partitionKey: string;
}

export interface Shape {
  id: string;
  type: "rectangle" | "circle" | "line";
  start: { x: number; y: number };
  end: { x: number; y: number };
  color: string;
  lineWidth: number;
  selected?: boolean;
}

class CosmosService {
  private client: CosmosClient;
  private database: Database | null = null;
  private container: Container | null = null;
  private initialized: boolean = false;

  constructor() {
    this.client = new CosmosClient({
      endpoint: cosmosConfig.endpoint,
      key: cosmosConfig.key,
    });
  }

  private async initialize(): Promise<void> {
    if (this.initialized) return;

    try {
      // Create database if not exists
      const { database } = await this.client.databases.createIfNotExists({
        id: cosmosConfig.databaseId,
      });
      this.database = database;

      // Create container if not exists
      const { container } = await this.database.containers.createIfNotExists({
        id: cosmosConfig.containerId,
        partitionKey: { paths: ["/partitionKey"] },
      });
      this.container = container;

      this.initialized = true;
    } catch (error) {
      console.error('Failed to initialize Cosmos DB:', error);
      throw new Error('CosmosDB initialization failed');
    }
  }

  async saveCanvas(shapes: Shape[], canvasId?: string): Promise<{ success: boolean; canvasId: string; shapesCount: number; error?: string }> {
    try {
      await this.initialize();
      
      const id = canvasId || this.generateCanvasId();
      const partitionKey = `canvas_${id}`;
      
      const now = new Date();
      const canvasData: CanvasData = {
        id: id,
        canvasId: id,
        shapes: shapes,
        createdAt: now,
        updatedAt: now,
        partitionKey: partitionKey
      };

      if (canvasId && this.container) {
        // Update existing canvas
        await this.container.item(id, partitionKey).replace(canvasData);
      } else if (this.container) {
        // Create new canvas
        await this.container.items.create(canvasData);
      } else {
        throw new Error('Container not initialized');
      }

      return {
        success: true,
        canvasId: id,
        shapesCount: shapes.length
      };
    } catch (error) {
      console.error('Save canvas error:', error);
      return {
        success: false,
        canvasId: canvasId || '',
        shapesCount: 0,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  async loadCanvas(canvasId: string): Promise<{ shapes: Shape[]; canvasId: string; shapesCount: number; success?: boolean; error?: string }> {
    try {
      await this.initialize();
      
      if (!this.container) {
        throw new Error('Container not initialized');
      }
      
      const partitionKey = `canvas_${canvasId}`;
      const { resource: canvasData } = await this.container.item(canvasId, partitionKey).read<CanvasData>();
      
      if (!canvasData) {
        throw new Error('Canvas not found');
      }

      return {
        shapes: canvasData.shapes || [],
        canvasId: canvasData.canvasId,
        shapesCount: canvasData.shapes?.length || 0,
        success: true
      };
    } catch (error) {
      console.error('Load canvas error:', error);
      return {
        shapes: [],
        canvasId: '',
        shapesCount: 0,
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  async listCanvases(): Promise<{ canvases: Array<{ id: string; shapesCount: number; updatedAt: Date }>; error?: string }> {
    try {
      await this.initialize();
      
      if (!this.container) {
        throw new Error('Container not initialized');
      }
      
      const query = "SELECT c.id, c.canvasId, c.updatedAt, ARRAY_LENGTH(c.shapes) as shapesCount FROM c ORDER BY c.updatedAt DESC";
      const { resources: canvases } = await this.container.items.query(query).fetchAll();
      
      return {
        canvases: canvases.map((canvas: any) => ({
          id: canvas.canvasId,
          shapesCount: canvas.shapesCount || 0,
          updatedAt: new Date(canvas.updatedAt)
        }))
      };
    } catch (error) {
      console.error('List canvases error:', error);
      return {
        canvases: [],
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  private generateCanvasId(): string {
    return Date.now().toString() + Math.random().toString(36).substr(2, 9);
  }
}

export const cosmosService = new CosmosService();