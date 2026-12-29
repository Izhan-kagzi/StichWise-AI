# Data dictionary (CSV import)
All lengths in **inches**. `meters` is the cloth actually used. Use separate files for upper and lower garments; a kurta and
its pajama are two rows (two files) even if one order.

| column | meaning | allowed |
|---|---|---|
| customer_id | person; keeps one person out of both train and test | text |
| order_id | one order (optional) | text |
| style | upper: shirt, kurta, sherwani, blazer, indowestern, jodhpuri; lower: pant, pajama, aligarh, salwaar | |
| fabric | shirting or suiting | |
| fit | 0 slim, 1 regular, 2 relaxed | |
| sleeve | shirt only: full / half | blank otherwise |
| collar_type | shirt, kurta: proper / chinese | blank otherwise |
| kurta_length | kurta only: normal / short | |
| daman | kurta only: normal / round | |
| cut | pant only: straight / bell / narrow | |
| collar, neck, shoulder, bicep, arm, chest, stomach, waist | upper measurements | ranges in `config/validation_ranges.json` |
| waist, hips, thigh, knee, hem, jhola | bottom measurements (jhola = crotch depth) | |
| length | finished garment length | per-style range in schema.py |
| sleeve_len | half-sleeve length (half-sleeve shirts) | 4-20 |
| fabric_width | cloth width | 24-70 |
| meters | label: cloth used | > garment length |

Checks run on import: missing values, wrong columns, non-numbers, impossible values, columns that look like cm, duplicates,
bad style/option/label values, and consumption outliers (flagged and kept, not deleted).
