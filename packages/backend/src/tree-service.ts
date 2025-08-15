import { NeptunedataClient, ExecuteGremlinQueryCommand } from '@aws-sdk/client-neptunedata';
import { TreeNode, CreateNodeRequest, GremlinResponse } from './types';

export class TreeService {
  private neptuneClient: NeptunedataClient;
  private endpoint: string;

  constructor() {
    this.neptuneClient = new NeptunedataClient({
      region: process.env.AWS_REGION || 'us-east-1',
      endpoint: process.env.NEPTUNE_ENDPOINT
    });
    this.endpoint = process.env.NEPTUNE_ENDPOINT!;
  }

  async getAllTrees(): Promise<TreeNode[]> {
    try {
      // Get all root nodes (nodes without parents)
      const rootQuery = `
        g.V().hasLabel('node').not(__.in('parent')).valueMap(true)
      `;

      const command = new ExecuteGremlinQueryCommand({
        gremlinQuery: rootQuery
      });

      const response = await this.neptuneClient.send(command);
      const result = response.result as any;

      const rootNodes = result.data.map(this.mapVertexToNode);

      // Build the complete tree structure for each root
      const trees: TreeNode[] = [];
      for (const root of rootNodes) {
        const completeTree = await this.buildTreeRecursively(root.id);
        trees.push(completeTree);
      }

      return trees;
    } catch (error) {
      console.error('Error fetching trees:', error);
      throw new Error('Failed to fetch trees from database');
    }
  }

  async createNode(request: CreateNodeRequest): Promise<TreeNode> {
    try {
      // Generate a unique ID for the new node
      const nodeId = Date.now();

      // Create the vertex
      let createQuery = `
        g.addV('node')
         .property('nodeId', ${nodeId})
         .property('label', '${request.label}')
      `;

      // If parentId is provided, create the edge
      if (request.parentId) {
        // First verify parent exists
        const parentExistsQuery = `
          g.V().hasLabel('node').has('nodeId', ${request.parentId}).count()
        `;

        const parentCheckCommand = new ExecuteGremlinQueryCommand({
          gremlinQuery: parentExistsQuery
        });

        const parentResponse = await this.neptuneClient.send(parentCheckCommand);
        const parentResult = parentResponse.result as any;

        if (parentResult.data[0] === 0) {
          throw new Error(`Parent node with ID ${request.parentId} not found`);
        }

        // Create node and connect to parent
        createQuery = `
          g.addV('node')
           .property('nodeId', ${nodeId})
           .property('label', '${request.label}')
           .as('child')
           .V().hasLabel('node').has('nodeId', ${request.parentId})
           .addE('parent').to('child')
           .select('child')
           .valueMap(true)
        `;
      } else {
        createQuery += '.valueMap(true)';
      }

      const command = new ExecuteGremlinQueryCommand({
        gremlinQuery: createQuery
      });

      const response = await this.neptuneClient.send(command);
      const result = response.result as any;

      const newNode = this.mapVertexToNode(result.data[0]);
      newNode.parentId = request.parentId;
      newNode.children = [];

      return newNode;
    } catch (error) {
      console.error('Error creating node:', error);
      throw error;
    }
  }

  private async buildTreeRecursively(nodeId: number): Promise<TreeNode> {
    // Get the node and its direct children
    const query = `
      g.V().hasLabel('node').has('nodeId', ${nodeId})
       .as('parent')
       .optional(
         __.out('parent').hasLabel('node').valueMap(true)
       )
       .path()
       .by(valueMap(true))
    `;

    const command = new ExecuteGremlinQueryCommand({
      gremlinQuery: query
    });

    const response = await this.neptuneClient.send(command);
    const result = response.result as any;

    if (result.data.length === 0) {
      throw new Error(`Node with ID ${nodeId} not found`);
    }

    const nodeData = result.data[0];
    const node = this.mapVertexToNode(nodeData.objects[0]);

    // Get children recursively
    const childrenQuery = `
      g.V().hasLabel('node').has('nodeId', ${nodeId})
       .out('parent')
       .hasLabel('node')
       .valueMap(true)
    `;

    const childrenCommand = new ExecuteGremlinQueryCommand({
      gremlinQuery: childrenQuery
    });

    const childrenResponse = await this.neptuneClient.send(childrenCommand);
    const childrenResult = childrenResponse.result as any;

    const children: TreeNode[] = [];
    for (const childData of childrenResult.data) {
      const childNode = this.mapVertexToNode(childData);
      const completeChild = await this.buildTreeRecursively(childNode.id);
      children.push(completeChild);
    }

    node.children = children;
    return node;
  }

  private mapVertexToNode(vertex: any): TreeNode {
    return {
      id: vertex.nodeId[0].value || vertex.nodeId,
      label: vertex.label[0].value || vertex.label,
      children: []
    };
  }

  async initializeDatabase(): Promise<void> {
    try {
      // Check if we already have any nodes
      const countQuery = 'g.V().hasLabel(\'node\').count()';

      const command = new ExecuteGremlinQueryCommand({
        gremlinQuery: countQuery
      });

      const response = await this.neptuneClient.send(command);
      const result = response.result as any;

      if (result.data[0] > 0) {
        return; // Database already has data
      }

      // Create initial sample data
      const initQuery = `
        g.addV('node').property('nodeId', 1).property('label', 'root').as('root')
         .addV('node').property('nodeId', 3).property('label', 'bear').as('bear')
         .addV('node').property('nodeId', 4).property('label', 'cat').as('cat')
         .addV('node').property('nodeId', 7).property('label', 'frog').as('frog')
         .addE('parent').from('root').to('bear')
         .addE('parent').from('root').to('frog')
         .addE('parent').from('bear').to('cat')
      `;

      const initCommand = new ExecuteGremlinQueryCommand({
        gremlinQuery: initQuery
      });

      await this.neptuneClient.send(initCommand);
      console.log('Database initialized with sample data');
    } catch (error) {
      console.error('Error initializing database:', error);
      // Don't throw here as this is optional initialization
    }
  }
}
