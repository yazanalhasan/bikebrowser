"""Draw the ten on-screen compound structures as SVG files.

Run once, by hand, when ONSCREEN_COMPOUNDS changes. The game never runs
this and never needs RDKit: it loads the committed SVG files.

    node scripts/chem/dump_onscreen_compounds.mjs > compounds.json
    python -I scripts/chem/render_compound_structures.py compounds.json public/assets/game/act1/compounds

Input: a JSON list of { id, smiles, pubchemCid, formula }, written from
src/renderer/game/data/pharmacodynamics.js, so the data file stays the
one source. Each SMILES string there is copied from the PubChem record
with that CID.

The script refuses to write a drawing whose molecular formula does not
match the one recorded beside the SMILES.

Needs: rdkit (BSD licence). No network.
"""
import hashlib
import json
import re
import sys
from pathlib import Path

from rdkit import Chem
from rdkit.Chem import Draw
from rdkit.Chem.rdMolDescriptors import CalcMolFormula

INK = (0x2A / 255, 0x1A / 255, 0x14 / 255)      # warm dark brown, the art outline colour
OXYGEN = (0xA3 / 255, 0x3A / 255, 0x24 / 255)   # brick red, readable on cream

WIDE = {"jojoba_wax_ester"}                      # long chains get a wider card


def render(smiles: str, wide: bool) -> str:
    mol = Chem.MolFromSmiles(smiles)
    if mol is None:
        raise ValueError(f"RDKit cannot read {smiles!r}")
    width, height = (640, 160) if wide else (320, 220)
    drawer = Draw.MolDraw2DSVG(width, height)
    opts = drawer.drawOptions()
    opts.clearBackground = False                 # transparent: the card behind shows
    opts.bondLineWidth = 2.2
    opts.padding = 0.08
    opts.fixedBondLength = 30                    # same scale on every card that has room
    opts.setAtomPalette({-1: INK, 6: INK, 1: INK, 8: OXYGEN})
    Draw.rdMolDraw2D.PrepareAndDrawMolecule(drawer, mol)
    drawer.FinishDrawing()
    svg = drawer.GetDrawingText()
    # Same bytes every run: drop the RDKit version comment if there is one.
    svg = re.sub(r"<!--.*?-->\n?", "", svg, flags=re.S)
    # Namespaces the drawing does not use.
    svg = re.sub(r"\s+xmlns:(rdkit|xlink)='[^']*'", "", svg)
    return svg


def main() -> int:
    src, out_dir = Path(sys.argv[1]), Path(sys.argv[2])
    out_dir.mkdir(parents=True, exist_ok=True)
    report = []
    for c in json.loads(src.read_text(encoding="utf-8")):
        mol = Chem.MolFromSmiles(c["smiles"])
        formula = CalcMolFormula(mol)
        if formula != c["formula"]:
            raise SystemExit(f"{c['id']}: SMILES gives {formula}, data says {c['formula']}")
        svg = render(c["smiles"], c["id"] in WIDE)
        path = out_dir / f"{c['id']}.svg"
        path.write_text(svg, encoding="utf-8", newline="\n")
        report.append({
            "id": c["id"],
            "file": f"{c['id']}.svg",
            "pubchemCid": c["pubchemCid"],
            "formula": formula,
            "smiles": c["smiles"],
            "sha256": hashlib.sha256(svg.encode("utf-8")).hexdigest(),
        })
        print(f"{c['id']}: {formula} -> {path.name}")
    (out_dir / "structures.json").write_text(
        json.dumps({"tool": "RDKit MolDraw2DSVG", "source": "SMILES copied from PubChem by CID", "structures": report}, indent=2) + "\n",
        encoding="utf-8", newline="\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
