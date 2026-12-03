# Graph Report - Stoichlab  (2026-12-03)

## Corpus Check
- 46 files · ~25,341 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 14 file(s) not represented in the graph (top: .css 11, (none) 3)

## Summary
- 202 nodes · 387 edges · 15 communities (10 shown, 5 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 21 edges (avg confidence: 0.84)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `2c8fedb0`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- app.js
- Generated JavaScript Bundle
- Pages Deployment Workflow
- StoichLab Architecture Overview
- Graphify Documentation
- Build and Package Configuration
- bind
- formula-parser.js
- Graphify Integration Plugin
- pubchem.js
- Root Corpus Manifest
- Architecture Manifest Record
- Roadmap Manifest Record
- Scientific Methods Manifest
- Copilot Instructions Manifest

## God Nodes (most connected - your core abstractions)
1. `render()` - 17 edges
2. `runCalculator()` - 13 edges
3. `readArray()` - 12 edges
4. `bind()` - 12 edges
5. `escapeHtml()` - 11 edges
6. `displayResearch()` - 11 edges
7. `Architecture Document` - 11 edges
8. `toast()` - 10 edges
9. `renderSelectedCompound()` - 10 edges
10. `Graphify Skill` - 10 edges

## Surprising Connections (you probably didn't know these)
- `Calculators` --semantically_similar_to--> `Calculation and Formula Modules`  [INFERRED] [semantically similar]
  README.md → docs/architecture.md
- `Research Studio` --semantically_similar_to--> `Canvas Chart Rendering`  [INFERRED] [semantically similar]
  README.md → docs/architecture.md
- `Compound Library` --semantically_similar_to--> `Guarded localStorage Access`  [INFERRED] [semantically similar]
  README.md → docs/architecture.md
- `Molecular Explorer` --semantically_similar_to--> `PubChem Requests`  [INFERRED] [semantically similar]
  README.md → docs/architecture.md
- `Research Studio` --semantically_similar_to--> `Parameter Sweep`  [INFERRED] [semantically similar]
  README.md → docs/scientific-methods.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Graphify Extraction Governance** — skills_graphify_skill_honesty_rules, skills_graphify_references_extraction_spec_confidence_rubric, skills_graphify_references_extraction_spec_node_id_format, skills_graphify_references_extraction_spec_coverage, skills_graphify_references_extraction_spec_hyperedges [EXTRACTED 1.00]
- **Scientific Methods Covered** — docs_scientific_methods_molarity, docs_scientific_methods_dilution, docs_scientific_methods_limiting_reagent, docs_scientific_methods_molecular_mass, docs_scientific_methods_parameter_sweep [EXTRACTED 1.00]
- **StoichLab Architecture Components** — docs_architecture_application_navigation_and_page_interaction, docs_architecture_route_names, docs_architecture_calculation_and_formula_modules, docs_architecture_pubchem_requests, docs_architecture_canvas_chart_rendering, docs_architecture_guarded_localstorage_access, docs_architecture_styles_and_design_system, docs_architecture_chemistry_calculation_tests, docs_architecture_static_files, docs_architecture_github_pages_deployment_workflow [EXTRACTED 1.00]
- **StoichLab Product Modules** — readme_molecular_explorer, readme_calculators, readme_virtual_lab, readme_research_studio, readme_compound_library, readme_methods_sources [EXTRACTED 1.00]

## Communities (15 total, 5 thin omitted)

### Community 0 - "app.js"
Cohesion: 0.14
Nodes (29): calculatorInputs(), calculatorMeta, calculators(), compoundWorkbench(), escapeHtml(), explorer(), featuredCids, format() (+21 more)

### Community 1 - "Generated JavaScript Bundle"
Cohesion: 0.07
Nodes (29): Application Navigation and Page Interaction, Architecture Document, Calculation and Formula Modules, Canvas Chart Rendering, Chemistry Calculation Tests, GitHub Pages Deployment Workflow, Guarded localStorage Access, PubChem Requests (+21 more)

### Community 2 - "Pages Deployment Workflow"
Cohesion: 0.12
Nodes (19): runs-on, steps, environment, needs, runs-on, steps, name, url (+11 more)

### Community 3 - "StoichLab Architecture Overview"
Cohesion: 0.11
Nodes (13): Graphify Repository Guidance, Cross-Repository Merge, Folder Watcher, URL Ingestion, Graph Export Suite, Sparse Hyperedges, Post-Commit Graph Hook, Breadth-First Graph Query (+5 more)

### Community 4 - "Graphify Documentation"
Cohesion: 0.15
Nodes (12): devDependencies, vite@^7.2.2, name, private, scripts, build, dev, preview (+4 more)

### Community 5 - "Build and Package Configuration"
Cohesion: 0.15
Nodes (12): concurrency, cancel-in-progress, group, name, on, push, workflow_dispatch, permissions (+4 more)

### Community 6 - "bind"
Cohesion: 0.16
Nodes (24): bind(), bindCompoundActions(), bindLibraryActions(), bindLibraryRecordActions(), bindSavedStudyButtons(), candidateMarkup(), displayResearch(), exportCSV() (+16 more)

### Community 7 - "formula-parser.js"
Cohesion: 0.27
Nodes (5): atomicMasses, parseFormula(), molecularMass(), parameterSweep(), studyToCsv()

### Community 8 - "Graphify Integration Plugin"
Cohesion: 0.32
Nodes (4): hasGraph(), location, server(), setup()

### Community 9 - "pubchem.js"
Cohesion: 0.24
Nodes (14): load3DMol(), show3DStructure(), structureMarkup(), clearPubChemCache(), compoundCache, get3DStructure(), getCompoundByCid(), loadProperties() (+6 more)

## Knowledge Gaps
- **30 isolated node(s):** `Application Navigation and Page Interaction`, `Chemistry Calculation Tests`, `GitHub Pages Deployment Workflow`, `Route Names`, `Static Production Files` (+25 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 72 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `jobs` connect `Pages Deployment Workflow` to `Build and Package Configuration`?**
  _High betweenness centrality (0.013) - this node is a cross-community bridge._
- **Are the 8 inferred relationships involving `render()` (e.g. with `calculators()` and `explorer()`) actually correct?**
  _`render()` has 8 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Application Navigation and Page Interaction`, `Chemistry Calculation Tests`, `GitHub Pages Deployment Workflow` to the rest of the system?**
  _30 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `app.js` be split into smaller, more focused modules?**
  _Cohesion score 0.1365079365079365 - nodes in this community are weakly interconnected._
- **Should `Generated JavaScript Bundle` be split into smaller, more focused modules?**
  _Cohesion score 0.07130124777183601 - nodes in this community are weakly interconnected._
- **Should `Pages Deployment Workflow` be split into smaller, more focused modules?**
  _Cohesion score 0.11695906432748537 - nodes in this community are weakly interconnected._
- **Should `StoichLab Architecture Overview` be split into smaller, more focused modules?**
  _Cohesion score 0.1111111111111111 - nodes in this community are weakly interconnected._