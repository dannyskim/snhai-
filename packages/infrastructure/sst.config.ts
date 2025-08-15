import { SSTConfig } from "sst";
import { TreeApiStack } from "./stacks/TreeApiStack";

const config: SSTConfig = {
  config(_input) {
    return {
      name: "snhai-tree-api",
      region: "us-east-1",
    };
  },
  stacks(app) {
    app.stack(TreeApiStack);
  },
};

export default config;
