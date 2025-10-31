Module.register("MMM-DWD-WarnWeather", {

	// Default module config.
	defaults: {
		region: '',
		longversion: false,
		minutes: true,
		displayRegionName: true,
		width: 55,
		changeColor: true,
		interval: 10 * 60 * 1000, // every 10 minutes
		loadingText: 'Warnungen werden geladen...',
		noWarningText: 'Keine Warnungen',
		noWarningTextGreater: ' ab Warnstufe Level ',
		severityThreshold: 1,
		// hide header.innerHTML
		displayInnerHeader: true,
		hideNoWarning: false, // hide module if there is no warning
	},
	// Required scrpits
	getScripts: function () {
		return ["moment.js"];
	},
	// Required styles
	getStyles: function () {
		return ["MMM-DWD-WarnWeather.css"]
	},
	// Define parameters at start
	start: function () {
		this.loaded = false;
		this.noWarnings = false;
		this.warnings = [];
		this.community = {}; // <<< ANGEPASST: Starte mit leerem Objekt
		this.icons = {
			THUNDERSTORM: 'sprite-gewitter',
			WIND: 'sprite-sturm',
			TORNADO: 'sprite-sturm',
			RAIN: 'sprite-regen',
			HAIL: 'sprite-schnee',
			SNOWFALL: 'sprite-schnee',
			SNOWDRIFT: 'sprite-schnee',
			FOG: 'sprite-nebel',
			FROST: 'sprite-frost',
			GLAZE: 'sprite-glatteis',
			SLIPPERINESS: 'sprite-glatteis',
			THAW: 'sprite-tauwetter',
			HEAT: 'sprite-hitze',
			UV: 'sprite-uv'
		}

		this.updateWarnings(this);
	},

	// Make node_helper to get new warning-data
	updateWarnings: function (self) {
		// Region-Filterung kann bleiben, aber die Logik in node_helper ignoriert alles außer cellid
		if (self.config.region) {
			var regionThreshold = { reg: self.config.region, sevThres: self.config.severityThreshold };
			self.sendSocketNotification('GET_WARNINGS', regionThreshold);
		}
		else if (self.config.warnCellID) {
			var cellIDThreshold = { cellid: self.config.warnCellID, sevThres: self.config.severityThreshold };
			self.sendSocketNotification('GET_WARNINGS', cellIDThreshold);
		}
		else if (self.config.lat && self.config.lng) {
			var coordsThreshold = { lat: self.config.lat, lng: self.config.lng, sevThres: self.config.severityThreshold };
			self.sendSocketNotification('GET_WARNINGS', coordsThreshold);
		}
		setTimeout(self.updateWarnings, self.config.interval, self);
	},

	// Override dom generator.
	getDom: function () {
		var wrapper = document.createElement("div");
		wrapper.className = 'wrapper';

		// @spitzlbergerj: possibility to hide inner header
		// with separation of header and "Location not found"
		var header = document.createElement("header");
		header.innerHTML = 'Wetterwarnungen';
		
		// <<< ANGEPASST: Anzeige des Regionsnamens entfernt, da Daten fehlen
		// Wir zeigen den Header nur an, wenn displayInnerHeader true ist.
		if (this.config.displayInnerHeader) {
			wrapper.appendChild(header);
		}

		var locNotFound = document.createElement("div");
		locNotFound.className = 'locationNotFound';
		
		// <<< ANGEPASST: Prüfung auf community.properties entfernt, da diese Daten fehlen
		// Die Meldung "Ort nicht gefunden" sollte jetzt im Helper durch die Notwendigkeit der cellid gelöst werden
		/*
		if (!this.community.hasOwnProperty('properties')) {
			locNotFound.innerHTML = 'Ort nicht gefunden';
			wrapper.appendChild(locNotFound);
		}
		*/

		// Check if warning data was loaded
		if (!this.loaded) {
			var loading = document.createElement("p");
			loading.className = 'status';
			loading.innerHTML = this.config.loadingText;
			wrapper.appendChild(loading);
			return wrapper;
		}

		// Check if there are warnings for defined region
		if (this.warnings.length < 1) {
			var noWarningWrapper = document.createElement("p");
			noWarningWrapper.className = 'status';
			
			// Hide the module if there are no warnings and hideNoWarning is true
			if (this.config.hideNoWarning) {
				wrapper.classList.add('hidden'); // Add 'hidden' class to wrapper for hiding full module
				return wrapper;
			}

			if (this.config.severityThreshold < 2) {
				noWarningWrapper.innerHTML = this.config.noWarningText;
			}
			else {
				noWarningWrapper.innerHTML = this.config.noWarningText + this.config.noWarningTextGreater + this.config.severityThreshold;
			}
			wrapper.appendChild(noWarningWrapper);
			return wrapper;
		}
		
		// Sicherstellen, dass die versteckte Klasse bei Warnungen entfernt wird
		wrapper.classList.remove('hidden');

		// Display warnings
		for (var i = 0; i < this.warnings.length; i++) {
			timeDisplayFormat = this.config.minutes ? "dd. HH:mm" : "dd. HH";
			
			// <<< ANGEPASST: Zugriff auf neue JSON-Felder
			var start = moment(this.warnings[i].start).format(timeDisplayFormat) + ' Uhr';
			var end = moment(this.warnings[i].end).format(timeDisplayFormat) + ' Uhr';
			
			// <<< ANGEPASST: Warngruppe (type) aus dem 'event' extrahieren. 
			// Dies ist ein Guess, da die neue API kein EC_GROUP Feld hat.
			// Wir versuchen, den Icon-Namen zu matchen (z.B. 'WIND' aus 'Windböen').
			var eventText = this.warnings[i].event || this.warnings[i].headline;
			var type = 'OTHER'; // Standardwert
			for (const key in this.icons) {
				if (eventText.toUpperCase().includes(key)) {
					type = key;
					break;
				}
			}
			
			if (this.config.longversion) {
				// <<< ANGEPASST: Beschreibung
				var event = this.wordwrap(this.warnings[i].description, this.config.width, "<BR>");
			} else {
				// <<< ANGEPASST: Überschrift
				var event = this.warnings[i].headline;
			}
			
			var warnWrapper = document.createElement("div");
			warnWrapper.className = 'warning';
			var icon = document.createElement("div");
			
			// Farbanpassung: Wir müssen das Level in eine Farbe übersetzen, 
			// da EC_AREA_COLOR in der neuen API fehlt.
			// Level-Mapping (Anlehnung an DWD-Farben): 
			// 1(Minor): Blau, 2(Moderate): Gelb, 3(Severe): Orange, 4(Extreme): Rot/Violett
			// Die neue API liefert nur level (1-4). Wir müssen die Farbe simulieren.
			var color = '';
			switch (this.warnings[i].level) { // <<< ANGEPASST: level statt properties.EC_AREA_COLOR
				case 1: color = '0,0,255'; break;      // Blau (Minor)
				case 2: color = '255,255,0'; break;    // Gelb (Moderate)
				case 3: color = '255,165,0'; break;    // Orange (Severe)
				case 4: color = '160,32,240'; break;   // Violett (Extreme)
				default: color = '128,128,128'; break; // Grau (Unbekannt)
			}
			
			if (this.config.changeColor) {
				// <<< ANGEPASST: Verwende die abgeleitete Farbe
				iconColor = color;
				icon.setAttribute('style', 'background-color: rgb(' + iconColor + ')');
				icon.classList.add('weathericon', this.icons[type] || 'sprite-default', 'small-icon');
			} else {
				icon.setAttribute('style', 'background-color: white');
				icon.classList.add('weathericon', this.icons[type] || 'sprite-default', 'small-icon');
			}
			
			var description = document.createElement("div");
			description.className = 'description';
			var headline = document.createElement("div");
			headline.innerHTML = event;
			var duration = document.createElement("div");
			duration.className = 'duration';
			duration.innerHTML = start + ' - ' + end;

			var newLineSingleWarning = document.createElement("br");
			var newLineMultipleWarning = document.createElement("br");

			description.appendChild(headline);
			description.appendChild(duration);
			warnWrapper.appendChild(icon);
			warnWrapper.appendChild(description);
			wrapper.appendChild(warnWrapper);

			wrapper.appendChild(newLineSingleWarning);
			if (this.warnings.length > 1) {
				wrapper.appendChild(newLineMultipleWarning);
			}
		}

		//Log.info(wrapper);
		return wrapper;
	},

	getHeader: function () {
		if (this.warnings.length < 1 && this.config.hideNoWarning) {
			if (this.data.header) return "";
			else return "";
		} else {
			return this.data.header;
		}
	},

	wordwrap: function (str, width, brk) {

		brk = brk || "n";
		width = width || 75;

		if (!str) {
			return str;
		}

		var re = new RegExp(".{1," + width +
			"}(\\s|$)|\\ S+?(\\s|$)", "g");

		return str.match(RegExp(re)).join(brk);
	},

	// <<< ENTFERNT: pointInPoly-Funktion ist nicht mehr notwendig, da wir nur noch über cellid arbeiten
	/*
	pointInPoly: function (point, vs) {
		// ... (alte Funktion)
	},
	*/

	socketNotificationReceived: function (notification, payload) {
		Log.info(notification);

		if (notification === 'WARNINGS_DATA') {
			// <<< ANGEPASST: Die WFS-Geometrie-Prüfung (payload.community.hasOwnProperty('geometry')) wird entfernt, 
			// da wir die Daten jetzt direkt verarbeiten, sofern sie vorhanden sind. 
			// Auch die Regionsfilterung (region == this.config.region) ist unnötig, 
			// da der node_helper nur die relevanten Daten sendet.
			
			// Die einzige verbleibende Funktion ist, die Daten zu übernehmen und DOM zu aktualisieren.
			Log.info(payload);
			this.warnings = payload.warnings;
			this.community = {}; // Zur Sicherheit leer lassen
			this.loaded = true;
			this.noWarnings = false;
			this.updateDom(1000);
		}
	}
});