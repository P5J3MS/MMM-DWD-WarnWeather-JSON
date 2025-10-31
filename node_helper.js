var NodeHelper = require('node_helper');
const fetch = require('node-fetch');

// Die zentrale DWD JSON-API-URL
const DWD_WARNINGS_URL = 'https://s3.eu-central-1.amazonaws.com/app-prod-static.warnwetter.de/v16/gemeinde_warnings_v2.json';

// Mapping der DWD-Severity-Strings zu den Schwellenwerten (sevThres)
// sevThres: 4=Extreme, 3=Severe, 2=Moderate, 1=Minor
const SEVERITY_LEVELS = {
    'Extreme': 4,
    'Severe': 3,
    'Moderate': 2,
    'Minor': 1
};

module.exports = NodeHelper.create({
	start: function () {
		console.log('MMM-DWD-WarnWeather helper started...')
	},

	dataLoadingComplete: function (self, warningData, regionIdentifier, communityData) {
		self.sendSocketNotification('WARNINGS_DATA', { warnings: warningData, region: regionIdentifier, community: communityData });
	},

	getWarningData: function (region, callback) {
		var self = this;
		var regionIdentifier;
		
		// Wir benötigen zwingend die WARNCELLID für die JSON-API-Methode
		if (!region.cellid) {
			console.error('DWD-WARN: WARNCELLID ist für diese Abfragemethode erforderlich.');
			// Sende leere Daten bei Fehler
			callback(self, [], region.reg || '', null);
			return;
		}

		regionIdentifier = region.cellid;
		var warningData = [];
		var communityData = {}; // Keine Community-Daten in dieser API, bleibt leer oder muss anderweitig ergänzt werden.

		console.log(`DWD-WARN: Abfrage der Daten für CellID ${regionIdentifier}...`);

		// Nur ein Request zur JSON-API
		fetch(DWD_WARNINGS_URL)
			.then(res => {
				if (!res.ok) {
					throw new Error(`HTTP-Fehler ${res.status} beim Abruf der DWD JSON-API.`);
				}
				return res.json();
			})
			.then(json => {
				// Die Warnungen für die CellID aus dem JSON extrahieren
				const cellWarnings = json[regionIdentifier];

				if (cellWarnings) {
					for (const warning of cellWarnings) {
						// Prüfen des Schwellenwerts (sevThres)
						const severityStr = warning.severity; // 'Extreme', 'Severe', 'Moderate', 'Minor'
						const severityLevel = SEVERITY_LEVELS[severityStr] || 0; // 0, falls unbekannt

						// Überprüfen, ob die Stärke der Warnung den konfigurierten Schwellenwert erreicht
						// z.B. sevThres=2 (Moderate) -> alle Warnungen >= Moderate anzeigen
						if (severityLevel >= region.sevThres) {
							// Wir speichern die Warnung. Das Format der API-Warnungen ist anders
							// als das WFS-Format, aber wir speichern das, was die API liefert.
							warningData.push(warning); 
						}
					}
				} else {
					console.log(`DWD-WARN: Keine Warnungen in JSON für CellID ${regionIdentifier} gefunden.`);
				}

				// Daten an das Hauptmodul senden
				callback(self, warningData, regionIdentifier, communityData);

			})
			.catch(error => {
				console.error('DWD-WARN: Fehler beim Abrufen oder Verarbeiten der Warndaten:', error);
				// Sende leere Daten bei Fehler, damit das Modul nicht hängen bleibt
				callback(self, [], regionIdentifier, communityData);
			});
	},

	socketNotificationReceived: function (notification, payload) {
		if (notification === 'GET_WARNINGS') {
			this.getWarningData(payload, this.dataLoadingComplete);
		}
	}

});