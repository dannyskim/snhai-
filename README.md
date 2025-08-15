# Tree API Project for SNH AI

**NOTE:** I'm currently going through account validation with AWS to allow me to use CloudFront distributions, so the S3 hosted frontend is currently only accessible via HTTP and not HTTPS.

A full-stack TypeScript application for managing hierarchical tree data structures, built with React frontend, AWS Lambda backend, and AWS DynamoDB for persistent storage.

## Live Resources

- **API Endpoint**: https://3f0g1hphre.execute-api.us-east-1.amazonaws.com
- **Frontend URL**: http://danielk-snhai-tree-api-tr-treefrontendbucket6971b9-8jonkvhosi0y.s3-website-us-east-1.amazonaws.com
- **DynamoDB Table**: danielk-snhai-tree-api-TreeTable

## Implementation Status

- TypeScript monorepo with pnpm workspace for both frontend, backend and infra.
- React frontend with shadcn/ui components deployed to S3 as a static site (low-cost)
- AWS Lambda backend with TypeScript deployed via SST
- DynamoDB persistent storage for tree data
- Complete API handlers for GET/POST /api/tree
- Test suite (7 passing tests)
- Production-ready CORS configuration

## Architecture Overview

**Persistence Strategy**: This implementation uses DynamoDB for tree data persistence. While DynamoDB may not be the optimal choice for complex graph operations (AWS Neptune would be better for large-scale graph operations), it provides excellent performance and cost-effectiveness for this use case with simpler tree structures.

**Infrastructure**: Fully serverless architecture using AWS Lambda, API Gateway, DynamoDB, and S3 static hosting, all managed through SST v2 Infrastructure as Code.

## Project Structure

```
snhai-tree-api/
├── packages/
│   ├── backend/          # Lambda functions and business logic
│   │   ├── src/
│   │   │   ├── handlers.ts              # API Gateway handlers
│   │   │   ├── tree-service.ts          # Neptune database service (unused)
│   │   │   ├── mock-tree-service.ts     # In-memory service for local dev
│   │   │   ├── dynamo-tree-service.ts   # DynamoDB persistence service
│   │   │   ├── types.ts                 # TypeScript type definitions
│   │   │   └── __tests__/               # Unit tests
│   │   └── package.json
│   ├── frontend/         # React application
│   │   ├── src/
│   │   │   ├── components/       # UI components (shadcn/ui)
│   │   │   ├── lib/              # Utilities and API client
│   │   │   ├── App.tsx           # Main application component
│   │   │   └── main.tsx          # Application entry point
│   │   └── package.json
│   └── infrastructure/   # SST configuration
│       ├── stacks/
│       │   └── TreeApiStack.ts   # AWS infrastructure definition
│       ├── sst.config.ts         # SST configuration
│       └── package.json
├── package.json          # Root package.json with workspace config
└── README.md
```

## API Endpoints

### GET /api/tree
Returns an array of all trees in the database with persistent storage.

**Live URL**: https://3f0g1hphre.execute-api.us-east-1.amazonaws.com/api/tree

**Response Example:**
```json
[
  {
    "id": 1,
    "label": "root",
    "parentId": null,
    "children": [
      {
        "id": 3,
        "label": "bear",
        "parentId": 1,
        "children": [
          {
            "id": 4,
            "label": "cat",
            "parentId": 3,
            "children": []
          }
        ]
      },
      {
        "id": 7,
        "label": "frog",
        "parentId": 1,
        "children": []
      }
    ]
  }
]
```

### POST /api/tree
Creates a new node and persists it to DynamoDB, attaching it to the specified parent node.

**Live URL**: https://3f0g1hphre.execute-api.us-east-1.amazonaws.com/api/tree

**Request Body:**
```json
{
  "label": "new child node",
  "parentId": 4
}
```

**Response:**
```json
{
  "id": 565741270,
  "label": "new child node",
  "children": [],
  "parentId": 4
}
```

**Note**: IDs are generated using timestamp + random suffix for uniqueness.

## Prerequisites

- Node.js (v18 or later)
- pnpm (v8 or later)
- AWS CLI configured with appropriate credentials, currently using a personal account
- AWS account with permissions to create DynamoDB, Lambda, API Gateway, and S3 resources

## Quick Start

### Try the Live Application
- **Frontend**: Visit http://danielk-snhai-tree-api-tr-treefrontendbucket6971b9-8jonkvhosi0y.s3-website-us-east-1.amazonaws.com
- **API**: Test at https://3f0g1hphre.execute-api.us-east-1.amazonaws.com/api/tree

### Local Development

1. **Clone and install:**
   ```bash
   git clone <repository-url>
   cd snhai-tree-api
   pnpm install
   ```

2. **Run tests:**
   ```bash
   cd packages/backend
   pnpm test
   ```

3. **Start frontend locally:**
   ```bash
   cd packages/frontend
   pnpm run dev
   ```
   Frontend will connect to the live AWS API by default.

## AWS Deployment

The application is already deployed and running, but you can deploy your own instance:

### Full Automated Deployment
```bash
cd packages/infrastructure
npm run deploy    # Deploys backend + automatically builds and syncs frontend
```

### Individual Component Deployment

1. **Configure AWS credentials:**
   ```bash
   aws configure
   ```

2. **Backend & Infrastructure Only:**
   ```bash
   cd packages/infrastructure
   npm run dev    # Local development
   sst deploy      # Backend deployment only
   ```

3. **Frontend Only:**
   ```bash
   cd packages/infrastructure
   npm run deploy-frontend  # Builds frontend and syncs to S3
   ```

The automated deployment:
1. Deploys/updates AWS infrastructure (Lambda, API Gateway, DynamoDB, S3)
2. Builds the React frontend with production optimizations
3. Automatically syncs built files to the S3 bucket
4. Provides the live frontend URL

**Deployment outputs:**
- API Gateway endpoint URL
- S3 bucket name for frontend hosting
- DynamoDB table name
- Frontend website URL

## Testing

### Backend Tests
```bash
cd packages/backend
pnpm test
```

All 7 tests should pass, covering:
- API endpoint functionality
- Tree data structure operations
- Error handling
- CORS configuration

### Testing Live API
```bash
# Get all trees
curl https://3f0g1hphre.execute-api.us-east-1.amazonaws.com/api/tree

# Create a new node
curl -X POST https://3f0g1hphre.execute-api.us-east-1.amazonaws.com/api/tree \
  -H "Content-Type: application/json" \
  -d '{"label": "Test Node", "parentId": 1}'
```

## Infrastructure Details

### AWS DynamoDB Configuration
- **Table Name**: danielk-snhai-tree-api-TreeTable
- **Primary Key**: id (number)
- **Billing**: On-demand pricing
- **Persistence**: All tree nodes stored with parent-child relationships
- **Initialization**: Automatically creates initial tree structure on first deployment

### Lambda Functions
- **Runtime**: Node.js 18.x
- **Memory**: 128 MB (configurable)
- **Timeout**: 30 seconds for API operations
- **Environment**: Production environment with DynamoDB table access
- **Permissions**: Read/write access to DynamoDB table

### API Gateway
- **Type**: HTTP API (AWS API Gateway v2)
- **CORS**: Configured for cross-origin requests (`Access-Control-Allow-Origin: *`)
- **Routes**: GET and POST /api/tree, OPTIONS for CORS preflight
- **SSL**: HTTPS enabled by default

### S3 Static Website Hosting
- **Frontend Hosting**: S3 bucket with static website configuration
- **Public Access**: Configured for public read access
- **Build**: Vite production build with API URL injection
- **CORS**: Compatible with API Gateway CORS settings

## Environment Variables

### Backend Lambda Functions
- `NODE_ENV`: Set to "production" for deployed functions
- `TABLE_NAME`: DynamoDB table name (auto-configured by SST)
- `AWS_REGION`: AWS region (auto-configured)

### Frontend
- `VITE_API_URL`: API Gateway endpoint URL
  - Development: Set in `.env` file
  - Production: Set in `.env.production` file

### Service Selection Logic
The backend automatically selects the appropriate service:
- **DynamoTreeService**: Used when `TABLE_NAME` is set and `NODE_ENV=production`
- **MockTreeService**: Used for local development and testing

## Data Persistence

### DynamoDB Schema
```typescript
interface TreeNodeRecord {
  id: number;                 // Primary key, timestamp-based
  label: string;              // Node display name
  parentId: number | null;    // Reference to parent node (null for root)
}
```

### Tree Structure Building
- Nodes are stored flat in DynamoDB
- Tree hierarchy is rebuilt on each API call
- Root nodes have `parentId: null`
- Children are nested under their parents in the response

## Troubleshooting

### Common Issues

1. **CORS Issues**
   - Verify API Gateway CORS configuration allows your origin
   - Check that frontend is making requests to the correct API URL
   - Current CORS settings allow all origins (`*`)

2. **DynamoDB Access Issues**
   - Ensure Lambda functions have proper IAM permissions
   - Check CloudWatch logs for detailed error messages
   - Verify TABLE_NAME environment variable is set correctly

3. **Build Issues**
   - Ensure all dependencies are installed: `pnpm install`
   - Check TypeScript compilation: `pnpm build`
   - Verify AWS SDK dependencies are properly installed

## Cost Considerations

This setup is designed to be cost-effective:
- **DynamoDB**: On-demand pricing, pay per request (very low cost for typical usage)
- **Lambda**: First 1M requests per month are free
- **API Gateway**: First 1M API calls per month are free
- **S3**: Static hosting costs are minimal
- **No VPC costs**: Direct internet access, no NAT Gateway required

**Estimated monthly cost for moderate usage**: $1-5 USD

## Security

- **API Gateway**: HTTPS endpoints with proper CORS configuration
- **Lambda Functions**: Run with minimal IAM permissions (DynamoDB access only)
- **DynamoDB**: Private AWS service, not publicly accessible
- **S3**: Public read access for static website hosting only
- **No VPC**: Simplified security model, no complex network configuration

## Technology Stack

### Frontend
- **React 18** with TypeScript
- **Vite** for build tooling and development server
- **TailwindCSS** for styling
- **shadcn/ui** for UI components
- **Lucide React** for icons

### Backend
- **AWS Lambda** with Node.js 18.x runtime
- **TypeScript** for type safety
- **AWS SDK v3** for DynamoDB integration
- **Jest** for unit testing

### Infrastructure
- **SST v2** for Infrastructure as Code
- **AWS CDK** under the hood
- **pnpm** for monorepo package management

## License

This project is licensed under the MIT License.
