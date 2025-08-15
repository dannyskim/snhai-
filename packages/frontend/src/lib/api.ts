export interface TreeNode {
  id: number;
  label: string;
  children: TreeNode[];
  parentId?: number;
}

export interface CreateNodeRequest {
  label: string;
  parentId?: number;
}

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const treeApi = {
  async getTrees(): Promise<TreeNode[]> {
    const response = await fetch(`${API_BASE_URL}/api/tree`);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return response.json();
  },

  async createNode(request: CreateNodeRequest): Promise<TreeNode> {
    const response = await fetch(`${API_BASE_URL}/api/tree`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || `HTTP error! status: ${response.status}`);
    }

    return response.json();
  },
};
