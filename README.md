# MMM-DWD-WarnWeather
===================
This a module for the [MagicMirror](https://github.com/MichMich/MagicMirror). It can display weather-warnings of [Deutscher Wetterdienst](http://www.dwd.de/DE/Home/home_node.html). The module shows you current weather-warnings of your region in Germany.

## Preview

![](https://github.com/LukeSkywalker92/MMM-DWD-WarnWeather/blob/master/screenshot.png?raw=true)

## Installation
1. Navigate into your MagicMirror's `modules` folder and execute `git clone https://github.com/LukeSkywalker92/MMM-DWD-WarnWeather.git`. A new folder will appear, navigate into it.
2. Execute `npm install` to install the node dependencies.

---

## Config
Die Abfrage des DWD GeoServers (WFS) ist veraltet und wurde auf die **DWD JSON-API** (WarnWetter-App) umgestellt. Daher ist die Angabe der **`warnCellID` zwingend erforderlich**. Die Optionen `region`, `lat` und `lng` werden nicht mehr unterstützt.

The entry in `config.js` can include the following options:

|Option|Description|
|---|---|
|**`warnCellID`**|**Zell-ID Ihrer Region (Gemeinde/Ortsteil).** Dies ist die **alleinige Methode** zur Abfrage von Warnungen.<br>Sie finden Ihre Region in der [DWD-CSV-Datei](https://www.dwd.de/DE/leistungen/opendata/help/warnungen/cap_warncellids_csv.csv?__blob=publicationFile&v=3).<br><br>**Type:** `string`<br>Muss verwendet werden. **Andere Optionen werden ignoriert.**|
|~~`region`~~|**Wird ignoriert.** Die alte DWD WFS-Abfragemethode über den Regionsnamen (KURZNAME) wird nicht mehr unterstützt.|
|~~`lat`~~|**Wird ignoriert.** Die alte DWD WFS-Abfragemethode über Koordinaten wird nicht mehr unterstützt.|
|~~`lng`~~|**Wird ignoriert.** Die alte DWD WFS-Abfragemethode über Koordinaten wird nicht mehr unterstützt.|
|`changeColor`|When `changeColor` is set to true, the color of the warning icons will change based on the warning level. <br><br>**Default value:** `true`|
|`interval`|How often the warnings are updated.<br><br>**Default value:** `10 • 60 • 1000` // every 10 minutes|
|`longversion`|Show the full Description of Warnings if true.<br><br>**Default value:** `false`|
|`width`|set the piont, where the full Description break down.<br><br>**Default value:** `55`|
|`minutes`|show minutes in start ad end time information<br><br>**Default value:** `true`|
|`displayRegionName`|**Wird ignoriert, da der Regionsname nicht über die API verfügbar ist.** Um den Regionsnamen anzuzeigen, verwenden Sie die Option `header` in der `config.js`.<br><br>**Default value:** `true`|
|`loadingText`|The text used while loading warnings.<br><br>**Default value:** `'Warnungen werden geladen...'`|
|`noWarningText`|The text used when there are no warnings for your region.<br><br>**Default value:** `'Keine Warnungen'`|
|`hideNoWarning`|Hide the module when no warning is available.<br><br>**Default value:** `false`|
|`severityThreshold`|The warning level at which the weather warnings are to be displayed.<br><br>**Type:** Integer, **Values:** 1, 2, 3, 4<br>**Default value:** `1`|
|`displayInnerHeader`|Display a second header line with the text "Wetterwarnungen". Der Regionsname wird nicht mehr angehängt, da er über die API fehlt.<br><br>**Type:** boolean, **Values:** true, false<br>**Default value:** `true`|


Here is an example of an entry in `config.js` **(Bitte die CellID ersetzen)**:
```javascript
{
	module: 'MMM-DWD-WarnWeather',
	position: 'top_left',
	header: 'Wetterwarnungen für Lörrach', // Name muss manuell im Header gesetzt werden
	config: {
		warnCellID: '8335100', // **Wichtig: Durch Ihre WarnCellID ersetzen**
		// region: 'Lörrach' wird ignoriert
		changeColor: true,
		minutes: false,
		displayRegionName: false, // Wird ohnehin ignoriert
		displayInnerHeader: true,
		interval: 10 * 60 * 1000, // every 10 minutes
		loadingText: 'Warnungen werden geladen...',
		noWarningText: 'Keine Warnungen',
		severityThreshold: 2
	}
},