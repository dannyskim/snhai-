import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, ScanCommand, PutCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";
import { TreeNode, CreateNodeRequest } from './types';

export class DynamoTreeService {
  private client: DynamoDBDocumentClient;
  private tableName: string;

  constructor() {
    const dynamoClient = new DynamoDBClient({});
    this.client = DynamoDBDocumentClient.from(dynamoClient);
    this.tableName = process.env.TABLE_NAME || 'TreeTable';
  }

  async initializeDatabase(): Promise<void> {
    // Check if we have any data, if not, create initial tree from instructions document
    try {
      const result = await this.client.send(new ScanCommand({
        TableName: this.tableName,
        Limit: 1,
      }));

      if (!result.Items || result.Items.length === 0) {
        // Create initial tree structure
        const initialNodes = [
          { id: 1, label: "root", parentId: null },
          { id: 3, label: "bear", parentId: 1 },
          { id: 4, label: "cat", parentId: 3 },
          { id: 7, label: "frog", parentId: 1 },
        ];

        for (const node of initialNodes) {
          await this.client.send(new PutCommand({
            TableName: this.tableName,
            Item: node,
          }));
        }
      }
    } catch (error) {
      console.error('Error initializing database:', error);
      throw error;
    }
  }

  async getAllTrees(): Promise<TreeNode[]> {
    try {
      // Get all nodes from DynamoDB
      const result = await this.client.send(new ScanCommand({
        TableName: this.tableName,
      }));

      if (!result.Items) {
        return [];
      }

      // Convert flat list to tree structure
      const nodeMap = new Map<number, TreeNode>();
      const roots: TreeNode[] = [];

      // First pass: create all nodes
      for (const item of result.Items) {
        const node: TreeNode = {
          id: item.id,
          label: item.label,
          children: [],
          parentId: item.parentId,
        };
        nodeMap.set(item.id, node);
      }

      // Second pass: build tree structure
      for (const node of nodeMap.values()) {
        if (node.parentId === null || node.parentId === undefined) {
          roots.push(node);
        } else {
          const parent = nodeMap.get(node.parentId);
          if (parent) {
            parent.children.push(node);
          }
        }
      }

      return roots;
    } catch (error) {
      console.error('Error getting all trees:', error);
      throw error;
    }
  }

  async createNode(request: CreateNodeRequest): Promise<TreeNode> {
    try {
      const timestamp = Date.now();
      const randomSuffix = Math.floor(Math.random() * 1000);
      const newId = parseInt(`${timestamp}${randomSuffix}`.slice(-9));

      // If parentId is provided, verify parent exists
      if (request.parentId) {
        const parentResult = await this.client.send(new QueryCommand({
          TableName: this.tableName,
          KeyConditionExpression: 'id = :id',
          ExpressionAttributeValues: {
            ':id': request.parentId,
          },
        }));

        if (!parentResult.Items || parentResult.Items.length === 0) {
          throw new Error(`Parent node with ID ${request.parentId} not found`);
        }
      }

      const newNode = {
        id: newId,
        label: request.label,
        parentId: request.parentId || null,
      };

      // Save to DynamoDB
      await this.client.send(new PutCommand({
        TableName: this.tableName,
        Item: newNode,
      }));

      // Return the node in the expected format
      return {
        id: newNode.id,
        label: newNode.label,
        children: [],
        parentId: newNode.parentId || undefined,
      };
    } catch (error) {
      console.error('Error creating node:', error);
      throw error;
    }
  }
}
