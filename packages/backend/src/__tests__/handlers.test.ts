import { getTrees, createNode } from '../handlers';
import { APIGatewayProxyEvent } from 'aws-lambda';

describe('Tree API Handlers', () => {
  const mockEvent = {
    httpMethod: 'GET',
    path: '/api/tree',
    headers: {},
    multiValueHeaders: {},
    queryStringParameters: null,
    multiValueQueryStringParameters: null,
    pathParameters: null,
    stageVariables: null,
    requestContext: {} as any,
    resource: '',
    isBase64Encoded: false
  } as APIGatewayProxyEvent;

  describe('getTrees', () => {
    it('should return trees successfully', async () => {
      const result = await getTrees(mockEvent);

      expect(result.statusCode).toBe(200);
      expect(result.headers!['Content-Type']).toBe('application/json');
      expect(result.headers!['Access-Control-Allow-Origin']).toBe('*');

      const body = JSON.parse(result.body);
      expect(Array.isArray(body)).toBe(true);
      expect(body.length).toBeGreaterThan(0);
      expect(body[0]).toHaveProperty('id');
      expect(body[0]).toHaveProperty('label');
      expect(body[0]).toHaveProperty('children');
    });
  });

  describe('createNode', () => {
    it('should create a new node successfully', async () => {
      const createEvent = {
        ...mockEvent,
        httpMethod: 'POST',
        body: JSON.stringify({
          label: 'new node',
          parentId: 1
        })
      };

      const result = await createNode(createEvent);

      expect(result.statusCode).toBe(201);
      expect(result.headers!['Content-Type']).toBe('application/json');

      const body = JSON.parse(result.body);
      expect(body).toHaveProperty('id');
      expect(body).toHaveProperty('label', 'new node');
      expect(body).toHaveProperty('parentId', 1);
    });

    it('should create a root node when no parent is specified', async () => {
      const createEvent = {
        ...mockEvent,
        httpMethod: 'POST',
        body: JSON.stringify({
          label: 'root node'
        })
      };

      const result = await createNode(createEvent);

      expect(result.statusCode).toBe(201);
      const body = JSON.parse(result.body);
      expect(body).toHaveProperty('label', 'root node');
      expect(body.parentId).toBeUndefined();
    });

    it('should return 400 for missing body', async () => {
      const createEvent = {
        ...mockEvent,
        httpMethod: 'POST',
        body: null
      };

      const result = await createNode(createEvent);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body).toHaveProperty('error');
    });

    it('should return 400 for invalid label', async () => {
      const createEvent = {
        ...mockEvent,
        httpMethod: 'POST',
        body: JSON.stringify({
          parentId: 1
        })
      };

      const result = await createNode(createEvent);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error).toContain('Label is required');
    });

    it('should return 400 for invalid parent ID', async () => {
      const createEvent = {
        ...mockEvent,
        httpMethod: 'POST',
        body: JSON.stringify({
          label: 'test',
          parentId: -1
        })
      };

      const result = await createNode(createEvent);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error).toContain('Parent ID must be a positive number');
    });

    it('should return 404 for non-existent parent', async () => {
      const createEvent = {
        ...mockEvent,
        httpMethod: 'POST',
        body: JSON.stringify({
          label: 'test',
          parentId: 999
        })
      };

      const result = await createNode(createEvent);

      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.error).toBe('Not found');
    });
  });
});
