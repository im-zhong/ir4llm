/**
 * Mock graph data for prototype and testing.
 * Contains various execution patterns: linear, branching, loop, parallel, switch, complex.
 */

import { GraphStructure, NodeType } from '@/lib/models/graph';

// Linear execution pattern: SEARCH → READ → VERIFY → OUTPUT
export const linearGraph: GraphStructure = {
  nodes: {
    start: {
      id: 'start',
      type: 'START' as NodeType,
    },
    search: {
      id: 'search',
      type: 'SEARCH' as NodeType,
      args: { query: 'machine learning algorithms', source: 'arxiv' },
    },
    read: {
      id: 'read',
      type: 'READ' as NodeType,
      args: { document_id: 'doc123', fields: ['title', 'abstract', 'content'] },
    },
    verify: {
      id: 'verify',
      type: 'VERIFY' as NodeType,
      args: { criteria: 'peer reviewed', field: 'status' },
    },
    output: {
      id: 'output',
      type: 'OUTPUT' as NodeType,
      args: { format: 'markdown', fields: ['summary', 'key_findings'] },
    },
    halt: {
      id: 'halt',
      type: 'HALT' as NodeType,
    },
  },
  edges: [
    { from: 'start', to: 'search' },
    { from: 'search', to: 'read' },
    { from: 'read', to: 'verify' },
    { from: 'verify', to: 'output' },
    { from: 'output', to: 'halt' },
  ],
};

// Branching pattern: Start → Branch → [True Path | False Path] → Merge
export const branchingGraph: GraphStructure = {
  nodes: {
    start: {
      id: 'start',
      type: 'START' as NodeType,
    },
    search: {
      id: 'search',
      type: 'SEARCH' as NodeType,
      args: { query: 'latest news', source: 'news_api' },
    },
    branch: {
      id: 'branch',
      type: 'BRANCH' as NodeType,
      condition: 'article_count > 10',
      true_branch: 'process_many',
      false_branch: 'process_few',
    },
    process_many: {
      id: 'process_many',
      type: 'SUMMARIZE' as NodeType,
      args: { method: 'aggregate', max_results: 20 },
    },
    process_few: {
      id: 'process_few',
      type: 'READ' as NodeType,
      args: { fields: ['full_content'] },
    },
    output: {
      id: 'output',
      type: 'OUTPUT' as NodeType,
      args: { format: 'json' },
    },
    halt: {
      id: 'halt',
      type: 'HALT' as NodeType,
    },
  },
  edges: [
    { from: 'start', to: 'search' },
    { from: 'search', to: 'branch' },
    { from: 'branch', to: 'process_many', label: 'True' },
    { from: 'branch', to: 'process_few', label: 'False' },
    { from: 'process_many', to: 'output' },
    { from: 'process_few', to: 'output' },
    { from: 'output', to: 'halt' },
  ],
};

// Loop pattern: Start → Loop → [Search → Read] → Loop Condition → Output
export const loopGraph: GraphStructure = {
  nodes: {
    start: {
      id: 'start',
      type: 'START' as NodeType,
    },
    loop_start: {
      id: 'loop_start',
      type: 'LOOP_START' as NodeType,
      condition_expression: 'iteration_count < 5',
      max_iterations: 5,
    },
    search: {
      id: 'search',
      type: 'SEARCH' as NodeType,
      args: { query: 'page {i}', source: 'database' },
    },
    read: {
      id: 'read',
      type: 'READ' as NodeType,
      args: { fields: ['content'] },
    },
    summarize: {
      id: 'summarize',
      type: 'SUMMARIZE' as NodeType,
      args: { method: 'bullet_points' },
    },
    output: {
      id: 'output',
      type: 'OUTPUT' as NodeType,
      args: { format: 'markdown' },
    },
    halt: {
      id: 'halt',
      type: 'HALT' as NodeType,
    },
  },
  edges: [
    { from: 'start', to: 'loop_start' },
    { from: 'loop_start', to: 'search', label: 'Continue' },
    { from: 'search', to: 'read' },
    { from: 'read', to: 'summarize' },
    { from: 'summarize', to: 'loop_start' },
    { from: 'loop_start', to: 'output', label: 'Exit' },
    { from: 'output', to: 'halt' },
  ],
};

// Parallel pattern: Start → Parallel → [Branch A | Branch B | Branch C] → Merge → Output
export const parallelGraph: GraphStructure = {
  nodes: {
    start: {
      id: 'start',
      type: 'START' as NodeType,
    },
    parallel: {
      id: 'parallel',
      type: 'PARALLEL' as NodeType,
      merge_strategy: 'all',
      parallel_branches: [
        ['search_a', 'read_a'],
        ['search_b', 'read_b'],
        ['search_c', 'read_c'],
      ],
    },
    search_a: {
      id: 'search_a',
      type: 'SEARCH' as NodeType,
      args: { query: 'source A', source: 'api_a' },
    },
    read_a: {
      id: 'read_a',
      type: 'READ' as NodeType,
      args: { fields: ['data'] },
    },
    search_b: {
      id: 'search_b',
      type: 'SEARCH' as NodeType,
      args: { query: 'source B', source: 'api_b' },
    },
    read_b: {
      id: 'read_b',
      type: 'READ' as NodeType,
      args: { fields: ['data'] },
    },
    search_c: {
      id: 'search_c',
      type: 'SEARCH' as NodeType,
      args: { query: 'source C', source: 'api_c' },
    },
    read_c: {
      id: 'read_c',
      type: 'READ' as NodeType,
      args: { fields: ['data'] },
    },
    merge: {
      id: 'merge',
      type: 'SUMMARIZE' as NodeType,
      args: { method: 'merge_results' },
    },
    output: {
      id: 'output',
      type: 'OUTPUT' as NodeType,
      args: { format: 'combined' },
    },
    halt: {
      id: 'halt',
      type: 'HALT' as NodeType,
    },
  },
  edges: [
    { from: 'start', to: 'parallel' },
    { from: 'parallel', to: 'search_a' },
    { from: 'parallel', to: 'search_b' },
    { from: 'parallel', to: 'search_c' },
    { from: 'search_a', to: 'read_a' },
    { from: 'search_b', to: 'read_b' },
    { from: 'search_c', to: 'read_c' },
    { from: 'read_a', to: 'merge' },
    { from: 'read_b', to: 'merge' },
    { from: 'read_c', to: 'merge' },
    { from: 'merge', to: 'output' },
    { from: 'output', to: 'halt' },
  ],
};

// Switch pattern: Start → Switch → [Case A | Case B | Default] → Merge
export const switchGraph: GraphStructure = {
  nodes: {
    start: {
      id: 'start',
      type: 'START' as NodeType,
    },
    search: {
      id: 'search',
      type: 'SEARCH' as NodeType,
      args: { query: 'document', source: 'database' },
    },
    switch: {
      id: 'switch',
      type: 'SWITCH' as NodeType,
      switch_variable: 'document_type',
      switch_cases: {
        pdf: 'process_pdf',
        word: 'process_word',
        txt: 'process_txt',
      },
    },
    process_pdf: {
      id: 'process_pdf',
      type: 'READ' as NodeType,
      args: { fields: ['text_content'] },
    },
    process_word: {
      id: 'process_word',
      type: 'READ' as NodeType,
      args: { fields: ['text_content', 'formatting'] },
    },
    process_txt: {
      id: 'process_txt',
      type: 'READ' as NodeType,
      args: { fields: ['raw_text'] },
    },
    output: {
      id: 'output',
      type: 'OUTPUT' as NodeType,
      args: { format: 'markdown' },
    },
    halt: {
      id: 'halt',
      type: 'HALT' as NodeType,
    },
  },
  edges: [
    { from: 'start', to: 'search' },
    { from: 'search', to: 'switch' },
    { from: 'switch', to: 'process_pdf', label: 'pdf' },
    { from: 'switch', to: 'process_word', label: 'word' },
    { from: 'switch', to: 'process_txt', label: 'txt' },
    { from: 'process_pdf', to: 'output' },
    { from: 'process_word', to: 'output' },
    { from: 'process_txt', to: 'output' },
    { from: 'output', to: 'halt' },
  ],
};

// Complex pattern with nested structures
export const complexGraph: GraphStructure = {
  nodes: {
    start: {
      id: 'start',
      type: 'START' as NodeType,
    },
    search_initial: {
      id: 'search_initial',
      type: 'SEARCH' as NodeType,
      args: { query: 'research topic', source: 'arxiv' },
    },
    branch_quality: {
      id: 'branch_quality',
      type: 'BRANCH' as NodeType,
      condition: 'quality_score > 7',
    },
    process_high_quality: {
      id: 'process_high_quality',
      type: 'PARALLEL' as NodeType,
      merge_strategy: 'all',
    },
    process_low_quality: {
      id: 'process_low_quality',
      type: 'READ' as NodeType,
      args: { fields: ['abstract'] },
    },
    analyze_a: {
      id: 'analyze_a',
      type: 'SEARCH' as NodeType,
      args: { query: 'related_work', source: 'google_scholar' },
    },
    analyze_b: {
      id: 'analyze_b',
      type: 'SEARCH' as NodeType,
      args: { query: 'citations', source: 'citation_index' },
    },
    loop_citations: {
      id: 'loop_citations',
      type: 'LOOP_START' as NodeType,
      condition_expression: 'citations_analyzed < 10',
      max_iterations: 10,
    },
    process_citation: {
      id: 'process_citation',
      type: 'READ' as NodeType,
      args: { fields: ['title', 'abstract'] },
    },
    switch_output: {
      id: 'switch_output',
      type: 'SWITCH' as NodeType,
      switch_variable: 'output_format',
      switch_cases: {
        markdown: 'output_md',
        pdf: 'output_pdf',
        html: 'output_html',
      },
    },
    output_md: {
      id: 'output_md',
      type: 'OUTPUT' as NodeType,
      args: { format: 'markdown' },
    },
    output_pdf: {
      id: 'output_pdf',
      type: 'OUTPUT' as NodeType,
      args: { format: 'pdf' },
    },
    output_html: {
      id: 'output_html',
      type: 'OUTPUT' as NodeType,
      args: { format: 'html' },
    },
    halt: {
      id: 'halt',
      type: 'HALT' as NodeType,
    },
  },
  edges: [
    { from: 'start', to: 'search_initial' },
    { from: 'search_initial', to: 'branch_quality' },
    { from: 'branch_quality', to: 'process_high_quality', label: 'True' },
    { from: 'branch_quality', to: 'process_low_quality', label: 'False' },
    { from: 'process_high_quality', to: 'analyze_a' },
    { from: 'process_high_quality', to: 'analyze_b' },
    { from: 'analyze_a', to: 'loop_citations' },
    { from: 'analyze_b', to: 'loop_citations' },
    { from: 'loop_citations', to: 'process_citation', label: 'Continue' },
    { from: 'process_citation', to: 'loop_citations' },
    { from: 'loop_citations', to: 'switch_output', label: 'Exit' },
    { from: 'process_low_quality', to: 'switch_output' },
    { from: 'switch_output', to: 'output_md', label: 'markdown' },
    { from: 'switch_output', to: 'output_pdf', label: 'pdf' },
    { from: 'switch_output', to: 'output_html', label: 'html' },
    { from: 'output_md', to: 'halt' },
    { from: 'output_pdf', to: 'halt' },
    { from: 'output_html', to: 'halt' },
  ],
};

// Preset graphs for demo
export const presetGraphs: Record<string, { name: string; description: string; graph: GraphStructure }> =
{
  linear: {
    name: 'Linear Pipeline',
    description: 'Simple linear execution: Search → Read → Verify → Output',
    graph: linearGraph,
  },
  branching: {
    name: 'Branching Logic',
    description: 'Conditional branching with true/false paths',
    graph: branchingGraph,
  },
  loop: {
    name: 'Loop Structure',
    description: 'Looping construct with iteration limit',
    graph: loopGraph,
  },
  parallel: {
    name: 'Parallel Execution',
    description: 'Concurrent execution of multiple branches',
    graph: parallelGraph,
  },
  switch: {
    name: 'Switch Statement',
    description: 'Multi-way branching with case analysis',
    graph: switchGraph,
  },
  complex: {
    name: 'Complex Workflow',
    description: 'Nested structures: branching, parallel, and loops',
    graph: complexGraph,
  },
};
