# Architecture

- `src/app.js` owns application navigation and page interaction.
- `src/router.js` defines route names.
- `src/chemistry/` contains calculation, formula parsing, atomic-mass data, and reproducible research helpers.
- `src/services/pubchem.js` owns external PubChem requests.
- `src/chart.js` renders datasets on canvas.
- `src/storage.js` provides guarded localStorage access.
- `src/styles/` contains the design system, layout, components, animations, and page styles.
- `tests/` contains Node.js tests for chemistry calculations, PubChem request behavior, and research exports.
- `docs/` contains architecture, scientific methods, and roadmap references.
- `public/` contains static files copied to the production site.
- `.github/workflows/` contains the GitHub Pages deployment workflow.
