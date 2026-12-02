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
- Molecular Explorer: PubChem PUG REST lookup and actual 2D structure images
- Calculators: molarity, molar mass, dilution, mole/mass conversion, and limiting reagent
- Virtual Lab: interactive C1V1 = C2V2 dilution model
- Research Studio: parameter sweeps, canvas charts, local saving, and CSV export
- Compound Library: local calculation history and source provenance
- Methods & Sources: scientific assumptions and references

## Scientific notes
- Dilution assumes conserved solute amount and additive solution volumes.
- Limiting reagent calculations require coefficients from a balanced equation.
- Formula parsing supports element symbols, subscripts, parentheses, and hydrate dot notation.
- Parameter sweeps are computational predictions, not measured laboratory data.

## Privacy
Calculations and saved studies remain in browser `localStorage`. Molecular searches require internet access and send the search term to PubChem.

## References
- OpenStax Chemistry 2e: https://openstax.org/books/chemistry-2e
- PubChem PUG REST: https://pubchem.ncbi.nlm.nih.gov/docs/pug-rest
- CIAAW: https://ciaaw.org/
