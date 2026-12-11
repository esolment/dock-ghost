import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import Gtk from 'gi://Gtk';
import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

const MODES = ['hold', 'toggle'];

export default class DockGhostPrefs extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();

        const page = new Adw.PreferencesPage();
        const group = new Adw.PreferencesGroup();
        page.add(group);

        const modeRow = new Adw.ComboRow({
            title: 'Mode',
            subtitle: 'Hold: ghost while Alt is held. Toggle: a quick Alt tap switches the state',
            model: Gtk.StringList.new(['Hold', 'Toggle']),
            selected: Math.max(0, MODES.indexOf(settings.get_string('mode'))),
        });
        group.add(modeRow);

        const opacityRow = new Adw.SpinRow({
            title: 'Dock opacity in ghost mode (%)',
            subtitle: '0 is fully invisible, 100 is no change',
            adjustment: new Gtk.Adjustment({
                lower: 0, upper: 100, step_increment: 1, page_increment: 10,
                value: settings.get_int('ghost-opacity'),
            }),
        });
        settings.bind('ghost-opacity', opacityRow, 'value', Gio.SettingsBindFlags.DEFAULT);
        group.add(opacityRow);

        const tapRow = new Adw.SpinRow({
            title: 'Tap duration limit (ms)',
            subtitle: 'Toggle mode: Alt presses shorter than this switch the state, longer ones are ignored',
            adjustment: new Gtk.Adjustment({
                lower: 50, upper: 2000, step_increment: 10, page_increment: 100,
                value: settings.get_int('tap-timeout'),
            }),
        });
        settings.bind('tap-timeout', tapRow, 'value', Gio.SettingsBindFlags.DEFAULT);
        group.add(tapRow);

        const updateSensitive = () => {
            tapRow.sensitive = MODES[modeRow.selected] === 'toggle';
        };
        modeRow.connect('notify::selected', () => {
            settings.set_string('mode', MODES[modeRow.selected]);
            updateSensitive();
        });
        updateSensitive();

        window.add(page);
    }
}
