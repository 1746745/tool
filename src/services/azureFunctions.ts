import axios from 'axios';

const AZURE_FUNCTIONS_BASE_URL = process.env.REACT_APP_AZURE_FUNCTIONS_URL || 'http://localhost:7071/api';

export interface Area {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  equipment: Equipment[];
  floorMapId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Equipment {
  id: string;
  name: string;
  type: string;
  description: string;
  areaId: string;
  createdAt: string;
  updatedAt: string;
}

export interface FloorMap {
  id: string;
  name: string;
  imageUrl: string;
  width: number;
  height: number;
  areas: Area[];
  createdAt: string;
  updatedAt: string;
}

class AzureFunctionsService {
  private async makeRequest<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    try {
      const response = await fetch(`${AZURE_FUNCTIONS_BASE_URL}${endpoint}`, {
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
        ...options,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Azure Functions request failed:', error);
      throw error;
    }
  }

  // Floor Map operations
  async createFloorMap(floorMap: Omit<FloorMap, 'id' | 'createdAt' | 'updatedAt' | 'areas'>): Promise<FloorMap> {
    return this.makeRequest<FloorMap>('/floormap', {
      method: 'POST',
      body: JSON.stringify(floorMap),
    });
  }

  async getFloorMaps(): Promise<FloorMap[]> {
    return this.makeRequest<FloorMap[]>('/floormap');
  }

  async getFloorMap(id: string): Promise<FloorMap> {
    return this.makeRequest<FloorMap>(`/floormap/${id}`);
  }

  async updateFloorMap(id: string, floorMap: Partial<FloorMap>): Promise<FloorMap> {
    return this.makeRequest<FloorMap>(`/floormap/${id}`, {
      method: 'PUT',
      body: JSON.stringify(floorMap),
    });
  }

  async deleteFloorMap(id: string): Promise<void> {
    return this.makeRequest<void>(`/floormap/${id}`, {
      method: 'DELETE',
    });
  }

  // Area operations
  async createArea(area: Omit<Area, 'id' | 'createdAt' | 'updatedAt' | 'equipment'>): Promise<Area> {
    return this.makeRequest<Area>('/area', {
      method: 'POST',
      body: JSON.stringify(area),
    });
  }

  async getAreas(floorMapId: string): Promise<Area[]> {
    return this.makeRequest<Area[]>(`/area?floorMapId=${floorMapId}`);
  }

  async getArea(id: string): Promise<Area> {
    return this.makeRequest<Area>(`/area/${id}`);
  }

  async updateArea(id: string, area: Partial<Area>): Promise<Area> {
    return this.makeRequest<Area>(`/area/${id}`, {
      method: 'PUT',
      body: JSON.stringify(area),
    });
  }

  async deleteArea(id: string): Promise<void> {
    return this.makeRequest<void>(`/area/${id}`, {
      method: 'DELETE',
    });
  }

  // Equipment operations
  async createEquipment(equipment: Omit<Equipment, 'id' | 'createdAt' | 'updatedAt'>): Promise<Equipment> {
    return this.makeRequest<Equipment>('/equipment', {
      method: 'POST',
      body: JSON.stringify(equipment),
    });
  }

  async getEquipment(areaId: string): Promise<Equipment[]> {
    return this.makeRequest<Equipment[]>(`/equipment?areaId=${areaId}`);
  }

  async updateEquipment(id: string, equipment: Partial<Equipment>): Promise<Equipment> {
    return this.makeRequest<Equipment>(`/equipment/${id}`, {
      method: 'PUT',
      body: JSON.stringify(equipment),
    });
  }

  async deleteEquipment(id: string): Promise<void> {
    return this.makeRequest<void>(`/equipment/${id}`, {
      method: 'DELETE',
    });
  }
}

export const azureFunctionsService = new AzureFunctionsService();