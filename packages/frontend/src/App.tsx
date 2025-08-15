import React, { useState, useEffect } from 'react';
import { TreeNode, CreateNodeRequest, treeApi } from './lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './components/ui/card';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { PlusIcon, Trees, RefreshCwIcon } from 'lucide-react';

interface TreeNodeComponentProps {
  node: TreeNode;
  onAddChild: (parentId: number) => void;
  level?: number;
}

const TreeNodeComponent: React.FC<TreeNodeComponentProps> = ({ node, onAddChild, level = 0 }) => {
  return (
    <div className={`ml-${level * 4} border-l-2 border-gray-200 pl-4 py-2`}>
      <div className="flex items-center gap-2 mb-2">
        <Trees className="h-4 w-4 text-green-600" />
        <span className="font-medium">{node.label}</span>
        <span className="text-sm text-gray-500">(ID: {node.id})</span>
        <Button
          size="sm"
          variant="outline"
          onClick={() => onAddChild(node.id)}
          className="ml-auto"
        >
          <PlusIcon className="h-3 w-3" />
          Add Child
        </Button>
      </div>
      {node.children && node.children.length > 0 && (
        <div className="ml-4">
          {node.children.map((child) => (
            <TreeNodeComponent
              key={child.id}
              node={child}
              onAddChild={onAddChild}
              level={level + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const App: React.FC = () => {
  const [trees, setTrees] = useState<TreeNode[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [newNodeLabel, setNewNodeLabel] = useState<string>('');
  const [selectedParentId, setSelectedParentId] = useState<number | undefined>(undefined);
  const [creating, setCreating] = useState<boolean>(false);

  const fetchTrees = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await treeApi.getTrees();
      setTrees(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch trees');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateNode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNodeLabel.trim()) return;

    try {
      setCreating(true);
      const request: CreateNodeRequest = {
        label: newNodeLabel.trim(),
        parentId: selectedParentId,
      };

      await treeApi.createNode(request);
      setNewNodeLabel('');
      setSelectedParentId(undefined);
      setShowAddForm(false);
      await fetchTrees();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create node');
    } finally {
      setCreating(false);
    }
  };

  const handleAddChild = (parentId: number) => {
    setSelectedParentId(parentId);
    setShowAddForm(true);
  };

  const handleAddRoot = () => {
    setSelectedParentId(undefined);
    setShowAddForm(true);
  };

  useEffect(() => {
    fetchTrees();
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Tree API Manager</h1>
          <p className="text-gray-600">Manage tree data structure</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Tree Display */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Tree Structure</CardTitle>
                  <CardDescription>
                    View and manage hierarchical data
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={fetchTrees} disabled={loading}>
                    <RefreshCwIcon className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                    Refresh
                  </Button>
                  <Button onClick={handleAddRoot}>
                    <PlusIcon className="h-4 w-4 mr-2" />
                    Add Root
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {loading && (
                  <div className="flex items-center justify-center py-12">
                    <RefreshCwIcon className="h-6 w-6 animate-spin mr-2" />
                    Loading trees...
                  </div>
                )}

                {error && (
                  <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-4">
                    <p className="text-red-800">{error}</p>
                  </div>
                )}

                {!loading && !error && trees.length === 0 && (
                  <div className="text-center py-12">
                    <Trees className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600">No trees found. Create your first root node!</p>
                  </div>
                )}

                {!loading && !error && trees.length > 0 && (
                  <div className="space-y-6">
                    {trees.map((tree) => (
                      <TreeNodeComponent
                        key={tree.id}
                        node={tree}
                        onAddChild={handleAddChild}
                      />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Add Node Form */}
          <div>
            <Card>
              <CardHeader>
                <CardTitle>
                  {selectedParentId ? 'Add Child Node' : 'Add Root Node'}
                </CardTitle>
                <CardDescription>
                  {selectedParentId
                    ? `Adding a child to node ${selectedParentId}`
                    : 'Create a new root node'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {showAddForm ? (
                  <form onSubmit={handleCreateNode} className="space-y-4">
                    <div>
                      <label htmlFor="nodeLabel" className="block text-sm font-medium mb-2">
                        Node Label
                      </label>
                      <Input
                        id="nodeLabel"
                        type="text"
                        placeholder="Enter node label"
                        value={newNodeLabel}
                        onChange={(e) => setNewNodeLabel(e.target.value)}
                        required
                      />
                    </div>

                    {selectedParentId && (
                      <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
                        <p className="text-sm text-blue-800">
                          Parent Node ID: {selectedParentId}
                        </p>
                      </div>
                    )}

                    <div className="flex gap-2">
                      <Button type="submit" disabled={creating || !newNodeLabel.trim()}>
                        {creating ? (
                          <>
                            <RefreshCwIcon className="h-4 w-4 animate-spin mr-2" />
                            Creating...
                          </>
                        ) : (
                          <>
                            <PlusIcon className="h-4 w-4 mr-2" />
                            Create Node
                          </>
                        )}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setShowAddForm(false);
                          setNewNodeLabel('');
                          setSelectedParentId(undefined);
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                ) : (
                  <div className="text-center py-6">
                    <p className="text-gray-600 mb-4">
                      Click "Add Root" or "Add Child" on any node to get started
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
