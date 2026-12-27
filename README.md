# Analyse rendement zonnepanelen

Een Nederlandstalig dashboard voor `Analyse BC.xlsx`. React rendert de interface en SVG-grafieken; D3 wordt gebruikt voor aggregaties, schalen en chartgeneratoren. De jaarmodellen worden herberekend vanuit de invoercellen van `Blad1`. De aannames kunnen ook rechtstreeks in het dashboard worden aangepast; grafieken, totalen en jaarwaarden rekenen dan direct mee.

## Starten

```bash
npm install
npm run dev
```

Open de door Vite aangegeven lokale URL. De originele werkmap wordt via Vite als asset geladen en blijft op zijn oorspronkelijke plek staan.

## Bouwen

```bash
npm run build
npm run preview
```

## QMD-presentatie

De dia **Rekenmodel** in `presentatie_project_vjenneruiters.qmd` bevat het dashboard als interactieve iframe via `dist/index.html?presentation=1`. De compactmodus toont de kerncijfers en de kasstroom- en schuldgrafiek in één dia. Het dashboardpaneel **Aannames en uitkomst** bevat de bewerkbare aannames en live uitkomstkaarten. In de compactweergave opent de knop **Aannames & uitkomst** dit onderdeel; er is geen aparte statische dia meer.

Build het dashboard en render de presentatie vanuit deze map:

```bash
npm run build
quarto render presentatie_project_vjenneruiters.qmd
quarto preview presentatie_project_vjenneruiters.qmd
```

Gebruik bij voorkeur **Quarto preview** of een andere lokale webserver voor de projectmap. Een iframe met module-scripts en de Excelbridge werkt niet betrouwbaar wanneer het HTML-bestand rechtstreeks via `file://` wordt geopend. De link onder de iframe opent het dashboard ook in een apart venster.

## GitHub Pages

De workflow `.github/workflows/pages.yml` voert bij elke push naar `main` de tests en build uit, rendert de presentatie en publiceert de statische site via GitHub Actions. De verwachte URL is:

`https://albartcoster.github.io/project_zonnepanelen_ruiters/`

Pages moet in de repository-instellingen als build-bron **GitHub Actions** gebruiken. De workflow maakt zelf de publicatiestructuur met de presentatie op de hoofdpagina en het dashboard onder `/dist/`. De werkmap `Analyse BC.xlsx` is nodig voor de build en wordt als dashboardasset meegeleverd.

## Excel uploaden

Gebruik **Excel uploaden** in de rechterbovenhoek om een bijgewerkte `.xlsx`- of `.xls`-werkmap te laden. De indeling moet overeenkomen met `Analyse BC.xlsx` (één blad met de invoercellen en de jaarkolommen P:AD). Er worden geen gegevens naar een server verzonden; de upload en lokale aannameswijzigingen blijven alleen in de browser. Een nieuwe Excel-upload reset de lokale aannameswijzigingen. Gebruik **Herstel Excelwaarden** om handmatige wijzigingen ongedaan te maken.

## Onderdelen

- KPI's voor investering, installatievermogen, netto kasstroom en cumulatieve kasstroom
- Klikbare kasstroomgrafiek en schuldgrafiek met jaarselectie
- Kostenverdeling voor het geselecteerde jaar
- Detailkaart, bewerkbare aannames met live uitkomst en reset, en downloadbare jaarwaarden als CSV
- Responsieve React/SVG-grafieken met D3-schalen, volgens de techniek uit `barplotapp`

De regel met het label `Totaal` in de jartabel van de werkmap wordt in dit dashboard als **netto kasstroom** benoemd: inkomsten minus aflossing, rente en jaarlijkse bedrijfslasten.
