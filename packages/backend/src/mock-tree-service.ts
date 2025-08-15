import { TreeNode, CreateNodeRequest } from './types';

// Simple in-memory store for testing (replace with Neptune in production)
let treeStore: TreeNode[] = [
  {
    id: 1,
    label: "root",
    children: [
      {
        id: 3,
        label: "bear",
        children: [
          {
            id: 4,
            label: "cat",
            children: []
          }
        ]
      },
      {
        id: 7,
        label: "frog",
        children: []
      }
    ]
  }
];

let nextId = 8;

export class MockTreeService {
  async getAllTrees(): Promise<TreeNode[]> {
    return JSON.parse(JSON.stringify(treeStore)); // Deep clone
  }

  async createNode(request: CreateNodeRequest): Promise<TreeNode> {
    const newNode: TreeNode = {
      id: nextId++,
      label: request.label,
      children: [],
      parentId: request.parentId
    };

    if (request.parentId) {
      const parent = this.findNodeById(request.parentId);
      if (!parent) {
        throw new Error(`Parent node with ID ${request.parentId} not found`);
      }
      parent.children.push(newNode);
    } else {
      // Root node
      treeStore.push(newNode);
    }

    return newNode;
  }

  private findNodeById(id: number): TreeNode | null {
    for (const tree of treeStore) {
      const found = this.searchNode(tree, id);
      if (found) return found;
    }
    return null;
  }

  private searchNode(node: TreeNode, id: number): TreeNode | null {
    if (node.id === id) return node;
    for (const child of node.children) {
      const found = this.searchNode(child, id);
      if (found) return found;
    }
    return null;
  }

  async initializeDatabase(): Promise<void> {
    // Already initialized with sample data
  }
}
