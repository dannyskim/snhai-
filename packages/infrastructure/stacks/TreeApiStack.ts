import { StackContext, Api, Function, Bucket, Table } from "sst/constructs";

export function TreeApiStack({ stack }: StackContext) {
  // DynamoDB table for persistent tree storage
  const treeTable = new Table(stack, "TreeTable", {
    fields: {
      id: "number",
      parentId: "number",
    },
    primaryIndex: { partitionKey: "id" },
  });

  // Lambda functions with DynamoDB configuration
  const getTreesFunction = new Function(stack, "GetTreesFunction", {
    handler: "../backend/src/handlers.getTrees",
    runtime: "nodejs18.x",
    timeout: "30 seconds",
    environment: {
      NODE_ENV: "production",
      TABLE_NAME: treeTable.tableName,
    },
    bind: [treeTable],
  });

  const createNodeFunction = new Function(stack, "CreateNodeFunction", {
    handler: "../backend/src/handlers.createNode",
    runtime: "nodejs18.x",
    timeout: "30 seconds",
    environment: {
      NODE_ENV: "production",
      TABLE_NAME: treeTable.tableName,
    },
    bind: [treeTable],
  });

  const optionsFunction = new Function(stack, "OptionsFunction", {
    handler: "../backend/src/handlers.options",
    runtime: "nodejs18.x",
    timeout: "10 seconds",
  });

  // API Gateway
  const api = new Api(stack, "TreeApi", {
    routes: {
      "GET /api/tree": getTreesFunction,
      "POST /api/tree": createNodeFunction,
      "OPTIONS /api/tree": optionsFunction,
    },
    cors: {
      allowCredentials: false,
      allowOrigins: ["*"],
      allowHeaders: ["Content-Type", "X-Amz-Date", "Authorization", "X-Api-Key", "X-Amz-Security-Token"],
      allowMethods: ["GET", "POST", "OPTIONS"],
    },
  });

  // Frontend S3 Bucket (simple static hosting)
  const frontendBucket = new Bucket(stack, "TreeFrontend", {
    cdk: {
      bucket: {
        websiteIndexDocument: "index.html",
        websiteErrorDocument: "index.html",
        publicReadAccess: true,
        blockPublicAccess: {
          blockPublicAcls: false,
          blockPublicPolicy: false,
          ignorePublicAcls: false,
          restrictPublicBuckets: false,
        },
      },
    },
  });

  // Outputs
  stack.addOutputs({
    ApiEndpoint: api.url,
    FrontendBucket: frontendBucket.bucketName,
    FrontendUrl: `http://${frontendBucket.bucketName}.s3-website-${stack.region}.amazonaws.com`,
    TableName: treeTable.tableName,
  });

  return {
    api,
    frontendBucket,
    treeTable,
  };
}
