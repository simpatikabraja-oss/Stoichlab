# Scientific Methods

## Molarity
M = n / V, where V is the final solution volume in liters.

## Dilution
C1V1 = C2V2. The model assumes conserved solute amount and additive solution volumes.

## Limiting reagent
For two reactants, reaction extent is min(nA/nuA, nB/nuB). The user must supply coefficients from a balanced equation.

## Molecular mass
Molecular mass is the sum of element counts multiplied by rounded standard atomic weights from the supported subset of the CIAAW table. The values are educational approximations: isotope-specific composition and uncertainty propagation are not modeled. Unsupported elements, malformed groups, and non-positive or unsafe atom counts are rejected.

The formula parser accepts element symbols, integer subscripts, nested round and square brackets, and hydrate separators (`·` or `.`). It does not interpret charges, isotopes, or fractional stoichiometry.

## Parameter sweep
The `dilution-concentration-v1` sweep holds solute amount constant and varies added solvent volume, with the explicit assumptions that volumes are additive, no reaction occurs, and no solvent evaporates. Results are computational predictions, not experimental measurements. Each saved record includes the model version, equation, parameters, variables, assumptions, and complete generated dataset.

## Data sources
- Atomic-weight reference: [CIAAW standard atomic weights](https://ciaaw.org/atomic-weights.htm).
- Compound records and structure images: [PubChem PUG REST](https://pubchem.ncbi.nlm.nih.gov/docs/pug-rest); displayed values are those returned for the selected PubChem record.
- Calculation references: [OpenStax Chemistry 2e](https://openstax.org/books/chemistry-2e).
