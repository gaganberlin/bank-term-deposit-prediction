#!/usr/bin/env bash
# Reproduce the full pipeline end-to-end.
set -e
pip install -r requirements.txt
python src/eda.py      # generates figures/01-05 and EDA console output
python src/model.py    # generates figures/06-10, report/metrics.json, console metrics
echo "Done. See figures/ and report/metrics.json"
