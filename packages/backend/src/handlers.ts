import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { TreeService } from './tree-service';
import { MockTreeService } from './mock-tree-service';
import { DynamoTreeService } from './dynamo-tree-service';
import { CreateNodeRequest } from './types';

// Use DynamoTreeService if TABLE_NAME is set, otherwise use MockTreeService
const usesDynamo = process.env.TABLE_NAME && process.env.NODE_ENV === 'production';
const treeService = usesDynamo ? new DynamoTreeService() : new MockTreeService();

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Content-Type': 'application/json'
};

export const getTrees = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    // Initialize database if needed
    await treeService.initializeDatabase();

    const trees = await treeService.getAllTrees();

    return {
      statusCode: 200,
      headers: corsHeaders,
      body: JSON.stringify(trees)
    };
  } catch (error) {
    console.error('Error in getTrees:', error);

    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      })
    };
  }
};

export const createNode = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    if (!event.body) {
      return {
        statusCode: 400,
        headers: corsHeaders,
        body: JSON.stringify({ error: 'Request body is required' })
      };
    }

    const request: CreateNodeRequest = JSON.parse(event.body);

    // Validate request
    if (!request.label || typeof request.label !== 'string') {
      return {
        statusCode: 400,
        headers: corsHeaders,
        body: JSON.stringify({ error: 'Label is required and must be a string' })
      };
    }

    if (request.parentId !== undefined && (typeof request.parentId !== 'number' || request.parentId <= 0)) {
      return {
        statusCode: 400,
        headers: corsHeaders,
        body: JSON.stringify({ error: 'Parent ID must be a positive number' })
      };
    }

    const newNode = await treeService.createNode(request);

    return {
      statusCode: 201,
      headers: corsHeaders,
      body: JSON.stringify(newNode)
    };
  } catch (error) {
    console.error('Error in createNode:', error);

    const statusCode = error instanceof Error && error.message.includes('not found') ? 404 : 500;

    return {
      statusCode,
      headers: corsHeaders,
      body: JSON.stringify({
        error: statusCode === 404 ? 'Not found' : 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      })
    };
  }
};

export const options = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  return {
    statusCode: 200,
    headers: corsHeaders,
    body: ''
  };
};
