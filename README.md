# StoichLab

StoichLab is a browser-based scientific chemistry workspace for molecular lookup, quantitative calculations, dilution simulation, and reproducible parameter sweeps.

## Requirements
- Node.js 20 or newer
- npm

## Run locally

```powershell
npm install
npm run dev
```

Open the URL printed by Vite.

## Build

```powershell
npm run build
```

Production files are generated in `dist/`.

## Deploy to GitHub Pages

The workflow in `.github/workflows/deploy-pages.yml` builds and deploys `dist/` when changes are pushed to `main` or `master`. In the repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions**. The first deployment runs after the workflow is pushed.

## Tests

```powershell
npm test
```

## Modules
- Molecular Explorer: multi-candidate PubChem PUG REST lookup, record-backed properties, 2D images, and optional 3D structures
- Calculators: molarity, molar mass, dilution, mole/mass conversion, and limiting reagent
- Virtual Lab: interactive C1V1 = C2V2 dilution model
- Research Studio: parameter sweeps, canvas charts, local saving, and CSV export
- Compound Library: saved PubChem records and separate local calculation history
- Methods & Sources: scientific assumptions and references

## Project structure
- `src/`: application entry point and JavaScript modules
- `src/chemistry/`: chemistry calculations and formula parsing
- `src/styles/`: global and page-specific styles
- `tests/`: automated calculation tests
- `docs/`: [architecture](./docs/architecture.md), [scientific methods](./docs/scientific-methods.md), and [roadmap](./docs/roadmap.md)
- `public/`: static files copied into the production site
- `.github/workflows/`: GitHub Pages deployment

## Scientific notes
- Dilution assumes conserved solute amount and additive solution volumes.
- Limiting reagent calculations require coefficients from a balanced equation.
- Formula parsing supports element symbols, integer subscripts, nested parentheses/square brackets, and hydrate dot notation. Unsupported elements and malformed groups are rejected.
- Atomic masses are a deliberately partial, rounded educational table based on CIAAW standard atomic weights; values do not encode isotope-specific composition or propagate uncertainty.
- Parameter sweeps are computational predictions, not measured laboratory data.

## Privacy
Calculations, saved studies, and saved compound metadata remain in browser `localStorage`. Molecular searches require internet access and send the search term to PubChem. Structure images are served by PubChem; requesting 3D adds a lazy-loaded viewer library from 3Dmol.org.

## References
- OpenStax Chemistry 2e: https://openstax.org/books/chemistry-2e
- PubChem PUG REST: https://pubchem.ncbi.nlm.nih.gov/docs/pug-rest
- CIAAW: https://ciaaw.org/
