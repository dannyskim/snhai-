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

export interface ApiResponse<T> {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

export interface GremlinResponse {
  result: {
    data: any;
  };
}
