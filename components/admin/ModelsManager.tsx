import React, { useState, useEffect, useMemo } from 'react';
import { getAllAdminModels, toggleModelStatus, upsertModel } from '../../services/supabaseClient';
import { fetchAllOpenRouterModels } from '../../services/openRouterService';
import { AdminModel, OpenRouterModel } from '../../types/database';
import {
  SearchIcon,
  RefreshIcon,
  CheckIcon,
  XIcon,
  AlertIcon,
} from './AdminIcons';

const ModelsManager: React.FC = () => {
  const [models, setModels] = useState<AdminModel[]>([]);
  const [openRouterModels, setOpenRouterModels] = useState<OpenRouterModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterEnabled, setFilterEnabled] = useState<'all' | 'enabled' | 'disabled'>('all');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [filterProvider, setFilterProvider] = useState<string>('all');
  const [filterContextLength, setFilterContextLength] = useState<string>('all');
  const [filterPricing, setFilterPricing] = useState<'all' | 'free' | 'paid'>('all');
  const [togglingIds, setTogglingIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadModels();
  }, []);

  const loadModels = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getAllAdminModels();
      setModels(data || []);
    } catch (err) {
      console.error('Error loading models:', err);
      setError('Failed to load models from database.');
    } finally {
      setLoading(false);
    }
  };

  const syncFromOpenRouter = async () => {
    try {
      setSyncing(true);
      setError(null);
      
      // Fetch models from OpenRouter
      const orModels = await fetchAllOpenRouterModels();
      setOpenRouterModels(orModels);
      
      if (orModels.length === 0) {
        setError('No models returned from OpenRouter API.');
        return;
      }
      
      // Upsert each model to database
      for (const model of orModels) {
        await upsertModel({
          model_id: model.id,
          name: model.name || model.id,
          description: model.description || null,
          context_length: model.context_length || model.top_provider?.context_length || null,
          pricing_prompt: model.pricing?.prompt ? parseFloat(model.pricing.prompt) : null,
          pricing_completion: model.pricing?.completion ? parseFloat(model.pricing.completion) : null,
          is_enabled: false, // New models disabled by default
        });
      }
      
      // Reload models from database
      await loadModels();
    } catch (err) {
      console.error('Error syncing models:', err);
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      setError(`Failed to sync models: ${errorMessage}`);
    } finally {
      setSyncing(false);
    }
  };

  const handleToggleModel = async (model: AdminModel) => {
    try {
      setTogglingIds(prev => new Set(prev).add(model.id));
      console.log('Toggling model:', model.model_id, 'to enabled:', !model.is_enabled);
      const success = await toggleModelStatus(model.model_id, !model.is_enabled);
      console.log('Toggle result:', success);
      
      if (success) {
        setModels(prev =>
          prev.map(m =>
            m.id === model.id ? { ...m, is_enabled: !m.is_enabled } : m
          )
        );
      } else {
        setError('Failed to update model status.');
      }
    } catch (err) {
      console.error('Error toggling model:', err);
      setError('Failed to update model status.');
    } finally {
      setTogglingIds(prev => {
        const next = new Set(prev);
        next.delete(model.id);
        return next;
      });
    }
  };

  const filteredModels = useMemo(() => {
    return models.filter(model => {
      const matchesSearch =
        model.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        model.model_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (model.description?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false);
      
      const matchesEnabledFilter =
        filterEnabled === 'all' ||
        (filterEnabled === 'enabled' && model.is_enabled) ||
        (filterEnabled === 'disabled' && !model.is_enabled);
      
      // Advanced filters
      const provider = model.model_id.split('/')[0];
      const matchesProvider = filterProvider === 'all' || provider === filterProvider;
      
      let matchesContextLength = true;
      if (filterContextLength !== 'all' && model.context_length) {
        const context = model.context_length;
        switch (filterContextLength) {
          case '<4k':
            matchesContextLength = context < 4000;
            break;
          case '4k-8k':
            matchesContextLength = context >= 4000 && context < 8000;
            break;
          case '8k-32k':
            matchesContextLength = context >= 8000 && context < 32000;
            break;
          case '32k-128k':
            matchesContextLength = context >= 32000 && context < 128000;
            break;
          case '>128k':
            matchesContextLength = context >= 128000;
            break;
        }
      }
      
      const matchesPricing =
        filterPricing === 'all' ||
        (filterPricing === 'free' && (!model.pricing_prompt || model.pricing_prompt === 0)) ||
        (filterPricing === 'paid' && model.pricing_prompt && model.pricing_prompt > 0);
      
      return matchesSearch && matchesEnabledFilter && matchesProvider && matchesContextLength && matchesPricing;
    });
  }, [models, searchQuery, filterEnabled, filterProvider, filterContextLength, filterPricing]);

  const enabledCount = models.filter(m => m.is_enabled).length;

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Models Management</h1>
          <p className="text-gray-400 mt-1">
            {enabledCount} of {models.length} models enabled
          </p>
        </div>
        <button
          onClick={syncFromOpenRouter}
          disabled={syncing}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-600/50 text-white rounded-lg transition-colors"
        >
          <RefreshIcon className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
          {syncing ? 'Syncing...' : 'Sync from OpenRouter'}
        </button>
      </div>

      {/* Error State */}
      {error && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-lg flex items-center gap-3 text-red-400">
          <AlertIcon className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
          <button
            onClick={() => setError(null)}
            className="ml-auto hover:text-red-300"
          >
            <XIcon className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col gap-4 mb-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search models..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-[#1e1e1e] border border-white/10 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 transition-colors"
            />
          </div>
          <div className="flex gap-2">
            {(['all', 'enabled', 'disabled'] as const).map((filter) => (
              <button
                key={filter}
                onClick={() => setFilterEnabled(filter)}
                className={`px-4 py-2.5 rounded-lg font-medium transition-colors ${
                  filterEnabled === filter
                    ? 'bg-blue-600 text-white'
                    : 'bg-[#1e1e1e] text-gray-400 hover:text-white border border-white/10'
                }`}
              >
                {filter.charAt(0).toUpperCase() + filter.slice(1)}
              </button>
            ))}
          </div>
          <button
            onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
            className={`px-4 py-2.5 rounded-lg font-medium transition-colors ${
              showAdvancedFilters
                ? 'bg-purple-600 text-white'
                : 'bg-[#1e1e1e] text-gray-400 hover:text-white border border-white/10'
            }`}
          >
            Advanced Filters
          </button>
        </div>

        {/* Advanced Filters */}
        {showAdvancedFilters && (
          <div className="bg-[#1e1e1e] border border-white/10 rounded-lg p-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-white">Advanced Filters</h3>
              <button
                onClick={() => {
                  setFilterProvider('all');
                  setFilterContextLength('all');
                  setFilterPricing('all');
                }}
                className="px-3 py-1 text-sm bg-gray-600 hover:bg-gray-700 text-white rounded transition-colors"
              >
                Clear Filters
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Provider Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Provider</label>
                <select
                  value={filterProvider}
                  onChange={(e) => setFilterProvider(e.target.value)}
                  className="w-full px-3 py-2 bg-[#2a2a2a] border border-white/10 rounded-lg text-white focus:outline-none focus:border-purple-500 transition-colors"
                >
                  <option value="all">All Providers</option>
                  {Array.from(new Set(models.map(m => m.model_id.split('/')[0]))).sort().map(provider => (
                    <option key={provider} value={provider}>{provider}</option>
                  ))}
                </select>
              </div>

              {/* Context Length Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Context Length</label>
                <select
                  value={filterContextLength}
                  onChange={(e) => setFilterContextLength(e.target.value)}
                  className="w-full px-3 py-2 bg-[#2a2a2a] border border-white/10 rounded-lg text-white focus:outline-none focus:border-purple-500 transition-colors"
                >
                  <option value="all">All Lengths</option>
                  <option value="<4k">&lt; 4K tokens</option>
                  <option value="4k-8k">4K - 8K tokens</option>
                  <option value="8k-32k">8K - 32K tokens</option>
                  <option value="32k-128k">32K - 128K tokens</option>
                  <option value=">128k">&gt; 128K tokens</option>
                </select>
              </div>

              {/* Pricing Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Pricing</label>
                <select
                  value={filterPricing}
                  onChange={(e) => setFilterPricing(e.target.value as 'all' | 'free' | 'paid')}
                  className="w-full px-3 py-2 bg-[#2a2a2a] border border-white/10 rounded-lg text-white focus:outline-none focus:border-purple-500 transition-colors"
                >
                  <option value="all">All Models</option>
                  <option value="free">Free Models</option>
                  <option value="paid">Paid Models</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Models Table */}
      <div className="bg-[#1e1e1e] border border-white/10 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500 mx-auto"></div>
            <p className="text-gray-400 mt-4">Loading models...</p>
          </div>
        ) : filteredModels.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-gray-400">
              {models.length === 0
                ? 'No models found. Click "Sync from OpenRouter" to fetch available models.'
                : 'No models match your search criteria.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left p-4 text-sm font-medium text-gray-400">Status</th>
                  <th className="text-left p-4 text-sm font-medium text-gray-400">Model</th>
                  <th className="text-left p-4 text-sm font-medium text-gray-400 hidden lg:table-cell">Context</th>
                  <th className="text-left p-4 text-sm font-medium text-gray-400 hidden xl:table-cell">Pricing (per 1M tokens)</th>
                </tr>
              </thead>
              <tbody>
                {filteredModels.map((model) => (
                  <tr
                    key={model.id}
                    className="border-b border-white/5 hover:bg-white/5 transition-colors"
                  >
                    <td className="p-4">
                      <button
                        onClick={() => handleToggleModel(model)}
                        disabled={togglingIds.has(model.id)}
                        className={`relative w-12 h-6 rounded-full transition-colors ${
                          model.is_enabled ? 'bg-green-500' : 'bg-gray-600'
                        } ${togglingIds.has(model.id) ? 'opacity-50' : ''}`}
                      >
                        <span
                          className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${
                            model.is_enabled ? 'left-7' : 'left-1'
                          }`}
                        />
                      </button>
                    </td>
                    <td className="p-4">
                      <div>
                        <div className="font-medium text-white">{model.name}</div>
                        <div className="text-xs text-gray-500 font-mono mt-0.5">{model.model_id}</div>
                        {model.description && (
                          <div className="text-sm text-gray-400 mt-1 line-clamp-1">{model.description}</div>
                        )}
                      </div>
                    </td>
                    <td className="p-4 hidden lg:table-cell">
                      <span className="text-gray-300">
                        {model.context_length
                          ? `${(model.context_length / 1000).toFixed(0)}K`
                          : '-'}
                      </span>
                    </td>
                    <td className="p-4 hidden xl:table-cell">
                      <div className="text-sm">
                        {model.pricing_prompt !== null ? (
                          <>
                            <span className="text-green-400">
                              ${(model.pricing_prompt * 1000000).toFixed(2)} in
                            </span>
                            {' / '}
                            <span className="text-blue-400">
                              ${((model.pricing_completion || 0) * 1000000).toFixed(2)} out
                            </span>
                          </>
                        ) : (
                          <span className="text-gray-500">-</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="mt-6 p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
        <p className="text-sm text-blue-300">
          <strong>Tip:</strong> Only enabled models will appear in the user's model dropdown. 
          Disable models to reduce clutter or restrict access to expensive models.
        </p>
      </div>
    </div>
  );
};

export default ModelsManager;
