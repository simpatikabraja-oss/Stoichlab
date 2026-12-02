# Graph Report - StoichLab  (2026-12-03)

## Corpus Check
- 20 files · ~4,890 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: .css 11, (none) 1)

## Summary
- 129 nodes · 223 edges · 15 communities (11 shown, 4 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 12 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Project Overview
- package.json
- HTML Interface
- app.js
- runCalculator
- render
- formula-parser.js
- Graphify Guidance
- displayResearch
- Scientific Methods
- readJson
- storage.js
- AGENTS.md
- architecture.md
- roadmap.md

## God Nodes (most connected - your core abstractions)
1. `StoichLab README` - 17 edges
2. `runCalculator()` - 13 edges
3. `render()` - 13 edges
4. `displayResearch()` - 11 edges
5. `bind()` - 10 edges
6. `readJson()` - 9 edges
7. `heading()` - 8 edges
8. `Sidebar Navigation` - 7 edges
9. `StoichLab HTML App Shell` - 7 edges
10. `escapeHtml()` - 6 edges

## Surprising Connections (you probably didn't know these)
- `overview()` --calls--> `readJson()`  [EXTRACTED]
  src/js/app.js → src/js/storage.js
- `runCalculator()` --calls--> `molecularMass()`  [EXTRACTED]
  src/js/app.js → src/js/chemistry/molecular-mass.js
- `runCalculator()` --calls--> `readJson()`  [EXTRACTED]
  src/js/app.js → src/js/storage.js
- `runCalculator()` --calls--> `writeJson()`  [EXTRACTED]
  src/js/app.js → src/js/storage.js
- `updateLab()` --calls--> `dilutionState()`  [EXTRACTED]
  src/js/app.js → src/js/chemistry/dilution.js

## Import Cycles
- None detected.

## Communities (15 total, 4 thin omitted)

### Community 0 - "Project Overview"
Cohesion: 0.09
Nodes (23): app.js Application Logic, Calculators Module, ChemCollective Virtual Labs, Compound Lookup, Design Direction, Dilution Relationship, index.html App Shell, Interactive Chemistry and Mathematical Research Workspace (+15 more)

### Community 1 - "package.json"
Cohesion: 0.18
Nodes (11): devDependencies, vite@^7.2.2, name, private, scripts, build, dev, test (+3 more)

### Community 2 - "HTML Interface"
Cohesion: 0.14
Nodes (14): app.js Script Dependency, Calculators Navigation Item, Compound Lookup Navigation Item, StoichLab HTML App Shell, Google Fonts, Methods and Sources Navigation Item, Overview Navigation Item, Research Studio Navigation Item (+6 more)

### Community 3 - "app.js"
Cohesion: 0.26
Nodes (8): calculatorMeta, format(), lab(), rangeControl(), searchCompound(), state, routes, searchPubChem()

### Community 4 - "runCalculator"
Cohesion: 0.32
Nodes (8): positive(), runCalculator(), dilutionFinalConcentration(), dilutionState(), molarityFromMoles(), molesFromMass(), positiveNumber(), limitingReagent()

### Community 5 - "render"
Cohesion: 0.29
Nodes (10): calculatorInputs(), calculators(), explorer(), heading(), init(), methods(), molecularDiagram(), navigate() (+2 more)

### Community 6 - "formula-parser.js"
Cohesion: 0.33
Nodes (3): atomicMasses, parseFormula(), molecularMass()

### Community 7 - "Graphify Guidance"
Cohesion: 0.33
Nodes (6): Copilot Instructions, Graph Report, Graphify Explain, Graphify Path, Graphify Query, Graphify Wiki

### Community 8 - "displayResearch"
Cohesion: 0.36
Nodes (7): bind(), displayResearch(), exportCSV(), parameterSweep(), toast(), updateLab(), drawChart()

### Community 9 - "Scientific Methods"
Cohesion: 0.29
Nodes (6): Dilution, Limiting reagent, Molarity, Molecular mass, Parameter sweep, Scientific Methods

### Community 10 - "readJson"
Cohesion: 0.43
Nodes (7): bindSavedStudyButtons(), escapeHtml(), library(), refreshSavedStudies(), research(), savedStudyRow(), readJson()

## Knowledge Gaps
- **35 isolated node(s):** `app.js Application Logic`, `styles.css Visual System`, `Calculators Module`, `ChemCollective Virtual Labs`, `Interactive Chemistry and Mathematical Research Workspace` (+30 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 57 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Are the 8 inferred relationships involving `render()` (e.g. with `calculators()` and `explorer()`) actually correct?**
  _`render()` has 8 INFERRED edges - model-reasoned connections that need verification._
- **What connects `app.js Application Logic`, `styles.css Visual System`, `Calculators Module` to the rest of the system?**
  _35 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Project Overview` be split into smaller, more focused modules?**
  _Cohesion score 0.09090909090909091 - nodes in this community are weakly interconnected._
- **Should `HTML Interface` be split into smaller, more focused modules?**
  _Cohesion score 0.14285714285714285 - nodes in this community are weakly interconnected._