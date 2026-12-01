# SaveThePlan Patch Notes

## Update 1.3.0

Cleaner layout, per-channel Context & Type isolation, 34 eye-friendly Dark & OLED themes, UI zoom, 12 offline languages, and a fresh amber-gold icon.

* **Per-channel Context & Type with empty defaults**: Contexts and Entry Types are now stored independently per text channel instead of per server. Every new channel starts completely empty with `None` preselected, while existing messages and data remain intact.
* **Open stream layout & direct `+ Plan` action**: Stream messages now use an airy borderless layout with a compact symbol/initial badge on the left, framed Context/Type badges + timestamp at the top, and a direct `+ Plan` action (with column picker) right beneath each entry.
* **Auto-growing paste composer & trailing space trim**: Large copy-paste blocks automatically expand the composer input up to a comfortable scroll height so you can read what you pasted directly, and trailing spaces at the end of messages are trimmed automatically on send/save.
* **34 eye-friendly Dark & OLED server designs (zero Light modes)**: Removed all Light themes (migrating any Light server theme safely to dark), softened harsh neon/emerald accents for long monitor sessions, and added new Dark and deep OLED presets (13 true/near-black OLED themes + 21 Dark themes).
* **Global UI zoom & new amber-gold logo**: Press `Ctrl + +` to zoom in, `Ctrl + -` to zoom out, and `Ctrl + 0` to reset the entire interface. Updated the SaveThePlan application icon to a new warm amber-gold & copper emblem.
* **Cleaner sidebar & channel rows**: Drag the sidebar edge to resize it freely (double-click to reset) — the old global width preset is gone. Channels show optional entry counts on the right and quick rename/delete buttons on hover, with a clean right-click menu (Highlight, Rename, Archive, Delete).
* **"All Projects" & archived items**: Folder button at the top of the server rail lets you search all projects and restore archived ones, and archived channels sit in a collapsible section at the bottom of the sidebar.
* **12 offline languages**: Switch anytime in Settings between English, Deutsch, Español, Français, Italiano, Português, Nederlands, Polski, Türkçe, Русский, 日本語, and 简体中文 — still 100% offline.

## Update 1.2.0

Weniger Fenster, schnellere Klicks und eigene Farben pro Server.

* **Projektplan mit einem Klick**: Beim Drüberfahren über einen Eintrag erscheint oben ein kompakter Knopf. Ein Klick fügt ihn direkt hinzu, über den Pfeil wählst du sofort Planned, In Progress, Done oder eigene Spalten. Das große Fenster ist komplett weg.
* **Schlankes Statusmenü statt dunklem Balken**: Verknüpfte Einträge zeigen oben nur noch einen kleinen farbigen Statusknopf mit Dropdown zum Wechseln oder Entfernen.
* **Direkt im Board schreiben**: Neue Aufgaben und Änderungen passieren ohne Popup direkt in den Spalten und Karten. Jeder Server hat seinen eigenen Projektplan.
* **Eigene Farben für Context und Type**: Im Eingabebereich siehst du die Farben direkt und kannst für jeden Server eigene Wunschfarben per Farbpicker oder Hexcode festlegen.

## Update 1.1.0

Hey everyone, this update focuses on everyday polish, better personalization across projects, safer deletions, and two annoying Windows bugs that needed to go.

### What is new

* **Highlight your important channels**: Right click any channel in the sidebar (or use the channel menu) to highlight it so it stays easy to spot. We also removed the redundant "Open Channel" option from the popup menu.
* **Delete warnings everywhere**: Deleting a server, category group, channel, stream entry, Kanban column, task, backup target, or decoy setup now always asks first. If you are cleaning up a lot of items at once, there is a checkbox to silence warnings for the rest of your current session, and you can turn them back on anytime in Settings.
* **Rebuilt "Create Server Project" dialog**: The old modal looked rough and the preview did not match what you actually got. Now you see a live 1:1 preview of the rail badge, sidebar header, and theme as you type, with matching initials, optional custom badge text, 14 clearer colors plus a custom color picker, and a starter `#general` channel toggle.
* **Custom designs per server**: Every server can now keep its own saved theme preset, custom accent, corner style, and surface gradients. Switch between servers and the whole look switches with it. You can edit either the active server or the global fallback right inside Appearance Studio.
* **Category and channel color themes**: Give any category group or channel its own color. With Category Color Themes turned on (enabled by default in Settings), opening a colored channel softly tints the workspace surfaces, borders, and accents to match that color.

### Fixes

* **Plan Window now opens properly**: Clicking "Plan Window" previously stalled on Windows because creating a second WebView2 window ran inside a synchronous IPC callback. It now opens smoothly in its own window and inherits the active server theme and delete confirmation dialogs.
* **No more leftover process in Task Manager**: Closing the main window could occasionally leave `savetheplan.exe` running in the background after the window disappeared. Shutdown now stops scheduled backups cleanly, flushes SQLite WAL quickly, binds native file dialogs to their parent window, and exits the process reliably every time.

Existing local vaults upgrade automatically on first launch with zero data loss.
