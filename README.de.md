# Messkonzept-8-Karte

Eine Dashboard-Karte für Home Assistant, die den Leistungsfluss einer **Zählerkaskade** zeigt: Netz, Zähler Z1, Wärmepumpe, Zähler Z2, PV, Batterie, Haushalt und weitere Verbraucher – in einem Bild, mit beiden Zählern dort auf der Leitung, wo sie wirklich sitzen.

*English: [README.md](README.md)* · Website: [worldgate.de](https://worldgate.de/messkonzept-8-karte/)

![PV heizt mit: Über Z2 fließt Überschuss zurück zur Wärmepumpe, aus dem Netz kommt nichts](docs/card-pv-heats-de.png)

## Was ist Messkonzept 8?

Netzbetreiber nummerieren die zulässigen Arten, Zähler zu verschalten. Die Nummer 8 ist meist die **Kaskade**, wenn eine Wärmepumpe mit eigenem, günstigerem Tarif neben einem Haushalt mit PV-Anlage läuft:

```
Netz ── Z1 ──┬── Wärmepumpe
             └── Z2 ──┬── PV, Batterie
                      └── Haushalt, Ladeboxen, …
```

- **Z1** sitzt am Netzanschluss und zählt in beide Richtungen.
- Die **Wärmepumpe** zweigt hinter Z1 ab. Sie hat keinen eigenen Zähler.
- **Z2** sitzt hinter diesem Abzweig und zählt den Haushalt samt PV und Batterie.

Der Verbrauch der Wärmepumpe ist deshalb eine Differenz: **Wärmepumpe = Z1 − Z2**. Die Nummerierung ist je Netzbetreiber verschieden; für die Karte zählt die Verschaltung, nicht die Nummer. Sie passt überall, wo ein Verbraucher zwischen zwei hintereinander liegenden Zählern sitzt.

Gewöhnliche Leistungsfluss-Karten kennen nur einen Netzzähler. Bei einer Kaskade landet man dann bei zwei Karten, die sich widersprechen, oder die Wärmepumpe bleibt unsichtbar. Diese Karte zeichnet die Kaskade so, wie sie ist.

## Was sie zeigt

- **Beide Zähler** als Elemente auf der Leitung, jeweils mit der aktuellen Leistung.
- **Bewegte Flüsse**, deren Farbe sagt, woher der Strom kommt: Netz, PV, Batterie oder eine Mischung.
- **Ringe** um Wärmepumpe, Haushalt und Verbraucher, die zeigen, woraus ihr Strom gerade besteht.
- **Batterie** mit Ladestand und „lädt“ / „entlädt“.
- **Weitere Verbraucher** hinter Z2, zum Beispiel Ladeboxen, beliebig viele.
- **Bezug und Einspeisung von heute** neben dem Netzsymbol (freiwillig).
- **Kennzahlen** unter der Grafik: Verbrauch gesamt, Autarkie, Anteil eigenen Stroms in der Wärmepumpe, selbst genutzter PV-Strom.
- Ein Tipp auf ein Element öffnet den Verlauf seines Sensors.
- Deutsch und Englisch, je nach Sprache in Home Assistant.
- Ein Einstellungsdialog – YAML ist nicht nötig.

![Sommermittag: Die PV lädt Batterie und Ladebox, der Rest wird eingespeist](docs/card-summer-de.png)

![Winterabend: Das Auto lädt, fast alles kommt aus dem Netz](docs/card-winter-de.png)

## Einbau

### Marketplace (Home Assistant ab 2026.11) oder HACS

[![Im Marketplace öffnen](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=orohde&repository=messkonzept8-card&category=plugin)

1. **Einstellungen → Marketplace** öffnen (ältere Versionen: HACS).
2. Das Hinzufügen per Link wählen („Add from link“, in HACS: *Benutzerdefinierte Repositories*) und `orohde/messkonzept8-card` eintragen, Typ *Dashboard*.
3. **Messkonzept 8 Card** installieren und den Browser neu laden.

### Von Hand

1. `messkonzept8-card.js` nach `/config/www/` legen.
2. Unter **Einstellungen → Dashboards → Ressourcen** `/local/messkonzept8-card.js?v=1` als *JavaScript-Modul* eintragen.
3. Nach jeder Aktualisierung die Zahl hinter `?v=` erhöhen, sonst behält der Browser die alte Datei bis zu einem Monat.

Danach die Karte **Messkonzept 8** in ein Dashboard setzen. In einer Abschnitte-Ansicht wirkt sie am besten in einem Abschnitt mit doppelter Breite.

## Einstellungen

Alles lässt sich im Einstellungsdialog setzen. Als YAML:

```yaml
type: custom:messkonzept8-card
z1:
  entity: sensor.netz_leistung          # Zähler am Netzanschluss
  caption: Lieferant A                  # freiwillige Zeile unter dem Zähler
z2:
  entity: sensor.haushalt_leistung      # Zähler hinter dem Abzweig der Wärmepumpe
  caption: Lieferant B
heat_pump:
  entity: sensor.waermepumpe_leistung   # freiwillig, sonst Z1 − Z2
pv:
  entity: sensor.pv_leistung
battery:
  entity: sensor.batterie_leistung
  soc: sensor.batterie_ladestand
grid:
  import_today: sensor.netzbezug_heute
  export_today: sensor.einspeisung_heute
consumers:
  - entity: sensor.ladebox_leistung
    name: Ladebox
    icon: mdi:ev-station
```

Von den drei Werten Z1, Z2 und Wärmepumpe genügen zwei; der dritte wird berechnet.

### Vorzeichen

Die Karte erwartet:

| Wert | Positiv bedeutet |
|---|---|
| Z1, Z2 | Strom fließt vom Netz in Richtung Haus (Bezug) |
| Batterie | Entladen |
| PV, Wärmepumpe, Verbraucher | erzeugte / verbrauchte Leistung |

Liefert ein Sensor das Vorzeichen andersherum, hilft `invert: true` beim jeweiligen Eintrag. Die Einheiten W, kW und MW werden erkannt, bei den Tagesmengen Wh, kWh und MWh.

### Alle Schalter

| Schalter | Vorgabe | Bedeutung |
|---|---|---|
| `title` | – | Überschrift über der Grafik |
| `z1.entity`, `z2.entity` | – | Leistungssensoren der beiden Zähler |
| `z1.invert`, `z2.invert` | `false` | Vorzeichen umkehren |
| `z1.name`, `z2.name` | `Z1`, `Z2` | Text im Zähler |
| `z1.caption`, `z2.caption` | – | Zeile unter dem Zähler, etwa der Lieferant |
| `heat_pump.entity` | – | Leistungssensor; ohne ihn Z1 − Z2 |
| `heat_pump.name`, `.icon` | | Bezeichnung und Symbol |
| `pv.entity`, `pv.name` | – | PV-Leistung |
| `battery.entity`, `.invert`, `.soc`, `.name` | – | Batterieleistung und Ladestand |
| `grid.name` | `Netz` | Bezeichnung am Netzsymbol |
| `grid.import_today`, `grid.export_today` | – | Energiesensoren für die Tagesmengen |
| `consumers` | `[]` | Liste aus `entity`, `name`, `icon`, `invert`, `color` |
| `zones.a`, `zones.b` | | Überschriften der beiden hinterlegten Bereiche |
| `kilo_threshold` | `1000` | Ab so vielen Watt wird in kW angezeigt |
| `max_power` | `10000` | Leistung, bei der eine Linie die volle Stärke hat |
| `min_power` | `15` | Darunter gilt ein Wert als null |
| `show_stats` | `true` | Kennzahlen unter der Grafik |
| `stretch` | `true` | Breite Karten ganz ausfüllen: bis 820 px wächst die Grafik im Ganzen, darüber werden nur die Abstände gestreckt |
| `colors` | | `grid`, `export`, `pv`, `battery`, `heat_pump`, `home` als Hex-Werte |

## So wird gerechnet

Alle Werte sind **Momentanleistungen**, so wie die Sensoren sie in diesem Augenblick liefern. Mit den Vorzeichen von oben (Batterie lädt = negativ, PV nie unter null):

**Die Kaskade**

- Wärmepumpe = Z1 − Z2, wenn sie keinen eigenen Sensor hat. Ebenso Z2 = Z1 − Wärmepumpe oder Z1 = Z2 + Wärmepumpe, wenn einer der Zähler fehlt.

**Hinter Z2**

- Haushalt = Z2 + PV + Batterie − einzeln aufgeführte Verbraucher, nie unter null. Der Haushalt ist „der Rest“: alles hinter Z2, was nicht einzeln aufgeführt ist.
- Die Leitung hinter Z2 wird Abschnitt für Abschnitt gerechnet: was über Z2 ankommt, plus was PV und Batterie an ihrem Abzweig einspeisen, minus was jeder Verbraucher an seinem Abzweig abnimmt. Deshalb kann jeder Abschnitt eine andere Stärke, Richtung und Farbe haben.

**Woher der Strom kommt (Ringe und Farben)**

- Hinter Z2 gibt es drei mögliche Quellen: Netz = Z2, wenn positiv, die PV und die Batterie, wenn sie entlädt. Haushalt und Verbraucher bekommen davon anteilig, zum Beispiel ergeben 1 kW über Z2 und 3 kW PV für alles hinter Z2 25 % Netz und 75 % PV.
- Die Wärmepumpe hat zwei mögliche Quellen: Netz = Z1, wenn positiv, und eigenen Strom = was der Haushalt über Z2 *zurück*schiebt (Z2 negativ). Der eigene Anteil wird zwischen PV und Batterie so aufgeteilt, wie beide gerade liefern.

**Kennzahlen**

- Verbrauch gesamt = Wärmepumpe + Haushalt + aufgeführte Verbraucher. Das Laden der Batterie zählt nicht als Verbrauch.
- Autarkie jetzt = 1 − Netzbezug ÷ Verbrauch gesamt.
- Wärmepumpe aus eigenem Strom = eigener Strom, der bei der Wärmepumpe ankommt ÷ Leistung der Wärmepumpe.
- PV selbst genutzt = 1 − Einspeisung ÷ PV-Leistung.

Zwei ehrliche Anmerkungen: Strom trägt kein Etikett, die Aufteilung nach Quellen ist also eine anteilige Rechnung und keine Messung. Und die Zähler zeigen den Betrag ohne Vorzeichen – die Richtung zeigen die wandernden Punkte und die Farbe. Z2 kann deshalb eine größere Zahl zeigen als Z1: Dann schiebt der Haushalt PV-Strom über Z2 zurück in die Wärmepumpe, und das Netz liefert den Rest.

## Hinweise

- Werte unter `min_power` gelten als null, damit Sensorrauschen keine Flüsse zeichnet.
- Ob die Batterie die Wärmepumpe versorgen kann, hängt davon ab, wo ihr Regelzähler sitzt. Regelt sie auf Z2, entlädt sie nie für die Wärmepumpe – genau das zeigt die Karte dann auch.
- Die Karte hat keine Abhängigkeiten und braucht keinen Build: eine einzige JavaScript-Datei.

## Lizenz

MIT – siehe [LICENSE](LICENSE).
