# <img src="docs/favicon.svg" alt="" width="40" height="40"> Network Atlas | شبکه‌نما

Review a LinkedIn connections export locally and turn it into a queue you can search, filter and explain. Categories come from job titles. Review priority uses the category weight and three completeness fields. The score does not measure engagement or the strength of a relationship.

[Open Network Atlas](https://alirezabelal.github.io/network-atlas/) · [Release v1.2.1](https://github.com/AlirezaBelal/network-atlas/releases/tag/v1.2.1)

## Browser

1. Try the three fictional records, or authorize local processing and select your LinkedIn connections CSV.
2. Filter by name, title, company, category or priority. Open a row to see the reason and recommendation.
3. Download all filtered results as CSV, or clear the current tab.

The browser accepts UTF-8 CSV up to 2 MiB, 2,000 records, 32 columns and 2,048 UTF-16 code units per field. The case-sensitive Position column is required. Export omits email addresses and profile URLs. See the [method](https://alirezabelal.github.io/network-atlas/method.html) for scoring rules.

## CLI

Use Python 3.10 or later in a virtual environment. Install the wheel from the release, or install the tagged source with Git.

```sh
python -m pip install git+https://github.com/AlirezaBelal/network-atlas.git@v1.2.1
linkedin-network-analyzer --input Connections.csv --output-dir private-output --step all
```

The CLI accepts up to 20 MiB, 50,000 rows and 64 columns. A full run writes CSV and Excel reports and six charts. CLI reports may include original columns. Import raw CSV into spreadsheets as text. See the [CLI guide](https://alirezabelal.github.io/network-atlas/cli.html) and the [fictional input example](examples/Connections.example.csv).

## Privacy and maintenance

The static site processes files in the current browser tab. It requires no account, sends no contact data to a server and uses no persistent browser storage. Clearing the tab leaves source files and previous downloads on your device. Keep input files and reports private.

To serve the four pages locally, run `python -m http.server 8765 --directory docs`. GitHub Pages publishes the same static directory. See [SECURITY.md](SECURITY.md) for private vulnerability reporting and [CHANGELOG.md](CHANGELOG.md) for version history. Report ordinary bugs through [GitHub Issues](https://github.com/AlirezaBelal/network-atlas/issues) with a synthetic reproduction.

Created by [Alireza Belal](https://alirezabelal.github.io/). The code is [MIT licensed](LICENSE). Vazirmatn is distributed under the [SIL Open Font License](docs/OFL.txt).
